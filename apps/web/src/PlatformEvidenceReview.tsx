import { useEffect, useRef, useState } from 'react';
import { request, type Actor } from './App';
import { useTicketRead } from './ticketRead';
import { Button, Card } from './ui';
import { reviewState, retryAt, type RequestFailure } from './ticketPolicy';

type Evidence = { ref:string; viewpoint:string; observed_at:string; fresh_until:string; status:'up'|'down'|'degraded' };
type Options = { pairId:string; site:string; service:string };
type Review = {
  id:string; status:string; site?:string; service?:string; createdAt:string; expiresAt?:string; delivered:boolean;
  receipt:string|null; evidence:Evidence[]; lastObservedAt?:string; canRevoke:boolean;
};
type Overview = { options:Options[]; reviews:Review[] };
const states:Record<string,string> = {
  queued:'در انتظار ارسال', accepted:'در انتظار بررسی', investigating:'در حال بررسی',
  completed:'بررسی تکمیل شد', insufficient:'اطلاعات کافی نیست', failed:'ارسال یا بررسی ناموفق بود',
  ended:'دسترسی به نتیجه پایان یافته است',
  stale:'اعتبار شاهد پایان یافته است', expired:'مهلت بررسی تمام شد', revoked:'مجوز بررسی پایان یافت',
};
const readings = {up:'در دسترس بود',down:'در دسترس نبود',degraded:'دچار افت عملکرد بود'};
const date=(value:string)=>new Date(value).toLocaleString('fa-IR');

function ReviewResult({ review, busy, onRevoke }: { review: Review; busy: boolean; onRevoke: (id: string) => void }) {
  const [,redraw]=useState(0);
  const now=Date.now();
  const deadline=review.expiresAt?Date.parse(review.expiresAt):Infinity;
  const ended=deadline<=now;
  const evidence = !ended && review.status==='completed' ? review.evidence.filter(sample => Date.parse(sample.fresh_until)>now) : [];
  const expiry=Math.min(ended?Infinity:deadline,...evidence.map(sample=>Date.parse(sample.fresh_until)));
  useEffect(()=>{
    if(!Number.isFinite(expiry))return;
    const timer=setTimeout(()=>redraw(n=>n+1),Math.min(2147483647,Math.max(0,expiry-Date.now())));
    return ()=>clearTimeout(timer);
  },[expiry]);
  const status=ended && ['queued','accepted','investigating'].includes(review.status)?'expired':
    ended && ['completed','insufficient'].includes(review.status) && review.lastObservedAt?'ended':
    reviewState(review.status,!!evidence.length,!!review.lastObservedAt||!!review.evidence.length);
  const newRequestNeeded = ['insufficient','stale','expired'].includes(status);
  return (
    <article className="platform-review-result">
      <h3>{states[status] ?? 'وضعیت نامشخص'}</h3>
      {review.site && <p>{review.site} / {review.service}</p>}
      <p className="hint">زمان درخواست <time dateTime={review.createdAt}>{date(review.createdAt)}</time></p>
      {review.expiresAt && <p className="hint">مهلت درخواست و دسترسی <time dateTime={review.expiresAt}>{date(review.expiresAt)}</time></p>}
      {status==='ended' && <p>مهلت دسترسی این درخواست تمام شده است. برای دریافت نتیجهٔ تازه دوباره بررسی کنید.</p>}
      {evidence.length > 0 && (
        <p>در زمان اندازه‌گیری، سرویس {Array.from(new Set(evidence.map(sample => readings[sample.status]))).join('، ')}.</p>
      )}
      {status === 'insufficient' && <p>هنگام بررسی، اندازه‌گیری تازه و کافی برای این سرویس در J-Assist وجود نداشت.</p>}
      {status === 'stale' && <p>اعتبار اندازه‌گیری‌های این بررسی پایان یافته است. وضعیت فعلی سرویس مشخص نیست.</p>}
      {status === 'expired' && <p>تا پایان مهلت درخواست، نتیجهٔ بررسی دریافت نشد.</p>}
      {newRequestNeeded && <p>پس از ثبت اندازه‌گیری تازه در J-Assist، از همین تیکت دوباره درخواست بررسی کنید.</p>}
      {review.lastObservedAt && <p>زمان آخرین اندازه‌گیری این بررسی <time dateTime={review.lastObservedAt}>{date(review.lastObservedAt)}</time></p>}
      {review.delivered && <p className="hint">J-Assist دریافت درخواست را تأیید کرد.</p>}
      {(evidence.length > 0 || review.receipt) && <details>
        <summary>جزئیات فنی</summary>
        {evidence.map(sample => <p key={sample.ref}>
          {readings[sample.status]}، زمان مشاهده <time dateTime={sample.observed_at}>{date(sample.observed_at)}</time>، معتبر تا{' '}
          <time dateTime={sample.fresh_until}>{date(sample.fresh_until)}</time>. مرجع مشاهده <bdi>{sample.ref}</bdi>
        </p>)}
        {review.receipt && <p>شناسهٔ رسید <bdi>{review.receipt}</bdi></p>}
      </details>}
      {!ended && review.canRevoke && <Button type="button" variant="secondary" disabled={busy} onClick={() => onRevoke(review.id)}>
        {['queued', 'accepted', 'investigating'].includes(status) ? 'لغو بررسی' : 'لغو دسترسی به نتیجه'}
      </Button>}
    </article>
  );
}

