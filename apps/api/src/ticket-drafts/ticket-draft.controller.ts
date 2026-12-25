import { Body, Controller, Get, Header, Headers, Param, Post, Query } from '@nestjs/common';
import { TicketActorService } from '../tickets/ticket-actor.service.js';
import { TicketDraftService } from './ticket-draft.service.js';

@Controller('ticket-drafts/:key')
export class TicketDraftController {
  constructor(private readonly actors: TicketActorService, private readonly drafts: TicketDraftService) {}
  @Get()
  @Header('Cache-Control', 'no-store')
  async get(@Headers('authorization') a: string, @Headers('x-organization-id') o: string,
    @Param('key') key: string, @Query('roles') roles: string) {
    return this.drafts.access(await this.actors.fromHeaders(a,o), key, roles);
  }
  @Post()
  async save(@Headers('authorization') a: string, @Headers('x-organization-id') o: string,
    @Param('key') key: string, @Query('roles') roles: string,
    @Body() input: { version: string|null; payload: unknown }) {
    return this.drafts.access(await this.actors.fromHeaders(a,o), key, roles, input ?? {});
  }
}
