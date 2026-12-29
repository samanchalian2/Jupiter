import { useEffect, useId, useState } from 'react';
import { Cable, RefreshCw } from 'lucide-react';
import { request, type Actor } from './App';
import { Button, Card, LoadingState, StatusBadge } from './ui';
import { PlatformPairing } from './PlatformPairing';

const statuses = {
  waiting:'در انتظار تحویل', retry:'در تلاش دوباره', delivered:'تحویل موفق',
  expired:'منقضی', failed:'ناموفق', review:'نیازمند بررسی',
} as const;
const lanes = {
  request:'درخواست‌های بررسی به J-Assist',
  incident:'رخدادهای دریافتی از J-Assist',
  result:'نتیجه‌های دریافتی از J-Assist',
};
const reasons:Record<string,string> = {
  expired:'مهلت پیام گذشته است.',
  denied:'مجوز جاری یا نگاشت این پیام تأیید نشد.',
  version_mismatch:'نسخهٔ پیام در سامانهٔ مقصد پشتیبانی نشد.',
  negotiation_failed:'مذاکرهٔ نسخه، ساعت یا دامنهٔ اتصال تأیید نشد.',
  peer_rejected:'مقصد درخواست تحویل را نپذیرفت.',
  peer_unavailable:'مقصد در دسترس نبود یا پذیرش را به تعویق انداخت.',
  receipt_pending:'رسید اولیه ثبت شد و پذیرش نهایی هنوز تأیید نشده است.',
  retry_limit:'سقف تلاش خودکار یا بازیابی رسید پایان یافت.',
  superseded:'شرایط ارسال پیام تغییر کرد. تحویل پیام پیشین تأیید نشد.',
  exchange_unconfirmed:'ارتباط یا اعتبار پاسخ در آخرین تلاش تأیید نشد.',
};
const states = {
  healthy:['ارتباط دوطرفه برقرار است','ارتباط و نگاشت در آخرین بررسی تأیید شدند.'],
  disabled:['یکپارچه‌سازی غیرفعال است','برای فعال‌سازی، از مدیر سامانه بخواهید پیکربندی اتصال را بررسی کند.'],
  unconfigured:['اتصالی تنظیم نشده است','از مدیر سامانه بخواهید محل و سرویس را در هر دو سامانه جفت کند.'],
  unknown:['وضعیت اتصال نامعلوم است','وضعیت را تازه کنید. اگر ادامه داشت، از مدیر سامانه بخواهید پشتیبانی نسخهٔ همتا از این نما را بررسی کند.'],
  stale:['اطلاعات اتصال قدیمی است','برای دیدن وضعیت فعلی دوباره بررسی کنید.'],
  unreachable:['ارتباط برقرار نیست','از مدیر سامانه بخواهید دسترسی دو سامانه به یکدیگر را بررسی کند. پیام‌های معتبر طبق برنامه دوباره فرستاده می‌شوند.'],
  identity:['هویت اتصال تأیید نشد','مدیر سامانه باید اعتماد و هویت گواهی را در دو سمت تطبیق دهد.'],
  certificate_expired:['مهلت گواهی اتصال تمام شده است','برای تعویض و تأیید گواهی در هر دو سمت با مدیر سامانه تماس بگیرید.'],
  authorization:['اتصال مجاز نیست','رضایت دو سمت و فعال بودن اتصال را با مدیر سامانه بررسی کنید.'],
  clock:['زمان دو سامانه هماهنگ نیست','ساعت هر دو سامانه را همگام کنید و وضعیت را دوباره بررسی کنید.'],
  mapping:['نگاشت محل یا سرویس تأیید نشد','از مدیر سامانه بخواهید نگاشت این محل و سرویس را در هر دو سمت تطبیق دهد.'],
  incompatible:['نسخه‌ها سازگار نیستند','از مدیر سامانه بخواهید نسخهٔ مشترک قرارداد و قابلیت‌های تحویل را بررسی کند.'],
} as const;

