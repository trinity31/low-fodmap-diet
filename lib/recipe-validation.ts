import type {FoodItem,Menu,RecipeIngredient} from './types';

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v:unknown,max:number):v is string=>typeof v==='string'&&!!v.trim()&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(v);
export const RECIPE_PLACEHOLDER='/menus/recipe-placeholder.svg';
export const isMenuImageId=(id:string)=>/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id);
export function menuImageSrc(id:string):string{if(!isMenuImageId(id))throw new Error('invalid_request');return `/api/menu-images/${id}`;}
export function isMenuImageSrc(value:unknown):value is string{return typeof value==='string'&&value.startsWith('/api/menu-images/')&&isMenuImageId(value.slice('/api/menu-images/'.length));}
export function recipeDraft(value:unknown,foods:Pick<FoodItem,'id'|'fodmap'>[],target:string,id:string):Menu{
 if(!object(value)||!text(value.name,100)||!/[가-힣]/u.test(value.name)||!text(value.summary,500)||!Array.isArray(value.ingredients)||!value.ingredients.length||value.ingredients.length>16||!Array.isArray(value.steps)||value.steps.length<3||value.steps.length>12||!value.steps.every(step=>text(step,600))||typeof value.note!=='string'||value.note.length>1500)throw new Error('invalid_request');
 const available=new Set(foods.filter(f=>f.fodmap==='저포드맵').map(f=>f.id));
 const ingredients:RecipeIngredient[]=value.ingredients.map(item=>{
  if(!object(item)||!text(item.id,80)||!available.has(item.id)||!text(item.amount,150))throw new Error('invalid_request');
  return {id:item.id,amount:item.amount.trim()};
 });
 const ids=ingredients.map(i=>i.id);
 if(new Set(ids).size!==ids.length||!ids.includes(target))throw new Error('invalid_request');
 return {id,name:value.name.trim(),summary:value.summary.trim(),imageSrc:RECIPE_PLACEHOLDER,mainIngredientIds:[target,...ids.filter(i=>i!==target)].slice(0,3),ingredients,steps:value.steps.map(step=>(step as string).trim()),note:value.note.trim()};
}
