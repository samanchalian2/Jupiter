import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import type { PoolClient } from 'pg';
import { DatabaseService } from '../database/database.service.js';
import type { TicketActor } from '../tickets/ticket-actor.service.js';
import { fingerprint, ref, requireWire, sha256, uuid, version } from './incident-contract.js';

type RequestRow = {
  id: string; organization_id: string; location_id: string; tenant_id: string;
  organization_label: string; location_label: string;
  jupiter_instance: string; assist_instance: string; assist_client_fingerprint: string;
  invite_hash: string; expires_at: Date; consumed_at: Date | null;
  site_id: string | null; resource_id: string | null;
  tenant_label: string | null; site_label: string | null; resource_label: string | null;
  peer_approver: string | null; local_approver: string | null;
  pair_id: string | null; mapping_rev: string | null; binding: string | null;
  activated_at: Date | null; revoked_at: Date | null; expired: boolean;
};

const requestRows = `SELECT p.*, o.name AS organization_label, l.name AS location_label,
    p.expires_at <= clock_timestamp() AS expired
  FROM platform_pairing_requests p
  JOIN organizations o ON o.id=p.organization_id
  JOIN locations l ON (l.organization_id,l.id)=(p.organization_id,p.location_id)`;
const invitationPattern = /^jp1\.([a-z0-9-]{36})\.([A-Za-z0-9_-]{43})$/;

function config() {
  const jupiter = process.env.PLATFORM_INTEGRATION_INSTANCE;
  const assist = process.env.PLATFORM_INTEGRATION_PAIRING_PEER_INSTANCE;
  const pin = process.env.PLATFORM_INTEGRATION_PAIRING_PEER_CLIENT_FINGERPRINT;
  return process.env.PLATFORM_INTEGRATION_ENABLED === 'true'
    && jupiter && ref.test(jupiter) && assist && ref.test(assist) && pin && fingerprint.test(pin)
    ? { jupiter, assist, pin } : undefined;
}

function view(row: RequestRow) {
  const state = row.revoked_at ? 'revoked' : row.activated_at ? 'active' : row.expired ? 'expired'
    : row.local_approver ? 'approved' : row.consumed_at ? 'claimed' : 'invited';
  return {
    id: row.id, state, contract: version, expiresAt: row.expires_at,
    jupiter: row.jupiter_instance, assist: row.assist_instance,
    organizationId: row.organization_id, organization: row.organization_label,
    locationId: row.location_id, location: row.location_label, tenantId: row.tenant_id,
    tenant: row.tenant_label, site: row.site_label, service: row.resource_label,
    siteId: row.site_id, resourceId: row.resource_id,
    pairId: row.pair_id, revision: row.mapping_rev === null ? null : Number(row.mapping_rev),
    binding: row.binding,
  };
}

function field(data: Record<string, unknown>, key: string, pattern: RegExp): string {
  const value = data[key];
  requireWire(typeof value === 'string' && pattern.test(value));
  return value;
}

function label(data: Record<string, unknown>, key: string) {
  return field(data, key, /^[^\u0000-\u001f\u007f]{1,160}$/u);
}

async function checkAdmin(client: PoolClient, actor: TicketActor) {
  if (!actor.roles.includes('ORG_ADMIN')) throw new ForbiddenException('فقط مدیر سازمان می‌تواند اتصال را تغییر دهد.');
  const member = await client.query(`SELECT 1 FROM memberships m
    JOIN users u ON u.id=m.user_id AND u.is_active
    JOIN organizations o ON o.id=m.organization_id AND o.status='active'
    JOIN membership_roles mr ON mr.membership_id=m.id
    JOIN roles r ON r.id=mr.role_id AND r.code='ORG_ADMIN'
    WHERE m.organization_id=$1 AND m.user_id=$2 AND m.status='active' LIMIT 1`,
  [actor.organizationId, actor.userId]);
  if (!member.rowCount) throw new ForbiddenException('دسترسی مدیریت این سازمان برقرار نیست.');
}

@Injectable()
export class PlatformPairingService {
  constructor(private readonly db: DatabaseService) {}

  accepts(peer: string) {
    return config()?.pin === peer;
  }

  read(actor: TicketActor) {
    return this.db.withOrganization(actor.organizationId, async client => {
      await checkAdmin(client, actor);
      if (!config()) return { configured: false, locations: [], requests: [] };
      const locations = (await client.query<{id:string; name:string}>(
        'SELECT id,name FROM locations WHERE organization_id=$1 ORDER BY name,id',
        [actor.organizationId],
      )).rows;
      const rows = (await client.query<RequestRow>(requestRows +
        ' WHERE p.organization_id=$1 ORDER BY p.created_at DESC LIMIT 50', [actor.organizationId])).rows;
      return { configured: true, locations, requests: rows.map(view) };
    });
  }

