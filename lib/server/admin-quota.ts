export function paidWindows(now=new Date()){
 const iso=now.toISOString(),hour=new Date(now),day=new Date(now);
 hour.setUTCMinutes(0,0,0);hour.setUTCHours(hour.getUTCHours()+1);
 day.setUTCHours(24,0,0,0);
 return {hour:{key:`paid:hour:${iso.slice(0,13)}`,resetsAt:hour.toISOString()},day:{key:`paid:day:${iso.slice(0,10)}`,resetsAt:day.toISOString()}};
}
export class PaidLimitError extends Error{
 constructor(readonly scope:'hour'|'day',readonly limit:number,readonly retryAt:string){super('rate_limited');}
}
