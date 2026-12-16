import { Rejected, time, uuid, version } from './incident-contract.js';
import type { InvestigationService } from './investigation.service.js';
import type { createPeerClient } from './peer-client.js';
import type { DeliveryReason } from './operator-observation.js';

const retryable=(status:number)=>status===429 || status>=500;

export async function deliverInvestigation(reviews:InvestigationService, peer:ReturnType<typeof createPeerClient>) {
  const row=await reviews.claim();
  if(!row) return;
  const retry=(reason:DeliveryReason='exchange_unconfirmed')=>reviews.finish(
    row,row.attempts<10?'queued':'failed',undefined,row.attempts<10?reason:'retry_limit',
  );
  const rejected=(status:number)=>reviews.finish(row,status===410?'expired':'failed',undefined,
    status===410?'expired':status===422?'version_mismatch':status===404?'denied':'peer_rejected');
  try {
    const pair=await reviews.forDelivery(row);
    const accept=async (reply:Awaited<ReturnType<typeof peer>>)=>{
      const result=JSON.parse(reply.body.toString());
      if(result.disposition!=='accepted' || result.event_id!==row.event_id ||
          result.digest!==row.request_digest || typeof result.receipt_id!=='string' || !uuid.test(result.receipt_id)) {
        return retry();
      }
      return reviews.finish(row,'accepted',result.receipt_id);
    };
    if(row.attempts>1){
      const receipt=await peer(pair,'/receipts/'+row.event_id);
      if(receipt.status===200) return accept(receipt);
      if(retryable(receipt.status)) return retry('peer_unavailable');
      if(receipt.status!==404) return rejected(receipt.status);
    }
    const capability=await peer(pair,'/capabilities');
    if(retryable(capability.status)) return retry('peer_unavailable');
    if(capability.status!==200) return rejected(capability.status);
    const remote=JSON.parse(capability.body.toString());
    if(remote.instance!==pair.source_installation || remote.mapping_rev!==Number(pair.mapping_rev) ||
      !remote.versions?.includes(version) || !remote.scopes?.includes('investigation.request') ||
      Math.abs(Date.now()-time(remote.clock))>30_000) return reviews.finish(row,'failed',undefined,'negotiation_failed');
    const response=await peer(pair,'/investigations',row.request_wire);
    if(response.status===202) return accept(response);
    if(retryable(response.status)) return retry('peer_unavailable');
    return rejected(response.status);
  } catch(error) {
    if(error instanceof Rejected && error.status===410) return reviews.finish(row,'expired',undefined,'expired');
    if(error instanceof Rejected && error.status===404) return reviews.finish(row,'revoked',undefined,'denied');
    return retry();
  }
}
