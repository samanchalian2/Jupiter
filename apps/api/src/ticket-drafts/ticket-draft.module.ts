import { ConversationModule } from '../conversation/conversation.module.js';
import { Module } from '@nestjs/common';
import { TicketDraftController } from './ticket-draft.controller.js';
import { TicketDraftService } from './ticket-draft.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { TicketActorModule } from '../tickets/ticket-actor.module.js';

@Module({ imports: [ConversationModule, AuthModule, TicketActorModule], controllers: [TicketDraftController], providers: [TicketDraftService] })
export class TicketDraftModule {}
