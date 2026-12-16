import { createHash } from 'node:crypto';

export const version = '1.0.0';
export const prefix = '/api/v1/integration';
export const maxBody = 32 * 1024;
export const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
export const ref = /^[a-z0-9][a-z0-9_-]{0,63}$/;
export const fingerprint = /^[a-f0-9]{64}$/;
export const scopes = ['health.read', 'incident.write', 'receipt.read', 'grant.read', 'investigation.report'];
const utcFormat = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

export type Evidence = { ref:string; viewpoint:string; observed_at:string; fresh_until:string; status:'up'|'down'|'degraded'|'unknown' };
export type Envelope = {
  source_instance_id:string; pair_id:string; mapping_rev:number; customer_ref:string; site_ref:string; service_ref:string;
  aggregate_id:string; event_id:string; idempotency_key:string; source_version:number; delivery_seq:number;
  occurred_at:string; expires_at:string; correlation_id:string; causation_id:string|null;
  contract_version:typeof version;
};

export type Incident = Envelope & {
  event_type:'incident.snapshot'; origin:'j-assist';
  payload:{category:'fault'|'monitoring_gap'; severity:'critical'|'warning'; state:'open'|'resolved'|'superseded'; confirmed:boolean; evidence:Evidence};
};

export class Rejected extends Error {
  constructor(readonly status: number, readonly code: string) { super(code); }
}

export function requireWire(ok: unknown, status=400, code='invalid'): asserts ok {
  if (!ok) throw new Rejected(status,code);
}

export const sha256 = (bytes:Buffer) => createHash('sha256').update(bytes).digest('hex');
export const isoUtc = (date:Date) => date.toISOString().replace(/\.\d{3}Z$/,'Z');
export function time(value:unknown): number {
  requireWire(typeof value==='string' && utcFormat.test(value));
  const parsed = new Date(value);
  requireWire(Number.isFinite(+parsed) && isoUtc(parsed)===value);
  return +parsed;
}
const is = (value:unknown, pattern:RegExp): value is string => typeof value==='string' && pattern.test(value);

function object(value:unknown, keys:string) {
  requireWire(value && typeof value==='object' && !Array.isArray(value));
  const result = value as Record<string,unknown>;
  const expected=keys.split(' ');
  requireWire(Object.keys(result).length===expected.length && expected.every(key=>Object.hasOwn(result,key)));
  return result;
}

function readJson(bytes: Buffer):unknown {
  try {
    const source=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
    const parsed:unknown=JSON.parse(source);
    // JSON.parse collapses duplicate names. Inspect its tokens before using any parsed keys.
    const stack: Set<string>[]=[];
    const tokens=source.matchAll(/"(?:[^"\\]|\\.)*"|[{}]|:/gs);
    for(const token of tokens){
      const value=token[0];
      if(value==='{') stack.push(new Set());
      else if(value==='}') stack.pop();
      else if(value.startsWith('"') && /^\s*:/.test(source.slice(token.index+value.length))){
        const keys=stack.at(-1);
        const key=JSON.parse(value) as string;
        requireWire(keys && !keys.has(key));
        keys.add(key);
      }
    }
    return parsed;
  } catch { throw new Rejected(400,'invalid'); }
}

export function parseEnvelope(bytes:Buffer) {
  requireWire(bytes.length<=maxBody);
  const x = object(readJson(bytes), 'contract_version event_type origin source_instance_id pair_id mapping_rev customer_ref site_ref service_ref aggregate_id event_id idempotency_key source_version delivery_seq occurred_at expires_at correlation_id causation_id payload');
  requireWire(x.contract_version===version,422,'incompatible');

  for(const key of ['source_instance_id','customer_ref','site_ref','service_ref']) requireWire(is(x[key],ref));
  for(const key of ['pair_id','aggregate_id','event_id','idempotency_key','correlation_id']) requireWire(is(x[key],uuid));
  requireWire(x.causation_id===null || is(x.causation_id,uuid));
  for(const key of ['mapping_rev','source_version','delivery_seq']) {
    const n=x[key];
    requireWire(typeof n==='number' && Number.isSafeInteger(n) && n>0);
  }
  requireWire(time(x.occurred_at)<time(x.expires_at));
  return x;
}

export function parseIncident(bytes:Buffer):Incident {
  const x=parseEnvelope(bytes);
  requireWire(x.origin==='j-assist' && x.event_type==='incident.snapshot');
  const payload=object(x.payload,'category severity state confirmed evidence');
  requireWire(['fault','monitoring_gap'].includes(String(payload.category)) && typeof payload.category==='string');
  requireWire((payload.severity==='critical'||payload.severity==='warning') && typeof payload.confirmed==='boolean');
  requireWire(typeof payload.state==='string' && ['open','resolved','superseded'].includes(payload.state));
  parseEvidence(payload.evidence);
  return x as unknown as Incident;
}

function parseEvidence(value:unknown):Evidence {
  const evidence=object(value,'ref viewpoint observed_at fresh_until status');
  requireWire(is(evidence.ref,ref) && is(evidence.viewpoint,ref));
  requireWire(typeof evidence.status==='string' && ['up','down','degraded','unknown'].includes(evidence.status));
  requireWire(time(evidence.observed_at)<time(evidence.fresh_until));
  return evidence as unknown as Evidence;
}

export function messageTime(value:Envelope, clock=Date.now()) {
  requireWire(time(value.occurred_at)<=clock && clock<time(value.expires_at),410,'expired');
}

export type InvestigationResult = Envelope & {
  event_type:'investigation.result';
  origin:'j-assist';
  causation_id:string;
  payload:{status:'investigating'|'completed'|'insufficient'|'failed'|'expired';reason:string;evidence:Evidence[]};
};

const reasons:Record<string,string[]> = {
  investigating:['pending'], completed:['observed'], insufficient:['missing','stale'],
  failed:['denied','timeout'], expired:['timeout'],
};

export function parseInvestigationResult(bytes:Buffer):InvestigationResult {
  const x=parseEnvelope(bytes);
  requireWire(x.origin==='j-assist' && x.event_type==='investigation.result' && is(x.causation_id,uuid));
  const p=object(x.payload,'status reason evidence');
  requireWire(typeof p.status==='string' && Object.hasOwn(reasons,p.status) &&
    typeof p.reason==='string' && reasons[p.status].includes(p.reason) && Array.isArray(p.evidence));
  requireWire(p.status==='completed' ? p.evidence.length>0 && p.evidence.length<=8 : p.evidence.length===0);
  for(const entry of p.evidence) {
    const evidence=parseEvidence(entry);
    requireWire(evidence.status!=='unknown' && time(evidence.observed_at)<=time(x.occurred_at));
  }
  return x as unknown as InvestigationResult;
}
