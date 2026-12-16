import { Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { TicketActorService } from '../tickets/ticket-actor.service.js';
import { InvestigationService } from './investigation.service.js';

@Controller('tickets/:ticketId/platform-reviews')
export class InvestigationController {
  constructor(private readonly actors:TicketActorService, private readonly reviews:InvestigationService) {}

  @Get()
  async list(@Param('ticketId') ticket:string,@Headers('authorization') auth?:string,@Headers('x-organization-id') org?:string) {
    return this.reviews.list(await this.actors.fromHeaders(auth,org),ticket);
  }

  @Post()
  async create(@Param('ticketId') ticket:string,@Headers('authorization') auth:string,@Headers('x-organization-id') org:string,
      @Headers('idempotency-key') key:string,@Body() body?:{pairId?:string}) {
    return this.reviews.create(await this.actors.fromHeaders(auth,org),ticket,body?.pairId??'',key);
  }

  @Post(':id/revoke')
  async revoke(@Param('ticketId') ticket:string,@Param('id') id:string,@Headers('authorization') auth?:string,
      @Headers('x-organization-id') org?:string) {
    return this.reviews.revoke(await this.actors.fromHeaders(auth,org),ticket,id);
  }
}
