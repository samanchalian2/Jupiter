import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '../database/database.service.js';
import { TicketService } from '../tickets/ticket.service.js';
import { isoUtc, messageTime, requireWire, sha256, type Incident } from './incident-contract.js';

export type Pair = {
  id:string; organization_id:string; location_id:string; actor_id:string; source_installation:string;
  customer_ref:string; site_ref:string; service_ref:string; client_fingerprint:string; mapping_rev:string;
};
type Receipt = {
  event_id:string; receipt_id:string; digest:string; disposition:'applied'|'ignored'|'pending';
  applied_seq:string; received_at:Date; local_ref:string|null; pair_id:string; mapping_rev:string;
};
type Link = { ticket_id:string|null; applied_seq:string; source_version:string; location_id:string; service_ref:string };
type Delivery = { body:Incident; digest:string };

function wire(receipt:Receipt) {
  return {
    event_id:receipt.event_id, receipt_id:receipt.receipt_id, digest:receipt.digest,
    disposition:receipt.disposition, applied_seq:Number(receipt.applied_seq),
    received_at:isoUtc(receipt.received_at), ...(receipt.local_ref ? {local_ref:receipt.local_ref} : {}),
  };
}

function binding(pair:Pair, b:Incident) {
  requireWire(pair.id===b.pair_id && Number(pair.mapping_rev)===b.mapping_rev
    && pair.source_installation===b.source_instance_id && pair.customer_ref===b.customer_ref
    && pair.site_ref===b.site_ref && pair.service_ref===b.service_ref,404,'unavailable');
}

const activePair = `SELECT p.* FROM platform_incident_pairs p WHERE p.id=$1 AND p.client_fingerprint=$2
  AND p.local_approved AND p.peer_approved AND p.active AND EXISTS (
    SELECT 1 FROM organizations o JOIN locations l ON o.id=l.organization_id
    JOIN users u ON u.id=p.actor_id
    WHERE o.id=p.organization_id AND o.status='active' AND l.id=p.location_id
      AND NOT u.is_active AND NOT u.is_platform_admin AND u.password_hash IS NULL
      AND NOT EXISTS (SELECT 1 FROM memberships m WHERE m.user_id=u.id)
      AND NOT EXISTS (SELECT 1 FROM authentication_identities i WHERE i.user_id=u.id)
  )`;

@Injectable()
export class IncidentInbox {
  constructor(private readonly db:DatabaseService, private readonly tickets:TicketService) {}

  async pair(id:string, peer:string) {
    const pair=(await this.db.query<Pair>(activePair,[id,peer])).rows[0];
    requireWire(pair,404,'unavailable');
    return pair;
  }

  async attempt(peer:string, attempt:string, forgetAt:Date) {
    await this.db.query(`DELETE FROM platform_incident_attempts WHERE (client_fingerprint,id) IN
      (SELECT client_fingerprint,id FROM platform_incident_attempts WHERE forget_at < now() LIMIT 128)`);
    const used=await this.db.query(`INSERT INTO platform_incident_attempts(client_fingerprint,id,forget_at)
      VALUES($1,$2,$3) ON CONFLICT DO NOTHING`,[peer,attempt,forgetAt]);
    requireWire(used.rowCount,409,'conflict');
  }

