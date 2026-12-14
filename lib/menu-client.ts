import {parseFood} from './food-client';
import {recipeDraft,isMenuImageSrc,RECIPE_PLACEHOLDER} from './recipe-validation';
import type {FoodRecord} from './food-types';
import type {Menu} from './types';

export function parsePublishedMenus(value:unknown):{items:Menu[];foods:FoodRecord[]}{
 if(!value||typeof value!=='object'||!('items' in value)||!('foods' in value)||!Array.isArray(value.items)||!Array.isArray(value.foods))throw new Error('메뉴 응답을 확인할 수 없습니다.');
 const foods=value.foods.map(parseFood);
 const items=value.items.map(item=>{
  if(!item||typeof item!=='object'||typeof item.id!=='string'||!item.id||item.id.length>80||!Array.isArray(item.mainIngredientIds)||typeof item.mainIngredientIds[0]!=='string')throw new Error('메뉴 응답을 확인할 수 없습니다.');
  const recipe=recipeDraft(item,foods,item.mainIngredientIds[0],item.id);
  if(item.imageSrc!==RECIPE_PLACEHOLDER&&!isMenuImageSrc(item.imageSrc))throw new Error('메뉴 이미지 주소를 확인할 수 없습니다.');
  return {...recipe,imageSrc:item.imageSrc};
 });
 if(new Set(items.map(item=>item.id)).size!==items.length)throw new Error('메뉴 응답이 중복되었습니다.');
 return {items,foods};
}
