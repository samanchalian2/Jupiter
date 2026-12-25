import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import type { TicketActor } from '../tickets/ticket-actor.service.js';

const MAX_PAYLOAD_BYTES = 60_000;
const forbidden = new Set(['password', 'token', 'accessToken', 'refreshToken', 'file', 'attachment', 'blob']);

function safePayload(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new BadRequestException('Draft payload is invalid');
  const value = input as Record<string, unknown>;
  if (Object.keys(value).some((key) => forbidden.has(key))) throw new BadRequestException('Sensitive draft fields are not allowed');
  const serialized = JSON.stringify(value);
  if (serialized.length > MAX_PAYLOAD_BYTES) throw new BadRequestException('Draft payload is too large');
  return value;
}

@Injectable()
export class TicketDraftService {
  constructor(private readonly database: DatabaseService) {}

  async save(actor: TicketActor, key: string, input: unknown) {
    const draftKey = key.trim();
    if (!/^[a-zA-Z0-9._:-]{8,180}$/.test(draftKey)) throw new BadRequestException('Draft key is invalid');
    const payload = safePayload(input);
    return this.database.withOrganization(actor.organizationId, async (client) => {
      await client.query('DELETE FROM ticket_draft_snapshots WHERE expires_at<=now()');
      const row = (await client.query(`INSERT INTO ticket_draft_snapshots(organization_id,created_by_user_id,draft_key,payload,expires_at)
        VALUES($1,$2,$3,$4::jsonb,now()+interval '24 hours')
        ON CONFLICT(organization_id,created_by_user_id,draft_key) DO UPDATE SET payload=EXCLUDED.payload,expires_at=now()+interval '24 hours',updated_at=now()
        RETURNING id,expires_at,updated_at`, [actor.organizationId, actor.userId, draftKey, JSON.stringify(payload)])).rows[0];
      return { id: row.id, expiresAt: row.expires_at, updatedAt: row.updated_at };
    });
  }

  async get(actor: TicketActor, id: string) {
    return this.database.withOrganization(actor.organizationId, async (client) => {
      await client.query('DELETE FROM ticket_draft_snapshots WHERE expires_at<=now()');
      const row = (await client.query(`SELECT id,payload,expires_at,updated_at FROM ticket_draft_snapshots WHERE id=$1 AND created_by_user_id=$2 AND expires_at>now()`, [id, actor.userId])).rows[0];
      if (!row) throw new NotFoundException('Draft not found or expired');
      return { id: row.id, payload: row.payload, expiresAt: row.expires_at, updatedAt: row.updated_at };
    });
  }

  async remove(actor: TicketActor, id: string) {
    await this.database.withOrganization(actor.organizationId, (client) => client.query('DELETE FROM ticket_draft_snapshots WHERE id=$1 AND created_by_user_id=$2', [id, actor.userId]));
    return { ok: true };
  }
}
