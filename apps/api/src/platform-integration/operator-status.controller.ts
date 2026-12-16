import { Controller, Get, Header, Headers, Query } from '@nestjs/common';
import { TicketActorService } from '../tickets/ticket-actor.service.js';
import { OperatorStatusService } from './operator-status.service.js';

@Controller('platform-connection')
export class OperatorStatusController {
  constructor(private readonly actors:TicketActorService,private readonly status:OperatorStatusService) {}

  @Get()
  @Header('Cache-Control','private, no-store')
  async statusForCurrentOrganization(@Headers('authorization') auth?:string,
    @Headers('x-organization-id') org?:string,@Query('pair') pair?:string) {
    return this.status.read(await this.actors.fromHeaders(auth,org),pair);
  }
}
