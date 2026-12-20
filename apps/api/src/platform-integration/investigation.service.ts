import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException, ConflictException, HttpException, HttpStatus } from '@nestjs/common';
import type { PoolClient } from 'pg';
import type { DeliveryReason } from './operator-observation.js';
import { DatabaseService } from '../database/database.service.js';
import type { TicketActor } from '../tickets/ticket-actor.service.js';
import { IncidentInbox, type Pair } from './incident-inbox.service.js';
import { isoUtc, messageTime, requireWire, sha256, uuid, version, type Evidence, type InvestigationResult } from './incident-contract.js';

const enabled = () => process.env.PLATFORM_INTEGRATION_ENABLED==='true';
const openStates = ['queued','accepted','investigating'];
const pairReviewLimit = 128;
type Status = 'queued'|'accepted'|'investigating'|'completed'|'insufficient'|'failed'|'expired'|'revoked';
type Review = {
  id:string; organization_id:string; ticket_id:string; pair_id:string; mapping_rev:string;
  location_id:string; actor_id:string; event_id:string; grant_id:string; correlation_id:string;
  request_wire:Buffer; request_digest:string; expires_at:Date; created_at:Date; status:Status;
  attempts:number; lease:string|null; peer_receipt_id:string|null; applied_seq:string; source_version:string;
  evidence:Evidence[]; reason:string|null;
};
type Receipt = {
  event_id:string; digest:string; receipt_id:string; disposition:'applied'|'ignored'|'pending';
  applied_seq:string; received_at:Date; investigation_id:string;
};
type Option = Pair & { site_label:string; service_label:string|null };
const proof = (r:Receipt) => ({
  event_id:r.event_id, digest:r.digest, receipt_id:r.receipt_id, disposition:r.disposition,
  applied_seq:Number(r.applied_seq), received_at:isoUtc(r.received_at),
});
const unavailable = () => new NotFoundException('بررسی فنی در دسترس نیست.');

@Injectable()
export class InvestigationService {
  constructor(private readonly db:DatabaseService, private readonly inbox:IncidentInbox) {}

  private async audit(c:PoolClient,row:{org:string;id:string;actor?:string},action:string,metadata:object) {
    await c.query(`INSERT INTO audit_logs(organization_id,actor_user_id,action,target_type,target_id,metadata)
      VALUES($1,$2,$3,'platform_evidence_review',$4,$5)`,
    [row.org,row.actor??null,action,row.id,JSON.stringify(metadata)]);
  }

  private async allowed(c:PoolClient, org:string, ticket:string, user:string, location?:string) {
    // Match the existing ticket authority. This is recomputed for the initiating user even
    // when the call comes from a worker, with no user credentials forwarded to the peer.
    const result=await c.query(`
      SELECT 1 FROM tickets t
      JOIN organizations o ON o.id=t.organization_id AND o.status='active'
      JOIN memberships m ON m.organization_id=t.organization_id AND m.user_id=$3 AND m.status='active'
      JOIN users u ON u.id=m.user_id AND u.is_active
      JOIN membership_roles mr ON mr.membership_id=m.id
      JOIN roles r ON r.id=mr.role_id
      WHERE t.organization_id=$1 AND t.id=$2 AND t.status<>'DRAFT'
      AND ($4::uuid IS NULL OR t.location_id IS NULL OR t.location_id=$4)
      AND (r.code IN ('ORG_ADMIN','SUPERVISOR') OR (r.code='EXPERT' AND EXISTS (
        SELECT 1 FROM ticket_assignments a WHERE a.organization_id=t.organization_id AND
        a.ticket_id=t.id AND a.assigned_to_user_id=m.user_id AND a.ended_at IS NULL
      ))) LIMIT 1`,[org,ticket,user,location??null]);
    return result.rowCount===1;
  }

