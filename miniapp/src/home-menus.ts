import type {Menu} from '../../lib/types';
import {filterMenusByIngredients,seededOrder} from '../../lib/recommendation';

export type FilterMode='none'|'fridge'|'favorites'|'ingredients';

export function selectHomeMenus(menus:Menu[],mode:FilterMode,selectedIds:string[]):Menu[]{
  if(mode==='ingredients')return filterMenusByIngredients(menus,selectedIds);
  const ordered=seededOrder(menus,11);
  if(mode==='none')return ordered;
  const selected=new Set(selectedIds);
  return ordered.filter(menu=>menu.ingredients.some(ingredient=>selected.has(ingredient.id)));
}
