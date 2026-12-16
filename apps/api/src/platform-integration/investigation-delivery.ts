import { Rejected, time, uuid, version } from './incident-contract.js';
import type { InvestigationService } from './investigation.service.js';
import type { createPeerClient } from './peer-client.js';

const retryable=(status:number)=>status===429 || status>=500;

export async function deliverInvestigation(reviews:InvestigationService, peer:ReturnType<typeof createPeerClient>) {
  const row=await reviews.claim();
  if(!row) return;
  const retry=()=>reviews.finish(row,row.attempts<10?'queued':'failed');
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
      if(retryable(receipt.status)) return retry();
      if(receipt.status!==404) return reviews.finish(row,receipt.status===410?'expired':'failed');
    }
    const capability=await peer(pair,'/capabilities');
    if(retryable(capability.status)) return retry();
    if(capability.status!==200) return reviews.finish(row,'failed');
    const remote=JSON.parse(capability.body.toString());
    if(remote.instance!==pair.source_installation || remote.mapping_rev!==Number(pair.mapping_rev) ||
      !remote.versions?.includes(version) || !remote.scopes?.includes('investigation.request') ||
      Math.abs(Date.now()-time(remote.clock))>30_000) return reviews.finish(row,'failed');
    const response=await peer(pair,'/investigations',row.request_wire);
    if(response.status===202) return accept(response);
    if(retryable(response.status)) return retry();
    return reviews.finish(row,response.status===410?'expired':'failed');
  } catch(error) {
    if(error instanceof Rejected && error.status===410) return reviews.finish(row,'expired');
    if(error instanceof Rejected && error.status===404) return reviews.finish(row,'revoked');
    return retry();
  }
}
