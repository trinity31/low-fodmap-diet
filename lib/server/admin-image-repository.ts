import {randomUUID} from 'node:crypto';
import type {AdminRepository} from './admin-repository';
import type {Environment} from './food-repository';
import {isMenuImageId,menuImageSrc} from '../recipe-validation';
import {generateMenuImage,recipeImageKey,validateMenuImage,type GeneratedMenuImage} from './menu-image-provider';
import type {ProviderFetch} from './food-provider';

export class AdminImageRepository{
 constructor(readonly requests:AdminRepository){}
 get db(){return this.requests.db;}
 async generate(id:string,version:number,env:Environment,transport?:ProviderFetch){
  const {item,token}=await this.requests.beginWork(id,version,'image');
  try{
   const foods=await this.requests.foods.records(item.recipe!.ingredients.map(ingredient=>ingredient.id));
   return await this.finish(id,token,await generateMenuImage(item.recipe!,foods,env,transport));
  }catch(error){await this.requests.failWork(id,token).catch(()=>{});throw error;}
 }
 async finish(id:string,token:string,image:GeneratedMenuImage){
  validateMenuImage(image.bytes);
  return this.db.transaction(async tx=>{
   await tx.query('SELECT id FROM fodmap_mutex WHERE id=1 FOR UPDATE');
   const lease=await tx.query('SELECT id FROM fodmap_requests WHERE id=$1 AND lease_token=$2 AND lease_kind=\'image\'',[id,token]);
   const item=await this.requests.get(id,tx);
   if(!lease.rows.length||!item.recipe||recipeImageKey(item.recipe)!==image.recipeKey)throw new Error('conflict');
   const imageId=randomUUID();
   await tx.query('INSERT INTO fodmap_menu_images(id,request_id,recipe_key,bytes,mime_type,model,prompt) VALUES($1,$2,$3,$4,$5,$6,$7)',[imageId,id,image.recipeKey,image.bytes,image.mimeType,image.model,image.prompt]);
   await tx.query('UPDATE fodmap_requests SET image_draft_id=$2,lease_token=NULL,lease_kind=NULL,lease_until=NULL,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1',[id,imageId]);
   await this.requests.pruneImageDrafts(id,tx);return this.requests.get(id,tx);
  });
 }
 async approve(id:string,version:number){
  return this.requests.change(id,version,async(item,tx)=>{
   if(!item.recipe||!item.imageDraftId||item.imageDraftId===item.imageApprovedId)throw new Error('conflict');
   const image=await tx.query<{recipe_key:string}>('SELECT recipe_key FROM fodmap_menu_images WHERE id=$1 AND request_id=$2',[item.imageDraftId,id]);
   if(image.rows[0]?.recipe_key!==recipeImageKey(item.recipe))throw new Error('conflict');
   const recipe={...item.recipe,imageSrc:menuImageSrc(item.imageDraftId)};
   await tx.query('UPDATE fodmap_requests SET recipe=$2::jsonb,image_approved_id=$3,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1',[id,JSON.stringify(recipe),item.imageDraftId]);
   if(item.recipePublished)await tx.query('UPDATE fodmap_menu_images SET published_at=COALESCE(published_at,CURRENT_TIMESTAMP) WHERE id=$1',[item.imageDraftId]);
   await this.requests.pruneImageDrafts(id,tx);
  });
 }
 async read(id:string,preview:boolean):Promise<{bytes:Buffer;mimeType:string}|null>{
  if(!isMenuImageId(id))return null;
  const result=await this.db.query<{bytes:Uint8Array;mime_type:string}>('SELECT bytes,mime_type FROM fodmap_menu_images WHERE id=$1 AND ($2 OR published_at IS NOT NULL)',[id,preview]);
  const image=result.rows[0];return image?{bytes:Buffer.from(image.bytes),mimeType:image.mime_type}:null;
 }
}
