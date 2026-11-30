import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Actor } from './App';
import { request } from './App';
import { createLatestResultGuard } from './workspaceState';
import { formatReportDate as jalali, recentReportRange, reportQuery, reportRangeError, type ReportRange } from './reportRange';
import { Button } from './ui';

type Summary={total_tickets:number;active_tickets:number;completed_tickets:number;average_satisfaction:string|null;sla_breaches:number};
type Row={label:string;count:number};
type Breakdown={status:Row[];priority:Row[];tags:(Row&{kind:string})[];trend:{day:string;created:number;completed:number}[];tickets:{ticket_number:number;title:string;status:string;priority:string;created_at:string}[]};
type Applied={range:ReportRange;summary:Summary;breakdown:Breakdown};
const labels:Record<string,string>={DRAFT:'پیش‌نویس',OPEN:'باز',IN_PROGRESS:'در حال رسیدگی',WAITING_FOR_REQUESTER:'منتظر پاسخ',RESOLVED:'حل‌شده',CLOSED:'بسته',LOW:'کم',NORMAL:'عادی',HIGH:'بالا',URGENT:'فوری'};
const tagKindLabels:Record<string,string>={DOMAIN:'حوزه',SERVICE_ASSET:'خدمت یا تجهیز',ISSUE_TYPE:'نوع مسئله',IMPACT_SCOPE:'دامنه اثر',CONTEXT:'زمینه',OTHER:'سایر'};
const number=(value:number)=>value.toLocaleString('fa-IR');

