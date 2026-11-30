import { FormEvent, useEffect, useRef, useState } from 'react';
import type { Actor } from './App';
import { request } from './App';
import { assistStates } from './AssistRouting';
import { createLatestResultGuard } from './workspaceState';
import { readAssistConversation } from './assistConversation';

type Case={id:string;organization_name:string;ticket_number:number;status:string};
type Message={id:string;body:string;author_display_name:string;created_at:string};
type Conversation={id:string;ticket:{title:string;description:string};messages:Message[]};
const base='/platform/assist/platform/cases';

export function AssistCaseWorkspace({actor}:{actor:Actor}) {
  return <AssistQueue key={JSON.stringify([actor.session.user.id,actor.session.accessToken,actor.organizationId])} actor={actor}/>;
}

function AssistQueue({actor}:{actor:Actor}) {
  const [cases,setCases]=useState<Case[]>([]);
  const [selected,setSelected]=useState<Case|null>(null);
  const [conversation,setConversation]=useState<Conversation|null>(null);
  const [body,setBody]=useState('');
  const [queueError,setQueueError]=useState('');
  const [detailError,setDetailError]=useState('');
  const [actionError,setActionError]=useState('');
  const [notice,setNotice]=useState('');
  const [queueLoading,setQueueLoading]=useState(true);
  const [detailLoading,setDetailLoading]=useState(false);
  const [busy,setBusy]=useState(false);
  const queueRequest=useRef(createLatestResultGuard()).current;
  const detailRequest=useRef(createLatestResultGuard()).current;
  const mutation=useRef(createLatestResultGuard()).current;
  const submitting=useRef(false);
  const call=(path:string,init?:RequestInit)=>request(`${base}${path}`,actor.session,actor.organizationId,init);

  async function load() {
    const current=queueRequest.begin();
    setQueueLoading(true);setQueueError('');
    try {const rows=await call('') as Case[];if(current())setCases(rows);}
    catch {if(current())setQueueError('دریافت صف ژوپیتر ناموفق بود.');}
    finally {if(current())setQueueLoading(false);}
  }
  useEffect(()=>{
    void load();
    return ()=>{queueRequest.invalidate();detailRequest.invalidate();mutation.invalidate();};
  },[]);

  async function open(row:Case) {
    setSelected(row);setConversation(null);setDetailError('');setDetailLoading(true);
    await readAssistConversation(detailRequest,row.id,
      id=>call(`/${id}/ticket`) as Promise<Conversation['ticket']>,
      id=>call(`/${id}/messages`) as Promise<Message[]>,
      setConversation,
      ()=>setDetailError('گفتگوی این پرونده در دسترس نیست؛ مجوز فعلی را بررسی کنید یا دوباره تلاش کنید.'),
      ()=>setDetailLoading(false),
    );
  }
  async function perform(path:string,payload:object,success:string,failure:string,refresh:()=>Promise<unknown>) {
    if(submitting.current)return;
    submitting.current=true;
    const current=mutation.begin();
    setBusy(true);setActionError('');setNotice('');
    try {
      await call(path,{method:'POST',body:JSON.stringify(payload)});
      if(!current())return;
      setNotice(success);
      await refresh();
    } catch {if(current())setActionError(failure);}
    finally {if(current()){submitting.current=false;setBusy(false);}}
  }
  function choose(row:Case) {
    if(submitting.current)return;
    setBody('');setActionError('');setNotice('');void open(row);
  }
  const active=selected&&conversation?.id===selected.id?conversation:null;
  function accept(row:Case) {
    return perform(`/${row.id}/accept`,{},'پرونده پذیرفته شد.','پذیرش انجام نشد؛ ظرفیت و دسترسی پرونده را بررسی کنید.',async()=>{
      setBody('');
      await Promise.all([load(),open(row)]);
    });
  }
  function reply(event:FormEvent) {
    event.preventDefault();
    if(!selected||!active||!body.trim())return;
    const row=selected;
    return perform(`/${active.id}/messages`,{body},'پاسخ عمومی ارسال شد.','پاسخ ارسال نشد؛ متن و مجوز فعلی را بررسی کنید.',async()=>{
      setBody('');
      await open(row);
    });
  }
  function complete() {
    if(!active)return;
    return perform(`/${active.id}/state`,{status:'COMPLETED'},'پایان رسیدگی ژوپیتر ثبت شد.','پایان رسیدگی ثبت نشد.',async()=>{
      detailRequest.invalidate();setSelected(null);setConversation(null);setBody('');
      await load();
    });
  }
  return <section className="assist-case-workspace">
    <h4>صف رسیدگی تیم ژوپیتر</h4>
    <p className="hint">فقط کارشناس ثبت‌شده و دارای مجوز می‌تواند پرونده را بپذیرد و پاسخ عمومی بدهد.</p>
    <div className="table-wrap" aria-busy={queueLoading}><table><thead><tr><th>تیکت</th><th>سازمان</th><th>وضعیت</th><th>رسیدگی</th></tr></thead><tbody>
      {cases.map(row=><tr key={row.id}><td>#{row.ticket_number}</td><td>{row.organization_name}</td><td>{assistStates[row.status]??row.status}</td><td><div className="inline-actions">
        {row.status==='QUEUED'&&<button type="button" disabled={busy||queueLoading} onClick={()=>void accept(row)}>پذیرش پرونده</button>}
        {['ACCEPTED','IN_PROGRESS','WAITING_FOR_ORGANIZATION'].includes(row.status)&&<button type="button" aria-pressed={selected?.id===row.id} disabled={busy} onClick={()=>choose(row)}>بازکردن گفتگو</button>}
      </div></td></tr>)}
    </tbody></table></div>
    {queueLoading&&<p role="status">در حال دریافت صف…</p>}
    {!queueLoading&&!queueError&&!cases.length&&<p className="hint">پرونده‌ای در صف نیست.</p>}
    {queueError&&<div className="inline-actions"><p role="alert" className="error">{queueError}</p><button type="button" disabled={busy} onClick={()=>void load()}>تازه‌سازی صف</button></div>}
    {notice&&<p role="status">{notice}</p>}
    {actionError&&<p role="alert" className="error">{actionError}</p>}
    {selected&&<section aria-label="گفتگوی پرونده" aria-busy={detailLoading}>
      <h4>{selected.organization_name} · تیکت <bdi dir="ltr">#{selected.ticket_number}</bdi></h4>
      {detailLoading&&<p role="status">در حال دریافت گفتگو…</p>}
      {detailError&&<div className="inline-actions"><p role="alert" className="error">{detailError}</p><button type="button" disabled={busy} onClick={()=>void open(selected)}>تلاش مجدد برای دریافت گفتگو</button></div>}
      {active&&<><h5>{active.ticket.title}</h5><p>{active.ticket.description}</p>
        {active.messages.map(message=><article key={message.id}><strong>{message.author_display_name}</strong><p>{message.body}</p></article>)}
        <form className="assist-reply-form" onSubmit={event=>void reply(event)}>
          <label>پاسخ عمومی<textarea dir="auto" required maxLength={10000} disabled={busy} value={body} onChange={event=>setBody(event.target.value)}/></label>
          <div className="inline-actions"><button disabled={busy||!body.trim()}>ارسال پاسخ</button><button type="button" disabled={busy} onClick={()=>void complete()}>پایان رسیدگی ژوپیتر</button></div>
        </form></>}
    </section>}
  </section>;
}
