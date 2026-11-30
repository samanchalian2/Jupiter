import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button, SectionHeader } from './ui';

export function AdminPanel({title,description,action,children,className=''}:{
  title:string;description?:string;action?:ReactNode;children:ReactNode;className?:string;
}){
  return <section className={`card admin-task-panel ${className}`}>
    <SectionHeader as="h3" title={title} description={description} action={action}/>
    {children}
  </section>;
}

export function AdminDialog({title,description,busy,onClose,children,alert}:{
  title:string;description?:string;busy?:boolean;onClose:()=>void;children:ReactNode;alert?:boolean;
}){
  const ref=useRef<HTMLDialogElement>(null),heading=useRef<HTMLHeadingElement>(null);
  const id=useId();
  useEffect(()=>{
    const dialog=ref.current;
    if(!dialog)return;
    const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
    dialog.showModal();
    heading.current?.focus();
    return ()=>{dialog.close();if(previous?.isConnected)previous.focus();};
  },[]);
  return <dialog ref={ref} className="card admin-task-dialog" role={alert?'alertdialog':undefined} aria-labelledby={id} dir="rtl"
    onCancel={event=>{event.preventDefault();if(!busy)onClose();}}>
    <header className="ui-section-header"><div><h3 id={id} ref={heading} tabIndex={-1}>{title}</h3>{description&&<p>{description}</p>}</div>
      <Button type="button" variant="secondary" disabled={busy} onClick={onClose}>بستن</Button>
    </header>
    {children}
  </dialog>;
}
