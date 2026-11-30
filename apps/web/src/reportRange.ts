export type ReportRange={from:string;to:string};
const dayMs=86_400_000;
function timestamp(value:string){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.startsWith('0000-'))return NaN;
  const parsed=new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value?parsed.getTime():NaN;
}
export function reportRangeError({from,to}:ReportRange){
  const first=timestamp(from),last=timestamp(to);
  if(!Number.isFinite(first)||!Number.isFinite(last))return 'هر دو تاریخ را کامل و معتبر وارد کنید.';
  if(first>last)return 'تاریخ شروع نباید پس از تاریخ پایان باشد.';
  if((last-first)/dayMs+1>366)return 'بازهٔ گزارش حداکثر ۳۶۶ روز است.';
  return '';
}
export function recentReportRange(days:number,now=Date.now()):ReportRange{
  return {from:new Date(now-(days-1)*dayMs).toISOString().slice(0,10),to:new Date(now).toISOString().slice(0,10)};
}
const dateFormat=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'});
export function formatReportDate(value:string){
  const time=timestamp(value.slice(0,10));
  return Number.isFinite(time)?dateFormat.format(time):'—';
}
export function reportQuery(range:ReportRange){return new URLSearchParams({from:range.from,to:range.to}).toString();}
