import { PlatformConnection } from './PlatformConnection';
import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import type { Actor } from './App';
import { request } from './App';
import { Alert, Button, LoadingState, StatusBadge } from './ui';

import { LatestReview } from './PlatformEvidenceReview';
type Overview = {
  urgent:number;
  setup?: {members:number;inactive:number;sites:number;services:number};
  reviewed?: {id:string;title:string;ticket_number:number};
  replies?:Array<{id:string;ticket_number:number;title:string;excerpt:string;created_at:string}>;
 total:number;active:number;in_progress:number;waiting:number;completed:number;unassigned:number;at_risk:number;recent:Array<{id:string;ticket_number:number;title:string;status:string;priority:string;updated_at:string;assignee_display_name?:string}> };
const labels: Record<string,string> = { OPEN:'باز',IN_PROGRESS:'در حال رسیدگی',WAITING_FOR_REQUESTER:'منتظر پاسخ',RESOLVED:'حل‌شده',CLOSED:'بسته' };

export function DashboardPro(props:{actor:Actor;staff:boolean}) {
  const {actor}=props;
  return <RoleHome key={[actor.organizationId,actor.session.user.id,...actor.membership.role_codes].join('/')} {...props}/>;
}

function RoleHome({actor,staff}:{actor:Actor;staff:boolean}) {
  const [data,setData]=useState<Overview|null>(null);
  const [error,setError]=useState('');
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    setError('');
    request('/dashboard/overview',actor.session,actor.organizationId,{signal:controller.signal})
      .then(result=>{if(!controller.signal.aborted)setData(result);})
      .catch(()=>{if(!controller.signal.aborted)setError('دریافت نمای عملیاتی ناموفق بود. دوباره تلاش کنید.');});
    return ()=>controller.abort();
  },[actor.session,actor.organizationId,attempt]);
  const admin=actor.membership.role_codes.includes('ORG_ADMIN');
  const manager=admin || actor.membership.role_codes.includes('SUPERVISOR');
  const cards:[string,number,string][] = !data ? [] : staff ? [
    ['نیازمند رسیدگی',data.active-data.waiting,'open'],['فوری',data.urgent,'urgent'],
    ['منتظر پاسخ درخواست‌کننده',data.waiting,'waiting'],['در حال رسیدگی',data.in_progress,'working']
  ] : [['در انتظار پاسخ شما',data.waiting,'waiting'],['در حال رسیدگی',data.in_progress,'working'],
    ['حل یا بسته‌شده',data.completed,'completed'],['همه درخواست‌ها',data.total,'all']];
  return <section className="page dashboard-pro" data-testid="role-home">
    <div className="page-intro"><div><p className="eyebrow">{actor.membership.organization_name}</p>
      <h1>{admin?'وضعیت خدمات سازمان':staff?'صف کار و اولویت‌های تیم':'درخواست‌های شما'}</h1>
      <p>{!staff ? 'درخواست‌های من و پاسخ‌های تازه' : manager ? 'اولویت رسیدگی و تقسیم کار تیم' : 'تیکت‌های واگذارشده به شما'}</p></div>
      <NavLink className="button-link" to={staff?'/tickets?view=open':'/tickets?compose=1'}>{staff?'باز کردن صف کاری':'ثبت درخواست جدید'}</NavLink></div>
    {error ? <Alert variant="danger" title="نمای عملیاتی بارگذاری نشد" action={<Button type="button" onClick={()=>retry(n=>n+1)}>تلاش مجدد</Button>}>{error}</Alert>
      : !data ? <LoadingState label="در حال آماده‌سازی نمای عملیاتی…"/> : <>
      {!staff && data.waiting>0 && <NavLink className="risk-banner" to="/tickets?view=waiting">{data.waiting} درخواست منتظر پاسخ شماست · مشاهده و پاسخ</NavLink>}
      {staff && <section className="home-actions" aria-label="اولویت‌های رسیدگی">
        {data.urgent>0 && <NavLink to="/tickets?view=urgent">ابتدا {data.urgent} تیکت فوری را بررسی کنید</NavLink>}
        <span>{data.unassigned} تیکت بدون مسئول در سازمان · {manager?<NavLink to="/tickets?view=unassigned">بررسی واگذاری</NavLink>:'واگذاری با سرپرست است'}</span>
        <span>{data.at_risk} تیکت در آستانه سررسید SLA</span>
      </section>}
      <div className="metric-grid actionable-metrics">{cards.map(([label,value,to])=>
        <NavLink className="metric-card" key={to} to={'/tickets?view='+to}><span>{label}</span><strong>{value}</strong><small>مشاهده تیکت‌های مرتبط ←</small></NavLink>)}</div>
      {admin && data.setup && <section className="card home-actions" aria-label="راه‌اندازی سازمان">
        <h2>راه‌اندازی سازمان</h2>
        <NavLink to="/admin/members">{data.setup.members} عضو فعال و {data.setup.inactive} عضو غیرفعال{data.setup.members<2?' · افزودن همکار':''}</NavLink>
        <NavLink to="/admin/catalog">{data.setup.services} دستهٔ خدمات و {data.setup.sites} محل{(!data.setup.services || !data.setup.sites)?' · تکمیل کاتالوگ':''}</NavLink>
      </section>}
      {!staff && <section className="card home-replies"><h2>آخرین پاسخ‌ها</h2>
        {data.replies?.length ? data.replies.map(r=><NavLink key={r.id+r.created_at} to={'/tickets/'+r.id}>
          <strong>#{r.ticket_number} · {r.title}</strong> · {new Date(r.created_at).toLocaleString('fa-IR')}<p dir="auto">{r.excerpt}</p></NavLink>) : <p>هنوز پاسخی دریافت نکرده‌اید.</p>}
        <NavLink to="/tickets?view=all">پیگیری درخواست‌های من</NavLink>
      </section>}
      {staff && <section className="card"><h2>آخرین بررسی فنی</h2>
        {data.reviewed ? <><NavLink to={'/tickets/'+data.reviewed.id+'?tab=details'}>#{data.reviewed.ticket_number} · {data.reviewed.title}</NavLink>
          <LatestReview key={data.reviewed.id} actor={actor} ticketId={data.reviewed.id}/></> : <p>بررسی قابل نمایشی در دسترس نیست.</p>}
      </section>}
    </>}
    <PlatformConnection actor={actor}/>
    {!error && data && <>
      <section className="card recent-work"><div className="section-heading"><div><h2 id="recent-work-title">آخرین فعالیت‌ها</h2><p className="hint">تا ۸ تیکت به‌روز شده اخیر</p></div><NavLink to="/tickets">همه تیکت‌ها</NavLink></div><div className="table-wrap" role="region" aria-labelledby="recent-work-title" tabIndex={0}><table><thead><tr><th>شماره</th><th>عنوان</th><th>وضعیت</th><th>مسئول</th><th>به‌روزرسانی</th></tr></thead><tbody>{data.recent.map((ticket)=><tr key={ticket.id}><td>#{ticket.ticket_number}</td><td><NavLink to={"/tickets/"+ticket.id}>{ticket.title}</NavLink></td><td><StatusBadge tone={ticket.status==='RESOLVED'||ticket.status==='CLOSED'?'success':ticket.status==='WAITING_FOR_REQUESTER'?'warning':ticket.status==='IN_PROGRESS'?'info':'neutral'}>{labels[ticket.status]??'نامشخص'}</StatusBadge></td><td>{ticket.assignee_display_name??'بدون مسئول'}</td><td>{new Date(ticket.updated_at).toLocaleString('fa-IR')}</td></tr>)}{!data.recent.length&&<tr><td colSpan={5}>فعالیتی ثبت نشده است.</td></tr>}</tbody></table></div></section>
    </>}
  </section>;
}