  async scoped<T>(pair:Pair, fn:(client:PoolClient)=>Promise<T>) {
    return this.db.transaction(async client=>{
      // Lock the mapping and serialize delivery for one logical customer across API replicas.
      await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
        [JSON.stringify([pair.source_installation,pair.customer_ref])]);
      const current=(await client.query<Pair>(activePair+' FOR SHARE OF p',[pair.id,pair.client_fingerprint])).rows[0];
      requireWire(current && Object.keys(pair).every(k=>Object.is(pair[k as keyof Pair],current[k as keyof Pair])),404,'unavailable');
      await client.query('SET LOCAL ROLE jupiter_app');
      await client.query("SELECT set_config('app.organization_id',$1,true)",[pair.organization_id]);
      return fn(client);
    });
  }

  async read(pair:Pair, eventId:string) {
    return this.scoped(pair,async client=>{
      const receipt=(await client.query<Receipt>(`SELECT * FROM platform_incident_receipts
        WHERE organization_id=$1 AND pair_id=$2 AND mapping_rev=$3 AND event_id=$4`,
      [pair.organization_id,pair.id,pair.mapping_rev,eventId])).rows[0];
      requireWire(receipt,404,'unavailable');
      return wire(receipt);
    });
  }

  async accept(pair:Pair, message:Delivery, snapshot?:{body:Incident; bytes:Buffer}) {
    const {body,digest}=message;
    binding(pair,body);
    messageTime(body);
    if(snapshot){
      binding(pair,snapshot.body);
      messageTime(snapshot.body);
      requireWire(snapshot.body.aggregate_id===body.aggregate_id && snapshot.body.delivery_seq>=body.delivery_seq
        && snapshot.body.source_version>=body.source_version,409,'conflict');
      if(snapshot.body.delivery_seq===body.delivery_seq) requireWire(sha256(snapshot.bytes)===digest,409,'conflict');
    }
    return this.scoped(pair,async client=>{
      messageTime(body);
      if(snapshot) messageTime(snapshot.body);
      const identity=[pair.organization_id,pair.source_installation,pair.customer_ref];
      const stream=[...identity,body.aggregate_id];
      const found=(await client.query<Receipt>(`SELECT * FROM platform_incident_receipts
        WHERE organization_id=$1 AND source_installation=$2 AND customer_ref=$3
          AND (event_id=$4 OR effect_key=$5 OR (aggregate_id=$6 AND delivery_seq=$7))`,
      [...identity,body.event_id,body.idempotency_key,body.aggregate_id,body.delivery_seq])).rows;
      requireWire(found.length<=1,409,'conflict');
      const existing=found[0];
      if(existing){
        requireWire(existing.pair_id===pair.id && existing.mapping_rev===pair.mapping_rev,404,'unavailable');
        requireWire(existing.event_id===body.event_id && existing.digest===digest,409,'conflict');
        if(existing.disposition!=='pending') return wire(existing);
      }
      const link=(await client.query<Link>(`SELECT * FROM platform_incident_links
        WHERE organization_id=$1 AND source_installation=$2 AND customer_ref=$3 AND aggregate_id=$4`,stream)).rows[0];
      requireWire(!link || (link.location_id===pair.location_id && link.service_ref===pair.service_ref),404,'unavailable');
      const applied=Number(link?.applied_seq??0);
      const source=Number(link?.source_version??0);
      const gap=body.delivery_seq>applied+1;
      const view=gap ? snapshot?.body : body;
      const rejectedVersion=view && view.delivery_seq>applied && view.source_version<=source;
      requireWire(!rejectedVersion,409,'conflict');
      let state:Receipt['disposition']=gap&&!view?'pending':'ignored';
      let localRef:string|null=null;
      let next=applied;
      if(view && view.delivery_seq>applied){
        const {payload:p}=view;
        const now=Date.now();
        const fresh=Date.parse(p.evidence.observed_at)<=Date.parse(view.occurred_at)
          && Date.parse(p.evidence.fresh_until)>now;
        const fault=fresh && p.state==='open' && p.category==='fault' && p.severity==='critical'
          && p.confirmed && ['down','degraded'].includes(p.evidence.status);
        const recovery=fresh && p.state==='resolved' && p.evidence.status==='up';
        const technicalState=fault?p.evidence.status:recovery?'up':null;
        let ticketId=link?.ticket_id??null;
        if(!ticketId&&fault){
          const actor={organizationId:pair.organization_id,userId:pair.actor_id,roles:[]};
          const ticket=await this.tickets.createDraftWithClient(client,actor,{
            title:'اختلال تأییدشدهٔ سرویس',
            description:'سامانهٔ پایش یک اختلال تازه را در سرویس متصل به این محل تأیید کرده است.',
            priority:'HIGH',locationId:pair.location_id,
          });
          await this.tickets.submitWithClient(client,actor,ticket);
          ticketId=ticket.id as string;
        }
        next=view.delivery_seq;
        await client.query(`INSERT INTO platform_incident_links
          (organization_id,source_installation,customer_ref,aggregate_id,location_id,service_ref,
          ticket_id,applied_seq,source_version,technical_state,technical_evidence)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
          ON CONFLICT (organization_id,source_installation,customer_ref,aggregate_id) DO UPDATE SET
          ticket_id=excluded.ticket_id, applied_seq=excluded.applied_seq, source_version=excluded.source_version,
          technical_state=excluded.technical_state, technical_evidence=excluded.technical_evidence`,
        [...stream,pair.location_id,pair.service_ref,ticketId,next,view.source_version,technicalState,
          technicalState ? JSON.stringify({...p.evidence,occurred_at:view.occurred_at}) : null]);
        // A newer authoritative image also settles pending messages it has overtaken.
        // Keep their original receipt and digest so the sender can reconcile without resending.
        await client.query(`UPDATE platform_incident_receipts
          SET disposition='ignored', applied_seq=$7 WHERE organization_id=$1 AND source_installation=$2
          AND customer_ref=$3 AND aggregate_id=$4 AND pair_id=$5 AND mapping_rev=$6
          AND disposition='pending' AND delivery_seq<=$7 AND event_id<>$8`,
        [...stream,pair.id,pair.mapping_rev,next,body.event_id]);
        if(ticketId&&technicalState){state='applied';localRef=ticketId;}
      }
      if(existing) {
        const updated=await client.query<Receipt>(`UPDATE platform_incident_receipts
          SET disposition=$1,local_ref=$2,applied_seq=$3 WHERE receipt_id=$4 RETURNING *`,
        [state,localRef,next,existing.receipt_id]);
        return wire(updated.rows[0]);
      }
      const inserted=await client.query<Receipt>(`INSERT INTO platform_incident_receipts
        (organization_id,source_installation,customer_ref,aggregate_id,pair_id,mapping_rev,
         event_id,effect_key,delivery_seq,digest,disposition,local_ref,applied_seq)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [...stream,pair.id,pair.mapping_rev,body.event_id,body.idempotency_key,body.delivery_seq,digest,state,localRef,next]);
      return wire(inserted.rows[0]);
    });
  }
}
