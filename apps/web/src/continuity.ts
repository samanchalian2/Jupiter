import type { Session } from './App';

export const expired='نشست شما پایان یافته است. برای ادامهٔ همین درخواست، دوباره وارد شوید.';
export const revoked='مجوز شما تغییر کرده یا لغو شده است. برای بررسی دسترسی دوباره وارد شوید.';
export const reauthenticate='برای تأیید هویت دوباره وارد شوید. عملیات شما خودکار تکرار نمی‌شود.';

export function destination(raw:string,session?:Session):string {
  const [pathname,query]=raw.split(/[?#]/,2);
  if(/^\/organization-applications\/?$/.test(pathname))return '/organization-applications';
  if(pathname==='/platform')return !session||session.user.platformAdmin?pathname:'/';
  const match=/^\/(personal|o\/([a-z0-9-]{3,63}))(?:\/(tickets(?:\/(?:new|[a-f0-9-]{36}))?|services|knowledge|reports|admin(?:\/[a-z0-9-]+)*))?\/?$/.exec(pathname);
  if(!match)return '/';
  if(session){
    const membership=session.user.memberships.find(m=>match[2]?m.organization_slug===match[2]&&m.workspace_type!=='PERSONAL':m.workspace_type==='PERSONAL');
    if(!membership||membership.organization_status==='suspended')return '/';
  }
  const params=new URLSearchParams(query);
  if(match[3]==='tickets'&&params.get('compose')==='1')return pathname+'?compose=1';
  const tab=params.get('tab');
  if(match[3]?.startsWith('tickets/')&&tab&&['conversation','details','activity'].includes(tab))return pathname+'?tab='+tab;
  return pathname;
}

export function canReplay(method?:string) {
  return ['GET','HEAD'].includes((method??'GET').toUpperCase());
}

export function clearContinuity(){
  for(const key of Object.keys(sessionStorage)){
    if(key.startsWith('jupiter.auth.')||key.startsWith('jupiter.ticket-draft:'))sessionStorage.removeItem(key);
  }
}
