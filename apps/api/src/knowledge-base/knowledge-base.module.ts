import { Module } from '@nestjs/common';
import { KnowledgeBaseController } from './knowledge-base.controller';
import { KnowledgeBaseService } from './knowledge-base.service';
import { OpenAIService } from './openai.service';

@Module({
  controllers: [KnowledgeBaseController],
  providers: [KnowledgeBaseService, OpenAIService],
  exports: [KnowledgeBaseService, OpenAIService],
})
export class KnowledgeBaseModule {}
