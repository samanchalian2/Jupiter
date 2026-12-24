import { Body, Controller, Get, Header, Headers, Param, Post } from '@nestjs/common';
import { TicketActorService } from '../tickets/ticket-actor.service.js';
import { PlatformPairingService } from './pairing.service.js';

@Controller('platform-pairing')
export class PlatformPairingController {
  constructor(private readonly actors: TicketActorService, private readonly pairing: PlatformPairingService) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  async read(@Headers('authorization') auth?: string, @Headers('x-organization-id') org?: string) {
    return this.pairing.read(await this.actors.fromHeaders(auth, org));
  }

  @Post('invitations')
  @Header('Cache-Control', 'private, no-store')
  async invite(@Body() body: Record<string, unknown>, @Headers('authorization') auth?: string,
    @Headers('x-organization-id') org?: string) {
    return this.pairing.invite(await this.actors.fromHeaders(auth, org), body ?? {});
  }

  @Post(':id/approve')
  async approve(@Param('id') id: string, @Body('binding') binding: unknown,
    @Headers('authorization') auth?: string, @Headers('x-organization-id') org?: string) {
    return this.pairing.approve(await this.actors.fromHeaders(auth, org), id, binding);
  }

  @Post(':id/revoke')
  async revoke(@Param('id') id: string, @Headers('authorization') auth?: string,
    @Headers('x-organization-id') org?: string) {
    return this.pairing.revoke(await this.actors.fromHeaders(auth, org), id);
  }
}
