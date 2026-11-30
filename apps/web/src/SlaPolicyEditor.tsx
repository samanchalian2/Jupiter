import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Actor } from './App';
import { request } from './App';
import { AdminPanel } from './AdminLayout';
import { Button } from './ui';
import { createLatestResultGuard } from './workspaceState';

type Policy={id:string;name:string;priority:string;first_response_minutes:number;resolution_minutes:number;warning_minutes:number;escalation_role:string;is_active:boolean};
const priorities=[['LOW','کم'],['NORMAL','عادی'],['HIGH','بالا'],['URGENT','فوری']];
const initial={name:'پشتیبانی عادی',priority:'NORMAL',firstResponseMinutes:60,resolutionMinutes:480,warningMinutes:30,escalationRole:'SUPERVISOR',isActive:true};
const priorityLabel=(key:string)=>priorities.find(([value])=>value===key)?.[1]??key;
export function SlaPolicyEditor({actor,onNotice}:{actor:Actor;onNotice:(text:string)=>void}){
  const [policies,setPolicies]=useState<Policy[]>([]);
  const [form,setForm]=useState<typeof initial|null>(null);
  const [busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
  const [loadError,setLoadError]=useState(''),[saveError,setSaveError]=useState('');
  const guard=useRef(createLatestResultGuard()).current;
  const panelTitle=useRef<HTMLHeadingElement>(null);
  const trigger=useRef<HTMLButtonElement|null>(null);
  const load=async()=>{
    const current=guard.begin();
    setLoading(true);setLoadError('');
    try{
      const data=await request('/sla/policies',actor.session,actor.organizationId) as Policy[];
      if(current())setPolicies(data);
    }catch{if(current())setLoadError('دریافت سیاست‌ها ناموفق بود.');}
    finally{if(current())setLoading(false);}
  };
  useEffect(()=>{setForm(null);void load();return ()=>guard.invalidate();},[actor.organizationId,actor.session.accessToken]);
  const edit=(priority:string,button:HTMLButtonElement)=>{
    trigger.current=button;
    const policy=policies.find(item=>item.priority===priority);
    setSaveError('');
    setForm(policy?{
      name:policy.name,priority:policy.priority,firstResponseMinutes:policy.first_response_minutes,
      resolutionMinutes:policy.resolution_minutes,warningMinutes:policy.warning_minutes,
      escalationRole:policy.escalation_role,isActive:policy.is_active,
    }:{...initial,priority,name:`پشتیبانی ${priorityLabel(priority)}`});
  };
  useEffect(()=>{if(form?.priority)panelTitle.current?.focus();},[form?.priority]);
  const save=async(event:FormEvent)=>{
    event.preventDefault();if(!form||busy)return;
    setBusy(true);setSaveError('');
    try{
      await request('/sla/policies',actor.session,actor.organizationId,{method:'POST',body:JSON.stringify(form)});
      onNotice(`سیاست اولویت «${priorityLabel(form.priority)}» ذخیره شد.`);
      setForm(null);
      await load();
    }catch(cause){setSaveError(cause instanceof Error?cause.message:'ذخیرهٔ سیاست ناموفق بود.');}
    finally{setBusy(false);}
  };
  return <AdminPanel title="سیاست‌های SLA" description="برای هر اولویت، مهلت پاسخ و حل درخواست را بر حسب دقیقه تعیین کنید.">
    {loading&&<p role="status" className="hint">در حال دریافت سیاست‌ها…</p>}
    {loadError&&<div className="inline-actions"><p role="alert" className="error">{loadError}</p><Button type="button" variant="secondary" onClick={()=>void load()}>تلاش مجدد</Button></div>}
    {!loading&&!loadError&&<div className="table-wrap responsive-platform-table"><table aria-label="سیاست‌های SLA">
      <thead><tr><th>اولویت</th><th>وضعیت</th><th>پاسخ (دقیقه)</th><th>حل (دقیقه)</th><th>عملیات</th></tr></thead>
      <tbody>{priorities.map(([key,label])=>{
        const current=policies.find(policy=>policy.priority===key);
        return <tr key={key}><td data-label="اولویت">{label}</td>
          <td data-label="وضعیت">{current?(current.is_active?'فعال':'غیرفعال'):'تنظیم‌نشده'}</td>
          <td data-label="پاسخ (دقیقه)">{current?.first_response_minutes.toLocaleString('fa-IR')??'—'}</td>
          <td data-label="حل (دقیقه)">{current?.resolution_minutes.toLocaleString('fa-IR')??'—'}</td>
          <td data-label="عملیات"><Button variant="secondary" type="button" disabled={busy} onClick={event=>edit(key,event.currentTarget)} aria-expanded={form?.priority===key} aria-label={`تنظیم SLA اولویت ${label}`}>تنظیم</Button></td></tr>;
      })}</tbody>
    </table></div>}
    {form&&<section className="admin-task-subsection">
      <h4 ref={panelTitle} tabIndex={-1}>تنظیم اولویت {priorityLabel(form.priority)}</h4>
      <form className="admin-task-form" aria-label="تنظیم سیاست SLA" onSubmit={save}>
        <label>نام سیاست<input dir="auto" value={form.name} onChange={event=>setForm({...form,name:event.target.value})} minLength={2} maxLength={120} required/></label>
        <label>پاسخ اولیه (دقیقه)<input dir="ltr" type="number" min={1} step={1} value={form.firstResponseMinutes} onChange={event=>setForm({...form,firstResponseMinutes:Number(event.target.value)})} required/></label>
        <label>حل درخواست (دقیقه)<input dir="ltr" type="number" min={1} step={1} value={form.resolutionMinutes} onChange={event=>setForm({...form,resolutionMinutes:Number(event.target.value)})} required/></label>
        <label>هشدار پیش از سررسید (دقیقه)<input dir="ltr" type="number" min={1} step={1} value={form.warningMinutes} onChange={event=>setForm({...form,warningMinutes:Number(event.target.value)})} required/></label>
        <label>نقش دریافت‌کنندهٔ هشدار<select value={form.escalationRole} onChange={event=>setForm({...form,escalationRole:event.target.value})}><option value="SUPERVISOR">سرپرست</option><option value="ORG_ADMIN">مدیر سازمان</option></select></label>
        <div className="admin-form-full"><label><input type="checkbox" checked={form.isActive} onChange={event=>setForm({...form,isActive:event.target.checked})}/>سیاست فعال باشد</label></div>
        {saveError&&<p className="error admin-form-full" role="alert">{saveError}</p>}
        <div className="inline-actions admin-form-full"><Button loading={busy}>ذخیرهٔ سیاست SLA</Button><Button type="button" variant="secondary" disabled={busy} onClick={()=>{setForm(null);trigger.current?.focus();}}>انصراف</Button></div>
      </form>
    </section>}
  </AdminPanel>;
}