export function PlatformEvidenceReview({actor,ticketId}:{actor:Actor;ticketId:string}) {
  const [data,setData]=useState<Overview|null>(null);
  const [pairId,setPairId]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const key=useRef<string|null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const visible = useRef(false);
  const path='/tickets/'+ticketId+'/platform-reviews';
  const latest=useRef(0);
  const applied=useRef(0);
  const resume=useRef(0);
  const refresh=async(signal?:AbortSignal)=>{
    if(signal?.aborted || Date.now()<resume.current)return;
    const generation=++latest.current;
    if(!signal)applied.current=generation; // Invalidate pre-mutation polls.
    try {
      const current=await request(path,actor.session,actor.organizationId,{signal}) as Overview;
      if(signal?.aborted||generation<applied.current) return;
      applied.current=generation;
      setData(current);
      setUnavailable(false);
      visible.current = current.options.length > 0 || current.reviews.length > 0;
      setPairId(previous=>current.options.some(option=>option.pairId===previous)
        ? previous : current.options.length===1 ? current.options[0].pairId : '');
    } catch (error) {
      if(!signal?.aborted&&generation>=applied.current) {
        applied.current=generation;
        resume.current=retryAt(error as RequestFailure);
        setData(null);
        setUnavailable(visible.current);
      }
    }
  };
  useEffect(()=>{
    const controller=new AbortController();
    void refresh(controller.signal);
    const timer=setInterval(()=>void refresh(controller.signal),4000);
    return ()=>{applied.current=++latest.current;controller.abort();clearInterval(timer);};
  },[ticketId,actor.organizationId,actor.session]);
  if (!data) return unavailable ? <Card>
    <section aria-label="بررسی فنی سرویس">
      <h2>بررسی فنی سرویس</h2>
      <p role="status">اطلاعات بررسی در دسترس نیست. کمی صبر کنید تا صفحه دوباره آن را دریافت کند.</p>
    </section>
  </Card> : null;
  if (!data.options.length && !data.reviews.length) return null;

  const start=async (event:React.FormEvent)=>{
    event.preventDefault();
    if(busy||!pairId) return;
    key.current??=crypto.randomUUID();
    setBusy(true);setMessage('');
    try {
      await request(path,actor.session,actor.organizationId,{method:'POST',
        headers:{'Idempotency-Key':key.current},body:JSON.stringify({pairId})});
      key.current=null;
      setMessage('درخواست بررسی ثبت شد.');
      await refresh();
    } catch {
      setMessage('ثبت درخواست تأیید نشد. دوباره تلاش کنید.');
    } finally {setBusy(false);}
  };
  const cancel=async(id:string)=>{
    setBusy(true);setMessage('');
    try{
      await request(path+'/'+id+'/revoke',actor.session,actor.organizationId,{method:'POST'});
      setMessage('درخواست لغو شد.');
      await refresh();
    } catch {setMessage('لغو درخواست تأیید نشد. وضعیت تازه را بررسی کنید.');}
    finally {setBusy(false);}
  };
  return <Card>
    <section className="platform-evidence-review" dir="rtl" aria-label="بررسی فنی سرویس">
      <h2>بررسی فنی سرویس</h2>
      <p>J-Assist اندازه‌گیری‌های ثبت‌شدهٔ سرویس انتخابی را بررسی می‌کند. نتیجه در همین تیکت نمایش داده می‌شود.</p>
      {!!data.options.length&&<form onSubmit={start}>
        <label htmlFor="evidence-review-pair">محل و سرویس</label>
        <select id="evidence-review-pair" value={pairId} disabled={busy} onChange={event=>{
          key.current=null;setPairId(event.target.value);
        }} dir="rtl">
          <option value="">انتخاب محل و سرویس</option>
          {data.options.map(option=><option key={option.pairId} value={option.pairId}>{option.site} / {option.service}</option>)}
        </select>
        <Button type="submit" disabled={!pairId||busy}>تأیید و درخواست بررسی</Button>
      </form>}
      <p role="status">{message}</p>
      {data.reviews[0] && <ReviewResult review={data.reviews[0]} busy={busy} onRevoke={id => void cancel(id)} />}
      {data.reviews.length > 1 && <details className="platform-review-history">
        <summary>بررسی‌های قبلی ({(data.reviews.length - 1).toLocaleString('fa-IR')})</summary>
        {data.reviews.slice(1).map(review => (
          <ReviewResult key={review.id} review={review} busy={busy} onRevoke={id => void cancel(id)} />
        ))}
      </details>}
    </section>
  </Card>;
}

export function LatestReview({actor,ticketId}:{actor:Actor;ticketId:string}) {
  const read=useTicketRead<Overview>(actor,'/tickets/'+ticketId+'/platform-reviews','آخرین بررسی');
  if(read.loading) return <p role="status">در حال دریافت نتیجه…</p>;
  if(read.failure) return <p role="alert">نتیجه دریافت نشد. جزئیات تیکت را باز کنید.</p>;
  const latest=read.data?.reviews[0];
  return latest ? <ReviewResult review={{...latest,canRevoke:false}} busy={false} onRevoke={()=>undefined}/> : <p>نتیجه‌ای ثبت نشده است.</p>;
}
