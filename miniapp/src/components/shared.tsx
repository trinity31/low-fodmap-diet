import {useEffect,useState,type ReactNode} from 'react';
import {Button} from '@toss/tds-mobile';
import type {FoodItem} from '../../../lib/types';
import {imageUrl} from '../api';

export type NamedFood=Pick<FoodItem,'id'|'name'>&Partial<FoodItem>;
export type IconName='home'|'search'|'fridge'|'heart'|'close'|'arrow'|'check';
export function Icon({name}:{name:IconName}){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name==='home'&&<><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9"/></>}
    {name==='search'&&<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>}
    {name==='fridge'&&<><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M5 10h14M9 6v1M9 14v2"/></>}
    {name==='heart'&&<path d="M12 20S4 15 4 9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15 12 20 12 20Z"/>}
    {name==='close'&&<path d="m6 6 12 12M6 18 18 6"/>}
    {name==='arrow'&&<path d="M5 12h14m-6-6 6 6-6 6"/>}
    {name==='check'&&<path d="m5 12 4 4L19 6"/>}
  </svg>;
}
export function Notice({children,onRetry}:{children:ReactNode;onRetry?:()=>void}){
  return <div className="notice" role="alert"><p>{children}</p>{onRetry&&<Button size="small" color="dark" variant="weak" onClick={onRetry}>다시 시도</Button>}</div>;
}
export function Empty({title,children,onAction,action='식품 찾아보기'}:{title:string;children:ReactNode;onAction?:()=>void;action?:string}){
  return <div className="empty" role="status"><div className="empty-symbol"><Icon name="search"/></div><h2>{title}</h2><p>{children}</p>{onAction&&<Button size="medium" color="dark" variant="weak" onClick={onAction}>{action}</Button>}</div>;
}
export function Grade({value}:{value:FoodItem['fodmap']|undefined}){
  return value?<span className={`grade ${value==='저포드맵'?'grade-low':value==='주의'?'grade-mid':'grade-high'}`}>{value}</span>:null;
}
export function MenuPhoto({src,name,eager=false}:{src:string;name:string;eager?:boolean}){
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[src]);
  return <div className="menu-photo">{failed||src==='/menus/recipe-placeholder.svg'?<div className="photo-placeholder"><svg viewBox="0 0 80 64" aria-hidden="true"><path d="M10 26h60c0 20-12 29-30 29S10 46 10 26Z"/><path d="M22 17c-5-7 5-6 0-13m18 13c-5-7 5-6 0-13m18 13c-5-7 5-6 0-13"/></svg><span>{failed?'사진을 불러오지 못했어요':'사진 준비 중'}</span></div>:<img src={imageUrl(src)} alt={`${name} AI 생성 이미지`} width={960} height={640} loading={eager?'eager':'lazy'} decoding="async" onError={()=>setFailed(true)}/>}{!failed&&src!=='/menus/recipe-placeholder.svg'&&<span className="photo-credit">AI 생성 이미지</span>}</div>;
}
export function PageTitle({title,description}:{title:string;description?:string}){
  return <header className="page-heading"><h1 tabIndex={-1}>{title}</h1>{description&&<p>{description}</p>}</header>;
}