export function ReportsPro({actor}:{actor:Actor}){
  return <ScopedReports key={JSON.stringify([actor.session.user.id,actor.session.accessToken,actor.organizationId])} actor={actor}/>;
}
function ScopedReports({actor}:{actor:Actor}){
  const [draft,setDraft]=useState(()=>recentReportRange(30)),[applied,setApplied]=useState<Applied|null>(null);
  const [loading,setLoading]=useState(true),[exporting,setExporting]=useState(false);
  const [validation,setValidation]=useState(''),[loadError,setLoadError]=useState(''),[exportError,setExportError]=useState('');
  const guard=useRef(createLatestResultGuard()).current;
  const exportGuard=useRef(createLatestResultGuard()).current;
  const load=async(range:ReportRange)=>{
    const invalid=reportRangeError(range);
    setValidation(invalid);
    if(invalid)return;
    const current=guard.begin(),query=reportQuery(range);
    setLoading(true);setLoadError('');setExportError('');
    try{
      const [summary,breakdown]=await Promise.all([
        request(`/reports/summary?${query}`,actor.session,actor.organizationId) as Promise<Summary>,
        request(`/reports/breakdown?${query}`,actor.session,actor.organizationId) as Promise<Breakdown>,
      ]);
      if(current())setApplied({range,summary,breakdown});
    }catch{if(current())setLoadError('گزارش این بازه بارگذاری نشد؛ دوباره تلاش کنید.');}
    finally{if(current())setLoading(false);}
  };
  useEffect(()=>{void load(draft);return ()=>{guard.invalidate();exportGuard.invalidate();};},[]);
  const apply=(event:FormEvent)=>{event.preventDefault();void load(draft);};
  const exportCsv=async()=>{
    if(!applied||loading||exporting)return;
    const {range}=applied,current=exportGuard.begin();
    setExporting(true);setExportError('');
    try{
      const csv=await request(`/reports/export?${reportQuery(range)}`,actor.session,actor.organizationId,undefined,'text');
      if(typeof csv!=='string')throw new Error('Invalid CSV');
      if(!current())return;
      const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
      const link=document.createElement('a');link.href=url;link.download=`jupiter-report-${range.from}-to-${range.to}.csv`;
      link.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch{if(current())setExportError('خروجی CSV دریافت نشد؛ دوباره تلاش کنید.');}
    finally{if(current())setExporting(false);}
  };
  const edit=(key:keyof ReportRange,value:string)=>{setValidation('');setDraft(previous=>({...previous,[key]:value}));};
  const changed=applied&&(applied.range.from!==draft.from||applied.range.to!==draft.to);
  const {summary,breakdown}=applied??{};
  const maximum=Math.max(1,...(breakdown?.trend.flatMap(row=>[row.created,row.completed])??[]));
  return <section className="page reports-pro">
    <header className="page-intro"><div><p className="eyebrow">گزارش عملیاتی</p><h2>عملکرد خدمات</h2><p>روند، وضعیت، اولویت و هشتگ‌های پرتکرار.</p></div>
      <Button variant="secondary" type="button" onClick={()=>void exportCsv()} loading={exporting} disabled={!applied||loading}>دریافت CSV بازهٔ نمایش‌داده‌شده</Button>
    </header>
    <form className="card report-controls" aria-label="بازهٔ گزارش" onSubmit={apply} noValidate>
      <div className="range-presets inline-actions">{[7,30].map(days=><Button key={days} variant="secondary" type="button" onClick={()=>{setValidation('');setDraft(recentReportRange(days));}}>{number(days)} روز اخیر</Button>)}</div>
      <label>از تاریخ<input aria-label="از تاریخ" dir="ltr" type="date" value={draft.from} onChange={event=>edit('from',event.target.value)} aria-invalid={Boolean(validation)} aria-describedby="report-date-hint report-date-from"/><small id="report-date-from">{jalali(draft.from)}</small></label>
      <label>تا تاریخ<input aria-label="تا تاریخ" dir="ltr" type="date" value={draft.to} onChange={event=>edit('to',event.target.value)} aria-invalid={Boolean(validation)} aria-describedby="report-date-hint report-date-to"/><small id="report-date-to">{jalali(draft.to)}</small></label>
      <Button type="submit" disabled={exporting}>اعمال بازه</Button>
      <p id="report-date-hint" className={validation?'error':'hint'} role={validation?'alert':undefined}>{validation||'ورودی‌ها میلادی‌اند؛ معادل شمسی زیر هر تاریخ نمایش داده می‌شود. بازه شامل هر دو روز و بر مبنای UTC است.'}</p>
    </form>
    {changed&&!loading&&<p className="hint">بازهٔ ویرایش‌شده هنوز اعمال نشده است.</p>}
    {loading&&<p role="status">در حال تولید گزارش…</p>}
    {loadError&&<p role="alert" className="error">{loadError}</p>}
    {exportError&&<p role="alert" className="error">{exportError}</p>}
    {applied&&<p className="notice" role="status">بازهٔ نمایش و CSV: {jalali(applied.range.from)} تا {jalali(applied.range.to)}</p>}
    {summary&&<div className="metric-grid">
      <Metric label="کل تیکت‌ها" value={number(summary.total_tickets)} hint="در بازهٔ نمایش"/>
      <Metric label="فعال" value={number(summary.active_tickets)} hint="نیازمند پیگیری"/>
      <Metric label="تکمیل‌شده" value={number(summary.completed_tickets)} hint="حل یا بسته"/>
      <Metric label="رضایت" value={summary.average_satisfaction??'—'} hint={`نقض SLA: ${number(summary.sla_breaches)}`}/>
    </div>}
    {breakdown&&<>
      <div className="report-grid">
        <Distribution title="بر اساس وضعیت" rows={breakdown.status}/>
        <Distribution title="بر اساس اولویت" rows={breakdown.priority}/>
        <Distribution title="هشتگ‌های پرتکرار" rows={breakdown.tags} kind/>
      </div>
      <section className="card"><h3>روند روزانه</h3><p className="hint">ستون بنفش: ایجاد · ستون سبز: تکمیل</p>
        <div className="trend-chart" aria-hidden="true">{breakdown.trend.map(row=><div className="trend-day" key={row.day}>
          <div className="trend-bars"><i className="created" style={{height:`${row.created/maximum*100}%`}}/><i className="completed" style={{height:`${row.completed/maximum*100}%`}}/></div><small>{jalali(row.day)}</small>
        </div>)}</div>
        {breakdown.trend.length?<details><summary>جدول روند روزانه</summary><div className="table-wrap"><table aria-label="روند روزانه"><thead><tr><th>روز</th><th>ایجاد</th><th>تکمیل</th></tr></thead><tbody>{breakdown.trend.map(row=><tr key={row.day}><td>{jalali(row.day)}</td><td>{number(row.created)}</td><td>{number(row.completed)}</td></tr>)}</tbody></table></div></details>:<p className="hint">داده‌ای برای روند وجود ندارد.</p>}
      </section>
      <section className="card"><h3>تیکت‌های بازه</h3><div className="table-wrap"><table><thead><tr><th>شماره</th><th>عنوان</th><th>وضعیت</th><th>اولویت</th><th>ایجاد</th></tr></thead><tbody>
        {breakdown.tickets.map(ticket=><tr key={ticket.ticket_number}><td><bdi dir="ltr">#{ticket.ticket_number}</bdi></td><td>{ticket.title}</td><td>{labels[ticket.status]??'نامشخص'}</td><td>{labels[ticket.priority]??'نامشخص'}</td><td>{jalali(ticket.created_at)}</td></tr>)}
        {!breakdown.tickets.length&&<tr><td colSpan={5}>تیکتی در این بازه نیست.</td></tr>}
      </tbody></table></div></section>
    </>}
  </section>;
}
function Metric({label,value,hint}:{label:string;value:string;hint:string}){
  return <article className="metric-card"><span>{label}</span><strong>{value}</strong><small>{hint}</small></article>;
}
function Distribution({title,rows,kind=false}:{title:string;rows:(Row&{kind?:string})[];kind?:boolean}){
  const max=Math.max(1,...rows.map(row=>row.count));
  return <section className="card distribution"><h3>{title}</h3>{rows.map(row=><div className="distribution-row" key={`${row.kind??''}:${row.label}`}>
    <span>{kind?<>{tagKindLabels[row.kind??'']??'سایر'} · <bdi>#{row.label}</bdi></>:labels[row.label]??'نامشخص'}</span>
    <div aria-hidden="true"><i style={{width:`${row.count/max*100}%`}}/></div><strong>{number(row.count)}</strong>
  </div>)}{!rows.length&&<p className="hint">داده‌ای وجود ندارد.</p>}</section>;
}
