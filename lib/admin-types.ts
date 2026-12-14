import type {FoodRecord} from './food-types';
import type {Menu} from './types';

export type FoodRequestStatus='pending'|'researching'|'review'|'approved'|'rejected';
export type AdminFoodRequest={
 id:string;query:string;count:number;status:FoodRequestStatus;version:number;
 createdAt:string;updatedAt:string;food:FoodRecord|null;approvedFoodId:string|null;
 recipe:Menu|null;recipePublished:boolean;generating:boolean;processing:boolean;imaging:boolean;
 imageDraftId:string|null;imageApprovedId:string|null;
};
export type AdminAction='research'|'saveFood'|'approve'|'reject'|'generateRecipe'|'saveRecipe'|'publishRecipe'|'generateImage'|'approveImage';
