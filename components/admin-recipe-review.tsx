'use client';
import {useId,useState} from 'react';
import type {Menu} from '../lib/types';

export function RecipeReviewForm({recipe,foods,target,busy,onAction,onDirtyChange}:{recipe:Menu;foods:{id:string;name:string}[];target:string;busy:boolean;onAction:(action:'saveRecipe'|'publishRecipe',recipe:Menu)=>void;onDirtyChange?:()=>void}){
 const [draft,setDraft]=useState(recipe),[steps,setSteps]=useState(recipe.steps.join('\n')),[reviewed,setReviewed]=useState(false);
 const id=useId();
 function update(patch:Partial<Menu>){setDraft(previous=>({...previous,...patch}));setReviewed(false);onDirtyChange?.();}
 const payload=()=>({...draft,steps:steps.split('\n').map(step=>step.trim()).filter(Boolean)});
 const unused=foods.filter(food=>!draft.ingredients.some(ingredient=>ingredient.id===food.id));
 return <form className="admin-review" onSubmit={event=>{event.preventDefault();onAction('saveRecipe',payload());}}><fieldset disabled={busy}>
  <h3>레시피 검토</h3>
  <p className="data-notice">AI가 작성한 초안입니다. 표기 분량과 완성 메뉴의 저포드맵 적합성은 검증되지 않았습니다.</p>
  <div className="admin-fields">
   <label className="admin-wide" htmlFor={`${id}-name`}>메뉴명<input id={`${id}-name`} required maxLength={100} value={draft.name} onChange={e=>update({name:e.target.value})}/></label>
   <label className="admin-wide" htmlFor={`${id}-summary`}>메뉴 설명<textarea id={`${id}-summary`} required rows={2} maxLength={500} value={draft.summary} onChange={e=>update({summary:e.target.value})}/></label>
  </div>
  <h4>1인분 재료와 분량</h4>
  {draft.ingredients.map((ingredient,index)=><div className="admin-ingredient" key={index}>
   <label htmlFor={`${id}-ingredient-${index}`}>재료 {index+1}<select id={`${id}-ingredient-${index}`} disabled={ingredient.id===target} value={ingredient.id} onChange={e=>update({ingredients:draft.ingredients.map((item,i)=>i===index?{...item,id:e.target.value}:item)})}>{foods.filter(food=>food.id===ingredient.id||!draft.ingredients.some(item=>item.id===food.id)).map(food=><option value={food.id} key={food.id}>{food.name}</option>)}</select></label>
   <label htmlFor={`${id}-amount-${index}`}>분량<input id={`${id}-amount-${index}`} required maxLength={150} value={ingredient.amount} onChange={e=>update({ingredients:draft.ingredients.map((item,i)=>i===index?{...item,amount:e.target.value}:item)})}/></label>
   <button className="mode-btn" type="button" disabled={ingredient.id===target} aria-label={`재료 ${index+1} 삭제`} onClick={()=>update({ingredients:draft.ingredients.filter((_,i)=>i!==index)})}>삭제</button>
  </div>)}
  <button className="mode-btn" type="button" disabled={!unused.length||draft.ingredients.length>=16} onClick={()=>update({ingredients:[...draft.ingredients,{id:unused[0].id,amount:''}]})}>재료 추가</button>
  <div className="admin-fields">
   <label className="admin-wide" htmlFor={`${id}-steps`}>조리 순서, 한 줄에 한 단계<textarea id={`${id}-steps`} required rows={7} maxLength={8000} value={steps} onChange={e=>{setSteps(e.target.value);setReviewed(false);onDirtyChange?.();}}/></label>
   <label className="admin-wide" htmlFor={`${id}-note`}>주의사항<textarea id={`${id}-note`} rows={3} maxLength={1500} value={draft.note??''} onChange={e=>update({note:e.target.value})}/></label>
  </div>
  <label className="admin-check"><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/>재료와 분량, 조리법을 검토했습니다.</label>
  <div className="admin-actions"><button className="mode-btn">레시피 초안 저장</button><button className="mode-btn is-active" type="button" disabled={!reviewed} onClick={e=>{if(e.currentTarget.form?.reportValidity())onAction('publishRecipe',payload());}}>승인하고 메뉴 공개</button></div>
 </fieldset></form>;
}
