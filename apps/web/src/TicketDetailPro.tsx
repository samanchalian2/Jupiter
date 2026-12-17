import { ChangeEvent, FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CalendarClock, FilePlus2, MessageSquareText, Paperclip, Send, Tag, UserRound, Workflow } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import type { Actor, Ticket } from './App';
import { request } from './App';
import { AiAssistant } from './AiAssistant';
import { ContextualHelpTrigger } from './ContextualHelp';
import { TicketAssistRequest, assistStates } from './AssistRouting';
import { Button, Card, EmptyState, StatusBadge } from './ui';
import { PlatformEvidenceReview } from './PlatformEvidenceReview';
import { publishTicketReply } from './ticketReply';

type Message={id:string;author_user_id:string;author_display_name:string;body:string;created_at:string};
type Note=Message;
type Activity={id:string;actor_display_name?:string;activity_type:string;metadata?:Record<string,unknown>;created_at:string};
type Attachment={id:string;original_filename:string;byte_size:number;created_at:string};
type Person={id:string;display_name:string};
type TicketTag={id:string;name:string;color:string};
type Tab='conversation'|'details'|'activity';

const statusLabels:Record<string,string>={DRAFT:'پیش‌نویس',OPEN:'باز',IN_PROGRESS:'در حال رسیدگی',WAITING_FOR_REQUESTER:'منتظر پاسخ درخواست‌کننده',RESOLVED:'حل‌شده',CLOSED:'بسته'};
const priorityLabels:Record<string,string>={LOW:'کم',NORMAL:'عادی',HIGH:'بالا',URGENT:'فوری'};
const activityLabels:Record<string,string>={'ticket.draft_created':'پیش‌نویس ایجاد شد','ticket.submitted':'درخواست ثبت شد','ticket.status_changed':'وضعیت تغییر کرد','ticket.assigned':'مسئول تیکت تغییر کرد','ticket.auto_assigned':'تیکت به‌صورت خودکار واگذار شد','ticket.message_posted':'پیام جدید ثبت شد','ticket.internal_note_added':'یادداشت داخلی ثبت شد','ticket.tag_added':'برچسب افزوده شد','ticket.watched':'پیگیری تیکت فعال شد','ticket.sla_warning':'هشدار نزدیک‌شدن به SLA','ticket.sla_breached':'SLA تیکت نقض شد','ticket.email_received':'درخواست از ایمیل دریافت شد'};

