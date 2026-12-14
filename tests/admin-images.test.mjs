import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {setup,request} from './helpers/admin-context.mjs';
import {AdminImageRepository} from '../lib/server/admin-image-repository.ts';
import {recipeImageKey} from '../lib/server/menu-image-provider.ts';
const bytes=readFileSync('public/menus/rice-egg-spinach-bowl.webp');
const food={id:'radish',name:'레디시',category:'채소',fodmap:'저포드맵',serving:'75g',note:'검토',aliases:[],sourceUrls:[],checkedAt:'2026-12-14',evidence:'secondary',origin:'web'};
const recipe={id:'recipe',name:'레디시 밥',summary:'레디시를 곁들인 한 끼',imageSrc:'/menus/recipe-placeholder.svg',mainIngredientIds:['radish'],ingredients:[{id:'radish',amount:'75g'}],steps:['씻기','조리하기','담기'],note:'조리 예시'};
async function prepared(published=false,transport=async()=>Response.json({data:[{b64_json:bytes.toString('base64')}]})){
 const c=await setup(transport);
 await c.foods.complete(food.name,food);
 const id=randomUUID();await c.db.query("INSERT INTO fodmap_requests(id,query,status,food,approved_food_id,recipe,recipe_published) VALUES($1,'레디시','approved',$2::jsonb,'radish',$3::jsonb,$4)",[id,JSON.stringify(food),JSON.stringify(recipe),published]);
 return {...c,id,images:new AdminImageRepository(c.repository)};
}
test('generated images are private until approval, then remain stable when replacing a published image',async()=>{
 const c=await prepared(true);try{
  const cookie=await c.login();let item=await c.repository.get(c.id);
  const action=async(action)=>{const r=await c.handlers.actionPOST(request('/api/admin/requests',{id:c.id,version:item.version,action},cookie));const data=await r.json();assert.equal(r.status,200,JSON.stringify(data));item=data.item;};
  await action('generateImage');const first=item.imageDraftId;assert.ok(first);assert.equal(item.recipe.imageSrc,recipe.imageSrc);assert.equal(await c.images.read(first,false),null);
  const privateResponse=await c.handlers.imagePreviewGET(new Request(`http://localhost:3000/api/admin/menu-images/${first}`,{headers:{cookie}}));assert.equal(privateResponse.status,200);assert.match(privateResponse.headers.get('cache-control'),/no-store/);assert.ok(Buffer.from(await privateResponse.arrayBuffer()).equals(bytes));
  assert.equal((await c.handlers.imagePreviewGET(new Request(`http://localhost:3000/api/admin/menu-images/${first}`))).status,401);
  await action('approveImage');assert.equal(item.recipe.imageSrc,`/api/menu-images/${first}`);assert.ok((await c.images.read(first,false)).bytes.equals(bytes));
  const publicResponse=await c.handlers.imageGET(new Request(`http://localhost:3000/api/menu-images/${first}`));assert.equal(publicResponse.status,200);assert.match(publicResponse.headers.get('cache-control'),/immutable/);
  await action('generateImage');const second=item.imageDraftId;assert.notEqual(first,second);assert.equal(item.recipe.imageSrc,`/api/menu-images/${first}`);
  assert.equal(await c.images.read(second,false),null);await action('approveImage');assert.equal(item.recipe.imageSrc,`/api/menu-images/${second}`);assert.ok(await c.images.read(first,false));
 }finally{await c.close();}
});
test('approving a photo on an unpublished recipe keeps it private until menu publication',async()=>{
 const c=await prepared();try{
  const {token}=await c.repository.beginWork(c.id,1,'image');let item=await c.images.finish(c.id,token,{bytes,mimeType:'image/webp',model:'synthetic',prompt:'synthetic',recipeKey:recipeImageKey(recipe)});
  item=await c.images.approve(c.id,item.version);assert.equal(item.recipePublished,false);assert.equal(await c.images.read(item.imageApprovedId,false),null);
  item=await c.repository.saveRecipe(c.id,item.version,item.recipe,true);assert.ok(await c.images.read(item.imageApprovedId,false));assert.equal(item.recipe.imageSrc,`/api/menu-images/${item.imageApprovedId}`);
 }finally{await c.close();}
});
test('duplicate image clicks dispatch once and failures retain the previously approved photo',async()=>{
 let calls=0,release,entered;const gate=new Promise(resolve=>release=resolve),started=new Promise(resolve=>entered=resolve);
 const c=await prepared(true,async()=>{calls++;entered();await gate;return Response.json({data:[{b64_json:bytes.toString('base64')}]});});
 try{
  const cookie=await c.login(),payload={id:c.id,version:1,action:'generateImage'};
  const first=c.handlers.actionPOST(request('/api/admin/requests',payload,cookie));await started;
  assert.equal((await c.handlers.actionPOST(request('/api/admin/requests',payload,cookie))).status,409);release();assert.equal((await first).status,200);assert.equal(calls,1);
  let item=await c.repository.get(c.id);item=await c.images.approve(c.id,item.version);const approved=item.imageApprovedId;
  await assert.rejects(()=>c.images.generate(c.id,item.version,{OPENAI_API_KEY:'synthetic'},async()=>{throw new Error('private-provider-detail');}));
  item=await c.repository.get(c.id);assert.equal(item.processing,false);assert.equal(item.imageApprovedId,approved);assert.equal(item.recipe.imageSrc,`/api/menu-images/${approved}`);
 }finally{release();await c.close();}
});
test('recipe edits invalidate image drafts and approval cannot be forged through recipe JSON',async()=>{
 const c=await prepared();try{
  let item=await c.repository.get(c.id);const {token}=await c.repository.beginWork(c.id,item.version,'image');
  item=await c.images.finish(c.id,token,{bytes,mimeType:'image/webp',model:'synthetic',prompt:'synthetic',recipeKey:recipeImageKey(recipe)});
  item=await c.images.approve(c.id,item.version);const imageId=item.imageDraftId;
  assert.equal(await c.images.read(imageId,false),null);
  item=await c.repository.saveRecipe(c.id,item.version,{...item.recipe,note:'주의사항만 수정'});assert.equal(item.imageApprovedId,imageId);assert.equal(item.recipe.imageSrc,`/api/menu-images/${imageId}`);
  item=await c.repository.saveRecipe(c.id,item.version,{...item.recipe,name:'다른 레시피',imageSrc:`/api/menu-images/${randomUUID()}`});
  assert.equal(item.imageDraftId,null);assert.equal(item.imageApprovedId,null);assert.equal(item.recipe.imageSrc,'/menus/recipe-placeholder.svg');assert.equal(await c.images.read(imageId,true),null);
  await assert.rejects(()=>c.images.approve(c.id,item.version),/conflict/);
 }finally{await c.close();}
});
