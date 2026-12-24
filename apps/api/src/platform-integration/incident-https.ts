import { createPeerClient, bytes, required } from './peer-client.js';
import { InvestigationService } from './investigation.service.js';
import { readFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createServer, type Server } from 'node:https';
import { TLSSocket } from 'node:tls';
import { IncidentInbox } from './incident-inbox.service.js';
import { isoUtc, maxBody, parseIncident, parseInvestigationResult, prefix, ref, Rejected, requireWire, scopes, sha256, time, uuid, version } from './incident-contract.js';
import type { PlatformPairingService } from './pairing.service.js';

function send(res:ServerResponse,status:number,value:object) {
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(value));
}

export async function startIncidentHttps(inbox:IncidentInbox,reviews:InvestigationService,pairing?:PlatformPairingService):Promise<Server|undefined> {
  if(process.env.PLATFORM_INTEGRATION_ENABLED!=='true') return;
  const instance=required('INSTANCE');
  const port=Number(required('PORT'));
  if(!ref.test(instance)||!Number.isInteger(port)||port<1||port>65535) throw new Error('Invalid platform integration settings');
  const ca=readFileSync(required('CA_FILE'));
  const requestPeer=createPeerClient();
  const rate=new Map<string,{until:number;count:number}>();
  const server=createServer({
    ca,cert:readFileSync(required('SERVER_CERT_FILE')),key:readFileSync(required('SERVER_KEY_FILE')),
    minVersion:'TLSv1.3',requestCert:true,rejectUnauthorized:true,
    requestTimeout:5000,headersTimeout:3000,keepAliveTimeout:1000,maxHeaderSize:4096,
  },(req,res)=>void handle(req,res));
  server.maxConnections=32;
  server.setTimeout(5000);
  server.maxHeadersCount=24;

  async function handle(req:IncomingMessage,res:ServerResponse) {
    try {
      const sock=req.socket;
      requireWire(sock instanceof TLSSocket && sock.authorized,404,'unavailable');
      const cert=sock.getPeerCertificate();
      requireWire(cert.raw && Date.parse(cert.valid_to)>Date.now(),404,'unavailable');
      const peer=sha256(cert.raw);
      const path=req.url??'';
      const operation=req.method==='POST' && path.startsWith(prefix+'/pairing/v1/')
        ? path.slice((prefix+'/pairing/v1/').length) : '';
      if (operation) {
        requireWire(pairing?.accepts(peer) && ['inspect','claim','recover','sync','revoke'].includes(operation),404,'unavailable');
        const { 'x-audience':audience,'x-pair-id':id,'x-attempt-id':attemptId,
          'x-sent-at':sentAt,'x-expires-at':expiresAt,'x-body-sha256':digest}=req.headers;
        requireWire(audience===instance && typeof id==='string' && uuid.test(id),404,'unavailable');
        requireWire(typeof attemptId==='string' && uuid.test(attemptId));
        const sent=time(sentAt),deadline=time(expiresAt),now=Date.now();
        requireWire(sent<=now && now<deadline && deadline-sent<=60_000 && now-sent<=30_000,410,'expired');
        const key='pairing:'+peer;
        for(const [name,value] of rate) if(value.until<=now) rate.delete(name);
        const budget=rate.get(key)??{until:now+60_000,count:0};
        rate.set(key,budget);
        requireWire(++budget.count<=60,429,'limited');
        requireWire(req.headers['content-type']==='application/json' && !req.headers['content-encoding']);
        const size=Number(req.headers['content-length']);
        requireWire(Number.isInteger(size) && size>0 && size<=4096);
        const data=await bytes(req);
        requireWire(data.length===size && typeof digest==='string' && sha256(data)===digest);
        let payload:unknown;
        try { payload=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data)); }
        catch { throw new Rejected(400,'invalid'); }
        requireWire(payload!==null && typeof payload==='object' && !Array.isArray(payload));
        await inbox.attempt(peer,attemptId,new Date(deadline+30_000));
        send(res,200,await pairing!.exchange(id,peer,operation,payload as Record<string,unknown>));
        return;
      }
      const capabilities=req.method==='GET' && path===prefix+'/capabilities';
      const eventId=req.method==='GET' && path.startsWith(prefix+'/receipts/') ? path.slice(prefix.length+10) : '';
      const incident=req.method==='POST' && path===prefix+'/incident-events';
      const result=req.method==='POST' && path===prefix+'/investigation-events';
      const grant=req.method==='GET' && path.startsWith(prefix+'/investigation-grants/')
        ? path.slice((prefix+'/investigation-grants/').length) : '';
      requireWire(capabilities||incident||result||uuid.test(eventId)||uuid.test(grant),404,'unavailable');
      const { 'x-audience':audience,'x-pair-id':pairId,'x-attempt-id':attemptId,
        'x-sent-at':sentAt,'x-expires-at':expiresAt,'x-body-sha256':digest}=req.headers;
      requireWire(audience===instance && typeof pairId==='string' && uuid.test(pairId),404,'unavailable');
      const pair=await inbox.pair(pairId,peer);
      const now=Date.now();
      for(const [key,value] of rate) if(value.until<=now) rate.delete(key);
      const budget=rate.get(pair.id)??{until:now+60_000,count:0};
      rate.set(pair.id,budget);
      requireWire(++budget.count<=120,429,'limited');
      requireWire(typeof attemptId==='string'&&uuid.test(attemptId));
      const sent=time(sentAt),deadline=time(expiresAt);
      requireWire(deadline-sent>0&&deadline-sent<=60_000&&sent<=now&&now<deadline&&now-sent<=30_000,410,'expired');
      await inbox.attempt(peer,attemptId,new Date(deadline+30_000));
      if(capabilities){
        send(res,200,{instance,versions:[version],scopes,mapping_rev:Number(pair.mapping_rev),clock:isoUtc(new Date())});
      } else if(grant){
        send(res,200,await reviews.grant(pair,grant));
      } else if(eventId){
        send(res,200,(await reviews.read(pair,eventId))??await inbox.read(pair,eventId));
      } else {
        requireWire(/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type']??'') &&
          !req.headers['content-encoding'] && Number(req.headers['content-length']??0)<=maxBody);
        const bodyBytes=await bytes(req);
        requireWire(typeof digest==='string'&&sha256(bodyBytes)===digest);
        if(result){
          const body=parseInvestigationResult(bodyBytes);
          let receipt=await reviews.accept(pair,body,digest);
          if(receipt.disposition==='pending'){
            try {
              const view=await requestPeer(pair,'/snapshots/'+body.aggregate_id);
              if(view.status===200) receipt=await reviews.accept(pair,body,digest,{
                body:parseInvestigationResult(view.body),digest:sha256(view.body),
              });
            } catch { /* The same pending receipt can be reconciled on the next attempt. */ }
          }
          send(res,receipt.disposition==='pending'?202:200,receipt);
          return;
        }
        const body=parseIncident(bodyBytes);
        let receipt=await inbox.accept(pair,{body,digest});
        if(receipt.disposition==='pending'){
          let view:Buffer|undefined;
          try {const snapshot=await requestPeer(pair,'/snapshots/'+body.aggregate_id); if(snapshot.status===200) view=snapshot.body;} catch { /* retry via same durable receipt */ }
          if(view){
            try {receipt=await inbox.accept(pair,{body,digest},{body:parseIncident(view),bytes:view});}
            catch(error){if(!(error instanceof Rejected)) throw error;}
          }
        }
        send(res,receipt.disposition==='pending'?202:200,receipt);
      }
    } catch(error) {
      if(res.destroyed) return;
      if(error instanceof Rejected) send(res,error.status,{code:error.code});
      else {
        console.warn('Platform incident exchange deferred.');
        send(res,503,{code:'retry'});
      }
    }
  }

  await new Promise<void>((resolve,reject)=>{
    server.once('error',reject);
    server.listen(port,process.env.PLATFORM_INTEGRATION_HOST??'127.0.0.1',()=>resolve());
  });
  return server;
}
