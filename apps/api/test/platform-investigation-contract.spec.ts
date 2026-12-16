import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { parseInvestigationResult, Rejected } from '../src/platform-integration/incident-contract.js';

const envelope={
  contract_version:'1.0.0', event_type:'investigation.result', origin:'j-assist',
  source_instance_id:'assist-lab', pair_id:randomUUID(), mapping_rev:1, customer_ref:'customer-a',
  site_ref:'site-a', service_ref:'files', aggregate_id:randomUUID(), event_id:randomUUID(),
  idempotency_key:randomUUID(), source_version:1, delivery_seq:1,
  occurred_at:'2026-01-01T10:00:00Z', expires_at:'2026-01-01T10:02:00Z',
  correlation_id:randomUUID(), causation_id:randomUUID(),
};
const sample={ref:'observed-1',viewpoint:'direct-check',observed_at:'2026-01-01T09:59:55Z',
  fresh_until:'2026-01-01T10:01:00Z',status:'down'};
const decode=(payload:unknown,fields:object={})=>parseInvestigationResult(
  Buffer.from(JSON.stringify({...envelope,...fields,payload})));

describe('platform evidence result 1.0',()=>{
  it('accepts direct observed and insufficient results',()=>{
    expect(decode({status:'completed',reason:'observed',evidence:[sample]}).payload.evidence).toEqual([sample]);
    expect(decode({status:'insufficient',reason:'stale',evidence:[]}).payload.evidence).toEqual([]);
  });
  it.each([
    {status:'completed',reason:'observed',evidence:[]},
    {status:'completed',reason:'observed',evidence:[{...sample,status:'unknown'}]},
    {status:'completed',reason:'observed',evidence:[{...sample,observed_at:'2026-01-01T10:00:05Z'}]},
    {status:'insufficient',reason:'missing',evidence:[sample]},
    {status:'insufficient',reason:'observed',evidence:[]},
    {status:'completed',reason:'observed',evidence:[sample],ticket_ref:randomUUID()},
  ])('rejects invalid status, evidence or remote ticket destination %j', payload=>{
    expect(()=>decode(payload)).toThrow(new Rejected(400,'invalid'));
  });
  it('rejects a result without the original request causation',()=>{
    expect(()=>decode({status:'investigating',reason:'pending',evidence:[]},{causation_id:null})).toThrow(Rejected);
  });
});
