import { useEffect, useRef, useState } from 'react';
import { request, type Actor } from './App';

type Snapshot<T> = { version:string|null; payload?:T; expiresAt?:string };
type Status = 'loading'|'ready'|'saving'|'saved'|'failed'|'conflict'|'invalid'|'expired';
const messages:Record<Status,string> = {
  loading:'در حال بررسی پیش‌نویس…', ready:'', saving:'در حال ذخیرهٔ پیش‌نویس…',
  saved:'متن پیش‌نویس تا ۲۴ ساعت پس از آخرین ویرایش ذخیره می‌شود. فایل‌ها ذخیره نمی‌شوند.',
  failed:'ذخیره یا دریافت پیش‌نویس ممکن نشد. اتصال را بررسی کنید و دوباره تلاش کنید.',
  invalid:'متن ذخیره نشد. اطلاعات ورود را حذف کنید و طول متن را بررسی کنید.',
  conflict:'پیش‌نویس تغییر کرده یا دسترسی عوض شده است. متن خود را بردارید و صفحه را تازه کنید.',
  expired:'مهلت پیش‌نویس تمام شد.'
};

// Parent keyed by session, account, organization, roles and ticket. A refresh
// of the access token alone must not replace unsaved edits.
export function useTicketDraft<T extends object>(actor:Actor, key:string, value:T|null, restore:(value:T|null)=>void) {
  const path = '/ticket-drafts/'+encodeURIComponent(key)+'?roles='+encodeURIComponent([...actor.membership.role_codes].sort().join(','));
  const [status,setStatus]=useState<Status>('loading');
  const latest=useRef({actor,restore,value});
  latest.current={actor,restore,value};
  const state=useRef({loaded:false,version:null as string|null, saved:'null',restoring:false,
    pending:null as Promise<void>|null, frozen:false, conflict:false, mounted:false,
    timer:0, expiry:0, generation:0}).current;
  const serialized=JSON.stringify(value);
  function show(next:Status){if(state.mounted)setStatus(next);}
  function accept(result:Snapshot<T>,content:string) {
    state.version=result.version;
    state.saved=content;
    window.clearTimeout(state.expiry);
    if(result.expiresAt && state.mounted) {
      state.expiry=window.setTimeout(()=>{
        if(state.pending || state.frozen)return;
        if(JSON.stringify(latest.current.value)===state.saved){
          state.saved='null';state.version=null;
          latest.current.restore(null);show('expired');
        }else{state.conflict=true;show('conflict');}
      },Math.max(1,Date.parse(result.expiresAt)-Date.now()));
    }
    show(result.version?'saved':'ready');
  }
  function failure(error:unknown) {
    const code=(error as {status?:number})?.status;
    if(code===403||code===404){
      state.version=null;state.saved='null';
      if(state.mounted)latest.current.restore(null);
    }
    state.conflict=code===409 || code===403 || code===404;
    show(state.conflict?'conflict':code===400?'invalid':'failed');
  }
  async function load() {
    const generation=++state.generation;
    try{
      const {session,organizationId}=latest.current.actor;
      const snapshot:Snapshot<T>=await request(path,session,organizationId);
      if(!state.mounted || generation!==state.generation)return;
      state.loaded=true;
      if(latest.current.value && snapshot.payload && JSON.stringify(latest.current.value)!==JSON.stringify(snapshot.payload)){state.conflict=true;show('conflict');return;}
      if(snapshot.payload && !latest.current.value){state.restoring=true;latest.current.restore(snapshot.payload);}
      accept(snapshot,JSON.stringify(snapshot.payload??null));
      if(latest.current.value && !snapshot.payload)schedule();
    }catch(error){if(generation===state.generation)failure(error);}
  }
  function persist(payload:T|null) {
    const content=JSON.stringify(payload);
    if(state.saved===content || (!payload&&!state.version))return Promise.resolve();
    const {session,organizationId}=latest.current.actor;
    show('saving');
    state.pending=request(path,session,organizationId,{method:'POST',body:JSON.stringify({version:state.version,payload})})
      .then((result:Snapshot<T>)=>accept(result,content))
      .catch(error=>{failure(error);throw error;})
      .finally(()=>{
        state.pending=null;
        if(!state.frozen && !state.conflict && JSON.stringify(latest.current.value)!==content)schedule();
      });
    return state.pending;
  }
  function save() {
    if(!state.loaded || state.pending || state.frozen || state.conflict)return;
    void persist(latest.current.value).catch(()=>undefined);
  }
  function schedule(){
    window.clearTimeout(state.timer);
    if(state.loaded && !state.frozen && !state.conflict && JSON.stringify(latest.current.value)!==state.saved){
      show('saving');
      state.timer=window.setTimeout(save,400);
    }
  }
  function retry(){if(!state.conflict){if(state.loaded)save();else void load();}}
  useEffect(()=>{
    if(!key)return;
    state.mounted=true;
    void load();
    window.addEventListener('online',retry);
    window.addEventListener('pagehide',save);
    return ()=>{
      state.mounted=false;state.generation++;
      window.removeEventListener('online',retry);
      window.removeEventListener('pagehide',save);
      window.clearTimeout(state.timer);window.clearTimeout(state.expiry);
      const saved=sessionStorage.getItem('jupiter.session');
      if(saved && JSON.parse(saved)?.user?.id===latest.current.actor.session.user.id)save();
    };
  },[path]);
  useEffect(()=>{
    if(state.restoring){state.restoring=false;state.saved=serialized;return;}
    if(key)schedule();
  },[serialized]);
  async function prepare(){
    state.frozen=true;window.clearTimeout(state.timer);
    await state.pending?.catch(()=>undefined);
    if(state.conflict || !state.loaded)throw new Error(state.conflict?messages.conflict:messages.failed);
    return state.version??undefined;
  }
  function complete(){
    latest.current.value=null;state.saved='null';state.version=null;window.clearTimeout(state.expiry);show('ready');
  }
  function resume(){state.frozen=false;if(state.saved!=='null'||latest.current.value)schedule();}
  async function discard(){
    try{await prepare();await persist(null);complete();latest.current.restore(null);}
    finally{state.frozen=false;}
  }
  return {notice:messages[status],retry:status==='failed'?retry:null,warning:['failed','conflict','invalid'].includes(status),
    prepare,complete,resume,discard};
}
