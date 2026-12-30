import { canReplay,clearContinuity,destination,expired,reauthenticate,revoked } from './continuity';
import { ChangeEvent, FormEvent, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { BookOpen, ChevronLeft, CircleUserRound, ClipboardList, Eye, EyeOff, FileBarChart, LayoutDashboard, LogOut, Menu, Moon, PackageOpen, Settings, ShieldCheck, Sun, X } from 'lucide-react';
import { FirstLoginPasswordChange } from './FirstLoginPasswordChange';
import { canApplyRefreshedSession, isPasswordChangeChallenge, isSessionResponse, type PasswordChangeChallenge } from './authenticationResult';
import { AiAssistant } from './AiAssistant';
import { TicketWorkspacePro } from './TicketWorkspacePro';
import { DashboardPro } from './DashboardPro';
import { BrandLogo } from './BrandLogo';
import { applyPlatformAppearance, getThemeMode, setThemeMode, type ThemeMode, type PlatformAppearanceValue } from './AppearanceTokens';
import { Button, IconButton } from './ui';
import { ApplicantWorkspace, EmailVerification, PublicRegistration } from './PublicOnboarding';
import { ContextualHelpTrigger } from './ContextualHelp';
import { createLatestResultGuard, summarizeSetupSteps } from './workspaceState';
import { OperationalNotifications } from './OperationalNotifications';
import { GlobalSearch, NotificationCenter } from './WorkspaceHeaderTools';
import { isOrganizationApplicationsPath, organizationApplicationsPath } from './onboardingExperience';
import { RouteScreen } from './RouteScreen';

const OrganizationAdminConsole=lazy(()=>import('./OrganizationAdminConsole').then(module=>({default:module.OrganizationAdminConsole})));
const KnowledgeWorkspacePro=lazy(()=>import('./KnowledgeWorkspacePro').then(module=>({default:module.KnowledgeWorkspacePro})));
const ReportsPro=lazy(()=>import('./ReportsPro').then(module=>({default:module.ReportsPro})));
const PlatformPro=lazy(()=>import('./PlatformPro').then(module=>({default:module.PlatformPro})));
const HelpCenter=lazy(()=>import('./HelpCenter').then(module=>({default:module.HelpCenter})));
const PersonalDashboard=lazy(()=>import('./PersonalWorkspace').then(module=>({default:module.PersonalDashboard})));
const PersonalServices=lazy(()=>import('./PersonalWorkspace').then(module=>({default:module.PersonalServices})));
const FeedbackCenter=lazy(()=>import('./FeedbackCenter').then(module=>({default:module.FeedbackCenter})));
const OperationsWorkspace=lazy(()=>import('./OperationsWorkspace').then(module=>({default:module.OperationsWorkspace})));

type Membership = { organization_id: string; organization_name?: string; organization_slug?: string; organization_status?: 'setup'|'active'|'suspended'; workspace_type?: 'ORGANIZATION'|'PERSONAL'; role_codes: string[] };
export type Session = { accessToken: string; user: { id?: string; displayName: string; email: string | null; platformAdmin?: boolean; memberships: Membership[] } };
type TicketTag = { id: string; name: string; color: string };
export type Ticket = { id: string; ticket_number: number; requester_user_id?: string; title: string; description?: string; status: string; assist_status?:string|null; monitoring_origin?:boolean; incident_summary?: {site:string;service:string|null;incident:string;sequence:number;occurred_at:string|null;status:'up'|'down'|'degraded'|null;observed_at:string|null;fresh_until:string|null}|null; monitoring?: {status:'up'|'down'|'degraded'; observed_at:string; fresh_until:string}|null; priority: string; created_at: string; updated_at?: string; last_activity_at?: string; assigned_to_user_id?: string; assignee_display_name?: string; requester_display_name?: string; department_name?: string; category_name?: string; location_name?: string; resolution_due_at?: string; warning_at?: string; breached_at?: string; custom_fields?: {key:string;label:string;value:unknown}[]; tags?: TicketTag[] };
type Message = { id: string; author_display_name: string; body: string; created_at: string };
export type Actor = { session: Session; organizationId: string; membership: Membership };
const api = import.meta.env.VITE_API_URL ?? '/api/v1';
const savedSession = () => { try { const value:unknown=JSON.parse(sessionStorage.getItem('jupiter.session') ?? 'null'); return isSessionResponse(value)?value:null; } catch { return null; } };

let sessionEpoch = 0;
// A silent refresh rotates the bearer without ending the active workspace.
export const ticketSessionEpoch=()=>sessionEpoch;
let pendingRefresh: {epoch:number;promise:Promise<Session|null>} | null = null;

async function renewSession(): Promise<Session|null> {
  const epoch=sessionEpoch;
  if(pendingRefresh?.epoch===epoch)return pendingRefresh.promise;
  const owner=savedSession();
  const promise=(async()=>{
    const response=await fetch(`${api}/auth/refresh`,{method:'POST',credentials:'include'});
    if(response.status===401||response.status===403)return null;
    if(!response.ok)throw new Error('بررسی نشست ممکن نشد. اتصال را بررسی کنید.');
    const next=await response.json() as Session;
    if(epoch!==sessionEpoch||!isSessionResponse(next)||!canApplyRefreshedSession(owner,savedSession(),next))return null;
    sessionStorage.setItem('jupiter.session',JSON.stringify(next));
    window.dispatchEvent(new Event('jupiter:session-refreshed'));
    return next;
  })();
  pendingRefresh={epoch,promise};
  try{return await promise;}finally{if(pendingRefresh?.promise===promise)pendingRefresh=null;}
}

export async function request(path:string,session:Session,organizationId:string,init?:RequestInit,format:'json'|'text'='json') {
  const epoch=sessionEpoch;
  const currentSession=savedSession();
  if(currentSession?.user.id&&session.user.id&&currentSession.user.id!==session.user.id)throw new Error('حساب کاربری تغییر کرده است.');
  const assertCurrent=()=>{if(epoch!==sessionEpoch)throw new Error('حساب کاربری تغییر کرده است.');};
  const send=(accessToken:string)=>fetch(`${api}${path}`,{...init,credentials:'include',headers:{'content-type':'application/json',authorization:`Bearer ${accessToken}`,'x-organization-id':organizationId,...init?.headers}});
  let response=await send(session.accessToken);
  assertCurrent();
  if(response.status===401) {
    const next=await renewSession();
    assertCurrent();
    const previous=session.user.memberships.find(m=>m.organization_id===organizationId);
    const current=next?.user.memberships.find(m=>m.organization_id===organizationId);
    const changed=previous&&(!current||current.organization_status==='suspended'||[...previous.role_codes].sort().join()!==[...current.role_codes].sort().join());
    if(next&&!changed&&canReplay(init?.method)){response=await send(next.accessToken);assertCurrent();}
    if(response.status===401){
      sessionEpoch++;sessionStorage.removeItem('jupiter.session');
      const path=destination(window.location.pathname+window.location.search);
      sessionStorage.setItem('jupiter.auth.returnTo',path);
      sessionStorage.setItem('jupiter.auth.owner',session.user.id??'');
      const notice=!next?expired:changed||canReplay(init?.method)?revoked:reauthenticate;
      sessionStorage.setItem('jupiter.auth.notice',notice);
      window.dispatchEvent(new Event('jupiter:session-expired'));
      throw Object.assign(new Error(notice),{status:401});
    }
  }
  if(!response.ok) {
    const payload=await response.json().catch(()=>({message:'خطا در ارتباط با سرور'}));
    const message=response.status===403?'برای این کار مجوز ندارید یا دسترسی شما تغییر کرده است. با مدیر سازمان تماس بگیرید.':payload.message??'خطا در ارتباط با سرور';
    throw Object.assign(new Error(message), {
      status: response.status, retryAfter: response.headers.get('Retry-After'),
    });
  }
  const result=response.status===204?undefined:format==='text'&&!response.headers.get('content-type')?.includes('application/json')?await response.text():await response.json();
  assertCurrent();
  return result;
}

export function App() {
  const [session, setSession] = useState<Session | null>(savedSession);
  const [organizationId, setOrganizationId] = useState(session?.user.memberships[0]?.organization_id ?? '');
  useEffect(() => { if (session) return; void fetch(`${api}/appearance`).then((response) => response.ok ? response.json() : null).then((value: PlatformAppearanceValue | null) => { if (value) applyPlatformAppearance(value); }).catch(() => undefined); }, [session]);
  const login = (value: Session) => {
    const owner=sessionStorage.getItem('jupiter.auth.owner');
    const target=sessionStorage.getItem('jupiter.auth.returnTo');
    if(target||window.location.pathname!=='/'){
      const path=owner&&owner!==value.user.id?'/':destination(target??window.location.pathname+window.location.search,value);
      window.history.replaceState({},'',path);
    }
    clearContinuity();
    sessionEpoch++; sessionStorage.setItem('jupiter.session', JSON.stringify(value)); window.dispatchEvent(new Event('jupiter:session-refreshed')); setSession(value); setOrganizationId(value.user.memberships[0]?.organization_id ?? ''); };
  const logout = () => { clearContinuity();window.history.replaceState({},'','/');sessionEpoch++; void fetch(`${api}/auth/logout`, { method: 'POST', credentials: 'include' }); sessionStorage.removeItem('jupiter.session'); window.dispatchEvent(new Event('jupiter:session-ended')); setSession(null); setOrganizationId(''); };
  useEffect(() => { const update = () => setSession(savedSession()); const expire = () => { setSession(null); setOrganizationId(''); }; window.addEventListener('jupiter:session-refreshed', update); window.addEventListener('jupiter:session-expired', expire); return () => { window.removeEventListener('jupiter:session-refreshed', update); window.removeEventListener('jupiter:session-expired', expire); }; }, []);
  if (!session) return <PublicEntry onSession={login} />;
  const verificationToken = new URLSearchParams(window.location.search).get('verify');
  if (verificationToken) return <EmailVerification token={verificationToken} onVerified={()=>{ window.history.replaceState({}, '', '/organization-applications'); void renewSession().finally(()=>window.location.assign('/organization-applications')); }} onBack={()=>window.location.assign('/organization-applications')}/>;
  if (isOrganizationApplicationsPath(window.location.pathname)) return <OrganizationApplicationsPage session={session} onLogout={logout}/>;
  if(window.location.pathname==='/feedback')return <RouteScreen><FeedbackCenter/></RouteScreen>;
  if(window.location.pathname==='/operations')return <RouteScreen><OperationsWorkspace/></RouteScreen>;
  if(window.location.pathname.startsWith('/platform')&&!session.user.platformAdmin) return <main className="login-page" dir="rtl"><section className="login-card"><h1>دسترسی به مدیریت پلتفرم ندارید</h1><p>برای ادامه، فضای کاری مجاز خود را انتخاب کنید.</p><a className="ui-button secondary" href="/">انتخاب فضای کاری</a><button type="button" className="secondary" onClick={logout}>خروج</button></section></main>;
  const match = /^\/o\/([a-z0-9-]{3,63})(\/.*)?$/.exec(window.location.pathname);
  const personalMatch = /^\/personal(\/.*)?$/.exec(window.location.pathname);
  const requestedSlug = match?.[1];
  const personalMembership = session.user.memberships.find((item) => item.workspace_type === 'PERSONAL');
  const membership = personalMatch
    ? personalMembership
    : requestedSlug
      ? session.user.memberships.find((item) => item.workspace_type !== 'PERSONAL' && item.organization_slug === requestedSlug)
      : session.user.memberships.find((item) => item.organization_id === organizationId) ?? session.user.memberships[0];
  if (!requestedSlug && !personalMatch && membership && session.user.memberships.length === 1 && !window.location.pathname.startsWith('/platform')) { window.location.replace(membership.workspace_type === 'PERSONAL' ? '/personal' : `/o/${membership.organization_slug}`); return null; }
  if (!requestedSlug && !personalMatch && session.user.memberships.length > 1 && !window.location.pathname.startsWith('/platform')) return <OrganizationChooser memberships={session.user.memberships}/>;
  if((requestedSlug||personalMatch)&&!membership&&session.user.memberships.length)
    return <main className="login-page" dir="rtl"><section className="login-card"><h1>فضای کاری در دسترس نیست</h1>
      <p>نشانی معتبر نیست یا این حساب به فضای خواسته‌شده دسترسی ندارد.</p><a className="ui-button secondary" href="/">بازگشت به فضای کاری مجاز</a>
    </section></main>;
  if (!membership && session.user.platformAdmin) return <BrowserRouter><PlatformAppearanceBootstrap/><ProductShell actor={{ session, organizationId: '', membership: { organization_id: '', role_codes: [] } }} onOrganization={()=>undefined} onLogout={logout} standalonePlatform /></BrowserRouter>;
  if (!membership) return <NoOrganization session={session} onLogout={logout} />;
  const selectOrganization=(id:string)=>{const target=session.user.memberships.find((item)=>item.organization_id===id);if(target?.workspace_type==='PERSONAL')window.location.assign('/personal');else if(target?.organization_slug)window.location.assign(`/o/${target.organization_slug}`);};
  const actor={ session, organizationId: membership.organization_id, membership };
  if (window.location.pathname.startsWith('/platform') && session.user.platformAdmin) return <BrowserRouter><PlatformAppearanceBootstrap/><ProductShell actor={actor} onOrganization={selectOrganization} onLogout={logout} standalonePlatform /></BrowserRouter>;
  const routeBase=membership.workspace_type==='PERSONAL'?'/personal':`/o/${membership.organization_slug ?? ''}`;
  const routeSuffix=membership.workspace_type==='PERSONAL'?personalMatch?.[1]:match?.[2];
  if (routeSuffix === '/help') return <BrowserRouter basename={routeBase}>{membership.workspace_type==='PERSONAL'?<PlatformAppearanceBootstrap/>:<TenantAppearance actor={actor}/>}<ProductHelpStandalone actor={actor}/></BrowserRouter>;
  return <BrowserRouter basename={routeBase}>{membership.workspace_type==='PERSONAL'?<PlatformAppearanceBootstrap/>:<TenantAppearance actor={actor}/>}<>{membership.organization_status==='setup' ? <SetupRoute actor={actor} onLogout={logout}/> : <ProductShell actor={actor} onOrganization={selectOrganization} onLogout={logout} />}</></BrowserRouter>;
}

function TenantAppearance({ actor }: { actor: Actor }) {
  useEffect(() => { let current = true; void request('/appearance/organization', actor.session, actor.organizationId).then((value) => { if (current) applyPlatformAppearance(value as PlatformAppearanceValue); }).catch(() => undefined); return () => { current = false; }; }, [actor.organizationId, actor.session.accessToken]);
  return null;
}

function PlatformAppearanceBootstrap() {
  useEffect(() => { void fetch(`${api}/appearance`).then((response) => response.ok ? response.json() : null).then((value: PlatformAppearanceValue | null) => { if (value) applyPlatformAppearance(value); }).catch(() => undefined); }, []);
  return null;
}

function ProductHelpStandalone({ actor }: { actor:Actor }) { return <main className="app-main help-standalone" dir="rtl"><header className="app-header"><div className="page-context"><p className="eyebrow">JUPITER / راهنمای محصول</p><p className="shell-title">مرکز خدمات پشتیبانی</p></div><a className="ui-button secondary" href={window.location.pathname.replace(/\/help$/, '/')}>بازگشت به سامانه</a></header><RouteScreen><HelpCenter actor={actor}/></RouteScreen></main>; }

function OrganizationChooser({memberships}:{memberships:Membership[]}) { return <main className="login-page" dir="rtl"><section className="login-card"><div><p className="eyebrow">فضاهای کاری</p><h1>یک فضای کاری را انتخاب کنید</h1><p>فضای شخصی و عضویت‌های سازمانی شما از یکدیگر جدا هستند.</p></div>{memberships.map((membership)=><a className="ui-button secondary" key={membership.organization_id} href={membership.workspace_type==='PERSONAL'?'/personal':`/o/${membership.organization_slug}`}>{membership.workspace_type==='PERSONAL'?'فضای شخصی من':membership.organization_name ?? 'سازمان'}</a>)}<a className="ui-button secondary" href={organizationApplicationsPath}>درخواست ثبت سازمان</a></section></main>; }

export function SetupRoute({actor,onLogout}:{actor:Actor;onLogout:()=>void}) {
  const location=useLocation();
  const operator=actor.membership.role_codes.some(role=>role==='ORG_OWNER'||role==='ORG_ADMIN');
  return location.pathname.startsWith('/admin/')&&operator
    ? <main className="portal" dir="rtl"><header><Link className="ui-button secondary" to="/">بازگشت به راه‌اندازی</Link></header><AdminPage actor={actor}/></main>
    : <SetupWorkspace actor={actor} onLogout={onLogout}/>;
}

type SetupStep='PROFILE'|'STRUCTURE'|'TICKET_CONFIGURATION'|'SLA'|'USERS'|'DIRECTORY'|'AI'|'ASSIST'|'APPEARANCE'|'REVIEW';
type SetupState={progress:{version:number;current_step:SetupStep;step_states:Record<SetupStep,string>};readiness:{ready:boolean;blockers:string[];warnings:string[]};organization:{name:string;status:string;timezone:string|null;contactPhone:string|null};directory:{status:string};ai:{available:boolean};assist:{available:boolean}};
const setupSteps:{key:SetupStep;label:string;path?:string;optional?:boolean}[]=[
  {key:'PROFILE',label:'پروفایل سازمان'}, {key:'STRUCTURE',label:'تیم‌ها و ساختار',path:'/admin/teams',optional:true}, {key:'TICKET_CONFIGURATION',label:'تنظیمات تیکت',path:'/admin/catalog'}, {key:'SLA',label:'SLA',path:'/admin/automation',optional:true}, {key:'USERS',label:'کاربران',path:'/admin/members',optional:true}, {key:'DIRECTORY',label:'اتصال دایرکتوری',path:'/admin/directory',optional:true}, {key:'AI',label:'هوش مصنوعی',path:'/admin/settings',optional:true}, {key:'ASSIST',label:'Jupiter Assist',path:'/admin/commercial',optional:true}, {key:'APPEARANCE',label:'ظاهر سازمان',path:'/admin/settings',optional:true}, {key:'REVIEW',label:'بازبینی و راه‌اندازی'}
];
function SetupWorkspace({actor,onLogout}:{actor:Actor;onLogout:()=>void}){
  return <ScopedSetup key={JSON.stringify([actor.session.user.id,actor.session.accessToken,actor.organizationId])} actor={actor} onLogout={onLogout}/>;
}

function ScopedSetup({actor,onLogout}:{actor:Actor;onLogout:()=>void}){
  const owner=actor.membership.role_codes.includes('ORG_OWNER');
  const operator=owner||actor.membership.role_codes.includes('ORG_ADMIN');
  const [state,setState]=useState<SetupState|null>(null);
  const [notice,setNotice]=useState(''),[error,setError]=useState('');
  const [profile,setProfile]=useState({name:'',businessTimezone:'Asia/Tehran',contactPhone:''});
  const [loading,setLoading]=useState(operator),[busy,setBusy]=useState(false);
  const guard=useRef(createLatestResultGuard()).current;
  const apply=(next:SetupState)=>{
    setState(next);
    setProfile({name:next.organization.name,businessTimezone:next.organization.timezone??'Asia/Tehran',contactPhone:next.organization.contactPhone??''});
  };
  const load=async()=>{
    const current=guard.begin();setLoading(true);setError('');
    try{
      const data=await request('/admin/setup-wizard',actor.session,actor.organizationId) as SetupState;
      if(current())apply(data);
    }catch{if(current())setError('دریافت وضعیت راه‌اندازی ناموفق بود.');}
    finally{if(current())setLoading(false);}
  };
  useEffect(()=>{if(operator)void load();return ()=>guard.invalidate();},[]);
  const mutate=async(action:string,data?:object)=>{
    if(!operator||busy||loading||!state)return;
    const current=guard.begin();setBusy(true);setError('');setNotice('');
    try{
      const next=await request(`/admin/setup-wizard/${action}`,actor.session,actor.organizationId,{method:'POST',body:data?JSON.stringify(data):undefined});
      if(!current())return;
      if(action==='go-live'){
        const fresh=savedSession()??actor.session;
        if(fresh.user.id!==actor.session.user.id)return;
        const member=fresh.user.memberships.find(item=>item.organization_id===actor.organizationId);
        if(member)member.organization_status='active';
        sessionStorage.setItem('jupiter.session',JSON.stringify(fresh));
        window.location.assign(`/o/${actor.membership.organization_slug??''}`);
      }else{
        apply(next as SetupState);
        setNotice(action==='profile'?'پروفایل سازمان ذخیره شد.':'این مرحله اختیاری را می‌توانید بعداً تکمیل کنید.');
      }
    }catch(cause){if(current())setError(cause instanceof Error?cause.message:'انجام عملیات راه‌اندازی ناموفق بود.');}
    finally{if(current())setBusy(false);}
  };
  const refreshMembership=async()=>{
    if(busy)return;
    setBusy(true);setError('');setNotice('');
    try{
      const session=await renewSession();
      if(!session){setError('وضعیت عضویت به‌روز نشد؛ یک‌بار خارج شوید و دوباره وارد شوید.');return;}
      if(session.user.memberships.some(item=>item.organization_id===actor.organizationId&&item.organization_status==='setup')){
        setNotice('سازمان هنوز در مرحلهٔ راه‌اندازی است.');
      }
    }catch{setError('به‌روزرسانی وضعیت ناموفق بود؛ دوباره تلاش کنید.');}
    finally{setBusy(false);}
  };
  const counts=state?summarizeSetupSteps(state.progress.step_states,setupSteps):null;
  const label=(value:string)=>({COMPLETE:'تکمیل‌شده',SKIPPED:'موکول به بعد',IN_PROGRESS:'در حال انجام',BLOCKED:'نیازمند اصلاح',NOT_STARTED:'شروع نشده'}[value]??value);
  return <main className="setup-workspace" dir="rtl"><section className="setup-card setup-wizard">
    <div className="ui-section-header"><div><p className="eyebrow">راه‌اندازی سازمان</p><h1>{state?.organization.name??actor.membership.organization_name??'سازمان شما'}</h1>
      {operator&&<p>تنظیمات ضروری را کامل کنید؛ موارد اختیاری مانع شروع کار نیستند.</p>}</div>
      <ContextualHelpTrigger actor={actor} relatedFeature="ORGANIZATION_SETUP_WIZARD" label="راهنمای راه‌اندازی سازمان"/>
    </div>
    {notice&&<p className="notice" role="status">{notice}</p>}
    {error&&<p className="error" role="alert">{error}</p>}
    {!operator?<><p className="hint">پس از فعال‌سازی سازمان، می‌توانید تیکت ثبت و پیگیری کنید. لازم نیست نقش شما تغییر کند؛ فعال‌سازی نهایی با مالک سازمان است.</p>
      <div className="inline-actions"><Button type="button" variant="secondary" loading={busy} onClick={()=>void refreshMembership()}>بررسی دوبارهٔ وضعیت</Button></div></>:<>
      {loading&&<p role="status">در حال دریافت وضعیت راه‌اندازی…</p>}
      {!loading&&!state&&<Button type="button" variant="secondary" onClick={()=>void load()}>تلاش مجدد</Button>}
      {state&&counts&&<>
        <section className="setup-review" aria-label="اقدام بعدی">
          <h2>برای شروع کار چه چیزی لازم است؟</h2>
          {state.readiness.ready?<p className="notice">{owner?'تنظیمات ضروری کامل‌اند. با زدن «راه‌اندازی سازمان»، اعضا می‌توانند کار را شروع کنند.':'تنظیمات ضروری کامل‌اند. از مالک سازمان بخواهید راه‌اندازی را نهایی کند.'}</p>:
            state.readiness.blockers.length>0?<ul>{state.readiness.blockers.map(item=><li key={item}>{item}{item==='نام سازمان و منطقهٔ زمانی معتبر را تکمیل کنید.'&&<> <a href="#setup-organization-profile">ویرایش پروفایل</a></>}{item==='حداقل یک دسته‌بندی تیکت معتبر بسازید.'&&<> <Link to="/admin/catalog">باز کردن کاتالوگ خدمات</Link></>}{item==='مالک فعال سازمان تعیین نشده است.'&&' برای تعیین مالک با مدیر پلتفرم تماس بگیرید.'}</li>)}</ul>:
            <p className="hint">سازمان هنوز برای راه‌اندازی آماده نیست. وضعیت را دوباره بررسی کنید.</p>}
          {owner&&<Button type="button" loading={busy} disabled={loading||!state.readiness.ready} onClick={()=>void mutate('go-live')}>راه‌اندازی سازمان</Button>}
          {!owner&&!state.readiness.ready&&<p className="hint">شما می‌توانید تنظیمات را کامل کنید؛ راه‌اندازی نهایی فقط با مالک است.</p>}
          {error&&<Button type="button" variant="secondary" disabled={busy||loading} onClick={()=>void load()}>دریافت دوبارهٔ وضعیت</Button>}
        </section>
        <section className="setup-profile" id="setup-organization-profile"><h2>پروفایل سازمان</h2>
          <p className="hint">نام نمایشی و منطقهٔ زمانی ضروری‌اند. شمارهٔ تماس اختیاری است.</p>
          <form onSubmit={event=>{event.preventDefault();void mutate('profile',profile);}}>
            <label>نام سازمان<input dir="auto" value={profile.name} onChange={event=>setProfile({...profile,name:event.target.value})} required/></label>
            <label>منطقهٔ زمانی<input dir="ltr" value={profile.businessTimezone} onChange={event=>setProfile({...profile,businessTimezone:event.target.value})} required/></label>
            <label>شمارهٔ تماس سازمان (اختیاری)<input dir="ltr" value={profile.contactPhone} onChange={event=>setProfile({...profile,contactPhone:event.target.value})}/></label>
            <Button type="submit" variant="secondary" disabled={busy||loading}>ذخیرهٔ پروفایل</Button>
          </form>
        </section>
        <details><summary>همهٔ مراحل راه‌اندازی</summary>
          <p className="hint">{counts.completed.toLocaleString('fa-IR')} تکمیل، {counts.skipped.toLocaleString('fa-IR')} اختیاری موکول به بعد، {counts.pending.toLocaleString('fa-IR')} باقی‌مانده از {counts.total.toLocaleString('fa-IR')} مرحله</p>
          <ol className="setup-checklist">{setupSteps.map(step=>{
            const status=state.progress.step_states[step.key]??'NOT_STARTED';
            return <li key={step.key} className={status==='COMPLETE'?'complete':''}>
              <div><strong>{step.label}</strong><small>{label(status)}{step.optional?' · اختیاری':''}</small></div>
              <div className="inline-actions">{step.path&&(step.key!=='ASSIST'||owner)&&<Link className="ui-button secondary" to={step.path} aria-label={`باز کردن ${step.label}`}>باز کردن</Link>}
              {owner&&step.optional&&!['COMPLETE','SKIPPED'].includes(status)&&<Button type="button" variant="ghost" disabled={busy||loading} onClick={()=>void mutate(`steps/${step.key}/skip`,{version:state.progress.version})}>موکول به بعد</Button>}</div>
            </li>;
          })}</ol>
        </details>
        {state.readiness.warnings.length>0&&<details><summary>پیشنهادهای اختیاری</summary><ul>{state.readiness.warnings.map(item=><li key={item}>{item}</li>)}</ul></details>}
      </>}
    </>}
    <Button type="button" variant="secondary" disabled={busy} onClick={onLogout}>خروج</Button>
  </section></main>;
}

function PublicEntry({ onSession }: { onSession: (session: Session) => void }) {
  const [mode, setMode] = useState<'login' | 'register' | 'verify'>(() => new URLSearchParams(window.location.search).get('verify') ? 'verify' : 'login');
  const token = new URLSearchParams(window.location.search).get('verify') ?? '';
  const finishVerification = () => { window.history.replaceState({}, '', window.location.pathname); setMode('login'); };
  if (mode === 'register') return <PublicRegistration onSession={onSession} onBack={() => setMode('login')} />;
  if (mode === 'verify' && token) return <EmailVerification token={token} onVerified={finishVerification} onBack={() => setMode('login')} />;
  return <Login onSession={onSession} onRegister={() => setMode('register')} />;
}

function Login({ onSession, onRegister }: { onSession: (session: Session) => void; onRegister: () => void }) {
  const [challenge,setChallenge]=useState<PasswordChangeChallenge|null>(null);
  const [identifier, setIdentifier] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [visible, setVisible] = useState(false);
  const [continuity]=useState(()=>sessionStorage.getItem('jupiter.auth.notice')||(destination(window.location.pathname)!=='/'?'برای ادامهٔ درخواست وارد حساب خود شوید.':''));
  async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setError(''); try { const response = await fetch(`${api}/auth/login`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ identifier, email: identifier.includes('@') ? identifier : undefined, password }) }); if (!response.ok) throw new Error(response.status===429?'تعداد تلاش‌های ورود زیاد است؛ یک دقیقه دیگر دوباره امتحان کنید.':'اطلاعات ورود صحیح نیست.'); const result:unknown=await response.json(); if(isPasswordChangeChallenge(result)){sessionEpoch++;sessionStorage.removeItem('jupiter.session');setPassword('');setChallenge(result);}else if(isSessionResponse(result)){onSession(result);}else throw new Error('پاسخ ورود معتبر نیست.'); } catch (cause) { setError(cause instanceof Error?cause.message:'امکان ورود وجود ندارد.'); } finally { setBusy(false); } }
  if(challenge)return <FirstLoginPasswordChange challenge={challenge} onSession={onSession} onCancel={()=>{setChallenge(null);setPassword('');}}/>;
  return <main className="login-page"><section className="login-card"><div className="login-brand-row"><BrandLogo/><ThemeModeControl compact/></div><div><p className="eyebrow">ورود امن</p><h1>به ژوپیتر خوش آمدید</h1><p>برای خدمات شخصی یا فضای کاری سازمان خود وارد شوید.</p></div>{continuity&&<p className="hint" role="status">{continuity}</p>}<form onSubmit={submit}><label>ایمیل یا نام کاربری<input dir="ltr" className="login-credential" autoCapitalize="none" spellCheck={false} value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" required /></label><label>رمز عبور<span className="password-input"><input dir="ltr" className="login-credential" spellCheck={false} value={password} onChange={(e) => setPassword(e.target.value)} type={visible?'text':'password'} autoComplete="current-password" required/><IconButton type="button" label={visible?'پنهان‌کردن رمز':'نمایش رمز'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</IconButton></span></label>{error && <p className="error" role="alert">{error}</p>}<Button loading={busy}>ورود به سامانه</Button><button type="button" className="login-register-link" onClick={onRegister}>ساخت حساب کاربری</button><a className="login-register-link" href={organizationApplicationsPath}>درخواست ثبت سازمان و پیگیری درخواست‌ها</a></form></section></main>;
}

