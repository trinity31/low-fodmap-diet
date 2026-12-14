'use client';
import {useId,useState} from 'react';
import type {AdminFoodRequest} from '../lib/admin-types';
import {isMenuImageId} from '../lib/recipe-validation';
import {AdminRequestFeedback} from './admin-feedback';

type Props={item:Pick<AdminFoodRequest,'recipe'|'imageDraftId'|'imageApprovedId'|'recipePublished'|'imaging'|'processing'>;busy:boolean;available:boolean;dirty:boolean;feedback?:{message:string;error?:boolean}|null;onGenerate:()=>void;onApprove:()=>void};
export function AdminImageReview({item,busy,available,dirty,feedback,onGenerate,onApprove}:Props){
 const [reviewed,setReviewed]=useState(false),[loaded,setLoaded]=useState(false),[previewError,setPreviewError]=useState(false),[attempt,setAttempt]=useState(0);
 const checkId=useId(),draftId=isMenuImageId(item.imageDraftId??'')?item.imageDraftId:null,approved=!!draftId&&draftId===item.imageApprovedId;
 if(!item.recipe)return null;
 const locked=busy||item.processing||dirty;
 return <section className="admin-image-review" aria-label={`${item.recipe.name} 이미지 관리`}>
  <h3>메뉴 이미지</h3>
  <p className="data-notice">클릭할 때 이미지 1장을 생성하며 API 비용이 발생합니다. 이미지를 확인한 뒤 승인해 주세요.</p>
  {dirty&&<p className="warning">수정한 레시피를 먼저 저장해 주세요.</p>}
  <div className="admin-actions"><button className="mode-btn is-active" type="button" disabled={locked||!available} onClick={onGenerate}>{item.imaging?'이미지 생성 중…':draftId?'이미지 다시 생성':'이미지 생성'}</button></div>
  {feedback&&<AdminRequestFeedback message={feedback.message} error={feedback.error}/>}
  {item.imaging&&!feedback&&<p role="status">이미지 생성 작업이 진행 중입니다. 잠시 후 목록을 새로고침해 주세요.</p>}
  {draftId&&<>
   <figure className="admin-image-preview">
    <img src={`/api/admin/menu-images/${draftId}${attempt?`?retry=${attempt}`:''}`} width={1536} height={1024} loading="lazy" decoding="async" alt={`${item.recipe.name} AI 생성 이미지 미리보기`} onLoad={()=>{setLoaded(true);setPreviewError(false);}} onError={()=>{setLoaded(false);setPreviewError(true);}}/>
    <figcaption>AI 생성 이미지 · 레시피의 재료와 조리 형태가 맞는지 확인해 주세요.</figcaption>
   </figure>
   {previewError&&<p className="warning" role="alert">미리보기를 불러오지 못했습니다. <button className="mode-btn" type="button" onClick={()=>{setPreviewError(false);setLoaded(false);setAttempt(value=>value+1);}}>미리보기 다시 불러오기</button></p>}
   {approved?<p className="data-notice">{item.recipePublished?'이미지가 공개 메뉴에 적용되었습니다.':'이미지를 승인했습니다. 메뉴를 공개하면 함께 표시됩니다.'}</p>:<>
    {item.recipePublished&&item.imageApprovedId&&<p className="data-notice">현재 공개 사진은 새 이미지를 승인할 때까지 유지됩니다.</p>}
    <label className="admin-check" htmlFor={checkId}><input id={checkId} type="checkbox" disabled={locked||!loaded} checked={reviewed} onChange={event=>setReviewed(event.target.checked)}/>레시피의 재료와 조리 형태가 맞는지 확인했습니다.</label>
    <button className="mode-btn is-active" type="button" disabled={locked||!loaded||!reviewed} onClick={onApprove}>{item.recipePublished?'이미지 승인·공개':'이미지 승인'}</button>
   </>}
  </>}
 </section>;
}
