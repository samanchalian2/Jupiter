import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { IncomingMessage } from 'node:http';
import { request } from 'node:https';
import { checkServerIdentity } from 'node:tls';
import type { Pair } from './incident-inbox.service.js';
import { fingerprint, isoUtc, maxBody, prefix, requireWire, sha256 } from './incident-contract.js';

export function required(name:string) {
  const value=process.env['PLATFORM_INTEGRATION_'+name]?.trim();
  if(!value) throw new Error('Missing platform integration setting '+name);
  return value;
}

export async function bytes(message:IncomingMessage) {
  const chunks:Buffer[]=[];
  let size=0;
  for await (const chunk of message.iterator({destroyOnReturn:false})){
    size+=chunk.length;
    requireWire(size<=maxBody);
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks,size);
}

export function createPeerClient() {
  const remote=new URL(required('PEER_ORIGIN'));
  const serverPin=required('PEER_SERVER_FINGERPRINT');
  if(!fingerprint.test(serverPin)||remote.protocol!=='https:'||
    remote.pathname!=='/'||remote.search||remote.hash||remote.username||remote.password) {
    throw new Error('Invalid platform integration peer configuration');
  }
  const credentials={
    ca:readFileSync(required('CA_FILE')),cert:readFileSync(required('CLIENT_CERT_FILE')),
    key:readFileSync(required('CLIENT_KEY_FILE')),
  };
  return (pair:Pair,path:string,body?:Buffer,operatorBinding?:string)=>new Promise<{status:number; body:Buffer; operatorView?:string}>((resolve,reject)=>{
    const stamp=new Date();
    const req=request(new URL(prefix+path,remote),{
      ...credentials,minVersion:'TLSv1.3',rejectUnauthorized:true,agent:false,
      method:body?'POST':'GET',
      headers:{'X-Pair-Id':pair.id,'X-Audience':pair.source_installation,'X-Attempt-Id':randomUUID(),
        'X-Sent-At':isoUtc(stamp),'X-Expires-At':isoUtc(new Date(+stamp+60_000)),
        ...(operatorBinding ? {'X-Jupiter-Operator-View':'1','X-Jupiter-Operator-Mapping':operatorBinding} : {}),
        ...(body?{'Content-Type':'application/json','Content-Length':body.length,'X-Body-SHA256':sha256(body)}:{})},
      checkServerIdentity(host,certificate){
        return checkServerIdentity(host,certificate) ??
          (certificate.raw && sha256(certificate.raw)===serverPin ? undefined : new Error('Peer certificate mismatch'));
      },
    },res=>void bytes(res).then(data=>{
      const operatorView=res.headers['x-jupiter-operator-view'];
      resolve({status:res.statusCode??503,body:data,operatorView:typeof operatorView==='string'?operatorView:undefined});
    },reject));
    const timeout=setTimeout(()=>req.destroy(new Error('Platform peer timeout')),operatorBinding?6500:2500);
    req.on('close',()=>clearTimeout(timeout));
    req.on('error',reject);
    req.end(body);
  });
}
