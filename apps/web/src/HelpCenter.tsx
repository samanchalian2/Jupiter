import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { request, type Actor } from './App';
import { ArticleBody } from './ArticleBody';
import { Button } from './ui';

type Article={slug:string;title:string;summary:string;content?:string;category:string;tags:string[];version:number;publishedAt:string};
type State<T>={kind:'loading'|'error'}|{kind:'ready';value:T};

export function HelpCenter({actor}:{actor:Actor}){
  return <ScopedHelpCenter key={JSON.stringify([actor.session.user.id,actor.session.accessToken,actor.organizationId])} actor={actor}/>;
}
function ScopedHelpCenter({actor}:{actor:Actor}){
  const [params,setParams]=useSearchParams();
  const query=params.get('q')??'',feature=params.get('feature')??'',slug=params.get('article')??'';
  const [draft,setDraft]=useState(query),[category,setCategory]=useState('');
  const [listResult,setList]=useState<{key:string;state:State<Article[]>}|null>(null);
  const [detail,setDetail]=useState<State<Article>>({kind:'loading'});
  const [listAttempt,retryList]=useState(0),[detailAttempt,retryDetail]=useState(0);
  const listKey=JSON.stringify([query,feature,listAttempt]);
  const list:State<Article[]>=listResult?.key===listKey?listResult.state:{kind:'loading'};
  const titleRef=useRef<HTMLHeadingElement>(null),focusOnOpen=useRef(false);
  const articles=list.kind==='ready'?list.value:[];
  const categories=useMemo(()=>[...new Set(articles.map(item=>item.category))].sort((a,b)=>a.localeCompare(b,'fa')),[articles]);
  const activeCategory=categories.includes(category)?category:'';
  const visible=activeCategory?articles.filter(item=>item.category===activeCategory):articles;
  useEffect(()=>{setDraft(query);setCategory('');},[query,feature]);
  useEffect(()=>{
    const controller=new AbortController(),{signal}=controller;
    const queryParams=new URLSearchParams({q:query});
    if(feature)queryParams.set('relatedFeature',feature);
    void request(`/help/articles?${queryParams}`,actor.session,actor.organizationId,{signal})
      .then(value=>{if(!signal.aborted)setList({key:listKey,state:{kind:'ready',value:value as Article[]}});})
      .catch(()=>{if(!signal.aborted)setList({key:listKey,state:{kind:'error'}});});
    return ()=>controller.abort();
  },[listKey]);
  useEffect(()=>{
    const controller=new AbortController(),{signal}=controller;
    setDetail({kind:'loading'});
    if(!slug)return;
    void request(`/help/articles/${encodeURIComponent(slug)}`,actor.session,actor.organizationId,{signal})
      .then(value=>{if(!signal.aborted)setDetail({kind:'ready',value:value as Article});})
      .catch(()=>{if(!signal.aborted)setDetail({kind:'error'});});
    return ()=>controller.abort();
  },[slug,detailAttempt]);
  useEffect(()=>{if(slug&&detail.kind==='ready'&&focusOnOpen.current){titleRef.current?.focus();focusOnOpen.current=false;}},[detail,slug]);
  const submit=(event:FormEvent)=>{
    event.preventDefault();setCategory('');
    const next=new URLSearchParams(params),value=draft.trim();
    if(value)next.set('q',value);else next.delete('q');
    next.delete('article');setParams(next);
    if(value===query)retryList(count=>count+1);
  };
  const open=(item:Article)=>{
    const next=new URLSearchParams(params);
    if(slug===item.slug&&detail.kind==='ready'){titleRef.current?.focus();return;}
    focusOnOpen.current=true;
    if(slug===item.slug&&detail.kind==='error'){retryDetail(count=>count+1);return;}
    if(slug!==item.slug)setDetail({kind:'loading'});
    next.set('article',item.slug);setParams(next);
  };
  const selected=detail.kind==='ready'&&detail.value.slug===slug?detail.value:null;
  return <section className="page help-center">
    <div className="page-intro"><div><p className="eyebrow">راهنمای محصول</p><h2>{feature?'راهنمای مرتبط':'راهنمای ژوپیتر'}</h2><p>راهنماهای منتشرشده و متناسب با دسترسی شما.</p></div></div>
    {actor.membership.workspace_type !== 'PERSONAL' && actor.membership.organization_slug &&
      actor.membership.role_codes.some(role=>['ORG_ADMIN','SUPERVISOR'].includes(role)) &&
      <details className="card">
        <summary>راهنمای اتصال به J-Assist</summary>
        <p>برای <bdi>{actor.membership.organization_name}</bdi> وضعیت ارتباط و نگاشت محل و سرویس را در داشبورد ببینید. تنظیم نگاشت مشتری، محل و سرویس در پیکربندی دو سامانه با مدیر سامانه است.</p>
        <p>اگر اتصال تأیید نشد، نام سازمان، محل و سرویس را به مدیر سامانه بدهید. سلامت سرویس را جداگانه با شاهد تازه در تیکت بررسی کنید.</p>
        <a href={'/o/'+encodeURIComponent(actor.membership.organization_slug)+'/#monitoring-connection'}>بررسی اتصال همین سازمان</a>
      </details>}
    <div className="help-center-layout">
      <section className="card help-discovery" aria-label="پیدا کردن راهنما">
        <form className="inline-actions" onSubmit={submit}><label>جست‌وجوی راهنما<input dir="auto" type="search" value={draft} onChange={event=>setDraft(event.target.value)} placeholder="مثلاً سهمیه یا اتصال دایرکتوری"/></label><Button>جست‌وجو</Button></form>
        {!feature&&categories.length>0&&<div className="help-categories" role="group" aria-label="دسته‌های راهنما">
          <Button type="button" variant="secondary" className={!activeCategory?'active':''} aria-pressed={!activeCategory} onClick={()=>setCategory('')}>همه</Button>
          {categories.map(item=><Button type="button" variant="secondary" key={item} className={activeCategory===item?'active':''} aria-pressed={activeCategory===item} onClick={()=>setCategory(item)}>{item}</Button>)}
        </div>}
        {list.kind==='loading'&&<p role="status">در حال دریافت راهنماها…</p>}
        {list.kind==='error'&&<div className="inline-actions"><p className="error" role="alert">فهرست راهنماها دریافت نشد.</p><Button type="button" variant="secondary" onClick={()=>retryList(count=>count+1)}>تلاش مجدد</Button></div>}
        {list.kind==='ready'&&<div className="help-result-list">
          {visible.map(item=><button type="button" key={item.slug} className={slug===item.slug?'help-result selected':'help-result'} aria-pressed={slug===item.slug} onClick={()=>open(item)}>
            <span>{item.category}</span><strong>{item.title}</strong><span>{item.summary}</span>{item.tags.length>0&&<small>{item.tags.join('، ')}</small>}
          </button>)}
          {!visible.length&&<>
            <p className="hint" role="status">{feature||query||activeCategory?'راهنمای متناسبی یافت نشد.':'هنوز راهنمایی برای دسترسی شما منتشر نشده است.'}</p>
            {feature||query||activeCategory?<Button type="button" onClick={()=>{setCategory('');setParams({});}}>نمایش همهٔ راهنماها</Button>:
              <a href={window.location.pathname.replace(/\/help$/, '/tickets')}>رفتن به تیکت‌ها و درخواست راهنمایی</a>}
          </>}
        </div>}
      </section>
      <section className="card help-reader" aria-label="متن راهنما">
        {!slug&&<p className="hint">برای خواندن، یکی از راهنماها را انتخاب کنید.</p>}
        {slug&&!selected&&detail.kind!=='error'&&<p role="status">در حال دریافت مقاله…</p>}
        {slug&&detail.kind==='error'&&<div className="inline-actions"><p role="alert" className="error">مقاله در دسترس نیست.</p><Button type="button" variant="secondary" onClick={()=>retryDetail(count=>count+1)}>تلاش مجدد برای مقاله</Button></div>}
        {selected&&<article className="help-article"><p className="eyebrow">{selected.category}</p><h3 ref={titleRef} tabIndex={-1}>{selected.title}</h3>
          <p className="hint">نسخه {selected.version.toLocaleString('fa-IR')} · {new Date(selected.publishedAt).toLocaleDateString('fa-IR')}</p>
          <ArticleBody content={selected.content??''}/>
        </article>}
      </section>
    </div>
  </section>;
}