export function TicketDetailPro({actor,ticket,staff,manager,onBack,onRefresh,initialNotice,initialFailedFile,onClearInitialFailedFile}:{actor:Actor;ticket:Ticket;staff:boolean;manager:boolean;onBack:()=>void;onRefresh:()=>void;initialNotice?:string;initialFailedFile?:File;onClearInitialFailedFile?:()=>void}){
  const [searchParams,setSearchParams]=useSearchParams();
  const requestedTab=searchParams.get('tab');
  const tab:Tab=requestedTab==='details'||requestedTab==='activity'?requestedTab:'conversation';
  const [messages,setMessages]=useState<Message[]>([]);const [notes,setNotes]=useState<Note[]>([]);const [activities,setActivities]=useState<Activity[]>([]);const [attachments,setAttachments]=useState<Attachment[]>([]);
  const [assignees,setAssignees]=useState<Person[]>([]);const [tags,setTags]=useState<TicketTag[]>([]);const [assignee,setAssignee]=useState(ticket.assigned_to_user_id??'');const [tagId,setTagId]=useState('');const [tagName,setTagName]=useState('');
  const [channel,setChannel]=useState<'message'|'note'>('message');const [body,setBody]=useState('');const [file,setFile]=useState<File|null>(null);const [busy,setBusy]=useState(false);const [notice,setNotice]=useState(initialNotice??'');
  const [score,setScore]=useState('5');const [ratingComment,setRatingComment]=useState('');
  const [assistBusy,setAssistBusy]=useState(false);
  const [failedFile,setFailedFile]=useState<File|null>(initialFailedFile??null);
  const replyPending=useRef(false);
  const replyFileInput=useRef<HTMLInputElement>(null);
  const drafts=useRef({message:'',note:''});
  const selectChannel=(next:'message'|'note')=>{
    if(replyPending.current||next===channel)return;
    drafts.current[channel]=body;
    setChannel(next);
    setFile(null);
    setBody(drafts.current[next]);
  };

  const load=()=>{const calls=[request(`/tickets/${ticket.id}/messages`,actor.session,actor.organizationId),request(`/tickets/${ticket.id}/activity`,actor.session,actor.organizationId),request(`/tickets/${ticket.id}/attachments`,actor.session,actor.organizationId)];if(staff)calls.push(request(`/tickets/${ticket.id}/notes`,actor.session,actor.organizationId));Promise.all(calls).then(([nextMessages,nextActivities,nextAttachments,nextNotes])=>{setMessages(nextMessages as Message[]);setActivities(nextActivities as Activity[]);setAttachments(nextAttachments as Attachment[]);setNotes((nextNotes??[]) as Note[]);}).catch(cause=>setNotice(cause instanceof Error?cause.message:'دریافت اطلاعات تیکت ناموفق بود.'));};
  useEffect(()=>{load();if(manager){Promise.all([request('/tickets/assignees',actor.session,actor.organizationId),request('/tickets/tags',actor.session,actor.organizationId)]).then(([people,nextTags])=>{setAssignees(people as Person[]);setTags(nextTags as TicketTag[]);}).catch(()=>undefined);}},[ticket.id,actor.organizationId]);

  const conversation=useMemo(()=>[...messages.map(item=>({...item,kind:'message' as const})),...notes.map(item=>({...item,kind:'note' as const}))].sort((a,b)=>a.created_at.localeCompare(b.created_at)),[messages,notes]);
  const selectTab=(next:Tab)=>{const params=new URLSearchParams(searchParams);params.set('tab',next);setSearchParams(params,{replace:true});};
  const tabRefs=useRef<Record<Tab,HTMLButtonElement|null>>({conversation:null,details:null,activity:null});
  const tabKeys=(event:KeyboardEvent<HTMLButtonElement>,current:Tab)=>{const order:Tab[]=['conversation','details','activity'];let index=order.indexOf(current);if(event.key==='Home')index=0;else if(event.key==='End')index=order.length-1;else if(event.key==='ArrowLeft')index=(index+1)%order.length;else if(event.key==='ArrowRight')index=(index-1+order.length)%order.length;else return;event.preventDefault();const next=order[index];selectTab(next);tabRefs.current[next]?.focus();};
  const upload=async(attachment:File)=>{const response=await request(`/tickets/${ticket.id}/attachments/upload-requests`,actor.session,actor.organizationId,{method:'POST',body:JSON.stringify({filename:attachment.name,contentType:attachment.type,byteSize:attachment.size})}) as {attachment:{id:string};uploadUrl:string};const put=await fetch(response.uploadUrl,{method:'PUT',headers:{'content-type':attachment.type},body:attachment});if(!put.ok)throw new Error('بارگذاری فایل ناموفق بود.');await request(`/tickets/${ticket.id}/attachments/${response.attachment.id}/complete`,actor.session,actor.organizationId,{method:'POST'});};
  const submitReply=async(event:FormEvent)=>{
    event.preventDefault();
    if(replyPending.current||busy||!body.trim()||(channel==='message'&&file&&failedFile))return;
    replyPending.current=true;setBusy(true);setNotice('');
    try {
      const failed=await publishTicketReply(channel,body,file,(destination,text)=>request(
        `/tickets/${ticket.id}/${destination==='note'?'notes':'messages'}`,actor.session,actor.organizationId,
        {method:'POST',body:JSON.stringify({body:text})},
      ),upload);
      if(failed)setFailedFile(failed);
      drafts.current[channel]='';setBody('');setFile(null);
      if(replyFileInput.current)replyFileInput.current.value='';
      setNotice(`${channel==='note'?'یادداشت داخلی':'پاسخ'} ثبت شد.${failed?' پیوست بارگذاری نشد.':''}`);
      load();onRefresh();
    }catch(cause){setNotice(cause instanceof Error?cause.message:'ارسال پاسخ ناموفق بود.');}
    finally{replyPending.current=false;setBusy(false);}
  };
  const dismissFailedFile=()=>{setFailedFile(null);onClearInitialFailedFile?.();};
  const retryFile=async()=>{
    if(!failedFile||busy||replyPending.current||channel!=='message')return;
    replyPending.current=true;setBusy(true);
    try{await upload(failedFile);dismissFailedFile();setNotice('پیوست افزوده شد.');load();}
    catch{setNotice('بارگذاری پیوست ناموفق بود؛ پاسخ قبلاً ثبت شده است.');}
    finally{replyPending.current=false;setBusy(false);}
  };
  const download=async(id:string)=>{const result=await request(`/tickets/${ticket.id}/attachments/${id}/download`,actor.session,actor.organizationId) as {downloadUrl:string};window.open(result.downloadUrl,'_blank','noopener,noreferrer');};
  const changeStatus=async(status:string)=>{try{await request(`/tickets/${ticket.id}/status`,actor.session,actor.organizationId,{method:'POST',body:JSON.stringify({status})});setNotice('وضعیت تیکت به‌روزرسانی شد.');onRefresh();load();}catch(cause){setNotice(cause instanceof Error?cause.message:'تغییر وضعیت ناموفق بود.');}};
  const assign=async()=>{if(!assignee)return;await request(`/tickets/${ticket.id}/assignment`,actor.session,actor.organizationId,{method:'POST',body:JSON.stringify({assignedToUserId:assignee})});setNotice('مسئول تیکت تغییر کرد.');onRefresh();load();};
  const linkTag=async()=>{if(!tagId)return;await request(`/tickets/${ticket.id}/tags/${tagId}`,actor.session,actor.organizationId,{method:'POST'});setNotice('برچسب افزوده شد.');onRefresh();};
  const createTag=async()=>{if(!tagName.trim())return;const created=await request('/tickets/tags',actor.session,actor.organizationId,{method:'POST',body:JSON.stringify({name:tagName.trim(),color:'#6D5587'})}) as TicketTag;setTags([...tags,created]);setTagId(created.id);setTagName('');setNotice('برچسب ساخته شد؛ برای اتصال آن «افزودن برچسب» را بزنید.');};
  const rate=async(event:FormEvent)=>{event.preventDefault();await request(`/tickets/${ticket.id}/rating`,actor.session,actor.organizationId,{method:'POST',body:JSON.stringify({score:Number(score),comment:ratingComment})});setRatingComment('');setNotice('ارزیابی شما ثبت شد.');};
  const requestAssist=async()=>{setAssistBusy(true);try{const personal=actor.membership.workspace_type==='PERSONAL';const result=await request(personal?`/personal/support/tickets/${ticket.id}/request`:`/platform/assist/tickets/${ticket.id}/request`,actor.session,actor.organizationId,{method:'POST',body:JSON.stringify({})}) as {status:string};setNotice(result.status==='PENDING_APPROVAL'?'درخواست کمک از تیم Jupiter برای تأیید مدیر ارسال شد.':result.status==='QUEUED'?'درخواست کمک از تیم Jupiter در صف قرار گرفت؛ تا پیش از پذیرش از صفحه خدمات قابل لغو است.':'درخواست کمک از تیم Jupiter ثبت شد.');}catch(cause){setNotice(cause instanceof Error?cause.message:'ثبت درخواست پشتیبانی Jupiter ناموفق بود.');}finally{setAssistBusy(false);}};
  const customValue=(value:unknown)=>typeof value==='boolean'?(value?'بله':'خیر'):typeof value==='object'?JSON.stringify(value):String(value??'—');

  return <section className="ticket-detail-pro"><button className="back-to-tickets" type="button" onClick={onBack}><ArrowRight size={18}/> بازگشت به تیکت‌ها</button><header className="ticket-detail-header"><div><div className="ticket-kicker"><span>#{ticket.ticket_number}</span><span className={`status-badge ${ticket.status.toLowerCase()}`}>{statusLabels[ticket.status]??'نامشخص'}</span><span className={`priority-badge ${ticket.priority.toLowerCase()}`}>اولویت {priorityLabels[ticket.priority]??'نامشخص'}</span></div><h1>{ticket.title}</h1>{ticket.monitoring_origin&&<p><StatusBadge tone="info">گزارش پایش J-Assist</StatusBadge></p>}{actor.membership.workspace_type!=='PERSONAL'&&<p>رسیدگی: {ticket.assist_status?`تیم ژوپیتر — ${assistStates[ticket.assist_status]??'درخواست ثبت شده'}`:'تیم پشتیبانی سازمان'}</p>}<p><UserRound size={16}/>{ticket.assignee_display_name?`مسئول: ${ticket.assignee_display_name}`:'هنوز مسئولی تعیین نشده است.'}{ticket.resolution_due_at&&<><CalendarClock size={16}/> سررسید: {new Date(ticket.resolution_due_at).toLocaleString('fa-IR')}</>}</p></div><div className="ticket-status-actions"><ContextualHelpTrigger actor={actor} relatedFeature="TICKET_LIFECYCLE" label="راهنمای چرخهٔ تیکت"/>{!staff&&<><ContextualHelpTrigger actor={actor} relatedFeature="JUPITER_ASSIST" label="راهنمای پشتیبانی Jupiter"/>{actor.membership.workspace_type==='PERSONAL'?<Button type="button" variant="secondary" loading={assistBusy} onClick={()=>void requestAssist()}>درخواست کمک از تیم Jupiter</Button>:<TicketAssistRequest actor={actor} ticketId={ticket.id}/>}</>}{staff&&ticket.status==='OPEN'&&<Button type="button" onClick={()=>void changeStatus('IN_PROGRESS')}>شروع رسیدگی</Button>}{staff&&['OPEN','IN_PROGRESS','WAITING_FOR_REQUESTER'].includes(ticket.status)&&<Button type="button" variant="secondary" onClick={()=>void changeStatus('RESOLVED')}>حل شد</Button>}{!staff&&['RESOLVED','CLOSED'].includes(ticket.status)&&<Button type="button" variant="secondary" onClick={()=>void changeStatus('OPEN')}>بازگشایی</Button>}</div></header>{ticket.monitoring_origin&&<MonitoringStatus monitoring={ticket.monitoring} onRefresh={onRefresh} onReview={staff&&tab!=="details"?()=>selectTab("details"):undefined}/>}<div className="ticket-tabs" role="tablist" aria-label="بخش‌های تیکت"><button ref={element=>{tabRefs.current.conversation=element;}} id="ticket-tab-conversation" aria-controls="ticket-panel-conversation" tabIndex={tab==='conversation'?0:-1} role="tab" aria-selected={tab==='conversation'} onKeyDown={event=>tabKeys(event,'conversation')} onClick={()=>selectTab('conversation')}><MessageSquareText size={17}/>گفتگو <span>{conversation.length}</span></button><button ref={element=>{tabRefs.current.details=element;}} id="ticket-tab-details" aria-controls="ticket-panel-details" tabIndex={tab==='details'?0:-1} role="tab" aria-selected={tab==='details'} onKeyDown={event=>tabKeys(event,'details')} onClick={()=>selectTab('details')}><Workflow size={17}/>جزئیات</button><button ref={element=>{tabRefs.current.activity=element;}} id="ticket-tab-activity" aria-controls="ticket-panel-activity" tabIndex={tab==='activity'?0:-1} role="tab" aria-selected={tab==='activity'} onKeyDown={event=>tabKeys(event,'activity')} onClick={()=>selectTab('activity')}><CalendarClock size={17}/>فعالیت <span>{activities.length}</span></button></div>{notice&&<p className="ticket-notice" role="status">{notice}</p>}{tab==='conversation'&&<section id="ticket-panel-conversation" aria-labelledby="ticket-tab-conversation" className="conversation-tab" role="tabpanel"><div className="conversation-stream">{conversation.map(item=><article key={`${item.kind}-${item.id}`} className={`conversation-item ${item.kind}`}><div className="conversation-avatar" aria-hidden="true">{item.author_display_name?.slice(0,1)??'ژ'}</div><div><header><strong>{item.author_display_name??'کاربر ژوپیتر'}</strong>{item.kind==='note'&&<span>یادداشت داخلی</span>}<time>{new Date(item.created_at).toLocaleString('fa-IR')}</time></header><p>{item.body}</p></div></article>)}{conversation.length===0&&<EmptyState title="گفتگویی آغاز نشده است" body="پاسخ یا توضیح جدید خود را از کادر پایین ارسال کنید."/>}</div><form className="reply-composer" onSubmit={submitReply}>{staff&&<div className="reply-channel" role="group" aria-label="نوع پاسخ"><button type="button" aria-pressed={channel==='message'} disabled={busy} onClick={()=>selectChannel('message')}>پاسخ عمومی</button><button type="button" aria-pressed={channel==='note'} disabled={busy} onClick={()=>selectChannel('note')}>یادداشت داخلی</button></div>}<p className="hint" id="reply-audience">{channel==='note'?'فقط تیم پشتیبانی مجاز این یادداشت را می‌بیند. پیوست در این حالت در دسترس نیست.':'درخواست‌کننده می‌تواند این پاسخ و پیوست آن را ببیند.'}</p><label>{channel==='note'?'متن یادداشت داخلی':'متن پاسخ عمومی'}<textarea dir="auto" aria-describedby="reply-audience" disabled={busy} value={body} onChange={event=>setBody(event.target.value)} placeholder={channel==='note'?'اطلاعات داخلی تیم را بنویسید…':'پاسخ خود را بنویسید…'} required/></label><div className="reply-actions">{channel==='message'&&!failedFile&&<label className="composer-file"><Paperclip size={17}/><span>{file?file.name:'پیوست'}</span><input type="file" ref={replyFileInput} disabled={busy} onChange={(event:ChangeEvent<HTMLInputElement>)=>setFile(event.target.files?.[0]??null)}/></label>}<Button type="submit" loading={busy}><Send size={16}/>{channel==='note'?'ثبت یادداشت داخلی':'ارسال پاسخ عمومی'}</Button></div></form>{channel==='message'&&failedFile&&<div className="inline-actions"><span dir="auto">{failedFile.name}</span><Button type="button" variant="secondary" disabled={busy} onClick={()=>void retryFile()}>تلاش مجدد فقط برای پیوست</Button><Button type="button" variant="ghost" disabled={busy} onClick={dismissFailedFile}>صرف‌نظر از پیوست</Button></div>}</section>}{tab==='details'&&<section id="ticket-panel-details" aria-labelledby="ticket-tab-details" className="details-tab" role="tabpanel">{staff&&<PlatformEvidenceReview key={ticket.id} actor={actor} ticketId={ticket.id}/>}<div className="ticket-detail-grid">{!ticket.monitoring_origin&&ticket.monitoring&&<MonitoringStatus monitoring={ticket.monitoring}/>}<Card><h2>اطلاعات درخواست</h2><dl><div><dt>شرح درخواست</dt><dd>{ticket.description||'شرحی ثبت نشده است.'}</dd></div><div><dt>درخواست‌کننده</dt><dd>{ticket.requester_display_name??'—'}</dd></div><div><dt>دسته‌بندی</dt><dd>{ticket.category_name??'—'}</dd></div><div><dt>واحد مرتبط</dt><dd>{ticket.department_name??'—'}</dd></div><div><dt>مکان</dt><dd>{ticket.location_name??'—'}</dd></div><div><dt>زمان ثبت</dt><dd>{new Date(ticket.created_at).toLocaleString('fa-IR')}</dd></div>{ticket.custom_fields?.map(field=><div key={field.key}><dt>{field.label}</dt><dd>{customValue(field.value)}</dd></div>)}</dl></Card><Card><h2>پیوست‌ها</h2><label className="controlled-file"><FilePlus2 size={17}/><span>افزودن پیوست قابل مشاهده برای درخواست‌کننده</span><input type="file" onChange={async event=>{const attachment=event.target.files?.[0];if(!attachment)return;setBusy(true);try{await upload(attachment);setNotice('پیوست افزوده شد.');load();}catch(cause){setNotice(cause instanceof Error?cause.message:'بارگذاری ناموفق بود.');}finally{setBusy(false);event.target.value='';}}} disabled={busy}/></label><div className="attachment-list">{attachments.map(attachment=><button type="button" key={attachment.id} onClick={()=>void download(attachment.id)}><Paperclip size={16}/><span>{attachment.original_filename}<small>{Math.ceil(Number(attachment.byte_size)/1024)} KB</small></span></button>)}{attachments.length===0&&<p className="hint">پیوستی ثبت نشده است.</p>}</div></Card>{manager&&<Card className="management-card"><h2>مدیریت تیکت</h2><label>واگذاری<select value={assignee} onChange={event=>setAssignee(event.target.value)}><option value="">یک کارشناس انتخاب کنید</option>{assignees.map(person=><option key={person.id} value={person.id}>{person.display_name}</option>)}</select></label><Button type="button" onClick={()=>void assign()}>ثبت واگذاری</Button><label>برچسب<select value={tagId} onChange={event=>setTagId(event.target.value)}><option value="">یک برچسب انتخاب کنید</option>{tags.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label><Button type="button" variant="secondary" onClick={()=>void linkTag()}><Tag size={16}/>افزودن برچسب</Button><label>برچسب جدید<input dir="auto" value={tagName} onChange={event=>setTagName(event.target.value)} placeholder="مثلاً نیازمند بررسی"/></label><Button type="button" variant="ghost" onClick={()=>void createTag()}>ساخت برچسب</Button></Card>}{!staff&&<AiAssistant actor={actor} ticket={ticket} onRefresh={onRefresh}/>}</div>{!staff&&['RESOLVED','CLOSED'].includes(ticket.status)&&<Card><form className="rating-form" onSubmit={event=>rate(event).catch(cause=>setNotice(cause.message))}><h2>ارزیابی رسیدگی</h2><label>امتیاز<select dir="ltr" value={score} onChange={event=>setScore(event.target.value)}>{[5,4,3,2,1].map(value=><option key={value} value={value}>{value} از ۵</option>)}</select></label><label>نظر شما<textarea dir="auto" value={ratingComment} onChange={event=>setRatingComment(event.target.value)}/></label><Button>ثبت ارزیابی</Button></form></Card>}</section>}{tab==='activity'&&<section id="ticket-panel-activity" aria-labelledby="ticket-tab-activity" className="activity-tab" role="tabpanel"><div className="activity-timeline">{activities.map(item=><article key={item.id}><span className="activity-marker"/><div><strong>{activityLabels[item.activity_type]??'رویداد تیکت'}</strong><p>{item.actor_display_name?`توسط ${item.actor_display_name}`:'توسط سامانه'}</p><time>{new Date(item.created_at).toLocaleString('fa-IR')}</time></div></article>)}{activities.length===0&&<EmptyState title="فعالیتی ثبت نشده است" body="تغییرات وضعیت و واگذاری در این بخش ثبت می‌شوند."/>}</div></section>}</section>;
}

