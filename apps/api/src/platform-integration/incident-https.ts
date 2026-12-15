import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createServer, request, type Server } from 'node:https';
import { checkServerIdentity, TLSSocket } from 'node:tls';
import { IncidentInbox, type Pair } from './incident-inbox.service.js';
import { fingerprint, isoUtc, maxBody, parseIncident, prefix, ref, Rejected, requireWire, scopes, sha256, time, uuid, version } from './incident-contract.js';

function required(name:string) {
  const value=process.env['PLATFORM_INTEGRATION_'+name]?.trim();
  if(!value) throw new Error('Missing platform integration setting '+name);
  return value;
}

async function bytes(message:IncomingMessage) {
  const chunks:Buffer[]=[];
  let size=0;
  for await (const chunk of message.iterator({destroyOnReturn:false})){
    size+=chunk.length;
    requireWire(size<=maxBody);
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks,size);
}

function send(res:ServerResponse,status:number,value:object) {
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(value));
}

function headers(pair:Pair,audience:string) {
  const now=new Date();
  return {'X-Pair-Id':pair.id,'X-Audience':audience,'X-Attempt-Id':randomUUID(),
    'X-Sent-At':isoUtc(now),'X-Expires-At':isoUtc(new Date(+now+60_000))};
}

export async function startIncidentHttps(inbox:IncidentInbox):Promise<Server|undefined> {
  if(process.env.PLATFORM_INTEGRATION_ENABLED!=='true') return;
  const instance=required('INSTANCE');
  const remote=new URL(required('PEER_ORIGIN'));
  const serverPin=required('PEER_SERVER_FINGERPRINT');
  const port=Number(required('PORT'));
  if(!ref.test(instance)||!fingerprint.test(serverPin)||remote.protocol!=='https:'||
    remote.pathname!=='/'||remote.search||remote.hash||remote.username||remote.password||
    !Number.isInteger(port)||port<1||port>65535) throw new Error('Invalid platform integration settings');

  const ca=readFileSync(required('CA_FILE'));
  const client={ca,cert:readFileSync(required('CLIENT_CERT_FILE')),key:readFileSync(required('CLIENT_KEY_FILE'))};
  async function snapshot(pair:Pair,aggregate:string) {
    return new Promise<Buffer>((resolve,reject)=>{
      const req=request(new URL(prefix+'/snapshots/'+aggregate,remote),{
        ...client, minVersion:'TLSv1.3', rejectUnauthorized:true, agent:false,
        headers:headers(pair,pair.source_installation),
        checkServerIdentity(host,certificate){
          return checkServerIdentity(host,certificate) ??
            (certificate.raw && sha256(certificate.raw)===serverPin ? undefined : new Error('Peer certificate mismatch'));
        },
      },res=>{
        if(res.statusCode!==200){res.resume();reject(new Error('Snapshot not available'));return;}
        bytes(res).then(resolve,reject);
      });
      const timeout=setTimeout(()=>req.destroy(new Error('Snapshot timeout')),2500);
      req.on('close',()=>clearTimeout(timeout));
      req.on('error',reject);
      req.end();
    });
  }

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
      const capabilities=req.method==='GET' && path===prefix+'/capabilities';
      const eventId=req.method==='GET' && path.startsWith(prefix+'/receipts/') ? path.slice(prefix.length+10) : '';
      const incident=req.method==='POST' && path===prefix+'/incident-events';
      requireWire(capabilities||incident||uuid.test(eventId),404,'unavailable');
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
      } else if(eventId){
        send(res,200,await inbox.read(pair,eventId));
      } else {
        requireWire(/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers['content-type']??'') &&
          !req.headers['content-encoding'] && Number(req.headers['content-length']??0)<=maxBody);
        const bodyBytes=await bytes(req);
        requireWire(typeof digest==='string'&&sha256(bodyBytes)===digest);
        const body=parseIncident(bodyBytes);
        let receipt=await inbox.accept(pair,{body,digest});
        if(receipt.disposition==='pending'){
          let view:Buffer|undefined;
          try {view=await snapshot(pair,body.aggregate_id);} catch { /* retry via same durable receipt */ }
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
