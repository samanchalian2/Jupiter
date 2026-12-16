import { useEffect, useRef, useState } from 'react';
import { request, type Actor } from './App';
import { Button, Card } from './ui';

type Evidence = { ref:string; viewpoint:string; observed_at:string; fresh_until:string; status:'up'|'down'|'degraded' };
type Options = { pairId:string; site:string; service:string };
type Review = {
  id:string; status:string; site?:string; service?:string; createdAt:string; delivered:boolean;
  receipt:string|null; evidence:Evidence[]; lastObservedAt?:string; canRevoke:boolean;
};
type Overview = { options:Options[]; reviews:Review[] };
const states:Record<string,string> = {
  queued:'در انتظار ارسال', accepted:'در انتظار بررسی', investigating:'در حال بررسی',
  completed:'بررسی تکمیل شد', insufficient:'اطلاعات کافی نیست', failed:'ارسال یا بررسی ناموفق بود',
  expired:'مهلت بررسی تمام شد', revoked:'مجوز بررسی پایان یافت',
};
const readings = {up:'در دسترس بود',down:'در دسترس نبود',degraded:'افت عملکرد ثبت شد'};
const date=(value:string)=>new Date(value).toLocaleString('fa-IR');

export function PlatformEvidenceReview({actor,ticketId}:{actor:Actor;ticketId:string}) {
  const [data,setData]=useState<Overview|null>(null);
  const [pairId,setPairId]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const key=useRef<string|null>(null);
  const path='/tickets/'+ticketId+'/platform-reviews';
  const refresh=async(signal?:AbortSignal)=>{
    try {
      const current=await request(path,actor.session,actor.organizationId,{signal}) as Overview;
      if(signal?.aborted) return;
      setData(current);
      setPairId(previous=>current.options.some(option=>option.pairId===previous)
        ? previous : current.options.length===1 ? current.options[0].pairId : '');
    } catch {
      if(!signal?.aborted) setData(null);
    }
  };
  useEffect(()=>{
    const controller=new AbortController();
    void refresh(controller.signal);
    const timer=setInterval(()=>void refresh(controller.signal),4000);
    return ()=>{controller.abort();clearInterval(timer);};
  },[ticketId,actor.organizationId,actor.session]);
  if(!data || (!data.options.length && !data.reviews.length)) return null;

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
      <p>شواهد موجود سرویس انتخاب‌شده بررسی و نتیجه در همین تیکت نمایش داده می‌شود.</p>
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
      {data.reviews.map(review=>{
        const evidence=review.evidence.filter(sample=>Date.parse(sample.fresh_until)>Date.now());
        const status=review.status==='completed' && !evidence.length ? 'insufficient' : review.status;
        return <article key={review.id} className="platform-review-result">
          <div>
            <h3>{states[status]??'وضعیت نامشخص'}</h3>
            {review.site&&<p>{review.site} / {review.service}</p>}
            {evidence.length>0&&<p>مشاهدهٔ ثبت‌شدهٔ سرویس {Array.from(new Set(evidence.map(sample=>readings[sample.status]))).join('، ')}</p>}
            {status==='insufficient'&&<p>برای بیان وضعیت همین سرویس شاهد تازه و کافی در دسترس نبود.</p>}
            {review.delivered&&<p>دریافت درخواست در سامانهٔ پایش تأیید شد.</p>}
            {review.lastObservedAt&&<p>آخرین مشاهده <time dateTime={review.lastObservedAt}>{date(review.lastObservedAt)}</time></p>}
            {(evidence.length>0 || review.receipt)&&<details>
              <summary>جزئیات فنی</summary>
              {evidence.map(sample=><p key={sample.ref}>
                {readings[sample.status]}، زمان مشاهده <time dateTime={sample.observed_at}>{date(sample.observed_at)}</time>، معتبر تا{' '}
                <time dateTime={sample.fresh_until}>{date(sample.fresh_until)}</time>. مرجع مشاهده <bdi>{sample.ref}</bdi>
              </p>)}
              {review.receipt&&<p>شناسهٔ رسید <bdi>{review.receipt}</bdi></p>}
            </details>}
            {review.canRevoke&&<Button type="button" variant="secondary" disabled={busy} onClick={()=>void cancel(review.id)}>لغو بررسی</Button>}
          </div>
        </article>;
      })}
    </section>
  </Card>;
}
