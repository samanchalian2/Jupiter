import { FormEvent, useEffect, useMemo, useState } from 'react';
import { requestKey } from './requestKey';
import { CheckCircle2, CircleAlert, FileText, MailCheck, RefreshCw } from 'lucide-react';
import { isSessionResponse } from './authenticationResult';
import { Button, ConfirmDialog } from './ui';
import { canUseLocalVerification, verificationDeliveryMessage, type VerificationDeliveryStatus } from './onboardingExperience';

type Membership = { organization_id: string; organization_name?: string; role_codes: string[] };
export type PublicSession = { accessToken: string; user: { displayName: string; email: string | null; platformAdmin?: boolean; memberships: Membership[] } };
type ApiRequest = (path: string, session: PublicSession, organizationId: string, init?: RequestInit) => Promise<unknown>;
type ApplicationStatus = 'DRAFT' | 'SUBMITTED' | 'UNDER_REVIEW' | 'NEEDS_INFORMATION' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
type Application = { id: string; organizationName: string; preferredSlug: string | null; contactName: string; contactPhone: string | null; details: Record<string, unknown>; status: ApplicationStatus; createdAt: string; updatedAt: string; submittedAt: string | null; reviewNote: string | null; reviewedAt: string | null; assignedSlug: string | null };
type AccountStatus = { email: string; emailVerified: boolean; verificationDeliveryStatus: 'DELIVERED' | 'PENDING_CONFIGURATION' | 'FAILED' };
type ApplicationPayload = { organizationName: string; preferredSlug?: string; contactName: string; contactPhone?: string; details: Record<string, unknown> };

const api = import.meta.env.VITE_API_URL ?? '/api/v1';
const applicationLabels: Record<ApplicationStatus, string> = {
  DRAFT: 'پیش‌نویس', SUBMITTED: 'ارسال‌شده', UNDER_REVIEW: 'در حال بررسی', NEEDS_INFORMATION: 'نیازمند اطلاعات', APPROVED: 'تأییدشده', REJECTED: 'ردشده', CANCELLED: 'لغوشده',
};
const editable = (status: ApplicationStatus) => ['DRAFT','NEEDS_INFORMATION'].includes(status);
const idempotencyKey = requestKey;

export async function sendOrganizationApplication(
  request: ApiRequest,
  session: PublicSession,
  target: Application | null,
  payload: ApplicationPayload,
  keyFactory: () => string = idempotencyKey,
) {
  const saved = await request(
    target ? `/organization-applications/${target.id}` : '/organization-applications',
    session,
    '',
    { method:'POST', headers:{'idempotency-key':keyFactory()}, body:JSON.stringify(payload) },
  ) as Application;
  return request(
    `/organization-applications/${saved.id}/submit`,
    session,
    '',
    { method:'POST', headers:{'idempotency-key':keyFactory()} },
  ) as Promise<Application>;
}

async function publicPost(path: string, body: unknown) {
  const response = await fetch(`${api}${path}`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'امکان ارتباط با سامانه وجود ندارد.' }));
    throw new Error(error.message ?? 'عملیات انجام نشد.');
  }
  return response.json() as Promise<Record<string, unknown>>;
}

function OrganizationSteps({step,approved=false}:{step:number;approved?:boolean}) {
  return <nav aria-label="مراحل ثبت سازمان"><ol className="org-steps">
    {['ساخت حساب','تأیید ایمیل','درخواست سازمان',approved?'تأیید شد':'تصمیم مدیر'].map((name,i)=>
      <li key={name} aria-current={step===i?'step':undefined}>{i<step || approved?'✓':(i+1).toLocaleString('fa-IR')} {name}</li>)}
  </ol></nav>;
}

