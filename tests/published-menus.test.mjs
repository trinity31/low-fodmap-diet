import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parsePublishedMenus} from '../lib/menu-client.ts';
import {MenuCard} from '../components/menu-card.tsx';
import {RecipeDetail} from '../components/recipe-detail.tsx';
const food={id:'new-approved',name:'새 승인 재료',category:'채소',fodmap:'저포드맵',serving:'',note:'검토 결과',aliases:[],sourceUrls:['https://www.monashfodmap.com/'],checkedAt:'2026-12-14',evidence:'secondary',origin:'web'};
const menu={id:'stored-recipe',name:'새 재료 무침',summary:'관리자 검토 메뉴',imageSrc:'/menus/recipe-placeholder.svg',mainIngredientIds:[food.id],ingredients:[{id:food.id,amount:'20g'}],steps:['씻습니다.','조리합니다.','담습니다.'],note:'분량은 조리 예시입니다.'};
test('published menu parsing and components preserve approved food names without claiming an AI photo',()=>{
 const data=parsePublishedMenus({items:[menu],foods:[food]});assert.equal(data.items.length,1);
 const html=renderToStaticMarkup(React.createElement(MenuCard,{menu:data.items[0],foods:data.foods,saved:false,onOpen(){},onToggleSave(){}}));
 assert.match(html,/새 승인 재료/);assert.match(html,/사진 준비 중/);assert.doesNotMatch(html,/AI 생성 이미지|>new-approved</);
 const detail=renderToStaticMarkup(React.createElement(RecipeDetail,{menu:data.items[0],foods:data.foods,fridge:[],saved:false,onClose(){},onToggleSave(){}}));
 assert.match(detail,/새 승인 재료/);assert.doesNotMatch(detail,/AI 생성 이미지/);
 for(const payload of [{items:[menu,menu],foods:[food]},{items:[{...menu,ingredients:[{id:'unknown',amount:'1g'}]}],foods:[food]},{items:[menu],foods:[{...food,fodmap:'고포드맵'}]}])assert.throws(()=>parsePublishedMenus(payload));
});
test('approved stored-image paths survive menu parsing while remote and private endpoints are rejected',()=>{
 const src='/api/menu-images/11111111-2222-4333-8444-555555555555';
 const parsed=parsePublishedMenus({items:[{...menu,imageSrc:src}],foods:[food]});assert.equal(parsed.items[0].imageSrc,src);
 for(const imageSrc of ['https://evil.test/image.webp','/api/admin/menu-images/11111111-2222-4333-8444-555555555555','/api/foods','/api/menu-images/not-an-id'])assert.throws(()=>parsePublishedMenus({items:[{...menu,imageSrc}],foods:[food]}));
});
