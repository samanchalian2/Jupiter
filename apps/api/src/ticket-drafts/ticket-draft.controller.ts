import { Body, Controller, Delete, Get, Headers, Param, Post } from '@nestjs/common';
import { TicketActorService } from '../tickets/ticket-actor.service.js';
import { TicketDraftService } from './ticket-draft.service.js';

@Controller('ticket-drafts')
export class TicketDraftController {
  constructor(private readonly actors: TicketActorService, private readonly drafts: TicketDraftService) {}
  @Post()
  save(@Headers('authorization') a: string | undefined, @Headers('x-organization-id') o: string | undefined, @Body() body: { key?: string; payload?: unknown } = {}) {
    return this.actors.fromHeaders(a, o).then((actor) => this.drafts.save(actor, body.key ?? '', body.payload));
  }
  @Get(':id')
  get(@Param('id') id: string, @Headers('authorization') a: string | undefined, @Headers('x-organization-id') o: string | undefined) {
    return this.actors.fromHeaders(a, o).then((actor) => this.drafts.get(actor, id));
  }
  @Delete(':id')
  remove(@Param('id') id: string, @Headers('authorization') a: string | undefined, @Headers('x-organization-id') o: string | undefined) {
    return this.actors.fromHeaders(a, o).then((actor) => this.drafts.remove(actor, id));
  }
}