const observedStates = {
  up: 'بازگشت سرویس مشاهده شد',
  down: 'قطعی سرویس مشاهده شد',
  degraded: 'افت عملکرد سرویس مشاهده شد',
};

function MonitoringStatus({monitoring,onReview,onRefresh}: {monitoring: Ticket['monitoring'];onReview?:()=>void;onRefresh?:()=>void}) {
  const expiry=monitoring ? Date.parse(monitoring.fresh_until) : 0;
  const [stamp,setStamp]=useState(Date.now);
  useEffect(()=>{
    const remaining=expiry-Date.now();
    const timer=remaining>0 ? setTimeout(()=>setStamp(Date.now()),Math.min(remaining+10,2_147_483_647)) : undefined;
    setStamp(Date.now());
    return ()=>clearTimeout(timer);
  },[expiry]);
  const fresh=!!monitoring && expiry>stamp && expiry>Date.now();
  const lastResult = monitoring ? observedStates[monitoring.status] : null;
  return <Card className="platform-ticket-monitoring">
    <div>
      <h2>وضعیت پایش سرویس</h2>
      <div role="status">
        <StatusBadge tone={!fresh?'neutral':monitoring.status==='up'?'info':'warning'}>
          {fresh ? lastResult : 'دادهٔ تازه در دسترس نیست'}
        </StatusBadge>
        {monitoring && <p>
          {fresh ? 'زمان مشاهده' : <>آخرین نتیجهٔ ثبت‌شده <strong>{lastResult}</strong> در</>}{' '}
          <time dateTime={monitoring.observed_at}>{new Date(monitoring.observed_at).toLocaleString('fa-IR')}</time>
        </p>}
      </div>
      <p>وضعیت رسیدگی تیکت جداگانه بالای صفحه نمایش داده می‌شود.</p>
    </div>
    <div className="platform-ticket-monitoring-actions">
      {onRefresh && <Button type="button" variant="ghost" onClick={onRefresh}>تازه‌سازی وضعیت پایش</Button>}
      {onReview && <Button type="button" variant="secondary" onClick={() => {
        onReview();
        requestAnimationFrame(() => document.getElementById('ticket-tab-details')?.focus());
      }}>رفتن به بررسی فنی در جزئیات</Button>}
    </div>
  </Card>;
}
