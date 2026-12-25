import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import { ConversationService } from '../conversation/conversation.service.js';
import type { TicketActor } from '../tickets/ticket-actor.service.js';
import { conflict, consumeDraft, draftScope, predicate, roleScope, uuid } from './draft-scope.js';

const fields = new Set(['title','description','priority','departmentId','categoryId','subcategoryId',
  'locationId','disciplineId','messageDraft','supportTeam']);
const sensitive = /password|passphrase|secret|token|api[_-]?key|credential|attachment|file|blob|رمز|گذرواژه|توکن/i;
const credential = /(?:password|passphrase|secret|token|api[_-]?key|رمز(?: عبور)?|گذرواژه|توکن)["']?\s*[:=]|(?:bearer|basic)\s+\S+|eyJ[\w-]+\.[\w-]+\.[\w-]+|data:[^,]*;base64,|-----BEGIN .*PRIVATE KEY-----|(?:gh[pousr]_|github_pat_|sk-)[\w-]{12,}/i;
function record(x: unknown): x is Record<string,unknown> {
  return !!x && typeof x==='object' && !Array.isArray(x);
}
function safeField([key,value]: [string,unknown]) {
  if (fields.has(key)) return typeof value==='string';
  if (key==='tags') return Array.isArray(value) && value.length<=5 && value.every(t=>record(t)
    && typeof t.name==='string' && Object.entries(t).every(([k,v])=>['id','name','kind'].includes(k) && typeof v==='string'));
  if (key==='customFields') return record(value) && Object.entries(value).every(([k,v])=>
    !sensitive.test(k) && !['__proto__','constructor','prototype'].includes(k) && (v===null || ['string','boolean','number'].includes(typeof v)));
  return false;
}
export function serializeDraft(key: string, value: unknown) {
  if (!record(value) || !(key==='new' ? Object.entries(value).every(safeField)
    : Object.keys(value).length===1 && typeof value.body==='string')) throw new BadRequestException();
  const data = JSON.stringify(value);
  if (Buffer.byteLength(data)>60000 || credential.test(data.replace(/\\"/g,'"'))) {
    throw new BadRequestException('اطلاعات ورود یا متن بیش از حد طولانی را از پیش‌نویس حذف کنید.');
  }
  return data;
}

@Injectable()
export class TicketDraftService {
  constructor(private readonly database: DatabaseService, private readonly conversation: ConversationService) {}

  async access(actor: TicketActor, key: string, roles: string, write?: {version?: string|null;payload?: unknown}) {
    if (!actor.roles.length || roles!==roleScope(actor)) throw new ForbiddenException();
    const [channel,id,...extra] = key.split(':');
    if (key!=='new' && (!['message','note'].includes(channel) || !uuid.test(id) || extra.length)) throw new BadRequestException();
    return this.database.withOrganization(actor.organizationId, async c=>{
      if (channel==='note') await this.conversation.staffTicket(c,actor,id);
      if (channel==='message') await this.conversation.accessibleTicket(c,actor,id);
      const scope = await draftScope(c,actor,key);
      await c.query('DELETE FROM ticket_draft_snapshots WHERE expires_at<=now()');
      if (!write) {
        const result = await c.query(`SELECT version,payload,expires_at AS "expiresAt" FROM ticket_draft_snapshots WHERE ${predicate} AND expires_at>now()`,scope);
        return result.rows[0] ?? {version:null,payload:null};
      }
      const {version,payload}=write;
      if (version!==null && (typeof version!=='string' || !uuid.test(version))) throw new BadRequestException();
      if (payload===null) {
        if (!version) throw new BadRequestException();
        await consumeDraft(c,actor,key,version);
        return {version:null};
      }
      const data = serializeDraft(key,payload);
      const rows = version===null
        ? await c.query(`INSERT INTO ticket_draft_snapshots(organization_id,created_by_user_id,role_scope,draft_key,payload)
          VALUES ($1,$2,$3,$4,$5::jsonb) ON CONFLICT DO NOTHING RETURNING version,expires_at AS "expiresAt"`,[...scope,data])
        : await c.query(`UPDATE ticket_draft_snapshots SET payload=$5::jsonb,version=gen_random_uuid(),
          expires_at=now()+interval '24 hours',updated_at=now() WHERE ${predicate} AND version=$6 AND expires_at>now()
          RETURNING version,expires_at AS "expiresAt"`,[...scope,data,version]);
      return rows.rows[0] ?? conflict();
    });
  }
}
