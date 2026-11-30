import { useEffect, useRef, useState, type FormEvent } from 'react';
import { request, type Actor } from './App';
import { ArticleBody } from './ArticleBody';
import { Button } from './ui';

type Article={id:string;title:string;body:string;status:string;updated_at:string;published_at?:string;author_display_name?:string;reviewer_display_name?:string};
type Revision={version:number;created_at:string};
const labels:Record<string,string>={DRAFT:'پیش‌نویس',IN_REVIEW:'در انتظار بازبینی',PUBLISHED:'منتشرشده',ARCHIVED:'بایگانی‌شده'};
type Listing={kind:'loading'|'error';value:Article[]}|{kind:'ready';value:Article[]};
const emptyArticle:Article={id:'new',title:'',body:'',status:'DRAFT',updated_at:''};
const canReview=(actor:Actor)=>actor.membership.role_codes.some(role=>['ORG_ADMIN','SUPERVISOR'].includes(role));

export function KnowledgeWorkspacePro({actor}:{actor:Actor}){
  return <ScopedKnowledge key={JSON.stringify([actor.session.user.id,actor.session.accessToken,actor.organizationId])} actor={actor}/>;
}
function ScopedKnowledge({actor}:{actor:Actor}){
  const staff=actor.membership.role_codes.some(role=>['ORG_ADMIN','SUPERVISOR','EXPERT'].includes(role));
  const reviewer=canReview(actor);
  const [draft,setDraft]=useState(''),[query,setQuery]=useState(''),[selected,setSelected]=useState<Article|null>(null);
  const [editing,setEditing]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
  const [published,setPublished]=useState<Listing>({kind:'loading',value:[]});
  const [workspace,setWorkspace]=useState<Listing>({kind:'loading',value:[]});
  const [searchAttempt,retrySearch]=useState(0),[workAttempt,retryWork]=useState(0);
  const headingRef=useRef<HTMLHeadingElement>(null),focusOnSelect=useRef(false);
  useEffect(()=>{
    const controller=new AbortController(),{signal}=controller;
    setPublished({kind:'loading',value:[]});
    void request(`/knowledge?q=${encodeURIComponent(query)}`,actor.session,actor.organizationId,{signal}).then(value=>{
      if(!signal.aborted)setPublished({kind:'ready',value:value as Article[]});
    }).catch(()=>{if(!signal.aborted)setPublished({kind:'error',value:[]});});
    return ()=>controller.abort();
  },[query,searchAttempt]);
  useEffect(()=>{
    if(!staff)return;
    const controller=new AbortController(),{signal}=controller;
    setWorkspace(previous=>({...previous,kind:'loading'}));
    void request('/knowledge/workspace',actor.session,actor.organizationId,{signal}).then(value=>{
      if(!signal.aborted)setWorkspace({kind:'ready',value:value as Article[]});
    }).catch(()=>{if(!signal.aborted)setWorkspace({kind:'error',value:[]});});
    return ()=>controller.abort();
  },[staff,workAttempt]);
  useEffect(()=>{
    if(selected?.id&&focusOnSelect.current&&!editing){headingRef.current?.focus();focusOnSelect.current=false;}
  },[selected?.id,editing]);
  const choose=(article:Article)=>{
    if(busy||editing)return;
    focusOnSelect.current=true;
    setNotice('');setSelected(article);setEditing(article.id==='new');
    if(article.id===selected?.id&&!editing)headingRef.current?.focus();
  };
  const search=(event:FormEvent)=>{
    event.preventDefault();
    if(busy)return;
    setQuery(draft.trim());retrySearch(value=>value+1);
    if(!editing){setSelected(null);setNotice('');}
  };
  const saved=(article:Article,message:string)=>{
    focusOnSelect.current=true;
    setSelected(article);setNotice(message);setEditing(false);
    retrySearch(value=>value+1);retryWork(value=>value+1);
  };
  const writable=staff&&selected&&(selected.id==='new'||reviewer||(selected.status!=='PUBLISHED'&&workspace.value.some(item=>item.id===selected.id)));
  return <section className="knowledge-pro page">
    <header className="page-intro"><div><p className="eyebrow">دانش‌نامه سازمانی</p><h2>مقاله‌های سازمان</h2><p>پاسخ‌های منتشرشده را جست‌وجو و مطالعه کنید.</p></div>
      {staff&&<Button type="button" disabled={busy||editing} onClick={()=>choose(emptyArticle)}>پیشنهاد مقاله</Button>}
    </header>
    <div className="knowledge-layout">
      <aside className="knowledge-list" aria-label="فهرست مقاله‌های سازمان">
        <form className="knowledge-search" onSubmit={search}>
          <label>جست‌وجوی دانش‌نامه<input dir="auto" type="search" value={draft} onChange={event=>setDraft(event.target.value)} placeholder="عنوان یا متن مقاله"/></label>
          <Button type="submit" variant="secondary" disabled={busy}>جست‌وجو</Button>
        </form>
        <section><h3>منتشرشده</h3>
          <ArticleList state={published} selected={selected?.id} choose={choose} busy={busy||editing} onRetry={()=>retrySearch(count=>count+1)} empty="مقالهٔ منتشرشده‌ای مطابق جست‌وجو نیست."/>
        </section>
        {staff&&<section><h3>فضای نویسندگی</h3>
          <ArticleList state={workspace} selected={selected?.id} choose={choose} busy={busy||editing} onRetry={()=>retryWork(count=>count+1)} empty="پیش‌نویس یا مقالهٔ قابل بازبینی وجود ندارد."/>
        </section>}
      </aside>
      <section className="knowledge-detail" aria-label="متن مقاله">
        {notice&&<p className="notice" role="status">{notice}</p>}
        {!selected&&<p className="hint">برای مشاهده، مقاله‌ای را از فهرست انتخاب کنید.</p>}
        {selected&&editing&&writable&&<ArticleEditor key={selected.id} actor={actor} article={selected} review={reviewer} busy={busy} setBusy={setBusy} onSaved={saved}
          onCancel={()=>{if(selected.id==='new')setSelected(null);else focusOnSelect.current=true;setEditing(false);}}/>}
        {selected&&!editing&&<article className="article-reader">
          <p className="eyebrow">{labels[selected.status]??selected.status}</p>
          <h3 ref={headingRef} tabIndex={-1}>{selected.title}</h3>
          <p className="article-meta">نویسنده: {selected.author_display_name??'—'}{selected.published_at?<> · {new Date(selected.published_at).toLocaleDateString('fa-IR')}</>:null}</p>
          <ArticleBody content={selected.body}/>
          {writable&&<div className="inline-actions"><Button type="button" variant="secondary" onClick={()=>setEditing(true)}>ویرایش و مدیریت مقاله</Button></div>}
        </article>}
      </section>
    </div>
  </section>;
}

