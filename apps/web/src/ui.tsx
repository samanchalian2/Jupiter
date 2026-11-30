import { ButtonHTMLAttributes, PropsWithChildren, ReactNode, useEffect, useId, useRef } from 'react';
import { CircleHelp } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
type AlertVariant = 'info' | 'success' | 'warning' | 'danger';
type StatusTone = 'neutral' | AlertVariant;

export function Button({ variant = 'primary', loading, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean }) {
  return <button {...props} className={`ui-button ${variant} ${props.className ?? ''}`} disabled={props.disabled || loading} aria-busy={loading || undefined}>{loading ? 'در حال انجام…' : children}</button>;
}

export function IconButton({ label, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button {...props} aria-label={label} title={label} className={`icon-button ${props.className ?? ''}`}>{children}</button>;
}

export function Card({ children, className = '' }: PropsWithChildren<{ className?: string }>) {
  return <section className={`ui-card ${className}`}>{children}</section>;
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <header className="page-header"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{action && <div className="page-header-action">{action}</div>}</header>;
}

export function SectionHeader({ title, description, action, as: Heading = 'h2' }: { title: string; description?: string; action?: ReactNode; as?: 'h2' | 'h3' }) {
  return <header className="ui-section-header"><div><Heading>{title}</Heading>{description && <p>{description}</p>}</div>{action}</header>;
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return <section className="empty-state ui-empty-state"><h3>{title}</h3><p>{body}</p>{action}</section>;
}

export function Alert({ variant = 'info', title, children, action }: PropsWithChildren<{ variant?: AlertVariant; title?: string; action?: ReactNode }>) {
  return <section className={`ui-alert ${variant}`} role={variant === 'danger' ? 'alert' : 'status'}><div>{title && <strong>{title}</strong>}{children && <p>{children}</p>}</div>{action}</section>;
}

export function LoadingState({ label = 'در حال دریافت اطلاعات…' }: { label?: string }) {
  return <p className="ui-loading-state" role="status" aria-live="polite">{label}</p>;
}

export function StatusBadge({ tone = 'neutral', children }: PropsWithChildren<{ tone?: StatusTone }>) {
  return <span className={`ui-status-badge ${tone}`}>{children}</span>;
}

export function TableShell({ children, className = '' }: PropsWithChildren<{ className?: string }>) {
  return <div className={`ui-table-shell ${className}`}>{children}</div>;
}

export function HelpTrigger({ label, onClick }: { label: string; onClick?: () => void }) {
  return <button type="button" className="ui-help-trigger" aria-label={label} title={label} onClick={onClick}><CircleHelp size={16} aria-hidden="true" /></button>;
}

export function ConfirmDialog({ open, title, body, confirmLabel = 'تأیید', onConfirm, onClose, danger = false }: { open: boolean; title: string; body: string; confirmLabel?: string; onConfirm: () => void; onClose: () => void; danger?: boolean }) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const dialogRef=useRef<HTMLDialogElement>(null);
  const id=useId();

  useEffect(() => {
    const dialog=dialogRef.current;
    if(!open||!dialog)return;
    const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
    dialog.showModal();
    cancelRef.current?.focus();
    return ()=>{dialog.close();if(previous?.isConnected)previous.focus();};
  }, [open]);

  if (!open) return null;
  return <dialog ref={dialogRef} className="dialog native-confirm-dialog" role="alertdialog" dir="rtl"
    aria-labelledby={id} aria-describedby={`${id}-description`} onCancel={event=>{event.preventDefault();onClose();}}>
    <h2 id={id}>{title}</h2><p id={`${id}-description`}>{body}</p>
    <div className="inline-actions"><button ref={cancelRef} type="button" className="ui-button secondary" onClick={onClose}>انصراف</button><Button type="button" variant={danger?'danger':'primary'} onClick={onConfirm}>{confirmLabel}</Button></div>
  </dialog>;
}