  invite(actor: TicketActor, data: Record<string, unknown>) {
    const setup = config();
    if (!setup) throw new ConflictException('ابتدا مقصد مجاز اتصال را در نصب تنظیم کنید.');
    const { locationId, tenantId } = data;
    if (typeof locationId !== 'string' || typeof tenantId !== 'string' || !uuid.test(locationId) || !uuid.test(tenantId)) {
      throw new BadRequestException('محل و شناسهٔ مشتری مقصد را بررسی کنید.');
    }
    return this.db.withOrganization(actor.organizationId, async client => {
      await checkAdmin(client, actor);
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
        [JSON.stringify(['platform-pairing', actor.organizationId, locationId])]);
      if (!(await client.query('SELECT 1 FROM locations WHERE organization_id=$1 AND id=$2',
        [actor.organizationId, locationId])).rowCount) throw new NotFoundException('محل در دسترس نیست.');
      const open = (await client.query<RequestRow>(requestRows +
        ' WHERE p.organization_id=$1 AND p.location_id=$2 AND p.revoked_at IS NULL FOR UPDATE OF p',
      [actor.organizationId, locationId])).rows[0];
      if (open && (!open.expired || open.activated_at)) throw new ConflictException('ابتدا دعوت یا اتصال فعلی این محل را لغو کنید.');
      if (open) await client.query('SELECT app.close_platform_pairing($1,$2)', [open.id, actor.userId]);
      if ((await client.query('SELECT 1 FROM platform_incident_pairs WHERE organization_id=$1 AND location_id=$2 AND active',
        [actor.organizationId, locationId])).rowCount) throw new ConflictException('این محل یک اتصال فعال دارد.');
      const id = randomUUID();
      const code = 'jp1.' + id + '.' + randomBytes(32).toString('base64url');
      const expiry = (await client.query<{expires_at: Date}>(`INSERT INTO platform_pairing_requests
        (id,organization_id,location_id,created_by,jupiter_instance,assist_instance,assist_client_fingerprint,
         tenant_id,invite_hash,expires_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,clock_timestamp()+interval '20 minutes')
        RETURNING expires_at`, [id, actor.organizationId, locationId, actor.userId,
        setup.jupiter, setup.assist, setup.pin, tenantId, sha256(Buffer.from(code))])).rows[0].expires_at;
      return { code, expiresAt: expiry };
    });
  }

  approve(actor: TicketActor, id: string, binding: unknown) {
    if (!uuid.test(id) || typeof binding !== 'string' || !fingerprint.test(binding)) {
      throw new BadRequestException('نسخهٔ نگاشت معتبر نیست. صفحه را تازه کنید.');
    }
    return this.db.withOrganization(actor.organizationId, async client => {
      await checkAdmin(client, actor);
      const updated = await client.query(`UPDATE platform_pairing_requests
        SET local_approver=$3,local_approved_at=clock_timestamp()
        WHERE id=$1 AND organization_id=$2 AND binding=$4 AND consumed_at IS NOT NULL
          AND local_approver IS NULL AND expires_at>clock_timestamp() AND revoked_at IS NULL`,
      [id, actor.organizationId, actor.userId, binding]);
      if (!updated.rowCount) throw new ConflictException('این درخواست تغییر کرده یا مهلت آن پایان یافته است.');
      return { approved: true };
    });
  }

  revoke(actor: TicketActor, id: string) {
    if (!uuid.test(id)) throw new NotFoundException();
    return this.db.withOrganization(actor.organizationId, async client => {
      await checkAdmin(client, actor);
      const row = (await client.query<{closed:boolean}>('SELECT app.close_platform_pairing($1,$2) AS closed',
        [id, actor.userId])).rows[0];
      if (!row.closed) throw new NotFoundException('درخواست در دسترس نیست.');
      return { revoked: true };
    });
  }

  async exchange(id: string, peer: string, operation: string, body: Record<string, unknown>) {
    const setup = config();
    requireWire(setup && setup.pin === peer && body.version === version, 404, 'unavailable');
    const tenantId = field(body, 'tenantId', uuid);
    requireWire(body.assist === setup.assist, 404, 'unavailable');
    return this.db.transaction(async client => {
      const row = (await client.query<RequestRow>(requestRows + ` WHERE p.id=$1 AND p.tenant_id=$2
        AND p.assist_instance=$3 AND p.assist_client_fingerprint=$4 AND p.jupiter_instance=$5 FOR UPDATE OF p`,
      [id, tenantId, setup.assist, peer, setup.jupiter])).rows[0];
      requireWire(row, 404, 'unavailable');
      if (operation === 'inspect' || operation === 'claim') {
        const code = field(body, 'code', invitationPattern);
        const digest = Buffer.from(sha256(Buffer.from(code)), 'hex');
        requireWire(timingSafeEqual(digest, Buffer.from(row.invite_hash, 'hex')), 404, 'unavailable');
        requireWire(!row.revoked_at && !row.expired, 410, 'expired');
        requireWire(!row.consumed_at, 409, 'consumed');
        if (operation === 'inspect') return view(row);
        const site = field(body, 'siteId', uuid);
        const resource = field(body, 'resourceId', uuid);
        const approver = field(body, 'approver', uuid);
        const tenantLabel = label(body, 'tenant');
        const siteLabel = label(body, 'site');
        const resourceLabel = label(body, 'service');
        await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
          [JSON.stringify(['platform-pairing-peer', setup.assist, tenantId, site])]);
        const existing = (await client.query<{id:string; mapping_rev:string; reusable:boolean}>(`
          SELECT x.id,x.mapping_rev,(NOT x.active AND x.organization_id=$4 AND x.location_id=$5
            AND x.service_ref=$6 AND x.client_fingerprint=$7
            AND EXISTS (SELECT 1 FROM platform_pairing_requests old
              WHERE old.pair_id=x.id AND old.activated_at IS NOT NULL AND old.revoked_at IS NOT NULL)) AS reusable
          FROM platform_incident_pairs x
          WHERE x.source_installation=$1 AND x.customer_ref=$2 AND x.site_ref=$3
          ORDER BY x.mapping_rev DESC LIMIT 1`,
        [setup.assist, tenantId, site, row.organization_id, row.location_id, resource, peer])).rows[0];
        requireWire(!existing || existing.reusable, 409, 'conflict');
        const pairId = existing?.id ?? randomUUID();
        const revision = existing ? Number(existing.mapping_rev) + 1 : 1;
        requireWire(Number.isSafeInteger(revision) && revision > 0);
        const binding = sha256(Buffer.from(JSON.stringify([id, pairId, revision, version, setup.jupiter,
          setup.assist, row.organization_id, row.location_id, tenantId, site, resource])));
        const changed = await client.query(`UPDATE platform_pairing_requests SET consumed_at=clock_timestamp(),
          site_id=$2,resource_id=$3,peer_approver=$4,pair_id=$5,mapping_rev=$6,binding=$7,
          tenant_label=$8,site_label=$9,resource_label=$10
          WHERE id=$1 AND consumed_at IS NULL AND expires_at>clock_timestamp() AND revoked_at IS NULL`,
        [id,site,resource,approver,pairId,revision,binding,tenantLabel,siteLabel,resourceLabel]);
        requireWire(changed.rowCount, 410, 'expired');
      } else if (operation === 'recover') {
        requireWire(row.consumed_at && row.site_id === field(body, 'siteId', uuid)
          && row.resource_id === field(body, 'resourceId', uuid)
          && row.peer_approver === field(body, 'approver', uuid), 404, 'unavailable');
      } else {
        requireWire(row.binding && field(body, 'binding', fingerprint) === row.binding, 404, 'unavailable');
        if (operation === 'sync' && !row.revoked_at && row.local_approver) {
          await client.query('SET LOCAL ROLE jupiter_app');
          await client.query("SELECT set_config('app.organization_id',$1,true)", [row.organization_id]);
          const result = await client.query<{activated:boolean}>('SELECT app.activate_platform_pairing($1) AS activated', [id]);
          requireWire(result.rows[0].activated, row.expired ? 410 : 409, row.expired ? 'expired' : 'conflict');
        } else if (operation === 'revoke') {
          const actor = field(body, 'approver', uuid);
          await client.query('SET LOCAL ROLE jupiter_app');
          await client.query("SELECT set_config('app.organization_id',$1,true)", [row.organization_id]);
          await client.query('SELECT app.close_platform_pairing($1,$2)', [id, actor]);
        }
      }
      const updated = (await client.query<RequestRow>(requestRows + ' WHERE p.id=$1', [id])).rows[0];
      return view(updated);
    }).catch(error => {
      if (error?.code === '23505') requireWire(false, 409, 'conflict');
      throw error;
    });
  }
}
