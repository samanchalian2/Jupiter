import { createPeerClient } from './peer-client.js';
import { sha256, time, uuid, version } from './incident-contract.js';
import type { Pair } from './incident-inbox.service.js';

export const deliveryStatuses = ['waiting','retry','delivered','expired','failed','review'] as const;
type DeliveryStatus = typeof deliveryStatuses[number];
export const deliveryReasons = ['expired','denied','version_mismatch','peer_rejected','negotiation_failed',
  'peer_unavailable','receipt_pending','retry_limit','superseded','exchange_unconfirmed'] as const;
export type DeliveryReason = typeof deliveryReasons[number];
export type DeliveryGroup = {
  kind:'request'|'incident'|'result'; status:DeliveryStatus; count:number; changedAt:string|null;
  attempts:number; reason:DeliveryReason|null; receipt:string|null; correlation:string|null;
};

const failures = ['unreachable','identity','certificate_expired','authorization','clock','mapping','incompatible'] as const;
type Failure = typeof failures[number];
export type Observation = {
  state:'healthy'|'unknown'|Failure; compatible:boolean|null; mapping:boolean|null;
  peerVersion?:string; rows?:DeliveryGroup[];
};

const release = /^\d{1,8}\.\d{1,8}\.\d{1,8}(?:[-+][0-9A-Za-z.-]{1,24})?$/;
const remoteScopes = ['health.read','sync.read','receipt.read','investigation.request'];
const has = (values:unknown, item:string) => Array.isArray(values) && values.includes(item);
const positiveInteger = (value:unknown):value is number =>
  typeof value==='number' && Number.isSafeInteger(value) && value>=0;

export function mappingDigest(pair:Pair) {
  return sha256(Buffer.from(JSON.stringify(
    [pair.id,Number(pair.mapping_rev),pair.customer_ref,pair.site_ref,pair.service_ref],
  )));
}

function validRemoteRows(input:unknown):DeliveryGroup[]|undefined {
  if(!Array.isArray(input) || input.length>12) return;
  const keys=new Set<string>();
  const rows:DeliveryGroup[]=[];
  for(const entry of input){
    if(!entry || (entry.kind!=='incident' && entry.kind!=='result') || !deliveryStatuses.includes(entry.status) ||
       !positiveInteger(entry.count) || entry.count===0 || !positiveInteger(entry.attempts) ||
       (entry.receipt!==null && (typeof entry.receipt!=='string' || !uuid.test(entry.receipt))) ||
       (entry.correlation!==null && (typeof entry.correlation!=='string' || !uuid.test(entry.correlation)))) return;
    if(entry.changedAt!==null && time(entry.changedAt)>Date.now()+30_000) return;
    const key=entry.kind+'/'+entry.status;
    if(keys.has(key)) return;
    keys.add(key);
    rows.push({kind:entry.kind,status:entry.status,count:entry.count,changedAt:entry.changedAt,
      attempts:entry.attempts,reason:deliveryReasons.includes(entry.reason)?entry.reason:null,receipt:entry.receipt,correlation:entry.correlation});
  }
  return rows;
}

export async function observePeer(pair:Pair):Promise<Observation> {
  const unknown:Observation={state:'unknown',compatible:null,mapping:null};
  try {
    const peer=createPeerClient();
    const response=await peer(pair,'/capabilities',undefined,mappingDigest(pair));
    if(response.status===404) return {...unknown,state:'authorization',mapping:false};
    if(response.status===410) return {...unknown,state:'clock'};
    if(response.status===422) return {...unknown,state:'incompatible',compatible:false};
    if(response.status!==200) return {...unknown,state:'unreachable'};
    const remote=JSON.parse(response.body.toString());
    if(remote?.instance!==pair.source_installation) return {...unknown,state:'identity'};
    if(!has(remote.versions,version) || !remoteScopes.every(scope=>has(remote.scopes,scope)))
      return {...unknown,state:'incompatible',compatible:false};
    const compatible={...unknown,compatible:true};
    if(remote.mapping_rev!==Number(pair.mapping_rev)) return {...compatible,state:'mapping',mapping:false};
    if(Math.abs(Date.now()-time(remote.clock))>30_000) return {...compatible,state:'clock'};
    const header=response.operatorView;
    if(!header || header.length>8192 || !/^[0-9A-Za-z_-]+={0,2}$/.test(header)) return compatible;
    const view=JSON.parse(Buffer.from(header,'base64url').toString('utf8'));
    if(view?.v!==1 || typeof view.product!=='string' || !release.test(view.product)) return compatible;
    const reported={...compatible,peerVersion:view.product};
    if(view.check==='mapping') return {...reported,state:'mapping',mapping:false};
    if(failures.includes(view.check)) return {...reported,state:view.check,mapping:view.check!=='authorization'};
    if(view.check!=='confirmed') return reported;
    const rows=validRemoteRows(view.rows);
    return rows ? {...reported,state:'healthy',mapping:true,rows} : reported;
  } catch(error) {
    const code=(error as NodeJS.ErrnoException)?.code ?? '';
    if(code==='CERT_HAS_EXPIRED' || code.includes('ALERT_CERTIFICATE_EXPIRED')) {
      return {...unknown,state:'certificate_expired'};
    }
    if(/CERT|SSL|TLS|SELF_SIGNED/.test(code) ||
       (error instanceof Error && error.message==='Peer certificate mismatch')) {
      return {...unknown,state:'identity'};
    }
    if(/^(ECONN|ETIMEDOUT|EHOST|ENET|ENOTFOUND|EAI_|ERR_STREAM_PREMATURE_CLOSE)/.test(code) ||
       (error instanceof Error && error.message==='Platform peer timeout')) return {...unknown,state:'unreachable'};
    return unknown;
  }
}