type Group = {
  kind:keyof typeof lanes; status:keyof typeof statuses; count:number; changedAt:string|null;
  attempts:number; reason:string|null; receipt:string|null; correlation:string|null;
};
type Overview = {
  state:keyof typeof states; enabled:boolean; pairs:Array<{id:string;site:string;service:string}>;
  approved?:boolean; observationTime?:{measured?:string;expires?:string};
  pairId?:string; checkedAt?:string; freshUntil?:string; lastContactAt?:string; lastDeliveryAt?:string;
  compatible?:boolean|null; mapping?:boolean|null; peerVersion?:string; contract:string; serverTime?:number;
  local?:Group[]; remote?:Group[]|null;
};

const dateFormat = new Intl.DateTimeFormat('fa-IR',{dateStyle:'short',timeStyle:'medium'});
const countFormat = new Intl.NumberFormat('fa-IR');

function Moment({value}:{value?:string|null}) {
  return value ? <time dateTime={value}>{dateFormat.format(new Date(value))}</time> : <>ثبت نشده</>;
}

function QueueLane({kind,rows}:{kind:keyof typeof lanes;rows:Group[]|null}) {
  return <section className="platform-delivery-lane" aria-label={lanes[kind]}>
    <h3>{lanes[kind]}</h3>
    {rows===null ? <p className="hint">وضعیت فعلی در دسترس نیست.</p> : <dl>
      {Object.entries(statuses).map(([key,title])=>{
        const group=rows.find(row=>row.kind===kind && row.status===key);
        return <div key={key}>
          <dt>{title}</dt><dd>{countFormat.format(group?.count??0)}</dd>
          {group?.changedAt&&<small>آخرین تغییر <Moment value={group.changedAt}/></small>}
        </div>;
      })}
    </dl>}
  </section>;
}

export function PlatformConnection({actor}:{actor:Actor}) {
  if(!actor.membership.role_codes.some(role=>['ORG_ADMIN','SUPERVISOR'].includes(role))) return null;
  return <ConnectionCard key={actor.organizationId+'/'+actor.session.user.id} actor={actor}/>;
}

