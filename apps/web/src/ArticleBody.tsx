import type { ReactNode } from 'react';

type Block={kind:'paragraph'|'heading'|'ul'|'ol';lines:string[]};

function blocks(content:string):Block[]{
  const result:Block[]=[];
  let current:Block|undefined;
  for(const raw of content.split(/\r?\n/)){
    const line=raw.trim();
    if(!line){current=undefined;continue;}
    const heading=/^#{1,6}\s+(.+)$/.exec(line);
    if(heading){result.push({kind:'heading',lines:[heading[1]]});current=undefined;continue;}
    const bullet=/^[-*•]\s+(.+)$/.exec(line);
    const number=/^[0-9۰-۹٠-٩]+[.)،]\s+(.+)$/.exec(line);
    const kind=bullet?'ul':number?'ol':'paragraph';
    const text=bullet?.[1]??number?.[1]??line;
    if(current?.kind===kind)current.lines.push(text);
    else{current={kind,lines:[text]};result.push(current);}
  }
  return result;
}

function inline(text:string):ReactNode[]{
  return text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/).map((part,i)=>{
    if(i%2===0)return part;
    if(part.startsWith('`'))return <code dir="auto" key={i}>{part.slice(1,-1)}</code>;
    return <strong key={i}>{part.slice(2,-2)}</strong>;
  });
}

/** Render a deliberately limited article format. No HTML, images or automatic links. */
export function ArticleBody({content,heading:Heading='h4'}:{content:string;heading?:'h3'|'h4'|'h5'}){
  return <div className="jupiter-article-body">{blocks(content).map((block,index)=>{
    if(block.kind==='heading')return <Heading key={index}>{inline(block.lines[0])}</Heading>;
    if(block.kind==='paragraph')return <p key={index}>{inline(block.lines.join('\n'))}</p>;
    const List=block.kind;
    return <List key={index}>{block.lines.map((line,i)=><li key={i}>{inline(line)}</li>)}</List>;
  })}</div>;
}
