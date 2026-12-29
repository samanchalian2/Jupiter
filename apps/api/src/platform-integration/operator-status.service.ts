import { Injectable, NotFoundException } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '../database/database.service.js';
import type { TicketActor } from '../tickets/ticket-actor.service.js';
import { IncidentInbox, type Pair } from './incident-inbox.service.js';
import { Rejected, sha256, uuid, version } from './incident-contract.js';
import { mappingDigest, observePeer, type DeliveryGroup, type Observation } from './operator-observation.js';

const freshForMs = 25_000;
const operatorRoles = ['ORG_ADMIN','SUPERVISOR'];
const unavailable = () => new NotFoundException('وضعیت اتصال در دسترس نیست.');
const enabled = () => process.env.PLATFORM_INTEGRATION_ENABLED==='true';

type LocalPair = Pair & { site_label:string; service_label:string|null; active:boolean; local_approved:boolean; peer_approved:boolean };
type Recorded = { checked_at:Date|null; last_contact_at:Date|null; observation:Observation|null };

const pairSelect = `SELECT p.*, l.name AS site_label FROM platform_incident_pairs p
  JOIN locations l ON (l.organization_id,l.id)=(p.organization_id,p.location_id)
  WHERE p.organization_id=$1`;

const localDelivery = `
  WITH message AS (
    SELECT id, attempts, peer_receipt_id AS receipt, correlation_id AS correlation, delivery_reason, status='revoked' AS revoked,
      CASE WHEN status='revoked' THEN 'review'
           WHEN peer_receipt_id IS NOT NULL THEN 'delivered'
           WHEN status='expired' THEN 'expired'
           WHEN status='failed' AND COALESCE(delivery_reason,'')<>'retry_limit' THEN 'failed'
           WHEN status='failed' THEN 'review'
           WHEN expires_at<=now() THEN 'expired'
           WHEN attempts>=10 THEN 'review'
           WHEN attempts>0 THEN 'retry' ELSE 'waiting' END AS status,
      CASE WHEN status='revoked' THEN delivery_changed_at
           WHEN peer_receipt_id IS NOT NULL THEN delivered_at
           WHEN status<>'failed' AND expires_at<=now() THEN GREATEST(expires_at,delivery_changed_at)
           ELSE COALESCE(delivery_changed_at,CASE WHEN attempts=0 AND status='queued' THEN created_at END)
           END AS changed
    FROM platform_investigations
    WHERE organization_id=$1 AND pair_id=$2 AND mapping_rev=$3
  ), ranked AS (
    SELECT *, count(*) OVER (PARTITION BY status) AS total,
      row_number() OVER (PARTITION BY status ORDER BY changed DESC NULLS LAST,id) AS position
    FROM message
  )
  SELECT 'request' AS kind, status, total::integer AS count, changed AS "changedAt", attempts,
    CASE WHEN status='expired' THEN 'expired' WHEN revoked THEN 'denied' ELSE delivery_reason END AS reason,
    CASE WHEN NOT revoked THEN receipt END AS receipt,
    CASE WHEN NOT revoked THEN correlation END AS correlation
  FROM ranked WHERE position=1`;

async function employee(c:PoolClient,actor:TicketActor) {
  const role=await c.query(`SELECT 1 FROM memberships m
    JOIN organizations o ON o.id=m.organization_id AND o.status IN ('active','setup')
    JOIN users u ON u.id=m.user_id AND u.is_active
    JOIN membership_roles mr ON mr.membership_id=m.id
    JOIN roles r ON r.id=mr.role_id
    WHERE m.organization_id=$1 AND m.user_id=$2 AND m.status='active' AND r.code=ANY($3) LIMIT 1`,
    [actor.organizationId,actor.userId,operatorRoles]);
  if(role.rowCount!==1) throw unavailable();
}

function binding(pair:Pair) {
  return sha256(Buffer.from(JSON.stringify([mappingDigest(pair),pair.client_fingerprint,pair.actor_id,
    pair.location_id,pair.source_installation,process.env.PLATFORM_INTEGRATION_INSTANCE,
    process.env.PLATFORM_INTEGRATION_PEER_ORIGIN,process.env.PLATFORM_INTEGRATION_PEER_SERVER_FINGERPRINT])));
}

@Injectable()
export class OperatorStatusService {
  constructor(private readonly db:DatabaseService,private readonly inbox:IncidentInbox) {}

