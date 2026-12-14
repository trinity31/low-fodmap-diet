export function AdminRequestFeedback({message,error=false,retryAt}:{message:string;error?:boolean;retryAt?:string}){
 const validTime=retryAt&&Number.isFinite(Date.parse(retryAt));
 return <div className={`admin-action-feedback${error?' is-error':''}`} role={error?'alert':'status'}>
  <p>{message}</p>
  {validTime&&<p>다시 가능한 시간: <time dateTime={retryAt}>{new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',hour:'numeric',minute:'2-digit',hourCycle:'h23'}).format(new Date(retryAt))}</time></p>}
 </div>;
}
