import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { isoUtc, messageTime, parseIncident, Rejected } from '../src/platform-integration/incident-contract.js';

const clock = Date.parse('2026-01-01T10:01:00Z');
const incident = {
  contract_version:'1.0.0', event_type:'incident.snapshot', origin:'j-assist',
  source_instance_id:'assist-lab', pair_id:randomUUID(), mapping_rev:1, customer_ref:'customer-a',
  site_ref:'site-a', service_ref:'files', aggregate_id:randomUUID(), event_id:randomUUID(),
  idempotency_key:randomUUID(), source_version:2, delivery_seq:1,
  occurred_at:'2026-01-01T10:00:00Z', expires_at:'2026-01-01T10:02:00Z',
  correlation_id:randomUUID(), causation_id:null, payload:{
    category:'fault', severity:'critical', state:'open', confirmed:true, evidence:{
      ref:'observation-a', viewpoint:'probe-a', observed_at:'2026-01-01T10:00:00Z',
      fresh_until:'2026-01-01T10:02:00Z',status:'down',
    },
  },
};
const wire = (value:unknown) => Buffer.from(JSON.stringify(value));

describe('Platform incident wire contract', () => {
  it('accepts a scoped fault snapshot and uses an exclusive expiry instant', () => {
    const body = parseIncident(wire(incident));
    expect(body).toEqual(incident);
    expect(() => messageTime(body,clock)).not.toThrow();
    expect(() => messageTime(body,Date.parse(body.expires_at))).toThrow(new Rejected(410,'expired'));
    expect(isoUtc(new Date(clock))).toBe('2026-01-01T10:01:00Z');
  });

  it.each([
    {mapping_rev:0}, {delivery_seq:Number.MAX_SAFE_INTEGER+1}, {customer_ref:'../../other'},
    {expires_at:'2026-02-31T10:00:00Z'}, {source_instance_id:['assist-lab']},
    {payload:{...incident.payload, command:'forbidden'}}, {organization_id:randomUUID()},
  ])('rejects invalid or uncontracted fields %j', patch => {
    expect(() => parseIncident(wire({...incident,...patch}))).toThrow(new Rejected(400,'invalid'));
  });

  it('rejects duplicate names, including escaped duplicates', () => {
    const duplicate = JSON.stringify(incident).replace('"mapping_rev":1','"mapping_rev":1,"mapping_\\u0072ev":2');
    expect(() => parseIncident(Buffer.from(duplicate))).toThrow(new Rejected(400,'invalid'));
  });

  it('declines an incompatible version', () => {
    expect(() => parseIncident(wire({...incident,contract_version:'2.0.0'}))).toThrow(new Rejected(422,'incompatible'));
  });
});
