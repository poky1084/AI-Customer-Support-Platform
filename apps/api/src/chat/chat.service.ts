import { Injectable, NotFoundException } from '@nestjs/common';
import { MessageRole } from '@prisma/client';
import { AuthUser } from '../auth/auth.types';
import { KnowledgeBaseService } from '../knowledge-base/knowledge-base.service';
import { OpenAIService } from '../knowledge-base/openai.service';
import { PrismaService } from '../prisma/prisma.service';
import { SendMessageDto } from './dto/send-message.dto';

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly knowledgeBase: KnowledgeBaseService,
    private readonly openai: OpenAIService,
  ) {}

  async listConversations(user: AuthUser) {
    return this.prisma.conversation.findMany({
      where: { teamId: user.teamId, userId: user.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { messages: true } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
  }

  async getConversation(user: AuthUser, conversationId: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id: conversationId,
        teamId: user.teamId,
        userId: user.id,
      },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!conversation) throw new NotFoundException('Conversation not found');
    return conversation;
  }

  async updateConversation(user: AuthUser, conversationId: string, title: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, teamId: user.teamId, userId: user.id },
    });
    if (!conversation) throw new NotFoundException('Conversation not found');

    return this.prisma.conversation.update({
      where: { id: conversationId },
      data: { title },
    });
  }

  async deleteConversation(user: AuthUser, conversationId: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, teamId: user.teamId, userId: user.id },
    });
    if (!conversation) throw new NotFoundException('Conversation not found');

    await this.prisma.conversation.delete({ where: { id: conversationId } });
    return { message: 'Conversation deleted' };
  }

  async *streamMessage(user: AuthUser, dto: SendMessageDto): AsyncGenerator<string> {
    let conversationId = dto.conversationId;

    if (!conversationId) {
      const conversation = await this.prisma.conversation.create({
        data: {
          teamId: user.teamId,
          userId: user.id,
          title: dto.content.slice(0, 50),
        },
      });
      conversationId = conversation.id;
      yield JSON.stringify({ type: 'conversation', conversationId });
    } else {
      const existing = await this.prisma.conversation.findFirst({
        where: { id: conversationId, teamId: user.teamId, userId: user.id },
      });
      if (!existing) throw new NotFoundException('Conversation not found');
    }

    await this.prisma.message.create({
      data: {
        conversationId,
        role: MessageRole.USER,
        content: dto.content,
      },
    });

    const history = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
      take: 20,
    });

    const chunks = await this.knowledgeBase.searchSimilarChunks(
      user.teamId,
      dto.content,
      5,
    );

    const contextBlock =
      chunks.length > 0
        ? chunks
            .map(
              (c, i) =>
                `[Source ${i + 1}: ${c.filename}]\n${c.content}`,
            )
            .join('\n\n')
        : 'No relevant knowledge base documents found.';

    const systemPrompt = `You are a helpful customer support AI assistant. Answer questions using the provided knowledge base context when relevant. If the context does not contain the answer, say so honestly and offer general guidance.

Knowledge base context:
${contextBlock}`;

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...history.map((m) => ({
        role: m.role === MessageRole.USER ? ('user' as const) : ('assistant' as const),
        content: m.content,
      })),
    ];

    let fullResponse = '';

    for await (const token of this.openai.streamChat(messages)) {
      fullResponse += token;
      yield JSON.stringify({ type: 'token', content: token });
    }

    await this.prisma.message.create({
      data: {
        conversationId,
        role: MessageRole.ASSISTANT,
        content: fullResponse,
      },
    });

    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    yield JSON.stringify({ type: 'done', conversationId });
  }
}
