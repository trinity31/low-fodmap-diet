'use client';
import {useEffect,useState} from 'react';
import type {AdminFoodRequest} from '../lib/admin-types';

export async function adminFetch(path:string,body?:unknown,method=body?'POST':'GET'){
 const r=await fetch(path,{method,cache:'no-store',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});
 const data=await r.json();
 if(!r.ok)throw new Error(r.status===401?'관리자 로그인이 필요합니다.':data.message??'작업을 완료하지 못했습니다.');
 return data;
}
export function AdminDashboard(){
 const [authenticated,setAuthenticated]=useState(false),[ready,setReady]=useState(false),[configured,setConfigured]=useState(true);
 const [password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [items,setItems]=useState<AdminFoodRequest[]>([]),[offset,setOffset]=useState(0),[total,setTotal]=useState(0);
 async function load(page=0){const data=await adminFetch(`/api/admin/requests?offset=${page}`);setItems(data.items);setTotal(data.total);setOffset(page);}
 useEffect(()=>{let active=true;adminFetch('/api/admin/session').then(async data=>{if(!active)return;setConfigured(data.configured);setAuthenticated(data.authenticated);if(data.authenticated)await load();}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setReady(true);});return()=>{active=false;};},[]);
 async function login(event:React.FormEvent){event.preventDefault();setBusy(true);setError('');try{await adminFetch('/api/admin/session',{password});setPassword('');setAuthenticated(true);await load();}catch(e){setError(e instanceof Error?e.message:'로그인에 실패했습니다.');}finally{setBusy(false);}}
 return <main className="admin-page">
  <header className="admin-heading"><div><a href="/">속편한끼로 돌아가기</a><h1>식재료 추가 요청 관리</h1></div>{authenticated&&<button className="mode-btn" disabled={busy} onClick={async()=>{setBusy(true);try{await adminFetch('/api/admin/session',undefined,'DELETE');setAuthenticated(false);setItems([]);}catch(e){setError(e instanceof Error?e.message:'로그아웃에 실패했습니다.');}finally{setBusy(false);}}}>로그아웃</button>}</header>
  {error&&<p className="warning" role="alert">{error}</p>}
  {!ready?<p role="status">로그인 상태를 확인하는 중…</p>:!authenticated?<form className="admin-login" onSubmit={login}>
   <h2>관리자 로그인</h2><p>관리자 비밀번호를 입력해 주세요.</p>
   {!configured&&<p className="warning">관리자 비밀번호 서버 설정이 필요합니다.</p>}
   <label htmlFor="admin-password">관리자 비밀번호</label><input id="admin-password" type="password" autoComplete="current-password" required maxLength={256} value={password} onChange={e=>setPassword(e.target.value)}/>
   <button className="mode-btn is-active" disabled={busy||!configured}>{busy?'확인 중…':'로그인'}</button>
  </form>:<>
   <div className="admin-toolbar"><p>총 {total}건</p><button className="mode-btn" onClick={()=>{setError('');void load(offset).catch(e=>setError(e.message));}}>목록 새로고침</button></div>
   {!items.length&&<p className="empty-state">접수된 요청이 없습니다.</p>}
   {items.map(item=><article className="admin-card" key={item.id}><h2>{item.query}</h2><p>요청 {item.count}회 · {item.status}</p></article>)}
   <div className="admin-toolbar"><button className="mode-btn" disabled={offset===0} onClick={()=>void load(offset-50).catch(e=>setError(e.message))}>이전</button><button className="mode-btn" disabled={offset+items.length>=total} onClick={()=>void load(offset+50).catch(e=>setError(e.message))}>다음</button></div>
  </>}
 </main>;
}
