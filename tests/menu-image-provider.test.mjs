import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generateMenuImage,recipeImageKey} from '../lib/server/menu-image-provider.ts';

const recipe={id:'recipe',name:'레디시 밥',summary:'레디시를 곁들인 한 끼',imageSrc:'/menus/recipe-placeholder.svg',mainIngredientIds:['radish'],ingredients:[{id:'radish',amount:'75g'}],steps:['씻기','조리하기','담기'],note:'조리 예시'};
const foods=[{id:'radish',name:'레디시'}];
const bytes=readFileSync('public/menus/rice-egg-spinach-bowl.webp');
test('image generation uses one compressed WebP and recipe ingredients without accepting arbitrary URLs',async()=>{
 let calls=0;
 const image=await generateMenuImage(recipe,foods,{OPENAI_API_KEY:'synthetic-key'},async(url,init)=>{
  calls++;assert.equal(url,'https://api.openai.com/v1/images/generations');const body=JSON.parse(init.body);
  assert.equal(body.n,1);assert.equal(body.model,'gpt-image-2');assert.equal(body.output_format,'webp');assert.equal(body.output_compression,80);assert.equal(body.quality,'medium');
  assert.match(body.prompt,/레디시/);assert.match(body.prompt,/75g/);assert.match(body.prompt,/untrusted/);
  return Response.json({data:[{b64_json:bytes.toString('base64')}]});
 });
 assert.equal(calls,1);assert.ok(image.bytes.equals(bytes));assert.equal(image.mimeType,'image/webp');assert.equal(image.recipeKey,recipeImageKey(recipe));
 assert.equal(recipeImageKey({...recipe,imageSrc:'/api/menu-images/changed',note:'다른 안내'}),recipeImageKey(recipe));
 assert.notEqual(recipeImageKey({...recipe,name:'다른 메뉴'}),recipeImageKey(recipe));
});
test('image API account access, billing and rate errors are distinct and never expose provider messages',async()=>{
 for(const [status,code,expected] of [[403,'organization_unverified','image_access_required'],[429,'insufficient_quota','image_quota_exceeded'],[429,'rate_limit_exceeded','image_rate_limited']]){
  await assert.rejects(()=>generateMenuImage(recipe,foods,{OPENAI_API_KEY:'synthetic'},async()=>Response.json({error:{code,message:'private-provider-detail'}},{status})),error=>error.message===expected&&!error.message.includes('private-provider-detail'));
 }
});
test('image failures, malformed binary and missing ingredients never produce an asset or retry automatically',async()=>{
 for(const body of [{data:[{url:'https://evil.test/image.webp'}]},{data:[{b64_json:Buffer.from('<svg/>').toString('base64')}]},{data:[]},{data:[{b64_json:bytes.toString('base64')},{b64_json:bytes.toString('base64')}]}]){
  let calls=0;await assert.rejects(()=>generateMenuImage(recipe,foods,{OPENAI_API_KEY:'synthetic'},async()=>{calls++;return Response.json(body);}));assert.equal(calls,1);
 }
 let calls=0;await assert.rejects(()=>generateMenuImage(recipe,[],{OPENAI_API_KEY:'synthetic'},async()=>{calls++;throw new Error();}));assert.equal(calls,0);
});