  private async options(c:PoolClient, org:string,ticket:string) {
    return (await c.query<Option>(`SELECT p.*, l.name AS site_label FROM platform_incident_pairs p
      JOIN locations l ON (l.organization_id,l.id)=(p.organization_id,p.location_id)
      JOIN tickets t ON t.organization_id=p.organization_id AND t.id=$2
      WHERE p.organization_id=$1 AND (t.location_id IS NULL OR t.location_id=p.location_id)
      AND p.active AND p.local_approved AND p.peer_approved ORDER BY l.name,p.service_ref LIMIT 32`,
    [org,ticket])).rows;
  }

  async list(actor:TicketActor, ticket:string) {
    if(!enabled() || !uuid.test(ticket)) throw unavailable();
    return this.db.withOrganization(actor.organizationId,async c=>{
      if(!await this.allowed(c,actor.organizationId,ticket,actor.userId)) throw unavailable();
      const options=await this.options(c,actor.organizationId,ticket);
      const rows=(await c.query<Review>(`SELECT * FROM platform_investigations
        WHERE organization_id=$1 AND ticket_id=$2 ORDER BY created_at DESC LIMIT 10`,
      [actor.organizationId,ticket])).rows;
      return {
        options:options.map(p=>({pairId:p.id,site:p.site_label,service:p.service_label??'سرویس تحت پایش'})),
        reviews:await Promise.all(rows.map(async row=>{
          const pair=options.find(p=>p.id===row.pair_id && p.location_id===row.location_id && p.mapping_rev===row.mapping_rev);
          const request=JSON.parse(row.request_wire.toString());
          const allowed=!!pair && request.customer_ref===pair.customer_ref && request.site_ref===pair.site_ref &&
            request.service_ref===pair.service_ref && await this.allowed(c,row.organization_id,row.ticket_id,row.actor_id,row.location_id);
          const live=Date.now()<+row.expires_at;
          const evidence=allowed && live && row.status==='completed'
            ? row.evidence.filter(p=>Date.parse(p.fresh_until)>Date.now()) : [];
          const status=!allowed || row.status==='revoked' ? 'revoked' : !live && openStates.includes(row.status)
            ? 'expired' : row.status==='completed' && !evidence.length ? 'insufficient' : row.status;
          return {id:row.id,status,site:pair?.site_label,service:pair?.service_label??'سرویس تحت پایش',
            createdAt:row.created_at,expiresAt:allowed ? row.expires_at : undefined,delivered:allowed && !!row.peer_receipt_id,
            receipt:allowed ? row.peer_receipt_id : null,evidence,
            lastObservedAt:allowed && row.status==='completed' ? row.evidence.map(p=>p.observed_at).sort().at(-1) : undefined,
            canRevoke:row.actor_id===actor.userId && allowed && live && status!=='revoked'};
        })),
      };
    });
  }

