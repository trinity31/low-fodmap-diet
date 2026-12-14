import {parseFood} from '../food-client';
import type {FoodRecord} from '../food-types';
import {allowedSource} from './food-provider';

export function reviewedFood(value:unknown,original:FoodRecord):FoodRecord {
 try {
  const food=parseFood(value);
  if(food.id!==original.id||food.origin!=='web'||food.aliases.length||food.name.length>80||!/[가-힣]/u.test(food.name)||food.category.length>80||food.note.length>2000||food.serving.length>300||!food.sourceUrls.length||food.sourceUrls.length>8||!food.sourceUrls.every(allowedSource))throw new Error();
  return {...food,aliases:[],checkedAt:original.checkedAt};
 }catch{throw new Error('invalid_request');}
}
