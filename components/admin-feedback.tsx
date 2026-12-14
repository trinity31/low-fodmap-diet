export function AdminRequestFeedback({message,error=false}:{message:string;error?:boolean}){
 return <div className={`admin-action-feedback${error?' is-error':''}`} role={error?'alert':'status'}><p>{message}</p></div>;
}