  async read(actor:TicketActor,selected?:string) {
    if(!actor.roles.some(role=>operatorRoles.includes(role)) || (selected!==undefined && !uuid.test(selected))) throw unavailable();
    const org=actor.organizationId;
    const start=await this.db.withOrganization(org,async c=>{
      await employee(c,actor);
      const pairs=(await c.query<LocalPair>(pairSelect+' ORDER BY p.active DESC,l.name,p.id',[org])).rows;
      const pair=selected ? pairs.find(item=>item.id===selected) : pairs[0];
      if(selected && !pair) throw unavailable();
      return {pairs:pairs.map(p=>({id:p.id,site:p.site_label,service:p.service_label??'سرویس تحت پایش'})),pair};
    });
    const base={approved:!!(start.pair?.active && start.pair.local_approved && start.pair.peer_approved),enabled:enabled(),pairs:start.pairs,pairId:start.pair?.id,contract:version};
    if(!base.enabled) return {...base,state:'disabled'};
    if(!start.pair) return {...base,state:'unconfigured'};
    const pair=start.pair;
    if(!pair.active || !pair.local_approved || !pair.peer_approved) return {...base,state:'authorization',mapping:false};
    const bound=binding(pair);
    try {
      await this.inbox.pair(pair.id,pair.client_fingerprint);
    } catch(error) {
      if(error instanceof Rejected) return {...base,state:'authorization',mapping:false};
      throw error;
    }

    // Only the granted request performs mTLS. Browser reloads and API replicas share this cooldown.
    const claimed=await this.db.withOrganization(org,async c=>{
      await employee(c,actor);
      const current=(await c.query<LocalPair>(pairSelect+' AND p.id=$2',[org,pair.id])).rows[0];
      if(!current?.active || !current.local_approved || !current.peer_approved || binding(current)!==bound) throw unavailable();
      return (await c.query<{lease:string}>(`INSERT INTO platform_operator_observations
        (organization_id,pair_id,binding,check_started_at) VALUES($1,$2,$3,clock_timestamp())
        ON CONFLICT(organization_id,pair_id) DO UPDATE SET binding=EXCLUDED.binding,
          check_started_at=EXCLUDED.check_started_at,
          observation=CASE WHEN platform_operator_observations.binding=$3 THEN platform_operator_observations.observation END,
          checked_at=CASE WHEN platform_operator_observations.binding=$3 THEN platform_operator_observations.checked_at END,
          last_contact_at=CASE WHEN platform_operator_observations.binding=$3 THEN platform_operator_observations.last_contact_at END
        WHERE platform_operator_observations.binding<>$3 OR
          platform_operator_observations.check_started_at<=clock_timestamp()-interval '10 seconds'
        RETURNING check_started_at::text AS lease`,[org,pair.id,bound])).rows[0];
    });
    if(claimed){
      const observation=await observePeer(pair);
      await this.db.withOrganization(org,c=>c.query(`UPDATE platform_operator_observations SET
        checked_at=clock_timestamp(), observation=$5::jsonb,
        last_contact_at=CASE WHEN $5::jsonb->>'state'='healthy' THEN clock_timestamp() ELSE last_contact_at END
        WHERE organization_id=$1 AND pair_id=$2 AND binding=$3 AND check_started_at=$4::timestamptz`,
      [org,pair.id,bound,claimed.lease,JSON.stringify(observation)]));
    }
    return this.db.withOrganization(org,async c=>{
      await employee(c,actor);
      const current=(await c.query<LocalPair>(pairSelect+' AND p.id=$2',[org,pair.id])).rows[0];
      if(!enabled()) return {...base,enabled:false,state:'disabled'};
      if(!current?.active || !current.local_approved || !current.peer_approved || binding(current)!==bound) {
        return {...base,state:'authorization',mapping:false};
      }
      const observation=(await c.query<Recorded>(`SELECT checked_at,last_contact_at,observation
        FROM platform_operator_observations WHERE organization_id=$1 AND pair_id=$2 AND binding=$3`,[org,pair.id,bound])).rows[0];
      const checkedAt=observation?.checked_at;
      const freshUntil=checkedAt ? new Date(+checkedAt+freshForMs) : null;
      const currentCheck=freshUntil && +freshUntil>Date.now() ? observation.observation : null;
      const args=[org,pair.id,pair.mapping_rev];
      const received=(await c.query<{last:Date|null}>(`SELECT max(delivered) AS last FROM (
        SELECT COALESCE(delivery_changed_at,received_at) AS delivered FROM platform_incident_receipts
          WHERE organization_id=$1 AND pair_id=$2 AND mapping_rev=$3 AND disposition IN ('applied','ignored')
        UNION ALL
        SELECT COALESCE(r.delivery_changed_at,r.received_at) FROM platform_investigation_receipts r
          JOIN platform_investigations i ON (i.organization_id,i.id)=(r.organization_id,r.investigation_id)
          WHERE i.organization_id=$1 AND i.pair_id=$2 AND i.mapping_rev=$3
            AND i.status<>'revoked' AND r.disposition IN ('applied','ignored')
        UNION ALL
        SELECT delivered_at FROM platform_investigations
          WHERE organization_id=$1 AND pair_id=$2 AND mapping_rev=$3 AND status<>'revoked'
        ) deliveries`,args)).rows[0]?.last;
      const observationTime=(await c.query(
        `SELECT l.technical_evidence->>'observed_at' AS measured, l.technical_evidence->>'fresh_until' AS expires
         FROM platform_incident_receipts r JOIN platform_incident_links l
         ON (l.organization_id,l.aggregate_id,l.ticket_id,l.source_installation,l.customer_ref)
          =(r.organization_id,r.aggregate_id,r.local_ref,r.source_installation,r.customer_ref)
         WHERE r.organization_id=$1 AND r.pair_id=$2 AND r.mapping_rev=$3
           AND r.disposition='applied' AND l.applied_seq=r.applied_seq
         ORDER BY r.received_at DESC LIMIT 1`,args)).rows[0];
      const local=(await c.query<DeliveryGroup>(localDelivery,args)).rows;
      return {...base,observationTime,state:currentCheck?.state??(checkedAt?'stale':'unknown'),
        checkedAt,freshUntil,serverTime:Date.now(),lastContactAt:observation?.last_contact_at,lastDeliveryAt:received,
        compatible:currentCheck?.compatible??null,mapping:currentCheck?.mapping??null,
        peerVersion:currentCheck?.peerVersion,remote:currentCheck?.rows??null,local};
    });
  }
}