export function PublicRegistration({ onSession, onBack }: { onSession: (session: PublicSession) => void; onBack: () => void }) {
  const [form,setForm] = useState({ displayName: '', email: '', password: '', confirmPassword: '' });
  const [busy,setBusy] = useState(false); const [error,setError] = useState('');
  const [created, setCreated] = useState<{ session: PublicSession; deliveryStatus: VerificationDeliveryStatus } | null>(null);
  const [deliveryStatus, setDeliveryStatus] = useState<VerificationDeliveryStatus | null>(null);
  const [availability,setAvailability]=useState<{configured:boolean;reasonCode:string}|null>(null);
  useEffect(()=>{let current=true;void fetch(`${api}/public/accounts/verification/readiness`).then(async response=>{if(response.ok&&current)setAvailability(await response.json());}).catch(()=>undefined);return()=>{current=false;};},[]);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError('');
    if (form.password !== form.confirmPassword) { setError('تکرار رمز عبور با رمز اصلی یکسان نیست.'); return; }
    setBusy(true);
    try {
      const account = await publicPost('/public/accounts', { displayName: form.displayName, email: form.email, password: form.password });
      const outcome = account.verificationDeliveryStatus as VerificationDeliveryStatus;
      setDeliveryStatus(outcome);
      const response = await fetch(`${api}/auth/login`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ identifier: form.email, password: form.password }) });
      if (!response.ok) throw new Error('حساب ساخته شد، اما ورود خودکار انجام نشد. لطفاً وارد شوید.');
      const session:unknown=await response.json();
      if(!isSessionResponse(session))throw new Error('حساب ساخته شد، اما نشست معتبر دریافت نشد. دوباره وارد شوید.');
      setCreated({ session, deliveryStatus: outcome });
      setForm({ displayName: '', email: '', password: '', confirmPassword: '' });
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'ساخت حساب ناموفق بود.'); }
    finally { setBusy(false); }
  };
  if (created) return <main className="public-access" dir="rtl"><section className="public-access-card"><h1>حساب شما ساخته شد</h1><OrganizationSteps step={1}/><p role="status">{verificationDeliveryMessage(created.deliveryStatus)}</p><p>برای ارسال درخواست سازمان یا فعال‌شدن فضای شخصی، تأیید ایمیل لازم است.</p><Button onClick={()=>onSession(created.session)}>ادامه و مشاهدهٔ وضعیت حساب</Button></section></main>;
  return <main className="public-access" dir="rtl"><section className="public-access-card"><div className="public-access-intro"><p className="eyebrow">JUPITER / ثبت‌نام</p><h1>ساخت حساب ژوپیتر</h1><OrganizationSteps step={0}/><p>پس از تأیید ایمیل، فضای شخصی شما فعال می‌شود. اگر مدیر یک سازمان هستید، بعداً می‌توانید درخواست ثبت سازمان را نیز ارسال کنید.</p></div>{availability&&!availability.configured&&<p className="notice" role="status">در این محیط ارسال ایمیل فعال یا درست پیکربندی نشده است. حساب ساخته می‌شود، اما برای تأیید ایمیل باید مدیر پلتفرم مشکل ارسال را برطرف کند.</p>}<form className="public-form" onSubmit={submit}><label>نام و نام خانوادگی<input dir="auto" value={form.displayName} onChange={(event)=>setForm({...form,displayName:event.target.value})} autoComplete="name" minLength={2} maxLength={160} required autoFocus/></label><label>ایمیل<input dir="ltr" className="credential-input" autoCapitalize="none" spellCheck={false} type="email" value={form.email} onChange={(event)=>setForm({...form,email:event.target.value})} autoComplete="email" required/></label><label>رمز عبور<input dir="ltr" className="credential-input" spellCheck={false} type="password" value={form.password} onChange={(event)=>setForm({...form,password:event.target.value})} autoComplete="new-password" minLength={8} required/></label><label>تکرار رمز عبور<input dir="ltr" className="credential-input" spellCheck={false} type="password" value={form.confirmPassword} onChange={(event)=>setForm({...form,confirmPassword:event.target.value})} autoComplete="new-password" minLength={8} required/></label><p className="hint">برای فعال‌شدن فضای شخصی، ایمیل خود را تأیید کنید.</p>{deliveryStatus&&<p role="status">{verificationDeliveryMessage(deliveryStatus)}</p>}{error&&<p className="error" role="alert">{error}</p>}<div className="public-actions"><Button loading={busy}>ساخت حساب و ادامه</Button><button type="button" className="secondary" onClick={onBack}>بازگشت به ورود</button></div></form></section></main>;
}

export function EmailVerification({ token, onVerified, onBack }: { token: string; onVerified: () => void; onBack: () => void }) {
  const [busy,setBusy] = useState(false); const [error,setError] = useState(''); const [done,setDone] = useState(false);
  const verify = async () => { setBusy(true); setError(''); try { await publicPost('/public/accounts/verify-email',{token}); setDone(true); } catch (cause) { setError(cause instanceof Error ? cause.message : 'تأیید ایمیل ناموفق بود.'); } finally { setBusy(false); } };
  return <main className="public-access" dir="rtl"><section className="public-access-card compact"><div className="public-access-intro"><MailCheck aria-hidden="true"/><OrganizationSteps step={done?2:1}/><p className="eyebrow">تأیید ایمیل</p><h1>{done ? 'ایمیل شما تأیید شد' : 'تأیید حساب ژوپیتر'}</h1><p>{done ? 'فضای شخصی شما آماده است؛ ثبت سازمان نیز بعداً اختیاری است.' : 'برای فعال‌شدن فضای شخصی، ایمیل حساب خود را تأیید کنید.'}</p></div>{error&&<p className="error" role="alert">{error}</p>}<div className="public-actions">{done?<Button onClick={onVerified}>ورود به فضای شخصی</Button>:<Button loading={busy} onClick={verify}>تأیید ایمیل</Button>}<button type="button" className="secondary" onClick={onBack}>بازگشت</button></div></section></main>;
}

