'use client';
import {useId,useState} from 'react';
import type {FoodRecord} from '../lib/food-types';

export function FoodReviewForm({food,busy,onAction}:{food:FoodRecord;busy:boolean;onAction:(action:'saveFood'|'approve',food:FoodRecord)=>void}){
 const [draft,setDraft]=useState(food),[sources,setSources]=useState(food.sourceUrls.join('\n')),[reviewed,setReviewed]=useState(false);
 const id=useId();
 const update=(patch:Partial<FoodRecord>)=>{setDraft(previous=>({...previous,...patch}));setReviewed(false);};
 const payload=()=>({...draft,sourceUrls:sources.split('\n').map(s=>s.trim()).filter(Boolean)});
 return <form className="admin-review" onSubmit={event=>{event.preventDefault();onAction('saveFood',payload());}}><fieldset disabled={busy}>
  <h3>식재료 조사 결과 검토</h3>
  <div className="admin-fields">
   <label htmlFor={`${id}-name`}>식품명<input id={`${id}-name`} required maxLength={80} value={draft.name} onChange={e=>update({name:e.target.value})}/></label>
   <label htmlFor={`${id}-category`}>식품 분류<input id={`${id}-category`} required maxLength={80} value={draft.category} onChange={e=>update({category:e.target.value})}/></label>
   <label htmlFor={`${id}-fodmap`}>포드맵 분류<select id={`${id}-fodmap`} value={draft.fodmap} onChange={e=>update({fodmap:e.target.value as FoodRecord['fodmap']})}>{['저포드맵','주의','고포드맵'].map(v=><option key={v}>{v}</option>)}</select></label>
   <label htmlFor={`${id}-evidence`}>근거 수준<select id={`${id}-evidence`} value={draft.evidence} onChange={e=>update({evidence:e.target.value as FoodRecord['evidence']})}><option value="primary">1차 자료</option><option value="secondary">2차 자료</option><option value="limited">근거 제한</option></select></label>
   <label className="admin-wide" htmlFor={`${id}-serving`}>섭취량·조건<input id={`${id}-serving`} maxLength={300} value={draft.serving} onChange={e=>update({serving:e.target.value})}/></label>
   <label className="admin-wide" htmlFor={`${id}-note`}>주의사항<textarea id={`${id}-note`} rows={3} maxLength={2000} value={draft.note} onChange={e=>update({note:e.target.value})}/></label>
   <label className="admin-wide" htmlFor={`${id}-sources`}>출처 URL, 한 줄에 하나<textarea id={`${id}-sources`} required rows={3} maxLength={16384} value={sources} onChange={e=>{setSources(e.target.value);setReviewed(false);}}/></label>
  </div>
  <ul className="admin-sources">{food.sourceUrls.map(url=><li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{new URL(url).hostname} ↗</a></li>)}</ul>
  <label className="admin-check"><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/>출처와 분류를 검토했습니다.</label>
  <div className="admin-actions"><button className="mode-btn" disabled={busy}>초안 저장</button><button className="mode-btn is-active" type="button" disabled={busy||!reviewed} onClick={e=>{if(e.currentTarget.form?.reportValidity())onAction('approve',payload());}}>승인하고 식품 등록</button></div>
 </fieldset></form>;
}
