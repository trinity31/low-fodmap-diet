'use client';
import {useEffect,useState} from 'react';
import type {AdminAction,AdminFoodRequest} from '../lib/admin-types';
import {AdminRequestFeedback} from './admin-feedback';
import {FoodReviewForm} from './admin-food-review';
import {RecipeReviewForm} from './admin-recipe-review';
import {AdminImageReview} from './admin-image-review';
import type {FoodRecord} from '../lib/food-types';

class AdminHttpError extends Error {constructor(message:string,readonly status:number){super(message);}}

export async function adminFetch(path:string,body?:unknown,method=body?'POST':'GET'){
 const r=await fetch(path,{method,cache:'no-store',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});
 const data=await r.json();
 if(!r.ok)throw new AdminHttpError(r.status===401?'관리자 로그인이 필요합니다.':data.message??'작업을 완료하지 못했습니다.',r.status);
 return data;
}
export function AdminDashboard(){
 const [authenticated,setAuthenticated]=useState(false),[ready,setReady]=useState(false),[configured,setConfigured]=useState(true);
 const [password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [items,setItems]=useState<AdminFoodRequest[]>([]),[offset,setOffset]=useState(0),[total,setTotal]=useState(0);
 const [researchAvailable,setResearchAvailable]=useState(false);
 const [imageAvailable,setImageAvailable]=useState(false),[dirtyRecipes,setDirtyRecipes]=useState<Record<string,boolean>>({});
 const [feedback,setFeedback]=useState<{id:string;action:AdminAction;message:string;error?:boolean}|null>(null);
 const [foods,setFoods]=useState<FoodRecord[]>([]);
 async function load(page=0){const data=await adminFetch(`/api/admin/requests?offset=${page}`);setItems(data.items);setTotal(data.total);setOffset(page);setResearchAvailable(data.researchAvailable);setImageAvailable(data.imageAvailable);setFoods(data.foods);}
 async function act(item:AdminFoodRequest,action:AdminAction,extra:Record<string,unknown>={}){
  setBusy(true);setError('');setFeedback({id:item.id,action,message:action==='research'?'웹에서 조사하는 중입니다…':action==='generateRecipe'?'레시피 1개를 생성하는 중입니다…':action==='generateImage'?'이미지 1장을 생성하는 중입니다. 수 분이 걸릴 수 있습니다.':'처리 중입니다…'});
  try{await adminFetch('/api/admin/requests',{id:item.id,version:item.version,action,...extra});await load(offset);setDirtyRecipes(previous=>({...previous,[item.id]:false}));setFeedback({id:item.id,action,message:'처리 내용을 저장했습니다.'});}
  catch(e){const message=e instanceof Error?e.message:'처리에 실패했습니다.';setFeedback({id:item.id,action,message,error:true});if(e instanceof AdminHttpError&&e.status===401){setError(message);setAuthenticated(false);setItems([]);}else if(e instanceof AdminHttpError&&[409,429,502,503,504].includes(e.status)){await load(offset).catch(()=>{});}}
  finally{setBusy(false);}
 }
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
   <p className="data-notice">웹 조사·레시피·이미지 생성 버튼은 AI API 비용이 발생할 수 있습니다. 생성 결과는 승인 전까지 공개되지 않습니다.</p>
   {!researchAvailable&&<p className="warning">OpenAI 서버 설정이 없어 조사·생성을 실행할 수 없습니다.</p>}
   <div className="admin-toolbar"><p>총 {total}건</p><button className="mode-btn" disabled={busy} onClick={()=>{setError('');void load(offset).catch(e=>setError(e.message));}}>목록 새로고침</button></div>
   {!items.length&&<p className="empty-state">접수된 요청이 없습니다.</p>}
   {items.map(item=><article className="admin-card" key={item.id}>
    <h2>{item.query}</h2><p>요청 {item.count}회 · {{pending:'접수',researching:'조사 중',review:'검토 대기',approved:'등록 완료',rejected:'반려'}[item.status]} · {new Date(item.createdAt).toLocaleDateString('ko-KR')}</p>
    {!item.approvedFoodId&&<div className="admin-actions"><button className="mode-btn is-active" disabled={busy||item.processing||!researchAvailable} onClick={()=>void act(item,'research')}>{item.processing?'조사 중…':item.food?'다시 웹에서 조사':'웹에서 조사'}</button><button className="mode-btn" disabled={busy||item.processing||item.status==='rejected'} onClick={()=>void act(item,'reject')}>반려</button></div>}
    {feedback?.id===item.id&&!['generateImage','approveImage'].includes(feedback.action)&&<AdminRequestFeedback message={feedback.message} error={feedback.error}/>}
    {item.food&&!item.approvedFoodId&&<FoodReviewForm key={`${item.id}-${item.version}`} food={item.food} busy={busy||item.processing} onAction={(action,food)=>void act(item,action,{food})}/>}
    {item.approvedFoodId&&<p className="data-notice">{item.food?.name} · {item.food?.fodmap} · 식품 목록에 공개되었습니다.</p>}
    {item.approvedFoodId&&item.food?.fodmap!=='저포드맵'&&<p className="data-notice">주의·고포드맵 식품은 저포드맵 레시피로 자동 생성하지 않습니다.</p>}
    {item.approvedFoodId&&item.food?.fodmap==='저포드맵'&&!item.recipePublished&&<div className="admin-actions"><button className="mode-btn is-active" disabled={busy||item.processing||!researchAvailable} onClick={()=>void act(item,'generateRecipe')}>{item.generating?'레시피 생성 중…':item.recipe?'레시피 다시 생성 (초안 교체)':'이 재료로 레시피 1개 생성'}</button></div>}
    {item.recipe&&<AdminImageReview key={`image-${item.id}-${item.imageDraftId??'none'}`} item={item} busy={busy} available={imageAvailable} dirty={!!dirtyRecipes[item.id]} feedback={feedback?.id===item.id&&['generateImage','approveImage'].includes(feedback.action)?feedback:null} onGenerate={()=>void act(item,'generateImage')} onApprove={()=>void act(item,'approveImage')}/>}
    {item.recipe&&!item.recipePublished&&<RecipeReviewForm key={`recipe-${item.id}-${item.version}`} recipe={item.recipe} foods={foods} target={item.approvedFoodId!} busy={busy||item.processing} onDirtyChange={()=>setDirtyRecipes(previous=>({...previous,[item.id]:true}))} onAction={(action,recipe)=>void act(item,action,{recipe})}/>}
    {item.recipePublished&&<p className="data-notice">‘{item.recipe?.name}’ 메뉴를 공개했습니다. <a href="/" target="_blank" rel="noopener noreferrer">홈에서 확인 ↗</a></p>}
   </article>)}
   <div className="admin-toolbar"><button className="mode-btn" disabled={busy||offset===0} onClick={()=>void load(offset-50).catch(e=>setError(e.message))}>이전</button><button className="mode-btn" disabled={busy||offset+items.length>=total} onClick={()=>void load(offset+50).catch(e=>setError(e.message))}>다음</button></div>
  </>}
 </main>;
}