function ArticleList({state,selected,choose,busy,onRetry,empty}:{state:Listing;selected?:string;choose:(item:Article)=>void;busy:boolean;onRetry:()=>void;empty:string}){
  if(state.kind==='loading')return <p role="status">در حال دریافت مقاله‌ها…</p>;
  if(state.kind==='error')return <div className="inline-actions"><p className="error" role="alert">فهرست دریافت نشد.</p><Button type="button" variant="secondary" onClick={onRetry}>تلاش مجدد</Button></div>;
  if(!state.value.length)return <p className="hint" role="status">{empty}</p>;
  return <>{state.value.map(article=><button type="button" key={article.id} className={`article-button ${selected===article.id?'selected':''}`} aria-pressed={selected===article.id} disabled={busy} onClick={()=>choose(article)}>
    <strong>{article.title}</strong><span>{labels[article.status]??article.status}{article.author_display_name&&` · ${article.author_display_name}`}</span>
  </button>)}</>;
}

function ArticleEditor({actor,article,review,busy,setBusy,onSaved,onCancel}:{
  actor:Actor;article:Article;review:boolean;busy:boolean;setBusy:(value:boolean)=>void;onSaved:(article:Article,text:string)=>void;onCancel:()=>void;
}){
  const [title,setTitle]=useState(article.title),[body,setBody]=useState(article.body);
  const [revisions,setRevisions]=useState<Revision[]>([]),[history,setHistory]=useState<'closed'|'loading'|'ready'|'error'>('closed');
  const [error,setError]=useState('');
  const heading=useRef<HTMLHeadingElement>(null),alive=useRef(true);
  useEffect(()=>{alive.current=true;heading.current?.focus();return ()=>{alive.current=false;};},[]);
  const loadHistory=async()=>{
    if(history==='ready'||history==='loading'||article.id==='new')return;
    setHistory('loading');
    try {
      const value=await request(`/knowledge/${article.id}/revisions`,actor.session,actor.organizationId) as Revision[];
      if(alive.current){setRevisions(value);setHistory('ready');}
    }catch{if(alive.current)setHistory('error');}
  };
  const change=async(path:string,message:string,data?:{title:string;body:string})=>{
    if(busy)return;
    setBusy(true);setError('');
    try{
      const result=await request(path,actor.session,actor.organizationId,{method:'POST',body:data?JSON.stringify(data):undefined}) as Partial<Article>;
      if(alive.current)onSaved({...article,...data,...result},message);
    }catch(cause){if(alive.current)setError(cause instanceof Error?cause.message:'عملیات ناموفق بود.');}
    finally{if(alive.current)setBusy(false);}
  };
  const save=(event:FormEvent)=>{
    event.preventDefault();void change(article.id==='new'?'/knowledge':`/knowledge/${article.id}`,'پیش‌نویس ذخیره شد.',{title,body});
  };
  const dirty=title!==article.title||body!==article.body;
  return <article className="article-editor"><h3 ref={heading} tabIndex={-1}>{article.id==='new'?'پیشنهاد مقاله':`مدیریت: ${article.title}`}</h3>
    <p className="hint">{labels[article.status]}{article.status==='PUBLISHED'?' · ذخیرهٔ تغییرات، مقاله را به پیش‌نویس برمی‌گرداند.':''}</p>
    <form onSubmit={save}><label>عنوان<input dir="auto" value={title} minLength={3} maxLength={200} onChange={event=>setTitle(event.target.value)} required/></label>
      <label>متن مقاله<textarea dir="auto" className="article-textarea" value={body} maxLength={20000} onChange={event=>setBody(event.target.value)} required/></label>
      {error&&<p role="alert" className="error">{error}</p>}
      <div className="inline-actions">
        <Button type="submit" loading={busy} disabled={!dirty}>ذخیره پیش‌نویس</Button>
        {article.id!=='new'&&article.status==='DRAFT'&&<Button type="button" variant="secondary" disabled={busy||dirty} onClick={()=>void change(`/knowledge/${article.id}/submit-review`,'برای بازبینی ارسال شد.')}>ارسال برای بازبینی</Button>}
        {article.status==='IN_REVIEW'&&review&&<Button type="button" variant="secondary" disabled={busy||dirty} onClick={()=>void change(`/knowledge/${article.id}/publish`,'مقاله منتشر شد.')}>انتشار</Button>}
        {article.id!=='new'&&review&&article.status!=='ARCHIVED'&&<Button type="button" variant="ghost" disabled={busy||dirty} onClick={()=>void change(`/knowledge/${article.id}/archive`,'مقاله بایگانی شد.')}>بایگانی</Button>}
        <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>انصراف</Button>
      </div>
    </form>
    {article.id!=='new'&&<details className="revision-history" onToggle={event=>{if(event.currentTarget.open)void loadHistory();}}>
      <summary>تاریخچهٔ نسخه‌ها</summary>{history==='loading'&&<p role="status">در حال دریافت نسخه‌ها…</p>}
      {history==='error'&&<Button type="button" variant="secondary" onClick={()=>void loadHistory()}>تلاش مجدد برای تاریخچه</Button>}
      {history==='ready'&&(!revisions.length?<p className="hint">نسخه‌ای ثبت نشده است.</p>:revisions.map(item=><p key={item.version}>نسخه {item.version.toLocaleString('fa-IR')} · {new Date(item.created_at).toLocaleString('fa-IR')}</p>))}
    </details>}
  </article>;
}
