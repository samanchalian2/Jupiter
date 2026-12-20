import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { request, type Actor } from './App';
import { AdminDialog } from './AdminLayout';
import { ArticleBody } from './ArticleBody';
import { Button, HelpTrigger } from './ui';

type Article={slug:string;title:string;summary:string;content?:string};

export function ContextualHelpTrigger({actor,relatedFeature,label}:{actor:Actor;relatedFeature:string;label:string}){
  return <ScopedContextualHelp key={JSON.stringify([actor.session.user.id,actor.session.accessToken,actor.organizationId,relatedFeature])}
    actor={actor} relatedFeature={relatedFeature} label={label}/>;
}
function ScopedContextualHelp({actor,relatedFeature,label}:{actor:Actor;relatedFeature:string;label:string}){
  const [open,setOpen]=useState(false);
  return <span className="contextual-help">
    <HelpTrigger label={label} onClick={()=>setOpen(true)}/>
    {open&&createPortal(<HelpDialog actor={actor} relatedFeature={relatedFeature} label={label} onClose={()=>setOpen(false)}/>,document.body)}
  </span>;
}

function HelpDialog({actor,relatedFeature,label,onClose}:{actor:Actor;relatedFeature:string;label:string;onClose:()=>void}){
  const [article,setArticle]=useState<Article|null>(null);
  const [attempt,setAttempt]=useState(0),[outcome,setOutcome]=useState<'loading'|'ready'|'empty'|'error'>('loading');
  useEffect(()=>{
    const controller=new AbortController();
    const {signal}=controller;
    async function read(){
      setOutcome('loading');
      try{
        const matches=await request(`/help/articles?relatedFeature=${encodeURIComponent(relatedFeature)}`,actor.session,actor.organizationId,{signal}) as Article[];
        if(signal.aborted)return;
        if(!matches[0]){setOutcome('empty');return;}
        const next=await request(`/help/articles/${encodeURIComponent(matches[0].slug)}`,actor.session,actor.organizationId,{signal}) as Article;
        if(!signal.aborted){setArticle(next);setOutcome('ready');}
      }catch{if(!signal.aborted)setOutcome('error');}
    }
    void read();
    return ()=>controller.abort();
  },[attempt,actor,relatedFeature]);
  return <AdminDialog title={label} onClose={onClose}>
    {outcome==='loading'&&<p role="status">در حال دریافت راهنما…</p>}
    {outcome==='empty'&&<p>راهنمای منتشرشده‌ای برای این بخش در دسترس نیست.{' '}
      {actor.membership.organization_slug && actor.membership.workspace_type!=='PERSONAL' &&
        <a href={'/o/'+actor.membership.organization_slug+'/help'}>مشاهدهٔ راهنمای محصول</a>}
    </p>}
    {outcome==='error'&&<div className="inline-actions"><p role="alert" className="error">راهنما دریافت نشد.</p><Button type="button" variant="secondary" onClick={()=>setAttempt(value=>value+1)}>تلاش مجدد</Button></div>}
    {outcome==='ready'&&article&&<article className="help-article"><h4>{article.title}</h4>
      {article.summary&&<p className="hint">{article.summary}</p>}
      <ArticleBody content={article.content??''} heading="h5"/>
    </article>}
  </AdminDialog>;
}
