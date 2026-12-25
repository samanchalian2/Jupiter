import { BadRequestException, ConflictException } from '@nestjs/common';
import type { PoolClient } from 'pg';
import type { TicketActor } from '../tickets/ticket-actor.service.js';

export const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
export function roleScope(actor: TicketActor) {
  return [...actor.roles].sort().join(',');
}
export async function draftScope(c: PoolClient, actor: TicketActor, key: string) {
  await c.query("SELECT set_config('app.draft_user',$1,true)", [actor.userId]);
  return [actor.organizationId, actor.userId, roleScope(actor), key];
}
export const predicate = 'organization_id=$1 AND created_by_user_id=$2 AND role_scope=$3 AND draft_key=$4';
export function conflict(): never {
  throw new ConflictException('پیش‌نویس تغییر کرده یا منقضی شده است. پیش از ادامه صفحه را تازه کنید.');
}
export async function consumeDraft(c: PoolClient, actor: TicketActor, key: string, version?: string) {
  if (version === undefined) return;
  if (typeof version !== 'string' || !uuid.test(version)) throw new BadRequestException();
  const scope = await draftScope(c, actor, key);
  const result = await c.query(`DELETE FROM ticket_draft_snapshots WHERE ${predicate} AND version=$5 AND expires_at>now()`, [...scope,version]);
  if (!result.rowCount) conflict();
}