  async create(actor:TicketActor,ticket:string,pairId:string,key:string) {
    if(!enabled() || ![ticket,pairId,key].every(x=>typeof x==='string' && uuid.test(x))) throw unavailable();
    return this.db.withOrganization(actor.organizationId,async c=>{
      // Serialize within the actual ticket even if the request uses a second client key.
      await c.query('SELECT id FROM tickets WHERE organization_id=$1 AND id=$2 FOR UPDATE',[actor.organizationId,ticket]);
      if(!await this.allowed(c,actor.organizationId,ticket,actor.userId)) throw unavailable();
      if(!(await this.options(c,actor.organizationId,ticket)).some(row=>row.id===pairId)) throw unavailable();
      // Ticket locks handle retries; the pair lock serializes admission across different tickets.
      await c.query("SELECT pg_advisory_xact_lock(hashtextextended('platform-review:' || $1,0))",[pairId]);
      if(!await this.allowed(c,actor.organizationId,ticket,actor.userId)) throw unavailable();
      const pair=(await this.options(c,actor.organizationId,ticket)).find(row=>row.id===pairId);
      if(!pair) throw unavailable();
      const existing=(await c.query<{id:string;pair_id:string}>(`SELECT id,pair_id FROM platform_investigations
        WHERE organization_id=$1 AND ticket_id=$2 AND actor_id=$3 AND request_key=$4`,
      [actor.organizationId,ticket,actor.userId,key])).rows[0];
      if(existing){
        if(existing.pair_id!==pairId) throw new ConflictException('این درخواست قبلاً برای سرویس دیگری ثبت شده است.');
        return {id:existing.id};
      }
      const pending=(await c.query<{id:string}>(`SELECT id FROM platform_investigations WHERE organization_id=$1
        AND ticket_id=$2 AND pair_id=$3 AND actor_id=$4 AND expires_at>now() AND status=ANY($5)
        AND mapping_rev=$6 AND location_id=$7`,
      [actor.organizationId,ticket,pairId,actor.userId,openStates,pair.mapping_rev,pair.location_id])).rows[0];
      if(pending) return {id:pending.id};
      const full=await c.query(`SELECT 1 FROM platform_investigations
        WHERE organization_id=$1 AND pair_id=$2 AND mapping_rev=$3 AND expires_at>now() AND status=ANY($4)
        OFFSET $5 LIMIT 1`,[actor.organizationId,pairId,pair.mapping_rev,openStates,pairReviewLimit-1]);
      if(full.rowCount) throw new HttpException('صف بررسی این سرویس پر است. کمی بعد دوباره تلاش کنید.',HttpStatus.TOO_MANY_REQUESTS);
      const id=randomUUID(), event=randomUUID(), grant=randomUUID(), correlation=randomUUID();
      const instance=process.env.PLATFORM_INTEGRATION_INSTANCE;
      if(!instance) throw unavailable();
      const stamp=new Date(), expires=new Date(+stamp+15*60_000);
      const wire=Buffer.from(JSON.stringify({
        contract_version:version,event_type:'investigation.request',origin:'jupiter',source_instance_id:instance,
        pair_id:pair.id,mapping_rev:Number(pair.mapping_rev),customer_ref:pair.customer_ref,site_ref:pair.site_ref,
        service_ref:pair.service_ref,aggregate_id:id,source_version:1,delivery_seq:1,
        event_id:event,correlation_id:correlation,causation_id:null,idempotency_key:randomUUID(),
        occurred_at:isoUtc(stamp),expires_at:isoUtc(expires),
        payload:{kind:'existing_evidence_review',ticket_ref:ticket,actor_ref:actor.userId,grant_ref:grant},
      }));
      await c.query(`INSERT INTO platform_investigations(organization_id,ticket_id,pair_id,mapping_rev,location_id,actor_id,
        id,request_key,event_id,grant_id,correlation_id,request_wire,request_digest,expires_at)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [actor.organizationId,ticket,pair.id,pair.mapping_rev,pair.location_id,actor.userId,
        id,key,event,grant,correlation,wire,sha256(wire),isoUtc(expires)]);
      await this.audit(c,{org:actor.organizationId,id,actor:actor.userId},
        'platform.review.requested',{ticket,pair:pair.id,revision:Number(pair.mapping_rev)});
      return {id};
    });
  }

  async revoke(actor:TicketActor,ticket:string,id:string) {
    if(!enabled() || ![ticket,id].every(x=>uuid.test(x))) throw unavailable();
    return this.db.withOrganization(actor.organizationId,async c=>{
      if(!await this.allowed(c,actor.organizationId,ticket,actor.userId)) throw unavailable();
      const updated=await c.query(`UPDATE platform_investigations SET status='revoked', evidence='[]',
        lease=NULL,lease_until=NULL WHERE id=$1 AND ticket_id=$2 AND organization_id=$3 AND actor_id=$4
        AND status<>'revoked'`,[id,ticket,actor.organizationId,actor.userId]);
      if(!updated.rowCount) throw unavailable();
      await this.audit(c,{org:actor.organizationId,id,actor:actor.userId},'platform.review.revoked',{ticket});
      return {id};
    });
  }

  private async checkGrant(c:PoolClient,row:Review|undefined,pair:Pair) {
    requireWire(row && row.pair_id===pair.id && row.mapping_rev===pair.mapping_rev
      && row.location_id===pair.location_id && row.status!=='revoked',404,'unavailable');
    const req=JSON.parse(row.request_wire.toString());
    requireWire(req.customer_ref===pair.customer_ref && req.site_ref===pair.site_ref
      && req.service_ref===pair.service_ref,404,'unavailable');
    requireWire(Date.now()<+row.expires_at,410,'expired');
    requireWire(await this.allowed(c,row.organization_id,row.ticket_id,row.actor_id,row.location_id),404,'unavailable');
    return row;
  }

  async grant(pair:Pair,id:string) {
    return this.inbox.scoped(pair,async c=>{
      const row=(await c.query<Review>('SELECT * FROM platform_investigations WHERE organization_id=$1 AND grant_id=$2 FOR SHARE',
        [pair.organization_id,id])).rows[0];
      const verified=await this.checkGrant(c,row,pair);
      return {grant_ref:id,request_digest:verified.request_digest,expires_at:isoUtc(verified.expires_at)};
    });
  }

  async read(pair:Pair,eventId:string) {
    return this.inbox.scoped(pair,async c=>{
      const receipt=(await c.query<Receipt>('SELECT * FROM platform_investigation_receipts WHERE organization_id=$1 AND event_id=$2',
        [pair.organization_id,eventId])).rows[0];
      if(!receipt) return undefined;
      const row=(await c.query<Review>('SELECT * FROM platform_investigations WHERE organization_id=$1 AND id=$2 FOR SHARE',
        [pair.organization_id,receipt.investigation_id])).rows[0];
      await this.checkGrant(c,row,pair);
      return proof(receipt);
    });
  }

  async accept(pair:Pair,incoming:InvestigationResult,digest:string,projection?:{body:InvestigationResult;digest:string}) {
    return this.inbox.scoped(pair,async c=>{
      const row=await this.checkGrant(c,(await c.query<Review>(`SELECT * FROM platform_investigations
        WHERE organization_id=$1 AND id=$2 FOR UPDATE`,[pair.organization_id,incoming.aggregate_id])).rows[0],pair);
      const check=(body:InvestigationResult)=>{
        requireWire(body.pair_id===pair.id && body.mapping_rev===Number(pair.mapping_rev) &&
          body.source_instance_id===pair.source_installation && body.customer_ref===pair.customer_ref &&
          body.site_ref===pair.site_ref && body.service_ref===pair.service_ref &&
          body.aggregate_id===row.id && body.causation_id===row.event_id && body.correlation_id===row.correlation_id &&
          Date.parse(body.expires_at)<=+row.expires_at && Date.parse(body.occurred_at)>=Date.parse(JSON.parse(row.request_wire.toString()).occurred_at),404,'unavailable');
        messageTime(body);
      };
      check(incoming);
      if(projection){
        check(projection.body);
        requireWire(projection.body.delivery_seq>=incoming.delivery_seq && projection.body.source_version>=incoming.source_version &&
          (projection.body.delivery_seq!==incoming.delivery_seq || projection.digest===digest),409,'conflict');
      }
      const found=(await c.query<Receipt>(`SELECT * FROM platform_investigation_receipts WHERE organization_id=$1
        AND (event_id=$2 OR effect_key=$3 OR (investigation_id=$4 AND delivery_seq=$5))`,
      [pair.organization_id,incoming.event_id,incoming.idempotency_key,row.id,incoming.delivery_seq])).rows;
      const old=found[0];
      requireWire(found.length<=1 && (!old || old.event_id===incoming.event_id && old.digest===digest),409,'conflict');
      if(old && old.disposition!=='pending') return proof(old);
      let applied=Number(row.applied_seq);
      let disposition:Receipt['disposition']='ignored';
      const terminal=!openStates.includes(row.status);
      const gap=incoming.delivery_seq>applied+1;
      const body=gap ? projection?.body : incoming;
      const expiredEvidence=(e:Evidence)=>Date.parse(e.fresh_until)<=Date.now();
      if(!terminal && gap && !body) disposition='pending';
      if(!terminal && body && body.delivery_seq>applied && body.source_version>Number(row.source_version)){
        const evidence=body.payload.evidence.filter(e=>!expiredEvidence(e));
        const expired=body.payload.status==='completed' && !evidence.length;
        await this.audit(c,{org:row.organization_id,id:row.id},'platform.review.result',{
          pair:pair.id,sequence:body.delivery_seq,outcome:expired?'insufficient':body.payload.status,
        });
        applied=body.delivery_seq;
        disposition='applied';
        await c.query(`UPDATE platform_investigations SET status=$2,reason=$3,evidence=$4,
          applied_seq=$5,source_version=$6 WHERE id=$1`,
        [row.id,expired?'insufficient':body.payload.status,expired?'stale':body.payload.reason,
          JSON.stringify(evidence),applied,body.source_version]);
        await c.query(`UPDATE platform_investigation_receipts SET disposition='ignored',applied_seq=$2
          WHERE investigation_id=$1 AND disposition='pending' AND delivery_seq<=$2 AND event_id<>$3`,
        [row.id,applied,incoming.event_id]);
      }
      const receipt=old ? (await c.query<Receipt>(`UPDATE platform_investigation_receipts
        SET disposition=$3,applied_seq=$4 WHERE organization_id=$1 AND event_id=$2 RETURNING *`,
      [pair.organization_id,incoming.event_id,disposition,applied])).rows[0]
        : (await c.query<Receipt>(`INSERT INTO platform_investigation_receipts
        (organization_id,investigation_id,event_id,effect_key,delivery_seq,digest,disposition,applied_seq)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [pair.organization_id,row.id,incoming.event_id,incoming.idempotency_key,incoming.delivery_seq,digest,disposition,applied])).rows[0];
      return proof(receipt);
    });
  }

  async claim() {
    return (await this.db.query<Review>(`UPDATE platform_investigations SET attempts=attempts+1,
      lease=gen_random_uuid(),lease_until=now()+interval '30 seconds'
      WHERE id=(SELECT id FROM platform_investigations WHERE attempts<10 AND (status='queued' OR
       (peer_receipt_id IS NULL AND expires_at>now() AND status IN ('investigating','completed','insufficient')))
       AND next_attempt_at<=now() AND (lease_until IS NULL OR lease_until<=now())
       ORDER BY next_attempt_at,id LIMIT 1 FOR UPDATE SKIP LOCKED) RETURNING *`)).rows[0];
  }

  async forDelivery(row:Review) {
    const peer=(await this.db.query<{client_fingerprint:string}>('SELECT client_fingerprint FROM platform_incident_pairs WHERE id=$1',
      [row.pair_id])).rows[0];
    requireWire(peer,404,'unavailable');
    const pair=await this.inbox.pair(row.pair_id,peer.client_fingerprint);
    await this.grant(pair,row.grant_id);
    return pair;
  }

  async finish(row:Review,status:'accepted'|'failed'|'revoked'|'expired'|'queued',receipt?:string,reason:DeliveryReason|null=null) {
    // The result may arrive before the acceptance receipt. A late ACK must not replace it.
    await this.db.query(`UPDATE platform_investigations
     SET status=CASE WHEN status='queued' THEN $3 ELSE status END, peer_receipt_id=COALESCE(peer_receipt_id,$4),
      delivery_reason=CASE WHEN status='queued' THEN $6 ELSE delivery_reason END,
      lease=NULL,lease_until=NULL,next_attempt_at=now()+($5::int * interval '1 second')
     WHERE id=$1 AND lease=$2`,
    [row.id,row.lease,status,receipt??null,Math.min(30,2**row.attempts)+Math.floor(Math.random()*3),reason]);
  }
}