export function selectCurrentApplication(rows: Application[], requestAnother = false): Application | null {
  return rows.find(item=>!['CANCELLED','REJECTED','APPROVED'].includes(item.status))
    ?? (requestAnother ? null : rows.find(item=>item.status==='APPROVED')) ?? null;
}

export function ApplicantWorkspace({ session, request, onLogout, onAccountVerified }: { session: PublicSession; request: ApiRequest; onLogout: () => void; onAccountVerified: () => Promise<void> }) {
  const [account,setAccount] = useState<AccountStatus|null>(null); const [applications,setApplications] = useState<Application[]>([]); const [loading,setLoading] = useState(true); const [busy,setBusy] = useState(false); const [error,setError] = useState(''); const [notice,setNotice] = useState(''); const [cancelOpen,setCancelOpen] = useState(false);
  const [form,setForm] = useState({ organizationName:'', legalName:'', preferredSlug:'', contactName:session.user.displayName ?? '', contactPhone:'', description:'' });
  const [requestAnother,setRequestAnother] = useState(false);
  const active = useMemo(()=>selectCurrentApplication(applications,requestAnother),[applications,requestAnother]);
  const displayed = active ?? applications[0] ?? null;
  const load = async () => {
    setLoading(true); setError('');
    try {
      const [nextAccount,nextApplications] = await Promise.all([request('/public/accounts/status',session,''),request('/organization-applications/me',session,'')]);
      setAccount(nextAccount as AccountStatus); const rows = nextApplications as Application[]; setApplications(rows);
      const editableApplication = rows.find((item)=>editable(item.status));
      if (editableApplication) setForm({ organizationName:editableApplication.organizationName,legalName:typeof editableApplication.details.legalName==='string'?editableApplication.details.legalName:'',preferredSlug:editableApplication.preferredSlug ?? '',contactName:editableApplication.contactName,contactPhone:editableApplication.contactPhone ?? '',description:typeof editableApplication.details.description==='string'?editableApplication.details.description:'' });
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'دریافت اطلاعات حساب ناموفق بود.'); } finally { setLoading(false); }
  };
  useEffect(()=>{ void load(); },[session.accessToken]);
  useEffect(()=>{ const refresh=()=>{void load();};window.addEventListener('focus',refresh);return ()=>window.removeEventListener('focus',refresh); },[session.accessToken]);
  useEffect(()=>{ if(account?.emailVerified) void onAccountVerified(); },[account?.emailVerified]);
  const payload = () => ({ organizationName:form.organizationName, preferredSlug:form.preferredSlug||undefined, contactName:form.contactName, contactPhone:form.contactPhone||undefined, details:{...(form.description.trim()?{description:form.description.trim()}:{}),...(form.legalName.trim()?{legalName:form.legalName.trim()}:{})} });
  const submit = async (event: FormEvent) => { event.preventDefault(); setNotice(''); setError(''); if(!account?.emailVerified) { setError('برای ارسال درخواست، ابتدا ایمیل حساب خود را تأیید کنید.'); return; } setBusy(true); try { const target = applications.find((item)=>editable(item.status)) ?? null; await sendOrganizationApplication(request,session,target,payload()); setNotice(target?.status==='NEEDS_INFORMATION'?'اطلاعات تکمیلی برای بررسی ارسال شد.':'درخواست ثبت سازمان برای بررسی ارسال شد.'); await load(); } catch (cause) { const message=cause instanceof Error ? cause.message : 'ارسال درخواست ثبت سازمان ناموفق بود.'; await load(); setError(message); } finally { setBusy(false); } };
  const cancel = async () => { if(!active) return; setBusy(true); setError(''); try { await request(`/organization-applications/${active.id}/cancel`,session,'',{method:'POST',headers:{'idempotency-key':idempotencyKey()}}); setCancelOpen(false); setNotice('درخواست سازمان لغو شد.'); await load(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'لغو درخواست ناموفق بود.'); } finally { setBusy(false); } };
  const resend = async () => { setBusy(true); setError(''); try { const result=await request('/public/accounts/verification/resend',session,'',{method:'POST'}) as {alreadyVerified:boolean;verificationDeliveryStatus:string}; setNotice(result.alreadyVerified?'ایمیل این حساب قبلاً تأیید شده است.':verificationDeliveryMessage(result.verificationDeliveryStatus)); await load(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'ارسال مجدد پیام تأیید ناموفق بود.'); } finally { setBusy(false); } };
  const localVerify = async () => { if(!account || !canUseLocalVerification(import.meta.env.DEV,window.location.hostname)) return; setBusy(true); setError(''); try { const response=await fetch(`${api}/public/accounts/test/verification-deliveries?email=${encodeURIComponent(account.email)}`,{credentials:'include',headers:{authorization:`Bearer ${session.accessToken}`}}); if(!response.ok) throw new Error('پیام آزمایشی محلی پیدا نشد.'); const delivery=await response.json() as {token:string}; await publicPost('/public/accounts/verify-email',{token:delivery.token}); setNotice('ایمیل تأیید شد و فضای شخصی شما آماده است.'); await onAccountVerified(); } catch(cause) { setError(cause instanceof Error?cause.message:'تأیید محلی ناموفق بود.'); } finally { setBusy(false); } };
  const currentStatus = displayed?.status;
  const enterOrganization=async(slug:string)=>{await onAccountVerified();window.location.assign(`/o/${slug}`);};
  return <main className="public-access applicant-access" dir="rtl"><section className="public-access-card"><header className="public-workspace-header"><div><p className="eyebrow">JUPITER / درخواست سازمان</p><h1>راه‌اندازی سازمان شما</h1><p>{currentStatus==='SUBMITTED'||currentStatus==='UNDER_REVIEW'?'در انتظار تصمیم مدیر پلتفرم هستید. نیازی به ارسال دوباره نیست.':account?.emailVerified?'وضعیت درخواست و گام بعدی را در همین صفحه ببینید.':'ابتدا ایمیل حساب خود را تأیید کنید.'}</p></div><button type="button" className="secondary" onClick={onLogout}>خروج</button></header>{!loading && <><OrganizationSteps step={!account?.emailVerified ? 1 : !currentStatus || ['DRAFT','NEEDS_INFORMATION'].includes(currentStatus) ? 2 : 3} approved={currentStatus==='APPROVED'}/>{displayed && <p role="status">شناسهٔ پیگیری <bdi>{displayed.id}</bdi> · {applicationLabels[displayed.status]}</p>}</>}{active?.status==='APPROVED'&&<section className="application-complete" aria-label="سازمان تأییدشده"><h2>سازمان شما تأیید و ساخته شد</h2><p>برای راه‌اندازی و مدیریت سازمان وارد فضای اختصاصی آن شوید؛ نیازی به ارسال دوبارهٔ درخواست نیست.</p>{active.assignedSlug&&<button type="button" onClick={()=>void onAccountVerified().then(()=>window.location.assign('/o/'+active.assignedSlug))}>ورود به سازمان و راه‌اندازی</button>}<button type="button" className="secondary" onClick={()=>setRequestAnother(true)}>درخواست ثبت یک سازمان دیگر</button></section>}{notice&&<p className="notice" role="status">{notice}</p>}{error&&<p className="error" role="alert">{error}</p>}{loading?<p className="hint" role="status">در حال دریافت اطلاعات حساب…</p>:<><section className={`verification-panel ${account?.emailVerified?'verified':'pending'}`}><div>{account?.emailVerified?<CheckCircle2 aria-hidden="true"/>:<CircleAlert aria-hidden="true"/>}<div><strong>{account?.emailVerified?'ایمیل تأیید شده است':'تأیید ایمیل لازم است'}</strong><p dir="ltr">{account?.email}</p></div></div>{!account?.emailVerified&&<div className="inline-actions"><button type="button" className="secondary" onClick={resend} disabled={busy}><RefreshCw size={16}/>ارسال دوباره</button>{canUseLocalVerification(import.meta.env.DEV,window.location.hostname)&&<button type="button" className="secondary" onClick={localVerify} disabled={busy}>تأیید از صندوق محلی</button>}</div>}</section>{account&&!account.emailVerified&&<p className="hint" role="status">{verificationDeliveryMessage(account.verificationDeliveryStatus)}</p>}{applications.length>0&&<section aria-label="درخواست‌های قبلی شما"><h2>درخواست‌های شما</h2><ul>{applications.map(item=><li key={item.id}>{item.organizationName} — {applicationLabels[item.status]}{item.status==='APPROVED'&&item.assignedSlug&&<button type="button" className="secondary" onClick={()=>void enterOrganization(item.assignedSlug!)}>ورود به سازمان</button>}</li>)}</ul></section>}{displayed&&<><section className="application-status"><FileText size={18} aria-hidden="true"/><span>وضعیت درخواست: <strong>{applicationLabels[currentStatus!]}</strong></span>{displayed.submittedAt&&<small>آخرین ارسال: {new Date(displayed.submittedAt).toLocaleDateString('fa-IR')}</small>}</section>{displayed.reviewNote&&<section className="application-review-note"><strong>{currentStatus==='NEEDS_INFORMATION'?'اطلاعات درخواستی از سوی تیم Jupiter':'پیام تیم Jupiter'}</strong><p>{displayed.reviewNote}</p></section>}</>}{(!active||editable(active.status))?<form className="public-form applicant-form" onSubmit={submit}><p className="hint form-span">پیش از ارسال، نام حقوقی و نام نمایشی را با مسئول سازمان هماهنگ کنید و درخواست‌های قبلی خود را بررسی کنید. شناسهٔ آدرس باید یکتا باشد؛ نام مشابه به‌معنای یک سازمان یکسان نیست.</p><label>نام نمایشی سازمان<input dir="auto" value={form.organizationName} onChange={(event)=>setForm({...form,organizationName:event.target.value})} minLength={2} maxLength={160} required autoFocus/></label><label>نام حقوقی ثبت‌شده (اختیاری)<input dir="auto" value={form.legalName} onChange={(event)=>setForm({...form,legalName:event.target.value})} maxLength={160}/></label><label>شناسهٔ پیشنهادی سازمان (اختیاری)<input dir="ltr" value={form.preferredSlug} onChange={(event)=>setForm({...form,preferredSlug:event.target.value.toLowerCase()})} pattern="[a-z0-9-]{3,63}" placeholder="azlaa-fanavari-saba"/></label><p className="hint form-span">نام حقوقی: شرکت اضلاع فناوری صبا؛ نام نمایشی: پشتیبانی صبا؛ شناسهٔ آدرس: azlaa-fanavari-saba. فهرست سازمان‌های دیگر عمومی نیست؛ برای بررسی سابقهٔ سازمان با مدیر پلتفرم هماهنگ کنید.</p><label>نام مسئول پیگیری<input dir="auto" value={form.contactName} onChange={(event)=>setForm({...form,contactName:event.target.value})} minLength={2} maxLength={160} required/></label><label>شماره تماس (اختیاری)<input dir="ltr" value={form.contactPhone} onChange={(event)=>setForm({...form,contactPhone:event.target.value})} minLength={5} maxLength={40}/></label><label className="form-span">توضیح کوتاه دربارهٔ سازمان (اختیاری)<textarea dir="auto" value={form.description} onChange={(event)=>setForm({...form,description:event.target.value})} maxLength={5000} rows={4}/></label>{!account?.emailVerified&&<p className="hint form-span">پس از تأیید ایمیل، می‌توانید درخواست را با یک مرحله ارسال کنید.</p>}<div className="public-actions form-span"><Button loading={busy} disabled={!account?.emailVerified}>{active?.status==='NEEDS_INFORMATION'?'ارسال اطلاعات تکمیلی':'ارسال درخواست ثبت سازمان'}</Button>{active&&<button type="button" className="danger-text" onClick={()=>setCancelOpen(true)} disabled={busy}>لغو درخواست</button>}</div></form>:<section className="application-complete"><p>{currentStatus==='SUBMITTED'?'درخواست شما ثبت شده و در صف بررسی است. در صورت نیاز، تیم Jupiter اطلاعات تکمیلی را درخواست می‌کند.':currentStatus==='APPROVED'?<>درخواست تأیید شده است؛ سازمان با شناسهٔ <span dir="ltr">{displayed.assignedSlug??'—'}</span> در وضعیت راه‌اندازی قرار گرفت و مراحل ورود به فضای اختصاصی در ادامه فعال می‌شود.</>:'این درخواست در این مرحله قابل ویرایش نیست.'}</p></section>}</>}</section><ConfirmDialog open={cancelOpen} title="لغو درخواست سازمان" body="این درخواست از چرخهٔ بررسی خارج می‌شود. تا پیش از تأیید نهایی می‌توانید بعداً درخواست تازه‌ای ثبت کنید." confirmLabel="لغو درخواست" danger onConfirm={()=>void cancel()} onClose={()=>setCancelOpen(false)}/></main>;
}
