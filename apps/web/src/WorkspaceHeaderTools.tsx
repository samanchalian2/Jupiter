import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bell, Search } from 'lucide-react';
import { request, type Actor } from './App';
import { Button } from './ui';
import { createLatestResultGuard } from './workspaceState';

function usePopover(){
  const ref=useRef<HTMLDetailsElement>(null),[open,setOpen]=useState(false);
  useEffect(()=>{
    const pointer=(event:PointerEvent)=>{if(!ref.current?.contains(event.target as Node))setOpen(false);};
    const escape=(event:KeyboardEvent)=>{
      if(event.key!=='Escape'||!ref.current?.open||!ref.current.contains(document.activeElement))return;
      setOpen(false);ref.current.querySelector('summary')?.focus();
    };
    document.addEventListener('pointerdown',pointer);document.addEventListener('keydown',escape);
    return ()=>{document.removeEventListener('pointerdown',pointer);document.removeEventListener('keydown',escape);};
  },[]);
  return {ref,open,setOpen};
}

function ticketHref(actor:Actor,id:string){
  return `${actor.membership.workspace_type==='PERSONAL'?'/personal':`/o/${actor.membership.organization_slug}`}/tickets/${encodeURIComponent(id)}?tab=conversation`;
}
type SearchItem={id:string;ticket_number:number;title:string};
export function GlobalSearch({actor}:{actor:Actor}){
  const guard=useRef(createLatestResultGuard()).current;
  const [query,setQuery]=useState(''),[items,setItems]=useState<SearchItem[]>([]);
  const [status,setStatus]=useState<'idle'|'short'|'loading'|'ready'|'error'>('idle');
  const {ref,open,setOpen}=usePopover();
  useEffect(()=>()=>guard.invalidate(),[]);
  const search=async(event:FormEvent)=>{
    event.preventDefault();
    const current=guard.begin(),value=query.trim();
    setItems([]);
    if(value.length<2){setStatus('short');return;}
    setStatus('loading');
    try {
      const result=await request(`/tickets/search?q=${encodeURIComponent(value)}`,actor.session,actor.organizationId) as SearchItem[];
      if(current()){setItems(result);setStatus('ready');}
    }catch{if(current())setStatus('error');}
  };
  return <details ref={ref} className="global-search" open={open} onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary aria-label="جست‌وجوی سراسری" title="جست‌وجوی سراسری"><Search size={19} aria-hidden="true"/></summary>
    <div className="global-search-panel">
      <form onSubmit={search}><label>عبارت جست‌وجو<input dir="auto" type="search" value={query} onChange={event=>{guard.invalidate();setQuery(event.target.value);setStatus('idle');setItems([]);}}/></label><Button>جست‌وجو</Button></form>
      {(status==='idle'||status==='short')&&<p className="hint" role="status">دست‌کم دو نویسه از عنوان یا شرح تیکت وارد کنید.</p>}
      {status==='loading'&&<p role="status">در حال جست‌وجو…</p>}
      {status==='error'&&<p className="error" role="alert">جست‌وجو انجام نشد؛ دوباره تلاش کنید.</p>}
      {status==='ready'&&<p role="status" className="hint">{items.length?`${items.length.toLocaleString('fa-IR')} نتیجه`:'تیکتی مطابق جست‌وجو پیدا نشد.'}</p>}
      {items.map(item=><a key={item.id} href={ticketHref(actor,item.id)}><bdi dir="ltr">#{item.ticket_number}</bdi> — <bdi>{item.title}</bdi></a>)}
    </div>
  </details>;
}

type InboxRow={id:string;event_type:string;ticket_id:string|null;occurred_at:string;read_at:string|null};
const labels:Record<string,string>={
  'assist.queued':'درخواست کمک از ژوپیتر ثبت شد','assist.accepted':'تیم ژوپیتر رسیدگی را پذیرفت',
  'ticket.message_posted':'پیام جدید ثبت شد','ticket.internal_note_added':'یادداشت داخلی ثبت شد',
  'ticket.status_changed':'وضعیت تیکت تغییر کرد','ticket.assigned':'مسئول تیکت تعیین شد',
  'ticket.sla_warning':'هشدار نزدیک‌شدن به SLA','ticket.sla_breached':'SLA تیکت نقض شد','ticket.email_received':'تیکت از ایمیل دریافت شد',
  ORGANIZATION_SETUP_GO_LIVE:'راه‌اندازی سازمان انجام شد',
};
export function NotificationCenter({actor,eventUrl}:{actor:Actor;eventUrl:string}){
  const [items,setItems]=useState<InboxRow[]>([]),[enabled,setEnabled]=useState<boolean|null>(null);
  const [loading,setLoading]=useState(true),[error,setError]=useState(''),[actionError,setActionError]=useState('');
  const [busy,setBusy]=useState(false),[preferenceBusy,setPreferenceBusy]=useState(false);
  const {ref,open,setOpen}=usePopover();
  const guard=useRef(createLatestResultGuard()).current;
  const action=useRef(createLatestResultGuard()).current;
  const load=async(showLoading=false)=>{
    const current=guard.begin();
    if(showLoading)setLoading(true);
    try {
      const rows=await request('/notifications',actor.session,actor.organizationId) as InboxRow[];
      if(current()){setItems(rows);setError('');}
    }catch{if(current())setError('دریافت اعلان‌ها ناموفق بود.');}
    finally{if(current())setLoading(false);}
  };
  useEffect(()=>{
    const controller=new AbortController();
    let timer:number|undefined,reconnect:number|undefined;
    const refresh=()=>{
      if(timer!==undefined)return;
      timer=window.setTimeout(()=>{timer=undefined;void load();},400);
    };
    const listen=async()=>{
      try{
        const response=await fetch(eventUrl,{headers:{authorization:`Bearer ${actor.session.accessToken}`,'x-organization-id':actor.organizationId},signal:controller.signal});
        if(!response.ok||!response.body)return;
        const reader=response.body.getReader(),decoder=new TextDecoder();
        let pending='';
        refresh();
        while(!controller.signal.aborted){
          const part=await reader.read();
          if(part.done)break;
          pending+=decoder.decode(part.value,{stream:true});
          const events=pending.split(/\r?\n\r?\n/);pending=events.pop()??'';
          if(events.some(event=>/^data:/m.test(event)))refresh();
          if(pending.length>32768)pending='';
        }
      }catch{/* Next successful stream or window focus revalidates the inbox. */}
      finally{if(!controller.signal.aborted)reconnect=window.setTimeout(listen,15000);}
    };
    void load(true);void listen();
    void request('/sla/preferences',actor.session,actor.organizationId).then((value:{in_app_enabled:boolean})=>{
      if(!controller.signal.aborted&&typeof value.in_app_enabled==='boolean')setEnabled(value.in_app_enabled);
    }).catch(()=>undefined);
    window.addEventListener('focus',refresh);
    return ()=>{controller.abort();guard.invalidate();action.invalidate();window.clearTimeout(timer);window.clearTimeout(reconnect);window.removeEventListener('focus',refresh);};
  },[]);
  const unread=items.filter(item=>!item.read_at);
  const mark=async(ids:string[])=>{
    if(!ids.length||busy)return;
    const current=action.begin();setBusy(true);setActionError('');
    let failed=false;
    // The existing endpoint acknowledges one owned notification per request.
    for(const id of ids){
      if(!current())return;
      try{
        const value=await request(`/notifications/${encodeURIComponent(id)}/read`,actor.session,actor.organizationId,{method:'POST'}) as {id:string;read_at:string};
        if(value?.id!==id||!value.read_at){failed=true;continue;}
        if(current())setItems(previous=>previous.map(row=>row.id===id?{...row,read_at:value.read_at}:row));
      }catch{failed=true;}
    }
    if(!current())return;
    if(failed)setActionError('همهٔ اعلان‌های انتخاب‌شده خوانده‌شده نشدند.');
    await load();
    if(current())setBusy(false);
  };
  const toggle=async()=>{
    if(enabled===null||preferenceBusy)return;
    setPreferenceBusy(true);setActionError('');
    try{
      await request('/sla/preferences',actor.session,actor.organizationId,{method:'POST',body:JSON.stringify({inAppEnabled:!enabled})});
      setEnabled(!enabled);
    }catch{setActionError('تنظیم اعلان ذخیره نشد.');}
    finally{setPreferenceBusy(false);}
  };
  return <details ref={ref} className="notifications" open={open} onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary aria-label={unread.length?`اعلان‌ها، ${unread.length.toLocaleString('fa-IR')} خوانده‌نشده`:'اعلان‌ها'} title="اعلان‌ها"><Bell size={19} aria-hidden="true"/>{unread.length>0&&<b aria-hidden="true">{unread.length.toLocaleString('fa-IR')}</b>}</summary>
    <div className="workspace-inbox">
      <div className="inline-actions"><Button type="button" variant="secondary" disabled={loading} onClick={()=>void load(true)}>تازه‌سازی</Button>{unread.length>0&&<Button type="button" variant="ghost" loading={busy} onClick={()=>void mark(unread.map(item=>item.id))}>خواندن همهٔ موارد فهرست</Button>}</div>
      {loading&&<p role="status">در حال دریافت اعلان‌ها…</p>}
      {error&&<p role="alert" className="error">{error}</p>}
      {actionError&&<p role="alert" className="error">{actionError}</p>}
      {!loading&&!error&&!items.length&&<p>اعلانی ندارید.</p>}
      {items.length>0&&<ul className="workspace-inbox-list">{items.map(row=><li key={row.id}>
        <div>{row.ticket_id?<a href={ticketHref(actor,row.ticket_id)}>{labels[row.event_type]??'رویداد جدید برای تیکت'}</a>:<span>{labels[row.event_type]??'اعلان جدید فضای کاری'}</span>}</div>
        <div className="inline-actions">{row.read_at?<small>خوانده‌شده</small>:<Button type="button" variant="ghost" disabled={busy} onClick={()=>void mark([row.id])}>خوانده شد</Button>}</div>
      </li>)}</ul>}
      <label><input type="checkbox" checked={enabled===true} disabled={enabled===null||preferenceBusy} onChange={()=>void toggle()}/> اعلان درون‌برنامه‌ای</label>
    </div>
  </details>;
}
