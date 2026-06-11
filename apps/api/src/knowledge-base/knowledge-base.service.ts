import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DocumentStatus } from '@prisma/client';
import { AuthUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { chunkText } from './chunking.util';
import { OpenAIService } from './openai.service';
import { extractText } from './text-extraction.util';

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

@Injectable()
export class KnowledgeBaseService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly openai: OpenAIService,
  ) {}

  async listDocuments(user: AuthUser) {
    return this.prisma.document.findMany({
      where: { teamId: user.teamId },
      orderBy: { createdAt: 'desc' },
      include: {
        uploadedBy: { select: { id: true, name: true, email: true } },
        _count: { select: { chunks: true } },
      },
    });
  }

  async getDocument(user: AuthUser, documentId: string) {
    const doc = await this.prisma.document.findFirst({
      where: { id: documentId, teamId: user.teamId },
      include: {
        uploadedBy: { select: { id: true, name: true, email: true } },
        _count: { select: { chunks: true } },
      },
    });
    if (!doc) throw new NotFoundException('Document not found');
    return doc;
  }

  async uploadDocument(user: AuthUser, file: Express.Multer.File) {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('Only PDF and DOCX files are supported');
    }

    const document = await this.prisma.document.create({
      data: {
        teamId: user.teamId,
        uploadedById: user.id,
        filename: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        status: DocumentStatus.PROCESSING,
      },
    });

    this.processDocument(document.id, file.buffer, file.mimetype).catch(
      async (error: Error) => {
        await this.prisma.document.update({
          where: { id: document.id },
          data: {
            status: DocumentStatus.FAILED,
            errorMessage: error.message,
          },
        });
      },
    );

    return document;
  }

  async deleteDocument(user: AuthUser, documentId: string) {
    const doc = await this.prisma.document.findFirst({
      where: { id: documentId, teamId: user.teamId },
    });
    if (!doc) throw new NotFoundException('Document not found');

    await this.prisma.document.delete({ where: { id: documentId } });
    return { message: 'Document deleted' };
  }

  async searchSimilarChunks(teamId: string, query: string, limit = 5) {
    const embedding = await this.openai.createEmbedding(query);
    const vectorString = `[${embedding.join(',')}]`;

    const results = await this.prisma.$queryRawUnsafe<
      Array<{ id: string; content: string; filename: string; similarity: number }>
    >(
      `
      SELECT
        dc.id,
        dc.content,
        d.filename,
        1 - (dc.embedding <=> $1::vector) AS similarity
      FROM document_chunks dc
      JOIN documents d ON d.id = dc.document_id
      WHERE d.team_id = $2::uuid
        AND d.status = 'READY'
        AND dc.embedding IS NOT NULL
      ORDER BY dc.embedding <=> $1::vector
      LIMIT $3
      `,
      vectorString,
      teamId,
      limit,
    );

    return results;
  }

  private async processDocument(
    documentId: string,
    buffer: Buffer,
    mimeType: string,
  ) {
    const text = await extractText(buffer, mimeType);
    const chunks = chunkText(text);

    if (chunks.length === 0) {
      throw new Error('No text content found in document');
    }

    for (let i = 0; i < chunks.length; i++) {
      const embedding = await this.openai.createEmbedding(chunks[i]);
      const vectorString = `[${embedding.join(',')}]`;

      await this.prisma.$executeRawUnsafe(
        `
        INSERT INTO document_chunks (id, document_id, content, chunk_index, embedding, created_at)
        VALUES (gen_random_uuid(), $1::uuid, $2, $3, $4::vector, NOW())
        `,
        documentId,
        chunks[i],
        i,
        vectorString,
      );
    }

    await this.prisma.document.update({
      where: { id: documentId },
      data: { status: DocumentStatus.READY },
    });
  }
}