function ConnectionCard({actor}:{actor:Actor}) {
  const titleId=useId();
  const selectId=useId();
  const [selected,setSelected]=useState('');
  const [refresh,setRefresh]=useState(0);
  const [view,setView]=useState<Overview|null>(null);
  const [remoteReady,setRemoteReady]=useState(false);
  const [evidenceFresh,setEvidenceFresh]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState(false);

  useEffect(()=>{
    const controller=new AbortController();
    let observationExpiry:ReturnType<typeof setTimeout>;
    let expiry:ReturnType<typeof setTimeout>;
    let active=false;
    const load=async()=>{
      if(active || controller.signal.aborted) return;
      active=true;
      const started=performance.now();
      try {
        const path=selected ? '/platform-connection?pair='+encodeURIComponent(selected) : '/platform-connection';
        const data=await request(path,actor.session,actor.organizationId,{
          signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10_000)]),
        }) as Overview;
        if(controller.signal.aborted) return;
        clearTimeout(expiry);
        const ageLeft=data.freshUntil && data.serverTime
          ? Math.max(0,Date.parse(data.freshUntil)-data.serverTime-(performance.now()-started)) : 0;
        setRemoteReady(ageLeft>0);
        clearTimeout(observationExpiry);
        const remaining=data.observationTime?.expires && data.serverTime
          ? Date.parse(data.observationTime.expires)-data.serverTime-(performance.now()-started) : 0;
        setEvidenceFresh(remaining>0 && !!data.observationTime?.measured);
        if(remaining>0) observationExpiry=setTimeout(()=>setEvidenceFresh(false),remaining);
        if(ageLeft>0) expiry=setTimeout(()=>setRemoteReady(false),ageLeft);
        setError(false);
        setView(data);
      } catch {
        if(controller.signal.aborted) return;
        clearTimeout(expiry);
        setError(true);
        setRemoteReady(false);
        setView(null);
      } finally {
        if(!controller.signal.aborted) setLoading(false);
        active=false;
      }
    };
    void load();
    const recheck=()=>{if(document.visibilityState==='visible') void load();};
    const poll=setInterval(recheck,12_000);
    document.addEventListener('visibilitychange',recheck);
    return ()=>{
      controller.abort();
      clearTimeout(observationExpiry);
      clearInterval(poll);
      clearTimeout(expiry);
      document.removeEventListener('visibilitychange',recheck);
    };
  },[actor.organizationId,actor.session,selected,refresh]);

  const choose=(pairId:string)=>{
    setSelected(pairId);
    setRemoteReady(false);
    setLoading(true);
  };
  const state=view?.checkedAt && !remoteReady ? 'stale' : view?.state??'unknown';
  const [headline,next]=states[state];
  const tone=state==='healthy'?'success':state==='disabled'||state==='unconfigured'?'neutral':'warning';
  const remote=remoteReady ? view?.remote??null : null;
  const local=view?.local??[];
  const groups=[...local,...(remote??[])];
  const pending=groups.filter(row=>row.status==='waiting'||row.status==='retry').reduce((n,row)=>n+row.count,0);
  const current=view?.pairId && (!selected || selected===view.pairId);
  const mapping = current ? view?.pairs.find(pair => pair.id === view.pairId) : undefined;
  const change=()=>{
    setRemoteReady(false);
    setLoading(true);
    setRefresh(value=>value+1);
  };

  return <Card className="platform-connection-card">
    <section id="monitoring-connection" aria-labelledby={titleId} dir="rtl">
      <header className="platform-connection-heading">
        <div className="platform-connection-title">
          <span className="platform-connection-icon"><Cable size={21} aria-hidden="true"/></span>
          <div><h2 id={titleId}>اتصال به سامانهٔ پایش</h2><span>J-Assist</span></div>
        </div>
        <Button type="button" variant="secondary" onClick={change} disabled={loading}>
          <RefreshCw size={16} aria-hidden="true"/> بررسی وضعیت
        </Button>
      </header>
      <p>سازمان <bdi>{actor.membership.organization_name || 'جاری'}</bdi>
        {!loading && mapping && <> · محل <bdi>{mapping.site}</bdi> · سرویس <bdi>{mapping.service}</bdi></>}
      </p>
      <details>
        <summary>راهنمای اتصال به J-Assist</summary>
        <p>مدیر سامانه با مدیر پایش، مشتری را به سازمان و محل و سرویس را در پیکربندی اتصال هر دو سامانه مرتبط می‌کند. مدیر سازمان می‌تواند از بخش جفت‌سازی همین کارت دعوت بسازد و پس از تأیید مدیر پایش، نگاشت را بررسی کند.</p>
        <p>اگر نگاشت وجود ندارد یا تأیید نشد، نام سازمان، محل و سرویس را برای مدیر سامانه بفرستید. پس از اصلاح، «بررسی وضعیت» را بزنید.</p>
        <p>اتصال دوطرفه تبادل پیام را تأیید می‌کند. برای سلامت سرویس، آخرین اندازه‌گیری معتبر را در تیکت یا هشدارهای همان مشتری ببینید.</p>
      </details>
      {!!view?.enabled && view.pairs.length>1&&<div className="platform-connection-selector">
        <label htmlFor={selectId}>محل و سرویس</label>
        <select id={selectId} value={selected||view.pairId} onChange={event=>choose(event.target.value)}>
          {view.pairs.map(pair=><option key={pair.id} value={pair.id}>{pair.site} / {pair.service}</option>)}
        </select>
      </div>}
      {loading ? <LoadingState label="در حال بررسی اتصال…"/> : <>
        <div className={'platform-connection-summary '+tone} role="status">
          <div className="platform-connection-badges">
            <StatusBadge tone={tone}>{headline}</StatusBadge>
            {view&&<StatusBadge tone="neutral">{view.enabled?'قابلیت فعال است':'قابلیت غیرفعال است'}</StatusBadge>}
          </div>
          <p>{error?'وضعیت از ژوپیتر دریافت نشد. صفحه را تازه کنید و دوباره بررسی کنید.':next}</p>
          {view?.enabled&&current&&<p className="hint">این بررسی دربارهٔ اتصال سامانه‌هاست. وضعیت سرویس تحت پایش در تیکت نمایش داده می‌شود.</p>}
        </div>
        {current&&!!view?.enabled&&<>
          <dl className="platform-connection-facts" data-testid="connection-facts">
            <div><dt>پیکربندی</dt><dd>{view.approved?'تأیید دوطرفه ثبت شده':'تأیید کامل نیست'}</dd></div>
            <div><dt>پیام در انتظار یا تلاش دوباره</dt><dd>{view.local && remote ? countFormat.format(pending) : 'شمار کامل نامشخص'}</dd></div>
            <div><dt>آخرین شاهد رخداد دریافتی</dt><dd>{view.observationTime?.measured ? <>{evidenceFresh?'تازه':'قدیمی'} · <Moment value={view.observationTime.measured}/></> : 'نامشخص'}</dd></div>
            <div><dt>آخرین بررسی اتصال</dt><dd><Moment value={view.checkedAt}/></dd></div>
            <div><dt>آخرین ارتباط تأییدشده</dt><dd><Moment value={view.lastContactAt}/></dd></div>
            <div><dt>آخرین تحویل موفق</dt><dd><Moment value={view.lastDeliveryAt}/></dd></div>
            <div><dt>سازگاری قرارداد</dt><dd>{remoteReady && view.compatible===true?'سازگار':remoteReady && view.compatible===false?'ناسازگار':'در این بررسی قابل تأیید نبود'}</dd></div>
            <div><dt>نگاشت محل و سرویس</dt><dd>{remoteReady && view.mapping===true?'تأیید شد':remoteReady && view.mapping===false?'مجاز نیست یا تطبیق ندارد':'در این بررسی قابل تأیید نبود'}</dd></div>
          </dl>
          {view.local&&<details className="platform-delivery">
            <summary>وضعیت تحویل پیام‌ها</summary>
            <div className="platform-delivery-grid">
              <QueueLane kind="request" rows={local}/>
              <QueueLane kind="incident" rows={remote}/>
              <QueueLane kind="result" rows={remote}/>
            </div>
            <details className="platform-delivery-expert">
              <summary>جزئیات تخصصی تحویل</summary>
              <p>قرارداد ژوپیتر <bdi>{view.contract}</bdi>{remoteReady && view.peerVersion&&<> · نسخهٔ J-Assist <bdi>{view.peerVersion}</bdi></>}</p>
              {groups.map(row=><div key={row.kind+row.status} className="platform-delivery-reference">
                <strong>{lanes[row.kind]} · {statuses[row.status]}</strong>
                <span>آخرین تغییر <Moment value={row.changedAt}/> · تعداد تلاش‌های آخرین پیام {countFormat.format(row.attempts)}</span>
                {row.reason&&reasons[row.reason]&&<span>{reasons[row.reason]}</span>}
                {!row.reason&&row.status==='review'&&<span>تحویل قطعی ثبت نشده است. توقف صف، سقف تلاش یا رسید در انتظار بررسی شود.</span>}
                {!row.reason&&row.status==='failed'&&<span>پس از تلاش، پیام بدون تأیید تحویل متوقف شد.</span>}
                {row.receipt&&<span>شناسهٔ رسید <bdi>{row.receipt}</bdi></span>}
                {row.correlation&&<span>شناسهٔ همبستگی <bdi>{row.correlation}</bdi></span>}
              </div>)}
            </details>
          </details>}
        </>}
      </>}
    {actor.membership.role_codes.includes('ORG_ADMIN') && <PlatformPairing actor={actor} onChange={change}/>}
    </section>
  </Card>;
}