function OrganizationApplicationsPage({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const refreshMembership = async () => {
    await renewSession();
  };
  return <><PlatformAppearanceBootstrap/><div className="public-actions" dir="rtl"><a className="ui-button secondary" href="/">بازگشت به فضاهای کاری</a></div><ApplicantWorkspace session={session} request={request} onLogout={onLogout} onAccountVerified={refreshMembership}/></>;
}

function NoOrganization({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const enterPersonalWorkspace = async () => {
    const next = await renewSession();
    if (next?.user.memberships.some((item) => item.workspace_type === 'PERSONAL')) window.location.assign('/personal');
  };
  return <><a className="ui-button secondary feedback-entry" href="/feedback">گزارش مشکل یا پیشنهاد</a><ApplicantWorkspace session={session} request={request} onLogout={onLogout} onAccountVerified={enterPersonalWorkspace} /></>;
}

function ProductShell({ actor, onOrganization, onLogout, standalonePlatform = false }: { actor: Actor; onOrganization: (id: string) => void; onLogout: () => void; standalonePlatform?: boolean }) {
  const hasWorkspace = Boolean(actor.organizationId);
  const isPersonal = actor.membership.workspace_type === 'PERSONAL';
  const isAdmin = actor.membership.role_codes.some((role) => role === 'ORG_ADMIN' || role === 'ORG_OWNER');
  const staff = actor.membership.role_codes.some((role) => ['ORG_ADMIN', 'SUPERVISOR', 'EXPERT'].includes(role));
  const reportViewer = actor.membership.role_codes.some((role) => ['ORG_ADMIN', 'SUPERVISOR'].includes(role));
  const roleTitle = useMemo(() => actor.membership.role_codes.map((role) => ({ REQUESTER: 'درخواست‌کننده', EXPERT: 'کارشناس', SUPERVISOR: 'سرپرست', ORG_ADMIN: 'مدیر سازمان', ORG_OWNER: 'مالک سازمان' }[role] ?? role)).join('، ') || (standalonePlatform ? 'مدیر پلتفرم' : ''), [actor.membership,standalonePlatform]);
  const workspaceBase=isPersonal?'/personal':hasWorkspace?`/o/${actor.membership.organization_slug ?? ''}`:'/platform';
  const shellPath=(path:string)=>standalonePlatform?(path==='/'?workspaceBase:`${workspaceBase}${path}`):path;
  const nav = [{ to: shellPath('/'), label: 'داشبورد', icon:LayoutDashboard, visible:hasWorkspace }, { to: shellPath('/tickets'), label: 'تیکت‌ها', icon:ClipboardList, visible:hasWorkspace }, { to: shellPath('/services'), label: 'بسته‌ها و خدمات', icon:PackageOpen, visible:hasWorkspace&&isPersonal }, { to: shellPath('/knowledge'), label: 'دانش‌نامه', icon:BookOpen, visible:hasWorkspace&&!isPersonal }, { to: `${workspaceBase}/help`, label: 'راهنمای محصول', icon:BookOpen, help:true, visible:hasWorkspace }, { to: shellPath('/reports'), label: 'گزارش‌ها', icon:FileBarChart, visible:hasWorkspace&&!isPersonal&&reportViewer }, { to: shellPath('/admin'), label: 'مدیریت سازمان', icon:Settings, visible:hasWorkspace&&!isPersonal&&isAdmin }, { to: '/platform', label: 'مدیریت پلتفرم', icon:ShieldCheck, visible: actor.session.user.platformAdmin }];
  const [mobileOpen,setMobileOpen]=useState(false); const [collapsed,setCollapsed]=useState(false); const drawerRef = useRef<HTMLDialogElement>(null); const visibleNav=nav.filter(item=>item.visible!==false);
  const organizationCount = actor.session.user.memberships.length;
  const organizationName = isPersonal ? 'فضای شخصی من' : actor.membership.organization_name ?? 'سازمان';
  const closeMobileMenu = () => setMobileOpen(false);
  useEffect(()=>{
    const dialog=drawerRef.current;
    if(!mobileOpen||!dialog)return;
    const trigger=document.activeElement instanceof HTMLElement?document.activeElement:null;
    dialog.showModal();
    const onResize=()=>{if(!document.querySelector<HTMLElement>('.mobile-menu-trigger')?.getClientRects().length)setMobileOpen(false);};
    window.addEventListener('resize',onResize);
    return()=>{window.removeEventListener('resize',onResize);dialog.close();if(trigger?.getClientRects().length)trigger.focus();};
  },[mobileOpen]);
  useEffect(() => { if(isPersonal||!hasWorkspace)return;void request('/admin/branding', actor.session, actor.organizationId).then((value: { logo_url: string | null }) => window.dispatchEvent(new CustomEvent('jupiter:brand-logo-updated', { detail: { logoUrl: value.logo_url } }))).catch(() => undefined); }, [actor.organizationId, actor.session.accessToken,isPersonal,hasWorkspace]);
  const links=(mobile=false)=><nav aria-label="ناوبری اصلی">{visibleNav.map(({to,label,icon:Icon,help})=>help||standalonePlatform&&to!=='/platform'?<a key={to} href={to} aria-label={!mobile && collapsed ? label : undefined} title={!mobile && collapsed ? label : undefined} onClick={()=>mobile&&closeMobileMenu()}><Icon size={18}/><span>{label}</span></a>:<NavLink key={to} to={to} end={to==='/'||to===workspaceBase} aria-label={!mobile && collapsed ? label : undefined} title={!mobile && collapsed ? label : undefined} onClick={()=>mobile&&closeMobileMenu()}><Icon size={18}/><span>{label}</span></NavLink>)}</nav>;
return <div className={`app-shell ${collapsed?'sidebar-collapsed':''}`} dir="rtl"><a className="skip-link" href="#main-content">پرش به محتوای اصلی</a><aside className="app-sidebar"><div className="brand"><BrandLogo compact={collapsed}/><IconButton label={collapsed?'بازکردن ناوبری':'جمع‌کردن ناوبری'} onClick={()=>setCollapsed(!collapsed)}><ChevronLeft size={18}/></IconButton></div>{links()}<div className="sidebar-footer"><CircleUserRound size={18}/><span>{collapsed?'':roleTitle}</span></div></aside>{mobileOpen&&<dialog id="main-mobile-menu" ref={drawerRef} className="mobile-drawer" aria-label="منوی اصلی" onCancel={event=>{event.preventDefault();closeMobileMenu();}} onClick={event=>{const box=event.currentTarget.getBoundingClientRect();if(event.target===event.currentTarget&&event.clientX<box.left)closeMobileMenu();}}><div><BrandLogo/><IconButton label="بستن منو" onClick={closeMobileMenu}><X/></IconButton></div>{links(true)}</dialog>}<main id="main-content" className="app-main"><header className="app-header"><div className="mobile-only"><IconButton className="mobile-menu-trigger" aria-expanded={mobileOpen} aria-controls={mobileOpen?"main-mobile-menu":undefined} label="بازکردن منو" onClick={()=>setMobileOpen(true)}><Menu/></IconButton><BrandLogo compact/></div><div className="page-context"><p className="eyebrow">JUPITER / {standalonePlatform ? 'پلتفرم' : isPersonal?'فضای شخصی':'سازمان'} · {roleTitle}</p><p className="shell-title">مرکز خدمات پشتیبانی</p></div><div className="header-actions">{hasWorkspace&&<><GlobalSearch key={JSON.stringify(['search',actor.session.user.id,actor.session.accessToken,actor.organizationId])} actor={actor}/><NotificationCenter key={JSON.stringify(['inbox',actor.session.user.id,actor.session.accessToken,actor.organizationId])} actor={actor} eventUrl={`${api}/notifications/events`}/></>}<div className="account-controls">{hasWorkspace&&(organizationCount > 1 ? <select aria-label="انتخاب فضای کاری" value={actor.organizationId} onChange={(e) => onOrganization(e.target.value)}>{actor.session.user.memberships.map((item) => <option key={item.organization_id} value={item.organization_id}>{item.workspace_type==='PERSONAL'?'فضای شخصی من':item.organization_name ?? 'سازمان'}</option>)}</select> : <p className="organization-context" title={organizationName}><span>{isPersonal?'فضای کاری':'سازمان'}</span><strong>{organizationName}</strong></p>)}<OperationalNotifications key={actor.session.user.id??actor.session.user.email??actor.session.accessToken} accountKey={actor.session.accessToken}/><AccountMenu actor={actor} onLogout={onLogout}/></div></div></header>{standalonePlatform?<Routes><Route path="/platform" element={<PlatformAdministration actor={actor} />} /><Route path="*" element={<WorkspaceRouteNotice platform/>} /></Routes>:<Routes><Route path="/" element={<DashboardHome actor={actor} staff={staff} />} /><Route path="/tickets/new" element={<Navigate to="/tickets?compose=1" replace/>}/><Route path="/tickets/*" element={<TicketWorkspace actor={actor} staff={staff} />} /><Route path="/services" element={isPersonal?<RouteScreen><PersonalServices actor={actor}/></RouteScreen>:<WorkspaceRouteNotice denied/>} /><Route path="/knowledge" element={!isPersonal?<KnowledgeSearch actor={actor} />:<WorkspaceRouteNotice denied/>} /><Route path="/reports" element={!isPersonal&&reportViewer ? <ReportsPanel actor={actor} /> : <WorkspaceRouteNotice denied/>} /><Route path="/admin/*" element={!isPersonal&&isAdmin ? <AdminPage actor={actor} /> : <WorkspaceRouteNotice denied/>} /><Route path="/platform" element={actor.session.user.platformAdmin ? <PlatformAdministration actor={actor} /> : <WorkspaceRouteNotice denied/>} /><Route path="*" element={<WorkspaceRouteNotice/>} /></Routes>}</main></div>;
}




function ThemeModeControl({compact=false}:{compact?:boolean}) { const [theme,setTheme]=useState<ThemeMode>(()=>getThemeMode()); const toggle=()=>{const next:ThemeMode=theme==='light'?'dark':'light';setThemeMode(next);setTheme(next);}; const label=theme==='dark'?'فعال‌کردن حالت روشن':'فعال‌کردن حالت تیره'; if(compact)return <IconButton type="button" className="public-theme-control" label={label} onClick={toggle}>{theme==='dark'?<Sun size={17}/>:<Moon size={17}/>}</IconButton>; return <button type="button" className="theme-mode-control" aria-pressed={theme==='dark'} onClick={toggle}>{theme==='dark'?<Sun size={16}/>:<Moon size={16}/>}<span>{theme==='dark'?'حالت روشن':'حالت تیره'}</span></button>; }

function AccountMenu({actor,onLogout}:{actor:Actor;onLogout:()=>void}) { const [name,setName]=useState(actor.session.user.displayName); const [currentPassword,setCurrentPassword]=useState(''); const [nextPassword,setNextPassword]=useState(''); const [notice,setNotice]=useState(''); const [theme,setTheme]=useState<ThemeMode>(()=>getThemeMode()); const toggleTheme=()=>{const next:ThemeMode=theme==='light'?'dark':'light';setThemeMode(next);setTheme(next);}; const save=async(e:FormEvent)=>{e.preventDefault();const profile=await request('/auth/profile',actor.session,actor.organizationId,{method:'POST',body:JSON.stringify({displayName:name,currentPassword:currentPassword||undefined,nextPassword:nextPassword||undefined})}) as {display_name:string};actor.session.user.displayName=profile.display_name;setCurrentPassword('');setNextPassword('');setNotice(nextPassword?'رمز عبور تغییر کرد؛ برای ورود دوباره آماده شوید.':'پروفایل ذخیره شد.');if(nextPassword)setTimeout(onLogout,700);}; return <details className="account-menu"><summary><CircleUserRound size={18}/>{actor.session.user.displayName}</summary><a className="ui-button secondary" href="/feedback">گزارش مشکل یا پیشنهاد</a><a className="ui-button secondary" href={organizationApplicationsPath}>درخواست ثبت سازمان</a><form autoComplete="off" onSubmit={e=>save(e).catch(c=>setNotice(c instanceof Error?c.message:'خطا در ذخیره'))}><button type="button" className="theme-mode-control" aria-pressed={theme==='dark'} onClick={toggleTheme}>{theme==='dark'?<Sun size={16}/>:<Moon size={16}/>}<span>{theme==='dark'?'حالت روشن':'حالت تیره'}</span></button><label>نام نمایشی<input dir="auto" value={name} onChange={e=>setName(e.target.value)} autoComplete="name" minLength={2}/></label><label>رمز فعلی<input dir="ltr" type="password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)} autoComplete="current-password" /></label><label>رمز جدید (حداقل ۸ نویسه)<input dir="ltr" type="password" value={nextPassword} onChange={e=>setNextPassword(e.target.value)} autoComplete="new-password" minLength={nextPassword?8:undefined}/></label><Button type="submit">ذخیره</Button>{notice&&<p className="hint">{notice}</p>}<Button type="button" variant="ghost" onClick={onLogout}><LogOut size={16}/> خروج</Button></form></details>; }

function DashboardHome({ actor, staff }: { actor: Actor; staff: boolean }) { return actor.membership.workspace_type==='PERSONAL'?<RouteScreen><PersonalDashboard actor={actor}/></RouteScreen>:<DashboardPro actor={actor} staff={staff} />; }
function LegacyDashboardHome({ actor, staff }: { actor: Actor; staff: boolean }) {
  const [tickets, setTickets] = useState<Ticket[]>([]); const [workload, setWorkload] = useState<Record<string, number>>({}); const [platform, setPlatform] = useState<{ organizations: number; active_memberships: number; open_tickets: number } | null>(null); const [error, setError] = useState('');
  useEffect(() => { request('/tickets', actor.session, actor.organizationId).then(setTickets).catch((cause) => setError(cause.message)); if (actor.membership.role_codes.some((role) => ['ORG_ADMIN', 'SUPERVISOR'].includes(role))) request('/dashboard/workload', actor.session, actor.organizationId).then((rows: { status: string; count: number }[]) => setWorkload(Object.fromEntries(rows.map((row) => [row.status, row.count])))).catch(() => undefined); if (actor.session.user.platformAdmin) request('/dashboard/platform', actor.session, actor.organizationId).then(setPlatform).catch(() => undefined); }, [actor]);
  const active = tickets.filter((ticket) => ['OPEN', 'IN_PROGRESS', 'WAITING_FOR_REQUESTER'].includes(ticket.status)).length;
  const resolved = tickets.filter((ticket) => ['RESOLVED', 'CLOSED'].includes(ticket.status)).length;
  return <section className="page"><div className="page-intro"><div><h2>خوش آمدید</h2><p>نمای کلی کارهای جاری و مسیرهای سریع شما.</p></div><NavLink className="button-link" to="/tickets">ثبت یا مشاهده تیکت‌ها</NavLink></div>{error && <p className="error">{error}</p>}<div className="metric-grid"><Metric label={staff ? 'صف کاری' : 'درخواست‌های من'} value={String(tickets.length)} hint="تیکت‌های قابل مشاهده برای نقش شما" /><Metric label="نیازمند پیگیری" value={String(active)} hint="باز، در حال رسیدگی یا منتظر پاسخ" /><Metric label="حل یا بسته‌شده" value={String(resolved)} hint="تیکت‌های پایان‌یافته" /><Metric label={staff ? 'در حال رسیدگی' : 'باز'} value={String(workload.IN_PROGRESS ?? tickets.filter((ticket) => ticket.status === 'IN_PROGRESS').length)} hint="بر اساس وضعیت فعلی" /></div>{platform && <section className="metric-grid platform-metrics"><Metric label="سازمان‌های فعال" value={String(platform.organizations)} hint="در کل پلتفرم" /><Metric label="عضویت‌های فعال" value={String(platform.active_memberships)} hint="در کل پلتفرم" /><Metric label="تیکت‌های باز پلتفرم" value={String(platform.open_tickets)} hint="محدود به مدیر پلتفرم" /></section>}<section className="card"><h3>شروع سریع</h3><p>از «تیکت‌ها» درخواست جدید ثبت کنید یا تیکت‌های موجود را پیگیری کنید. منو فقط بخش‌هایی را نمایش می‌دهد که نقش شما به آن‌ها دسترسی دارد.</p></section></section>;
}
function Metric({ label, value, hint }: { label: string; value: string; hint: string }) { return <article className="metric-card"><span>{label}</span><strong>{value}</strong><small>{hint}</small></article>; }
function Placeholder({ title, description }: { title: string; description: string }) { return <section className="page"><div className="card empty-state"><h2>{title}</h2><p>{description}</p></div></section>; }
type ReportSummary = { total_tickets: number; active_tickets: number; completed_tickets: number; average_satisfaction: string; sla_breaches: number };
function ReportsPanel({ actor }: { actor: Actor }) { return <RouteScreen><ReportsPro actor={actor}/></RouteScreen>; }
type KnowledgeArticle = { id: string; title: string; body: string; status?: 'DRAFT' | 'IN_REVIEW' | 'PUBLISHED'; created_at?: string };
function KnowledgeSearch({ actor }: { actor: Actor }) { return <RouteScreen><KnowledgeWorkspacePro actor={actor}/></RouteScreen>; }
function LegacyKnowledgeSearch({ actor }: { actor: Actor }) { const [q, setQ] = useState(''); const [items, setItems] = useState<KnowledgeArticle[]>([]); const [title, setTitle] = useState(''); const [body, setBody] = useState(''); const [notice, setNotice] = useState(''); const [reviewVersion, setReviewVersion] = useState(0); const staff = actor.membership.role_codes.some((role) => ['ORG_ADMIN', 'SUPERVISOR', 'EXPERT'].includes(role)); const reviewer = actor.membership.role_codes.some((role) => ['ORG_ADMIN', 'SUPERVISOR'].includes(role)); const search = () => request(`/knowledge?q=${encodeURIComponent(q)}`, actor.session, actor.organizationId).then(setItems).catch((cause) => setNotice(cause.message)); useEffect(() => { void search(); }, [actor.organizationId, actor.session.accessToken]); const create = async (event: FormEvent) => { event.preventDefault(); const article = await request('/knowledge', actor.session, actor.organizationId, { method: 'POST', body: JSON.stringify({ title, body }) }) as KnowledgeArticle; await request(`/knowledge/${article.id}/submit-review`, actor.session, actor.organizationId, { method: 'POST' }); setTitle(''); setBody(''); setReviewVersion((version) => version + 1); setNotice('مقاله برای بازبینی ارسال شد.'); }; return <section className="page"><div className="page-intro"><div><h2>دانش‌نامه</h2><p>مقاله‌های منتشرشدهٔ سازمان را جست‌وجو کنید.</p></div></div><div className="admin-grid"><section className="card"><label>جست‌وجو<input dir="auto" value={q} onChange={(event) => setQ(event.target.value)} /></label><button onClick={search}>جست‌وجو</button>{items.length === 0 && <p className="hint">مقالهٔ منتشرشده‌ای پیدا نشد.</p>}{items.map((item) => <article key={item.id}><h3>{item.title}</h3><p>{item.body}</p></article>)}</section>{staff && <form className="card" onSubmit={(event) => create(event).catch((cause) => setNotice(cause.message))}><h3>پیشنهاد مقاله</h3><label>عنوان<input dir="auto" value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={200} required /></label><label>متن<textarea dir="auto" value={body} onChange={(event) => setBody(event.target.value)} maxLength={20000} required /></label><button>ارسال برای بازبینی</button>{notice && <p className="hint">{notice}</p>}</form>}</div>{reviewer && <KnowledgeReview actor={actor} refreshVersion={reviewVersion} />}</section>; }
function KnowledgeReview({ actor, refreshVersion }: { actor: Actor; refreshVersion: number }) { const [articles, setArticles] = useState<KnowledgeArticle[]>([]); const [notice, setNotice] = useState(''); const load = () => request('/knowledge/review-queue', actor.session, actor.organizationId).then(setArticles).catch((cause) => setNotice(cause.message)); useEffect(() => { void load(); }, [actor.organizationId, actor.session.accessToken, refreshVersion]); const publish = async (article: KnowledgeArticle) => { await request(`/knowledge/${article.id}/publish`, actor.session, actor.organizationId, { method: 'POST' }); setNotice(`«${article.title}» منتشر شد.`); void load(); }; return <section className="card"><h3>صف بازبینی دانش‌نامه</h3>{notice && <p className="hint">{notice}</p>}{articles.length === 0 && <p className="hint">مقاله‌ای در صف بازبینی نیست.</p>}{articles.map((article) => <article key={article.id}><h4>{article.title}</h4><p>{article.body}</p><p className="hint">وضعیت: {article.status === 'DRAFT' ? 'پیش‌نویس' : 'در انتظار تأیید'}</p>{article.status === 'DRAFT' ? <button className="secondary" onClick={() => request(`/knowledge/${article.id}/submit-review`, actor.session, actor.organizationId, { method: 'POST' }).then(load).catch((cause) => setNotice(cause.message))}>ارسال برای بازبینی</button> : <button onClick={() => publish(article).catch((cause) => setNotice(cause.message))}>انتشار مقاله</button>}</article>)}</section>; }
type AiSetting = { organization_id: string; name: string; slug: string; enabled: boolean; model: string; request_count: number; token_count: number };
type AiAudit = { id: string; organization_name?: string; action: string; target_type: string; created_at: string; actor_display_name?: string };
function PlatformAdministration({ actor }: { actor: Actor }) { return <RouteScreen><PlatformPro actor={actor}/></RouteScreen>; }

function WorkspaceRouteNotice({denied=false,platform=false}:{denied?:boolean;platform?:boolean}){
  return <section className="page"><section className="card">
    <h2>{denied?'به این بخش دسترسی ندارید':'صفحه پیدا نشد'}</h2>
    <p>{denied?'این بخش برای نقش یا فضای کاری فعلی در دسترس نیست.':'آدرس واردشده در این فضای کاری شناخته نشد.'}</p>
    <Link className="ui-button secondary" to={platform?'/platform':'/'}>بازگشت به {platform?'مدیریت پلتفرم':'داشبورد'}</Link>
  </section></section>;
}
function LegacyPlatformAdministration({ actor }: { actor: Actor }) { const [organizations, setOrganizations] = useState<{ id: string; name: string; slug: string; status: string }[]>([]); const [settings, setSettings] = useState<AiSetting[]>([]); const [audit, setAudit] = useState<AiAudit[]>([]); const [error, setError] = useState(''); const load = () => { request('/admin/platform/organizations', actor.session, actor.organizationId).then(setOrganizations).catch((cause) => setError(cause.message)); request('/platform/ai-settings', actor.session, actor.organizationId).then(setSettings).catch((cause) => setError(cause.message)); request('/platform/ai-settings/audit', actor.session, actor.organizationId).then(setAudit).catch((cause) => setError(cause.message)); }; useEffect(() => { void load(); }, [actor.organizationId, actor.session.accessToken]); const toggle = async (organization: { id: string; status: string }) => { try { await request(`/admin/platform/organizations/${organization.id}/status`, actor.session, actor.organizationId, { method: 'POST', body: JSON.stringify({ status: organization.status === 'active' ? 'suspended' : 'active' }) }); load(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'خطا در تغییر وضعیت'); } }; const saveAi = async (setting: AiSetting, enabled: boolean, model: string) => { try { await request('/platform/ai-settings', actor.session, actor.organizationId, { method: 'PUT', body: JSON.stringify({ organizationId: setting.organization_id, enabled, model }) }); load(); } catch (cause) { setError(cause instanceof Error ? cause.message : 'خطا در ذخیرهٔ سیاست AI'); } }; return <section className="page"><h2>مدیریت پلتفرم</h2>{error && <p className="error">{error}</p>}<section className="card"><h3>سازمان‌ها</h3>{organizations.map((organization) => <p key={organization.id}><strong>{organization.name}</strong> — {organization.slug} — {organization.status} <button className="secondary" onClick={() => toggle(organization)}>{organization.status === 'active' ? 'تعلیق' : 'فعال‌سازی'}</button></p>)}</section><section className="card"><h3>سیاست و مصرف هوش مصنوعی</h3><p className="hint">فقط مدیر پلتفرم می‌تواند دسترسی AI سازمان‌ها را فعال کند. هر پیشنهاد قبل از اعمال نیازمند تأیید کاربر است.</p>{settings.map((setting) => <AiSettingRow key={setting.organization_id} setting={setting} onSave={saveAi} />)}</section><section className="card"><h3>ردپای قابل بازبینی AI و تبدیل صوت</h3>{audit.length === 0 && <p className="hint">رویدادی ثبت نشده است.</p>}{audit.map((item) => <p key={item.id}><strong>{item.action}</strong> — {item.organization_name ?? 'پلتفرم'} — {item.actor_display_name ?? 'سامانه'} — {new Date(item.created_at).toLocaleString('fa-IR')}</p>)}</section></section>; }
function AiSettingRow({ setting, onSave }: { setting: AiSetting; onSave: (setting: AiSetting, enabled: boolean, model: string) => Promise<void> }) { const [enabled, setEnabled] = useState(setting.enabled); const [model, setModel] = useState(setting.model); useEffect(() => { setEnabled(setting.enabled); setModel(setting.model); }, [setting]); return <article><h4>{setting.name}</h4><p className="hint">{setting.request_count} درخواست · {setting.token_count} توکن ثبت‌شده</p><label><input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} /> فعال‌سازی AI برای این سازمان</label><label>مدل<input dir="ltr" aria-label={`مدل AI ${setting.name}`} value={model} onChange={(event) => setModel(event.target.value)} maxLength={120} /></label><button className="secondary" onClick={() => onSave(setting, enabled, model)}>ذخیرهٔ سیاست AI</button></article>; }
function AdminPage({ actor }: { actor: Actor }) { return <RouteScreen><OrganizationAdminConsole actor={actor} /></RouteScreen>; }
function LegacyAdminPage({ actor }: { actor: Actor }) { const [members,setMembers]=useState<{id:string;display_name:string;email:string;roles:string[]}[]>([]); const [templates,setTemplates]=useState<{id:string;name:string;body:string}[]>([]); const [policy,setPolicy]=useState('STAFF_ONLY'); const [templateName,setTemplateName]=useState(''); const [templateBody,setTemplateBody]=useState(''); const [error,setError]=useState(''); const load=()=>{request('/admin/members',actor.session,actor.organizationId).then(setMembers).catch(e=>setError(e.message));request('/admin/templates',actor.session,actor.organizationId).then(setTemplates).catch(e=>setError(e.message));request('/admin/settings',actor.session,actor.organizationId).then((s:{closure_policy:string})=>setPolicy(s.closure_policy)).catch(e=>setError(e.message));}; useEffect(load,[actor]); const savePolicy=async()=>{try{await request('/admin/settings',actor.session,actor.organizationId,{method:'POST',body:JSON.stringify({closurePolicy:policy,reopenWindowDays:7,businessTimezone:'Asia/Tehran'})})}catch(e){setError(e instanceof Error?e.message:'خطا')}}; const saveTemplate=async(e:FormEvent)=>{e.preventDefault();try{await request('/admin/templates',actor.session,actor.organizationId,{method:'POST',body:JSON.stringify({name:templateName,body:templateBody})});setTemplateName('');setTemplateBody('');load()}catch(e){setError(e instanceof Error?e.message:'خطا')}}; return <section className="page"><h2>مدیریت سازمان</h2>{error&&<p className="error">{error}</p>}<div className="admin-grid"><section className="card"><h3>اعضای سازمان</h3>{members.map(m=><p key={m.id}><strong>{m.display_name}</strong> — {m.email} — {(m.roles??[]).join('، ')}</p>)}</section><section className="card"><h3>سیاست بستن تیکت</h3><select aria-label="سیاست بستن" value={policy} onChange={e=>setPolicy(e.target.value)}><option value="STAFF_ONLY">فقط کارکنان</option><option value="REQUESTER_CONFIRMATION">تایید درخواست‌کننده</option><option value="AUTO_EXPIRE">بستن خودکار</option></select><button onClick={savePolicy}>ذخیره سیاست</button></section><section className="card"><h3>قالب پاسخ</h3><form onSubmit={saveTemplate}><label>نام<input dir="auto" value={templateName} onChange={e=>setTemplateName(e.target.value)} required/></label><label>متن<textarea dir="auto" value={templateBody} onChange={e=>setTemplateBody(e.target.value)} required/></label><button>ذخیره قالب</button></form>{templates.map(t=><p key={t.id}><strong>{t.name}</strong> — {t.body}</p>)}</section></div><SlaAdministration actor={actor}/></section>; }

function SlaAdministration({actor}:{actor:Actor}) { const [policies,setPolicies]=useState<{id:string;name:string;priority:string;first_response_minutes:number;resolution_minutes:number;warning_minutes:number;escalation_role:string}[]>([]); const [calendar,setCalendar]=useState({timezone:'Asia/Tehran',workdays:[1,2,3,4,5],startMinute:480,endMinute:1020}); const [clocks,setClocks]=useState<{id:string;ticket_number:number;title:string;resolution_due_at:string;warning_at?:string;breached_at?:string}[]>([]); const [form,setForm]=useState({name:'پاسخ استاندارد',priority:'NORMAL',firstResponseMinutes:60,resolutionMinutes:480,warningMinutes:30,escalationRole:'SUPERVISOR'}); const [notice,setNotice]=useState(''); const load=()=>{request('/sla/policies',actor.session,actor.organizationId).then(setPolicies).catch(e=>setNotice(e.message));request('/sla/calendar',actor.session,actor.organizationId).then((value:{timezone:string;workdays:number[];start_minute:number;end_minute:number})=>setCalendar({timezone:value.timezone,workdays:value.workdays,startMinute:value.start_minute,endMinute:value.end_minute})).catch(()=>undefined);request('/sla/clocks',actor.session,actor.organizationId).then(setClocks).catch(()=>undefined);};useEffect(load,[actor.organizationId]);const savePolicy=async(e:FormEvent)=>{e.preventDefault();await request('/sla/policies',actor.session,actor.organizationId,{method:'POST',body:JSON.stringify(form)});setNotice('سیاست SLA ذخیره شد.');load();};const saveCalendar=async(e:FormEvent)=>{e.preventDefault();await request('/sla/calendar',actor.session,actor.organizationId,{method:'POST',body:JSON.stringify(calendar)});setNotice('تقویم کاری ذخیره شد.');};return <section className="page"><h2>مدیریت SLA و اتوماسیون</h2>{notice&&<p className="hint">{notice}</p>}<div className="admin-grid"><section className="card"><h3>سیاست SLA</h3><form onSubmit={e=>savePolicy(e).catch(c=>setNotice(c.message))}><label>نام<input dir="auto" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></label><label>اولویت<select value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}>{['LOW','NORMAL','HIGH','URGENT'].map(value=><option key={value}>{value}</option>)}</select></label><label>پاسخ اول (دقیقه)<input dir="ltr" type="number" min="1" value={form.firstResponseMinutes} onChange={e=>setForm({...form,firstResponseMinutes:Number(e.target.value)})}/></label><label>حل مسئله (دقیقه)<input dir="ltr" type="number" min="1" value={form.resolutionMinutes} onChange={e=>setForm({...form,resolutionMinutes:Number(e.target.value)})}/></label><label>هشدار قبل از سررسید (دقیقه)<input dir="ltr" type="number" min="1" value={form.warningMinutes} onChange={e=>setForm({...form,warningMinutes:Number(e.target.value)})}/></label><label>تشدید به<select value={form.escalationRole} onChange={e=>setForm({...form,escalationRole:e.target.value})}><option value="SUPERVISOR">سرپرست</option><option value="ORG_ADMIN">مدیر سازمان</option></select></label><button>ذخیرهٔ سیاست</button></form>{policies.map(policy=><p key={policy.id}><strong>{policy.priority}</strong> — {policy.first_response_minutes}/{policy.resolution_minutes} دقیقه — هشدار {policy.warning_minutes} دقیقه</p>)}</section><section className="card"><h3>تقویم کاری</h3><form onSubmit={e=>saveCalendar(e).catch(c=>setNotice(c.message))}><label>منطقهٔ زمانی<input dir="ltr" value={calendar.timezone} onChange={e=>setCalendar({...calendar,timezone:e.target.value})}/></label><label>شروع روز کاری (دقیقه از نیمه‌شب)<input dir="ltr" type="number" min="0" max="1439" value={calendar.startMinute} onChange={e=>setCalendar({...calendar,startMinute:Number(e.target.value)})}/></label><label>پایان روز کاری (دقیقه از نیمه‌شب)<input dir="ltr" type="number" min="1" max="1440" value={calendar.endMinute} onChange={e=>setCalendar({...calendar,endMinute:Number(e.target.value)})}/></label><button>ذخیرهٔ تقویم</button></form><p className="hint">روزهای کاری پیش‌فرض: شنبه تا چهارشنبه. ساعت‌ها به دقیقه از نیمه‌شب وارد می‌شوند.</p></section></div><section className="card"><h3>پایش SLA</h3>{clocks.map(clock=><p key={clock.id}><strong>#{clock.ticket_number} {clock.title}</strong> — سررسید: {clock.resolution_due_at?new Date(clock.resolution_due_at).toLocaleString('fa-IR'):'—'} {clock.breached_at?'· نقض شده':clock.warning_at?'· هشدار ارسال شده':''}</p>)}{clocks.length===0&&<p>ساعت SLA فعالی وجود ندارد.</p>}</section></section>; }

function TicketWorkspace({ actor, staff }: { actor: Actor; staff: boolean }) { return <TicketWorkspacePro key={`${actor.session.user.id}:${actor.organizationId}:${actor.membership.workspace_type}:${staff}`} actor={actor} staff={staff} />; }
function LegacyTicketWorkspace({ actor, staff }: { actor: Actor; staff: boolean }) {
  const manager = actor.membership.role_codes.some((role) => ['ORG_ADMIN', 'SUPERVISOR'].includes(role));
  const [tickets, setTickets] = useState<Ticket[]>([]); const [selected, setSelected] = useState<Ticket | null>(null); const [error, setError] = useState(''); const [refresh, setRefresh] = useState(0);
  const [status, setStatus] = useState(''); const [priority, setPriority] = useState(''); const [query, setQuery] = useState(''); const [sort, setSort] = useState('newest'); const [checked, setChecked] = useState<string[]>([]);
  const load = () => { const params = new URLSearchParams(); if(status) params.set('status',status); if(priority) params.set('priority',priority); if(query.trim()) params.set('q',query.trim()); if(sort !== 'newest') params.set('sort',sort); request(`/tickets?${params}`, actor.session, actor.organizationId).then((items:Ticket[]) => { setTickets(items); setChecked((ids) => ids.filter((id) => items.some((ticket) => ticket.id === id))); }).catch((cause) => setError(cause.message)); };
  useEffect(() => { setSelected(null); load(); }, [actor.organizationId, refresh, status, priority, sort]);
  const saveView = () => { sessionStorage.setItem(`jupiter.view.${actor.organizationId}`, JSON.stringify({status,priority,query,sort})); };
  const restoreView = () => { const stored = sessionStorage.getItem(`jupiter.view.${actor.organizationId}`); if(stored) { const view = JSON.parse(stored) as {status?:string;priority?:string;query?:string;sort?:string}; setStatus(view.status ?? ''); setPriority(view.priority ?? ''); setQuery(view.query ?? ''); setSort(view.sort ?? 'newest'); } };
  const bulk = async (next: string) => { try { await request('/tickets/bulk/status',actor.session,actor.organizationId,{method:'POST',body:JSON.stringify({ticketIds:checked,status:next})}); setChecked([]); setRefresh((value)=>value+1); } catch (cause) { setError(cause instanceof Error ? cause.message : 'عملیات گروهی ناموفق بود.'); } };
  return <section className="ticket-workspace"><aside className="card sidebar"><div className="section-heading"><h2>فضای کاری تیکت‌ها</h2><button className="secondary" onClick={() => setRefresh((value) => value + 1)}>تازه‌سازی</button></div><p>{staff ? 'صف تیکت‌های مجاز شما' : 'درخواست‌های ثبت‌شده شما'}</p><div className="workspace-filters"><label>جست‌وجو<input dir="auto" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')load();}} placeholder="عنوان تیکت"/></label><button className="secondary" onClick={load}>اعمال</button><label>وضعیت<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">همه</option><option value="OPEN">باز</option><option value="IN_PROGRESS">در حال رسیدگی</option><option value="WAITING_FOR_REQUESTER">منتظر پاسخ</option><option value="RESOLVED">حل‌شده</option><option value="CLOSED">بسته</option></select></label><label>اولویت<select value={priority} onChange={e=>setPriority(e.target.value)}><option value="">همه</option><option value="URGENT">فوری</option><option value="HIGH">بالا</option><option value="NORMAL">عادی</option><option value="LOW">کم</option></select></label><label>مرتب‌سازی<select value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">جدیدترین</option><option value="oldest">قدیمی‌ترین</option><option value="priority">اولویت</option></select></label><div className="inline-actions"><button className="secondary" onClick={saveView}>ذخیرهٔ نما</button><button className="secondary" onClick={restoreView}>بازیابی نما</button></div></div>{manager && checked.length > 0 && <div className="bulk-actions"><span>{checked.length} انتخاب شده</span><button onClick={()=>bulk('IN_PROGRESS')}>شروع رسیدگی گروهی</button><button className="secondary" onClick={()=>bulk('RESOLVED')}>حل گروهی</button></div>}{tickets.map((ticket) => <div className={`ticket-row ${selected?.id === ticket.id ? 'active' : ''}`} key={ticket.id}>{manager && <input aria-label={`انتخاب تیکت ${ticket.ticket_number}`} type="checkbox" checked={checked.includes(ticket.id)} onChange={e=>setChecked(ids=>e.target.checked?[...ids,ticket.id]:ids.filter(id=>id!==ticket.id))}/>}<button className="ticket" onClick={() => setSelected(ticket)}><strong>#{ticket.ticket_number} · {ticket.title}</strong><span>{ticket.status} · {ticket.priority}{ticket.assignee_display_name ? ` · ${ticket.assignee_display_name}` : ''}</span>{ticket.tags?.length ? <span className="tag-list">{ticket.tags.map(tag=><i key={tag.id} style={{backgroundColor:tag.color}}>{tag.name}</i>)}</span> : null}</button></div>)}{tickets.length === 0 && <p>تیکتی با این معیارها وجود ندارد.</p>}</aside><section className="card content">{error && <p className="error">{error}</p>}{selected ? <TicketPanel actor={actor} ticket={selected} staff={staff} manager={manager} onRefresh={() => setRefresh((value) => value + 1)} /> : <NewTicket actor={actor} onCreated={() => setRefresh((value) => value + 1)} />}</section></section>;
}
function NewTicket({ actor, onCreated }: { actor: Actor; onCreated: () => void }) { const [title, setTitle] = useState(''); const [description, setDescription] = useState(''); const [notice, setNotice] = useState(''); async function submit(event: FormEvent) { event.preventDefault(); const draft = await request('/tickets/drafts', actor.session, actor.organizationId, { method: 'POST', body: JSON.stringify({ title, description }) }); await request(`/tickets/${draft.id}/submit`, actor.session, actor.organizationId, { method: 'POST' }); setNotice('تیکت با موفقیت ثبت شد.'); setTitle(''); setDescription(''); onCreated(); } return <><h2>ثبت درخواست جدید</h2><form onSubmit={(event) => submit(event).catch((cause) => setNotice(cause.message))}><label>عنوان<input dir="auto" value={title} onChange={(e) => setTitle(e.target.value)} minLength={3} required /></label><label>شرح درخواست<textarea dir="auto" value={description} onChange={(e) => setDescription(e.target.value)} required /></label><button>ثبت و ارسال</button>{notice && <p>{notice}</p>}</form></>; }
const ticketStatusLabel: Record<string,string> = { DRAFT:'پیش‌نویس',OPEN:'باز',IN_PROGRESS:'در حال رسیدگی',WAITING_FOR_REQUESTER:'منتظر پاسخ درخواست‌کننده',RESOLVED:'حل‌شده',CLOSED:'بسته' };
const ticketPriorityLabel: Record<string,string> = { LOW:'کم',NORMAL:'عادی',HIGH:'بالا',URGENT:'فوری' };
const activityLabel: Record<string,string> = { 'ticket.draft_created':'پیش‌نویس ایجاد شد','ticket.status_changed':'وضعیت تیکت تغییر کرد','ticket.auto_assigned':'واگذاری خودکار انجام شد','ticket.assigned':'مسئول تیکت تعیین شد','ticket.tagged':'برچسب افزوده شد','ticket.attachment_available':'پیوست در دسترس است','ticket.email_received':'درخواست از ایمیل دریافت شد' };

function TicketPanel({ actor, ticket, staff, manager, onRefresh }: { actor: Actor; ticket: Ticket; staff: boolean; manager: boolean; onRefresh: () => void }) {
  const [messages, setMessages] = useState<Message[]>([]); const [assignees, setAssignees] = useState<{ id: string; display_name: string }[]>([]); const [tags, setTags] = useState<TicketTag[]>([]); const [assignee, setAssignee] = useState(ticket.assigned_to_user_id ?? ''); const [tagId, setTagId] = useState(''); const [tagName, setTagName] = useState(''); const [body, setBody] = useState(''); const [notice, setNotice] = useState('');
  const load = () => request(`/tickets/${ticket.id}/messages`, actor.session, actor.organizationId).then(setMessages).catch((cause) => setNotice(cause.message));
  const loadTags = () => request('/tickets/tags', actor.session, actor.organizationId).then(setTags).catch(() => undefined);
  useEffect(() => { void load(); if (manager) { void request('/tickets/assignees', actor.session, actor.organizationId).then(setAssignees); void loadTags(); } }, [ticket.id, manager]);
  const status = async (next: string) => { await request(`/tickets/${ticket.id}/status`, actor.session, actor.organizationId, { method: 'POST', body: JSON.stringify({ status: next }) }); setNotice('وضعیت تیکت به‌روزرسانی شد.'); onRefresh(); };
  const assign = async () => { if (!assignee) return; await request(`/tickets/${ticket.id}/assignment`, actor.session, actor.organizationId, { method: 'POST', body: JSON.stringify({ assignedToUserId: assignee }) }); setNotice('مسئول تیکت تعیین شد.'); onRefresh(); };
  const addTag = async () => { if (!tagId) return; await request(`/tickets/${ticket.id}/tags/${tagId}`, actor.session, actor.organizationId, { method: 'POST' }); setNotice('برچسب افزوده شد.'); onRefresh(); };
  const createTag = async () => { if (tagName.trim().length < 2) return; const tag = await request('/tickets/tags', actor.session, actor.organizationId, { method: 'POST', body: JSON.stringify({ name: tagName.trim() }) }) as TicketTag; setTagId(tag.id); setTagName(''); await loadTags(); setNotice('برچسب جدید ساخته شد.'); };
  const watch = async () => { await request(`/tickets/${ticket.id}/watch`, actor.session, actor.organizationId, { method: 'POST' }); setNotice('این تیکت در فهرست پیگیری شما قرار گرفت.'); };
  const statusActions = ticket.status === 'RESOLVED' ? <><button className="secondary" onClick={() => status('CLOSED')}>تأیید و بستن</button><button className="secondary" onClick={() => status('OPEN')}>بازگشایی</button></> : ticket.status === 'CLOSED' ? <button className="secondary" onClick={() => status('OPEN')}>بازگشایی</button> : staff ? <><button className="secondary" onClick={() => status('IN_PROGRESS')}>شروع رسیدگی</button><button className="secondary" onClick={() => status('RESOLVED')}>حل شد</button></> : null;
  return <><div className="ticket-heading"><div><p className="eyebrow">#{ticket.ticket_number} · {ticketStatusLabel[ticket.status] ?? 'نامشخص'}</p><h2>{ticket.title}</h2><p className="hint">اولویت: {ticketPriorityLabel[ticket.priority] ?? 'نامشخص'} {ticket.assignee_display_name ? `· مسئول: ${ticket.assignee_display_name}` : '· بدون مسئول'}</p></div><div className="actions">{statusActions}{staff && <button className="secondary" onClick={() => void watch()}>پیگیری</button>}</div></div>{manager && <section className="ticket-tools"><label>واگذاری<select value={assignee} onChange={(event) => setAssignee(event.target.value)}><option value="">یک کارشناس انتخاب کنید</option>{assignees.map((person) => <option key={person.id} value={person.id}>{person.display_name}</option>)}</select></label><button onClick={() => void assign()}>ثبت واگذاری</button><label>برچسب<select value={tagId} onChange={(event) => setTagId(event.target.value)}><option value="">یک برچسب انتخاب کنید</option>{tags.map((tag) => <option key={tag.id} value={tag.id}>{tag.name}</option>)}</select></label><button className="secondary" onClick={() => void addTag()}>افزودن برچسب</button><label>برچسب جدید<input dir="auto" value={tagName} onChange={(event) => setTagName(event.target.value)} placeholder="مثلاً فوری" /></label><button className="secondary" onClick={() => void createTag()}>ساخت برچسب</button></section>}{!staff && <AiAssistant actor={actor} ticket={ticket} onRefresh={onRefresh} />}<CollaborationPanel actor={actor} ticket={ticket} staff={staff} onRefresh={onRefresh}/><form className="message-composer" onSubmit={(event) => { event.preventDefault(); request(`/tickets/${ticket.id}/messages`, actor.session, actor.organizationId, { method: 'POST', body: JSON.stringify({ body }) }).then(() => { setBody(''); void load(); onRefresh(); }).catch((cause) => setNotice(cause.message)); }}><label>ارسال پیام جدید<textarea dir="auto" value={body} onChange={(event) => setBody(event.target.value)} required /></label><button>ارسال پیام</button></form>{notice && <p>{notice}</p>}</>;
}

function CollaborationPanel({actor,ticket,staff,onRefresh}:{actor:Actor;ticket:Ticket;staff:boolean;onRefresh:()=>void}) { const [timeline,setTimeline]=useState<{id:string;kind:string;activity_type?:string;author_display_name?:string;body?:string;created_at:string}[]>([]); const [notes,setNotes]=useState<{id:string;author_display_name:string;body:string;created_at:string}[]>([]); const [attachments,setAttachments]=useState<{id:string;original_filename:string;byte_size:number;created_at:string}[]>([]); const [note,setNote]=useState(''); const [score,setScore]=useState('5'); const [ratingComment,setRatingComment]=useState(''); const [notice,setNotice]=useState(''); const [uploading,setUploading]=useState(''); const load=()=>{request(`/tickets/${ticket.id}/timeline`,actor.session,actor.organizationId).then(setTimeline).catch(e=>setNotice(e.message)); request(`/tickets/${ticket.id}/attachments`,actor.session,actor.organizationId).then(setAttachments).catch(()=>undefined); if(staff)request(`/tickets/${ticket.id}/notes`,actor.session,actor.organizationId).then(setNotes).catch(()=>undefined);}; useEffect(()=>{load();},[ticket.id,staff]); const addNote=async(e:FormEvent)=>{e.preventDefault();await request(`/tickets/${ticket.id}/notes`,actor.session,actor.organizationId,{method:'POST',body:JSON.stringify({body:note})});setNote('');load();}; const rate=async(e:FormEvent)=>{e.preventDefault();await request(`/tickets/${ticket.id}/rating`,actor.session,actor.organizationId,{method:'POST',body:JSON.stringify({score:Number(score),comment:ratingComment})});setNotice('امتیاز شما ثبت شد.');setRatingComment('');}; const upload=async(e:ChangeEvent<HTMLInputElement>)=>{const file=e.target.files?.[0];if(!file)return;setUploading(file.name);setNotice('آماده‌سازی بارگذاری…');try{const response=await request(`/tickets/${ticket.id}/attachments/upload-requests`,actor.session,actor.organizationId,{method:'POST',body:JSON.stringify({filename:file.name,contentType:file.type,byteSize:file.size})}) as {attachment:{id:string};uploadUrl:string};setNotice('در حال بارگذاری امن فایل…');const put=await fetch(response.uploadUrl,{method:'PUT',headers:{'content-type':file.type},body:file});if(!put.ok)throw new Error('بارگذاری فایل ناموفق بود.');await request(`/tickets/${ticket.id}/attachments/${response.attachment.id}/complete`,actor.session,actor.organizationId,{method:'POST'});setNotice('پیوست با موفقیت افزوده شد.');load();}catch(cause){setNotice(cause instanceof Error?cause.message:'خطا در بارگذاری فایل');}finally{setUploading('');e.target.value='';}}; const download=async(id:string)=>{const result=await request(`/tickets/${ticket.id}/attachments/${id}/download`,actor.session,actor.organizationId) as {downloadUrl:string};window.open(result.downloadUrl,'_blank','noopener,noreferrer');}; return <section className="collaboration"><div className="collaboration-grid"><section><h3>تاریخچهٔ یکپارچه</h3><div className="timeline">{timeline.map(item=><article key={`${item.kind}-${item.id}`}><strong>{item.kind==='note'?'یادداشت داخلی':item.kind==='message'?(item.author_display_name??'پیام'):(activityLabel[item.activity_type??'']??'رویداد سیستمی')}</strong>{item.body&&<p>{item.body}</p>}<small>{new Date(item.created_at).toLocaleString('fa-IR')}</small></article>)}{timeline.length===0&&<p className="hint">هنوز رویدادی ثبت نشده است.</p>}</div></section><section><h3>پیوست‌ها</h3><label className="file-input">افزودن فایل<input type="file" onChange={upload} disabled={Boolean(uploading)}/></label>{uploading&&<p className="hint" role="status">در حال بارگذاری: {uploading}</p>}{attachments.map(file=><p key={file.id}><button className="secondary" onClick={()=>download(file.id)}>{file.original_filename}</button> <small>{Math.ceil(Number(file.byte_size)/1024)} KB</small></p>)}</section></div>{staff&&<section className="internal-notes"><h3>یادداشت داخلی</h3>{notes.map(item=><article key={item.id}><strong>{item.author_display_name}</strong><p>{item.body}</p></article>)}<form onSubmit={e=>addNote(e).catch(c=>setNotice(c.message))}><label>یادداشت فقط برای کارکنان<textarea dir="auto" value={note} onChange={e=>setNote(e.target.value)} required/></label><button className="secondary">ثبت یادداشت</button></form></section>}{!staff&&['RESOLVED','CLOSED'].includes(ticket.status)&&<form className="rating-form" onSubmit={e=>rate(e).catch(c=>setNotice(c.message))}><h3>ارزیابی رسیدگی</h3><label>امتیاز<select dir="ltr" value={score} onChange={e=>setScore(e.target.value)}>{[5,4,3,2,1].map(value=><option key={value} value={value}>{value} از ۵</option>)}</select></label><label>نظر شما<textarea dir="auto" value={ratingComment} onChange={e=>setRatingComment(e.target.value)}/></label><button>ثبت ارزیابی</button></form>}{notice&&<p className="hint" role="status">{notice}</p>}</section>; }
