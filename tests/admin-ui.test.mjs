import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {FoodReviewForm} from '../components/admin-food-review.tsx';
import {AdminDashboard} from '../components/admin-dashboard.tsx';
import {RecipeReviewForm} from '../components/admin-recipe-review.tsx';

test('food review presents editable classification, portions and cited sources before explicit approval',()=>{
 const food={id:'draft',name:'새 재료',category:'채소',fodmap:'주의',serving:'',note:'분량 확인 필요',aliases:[],sourceUrls:['https://www.monashfodmap.com/'],checkedAt:'2026-12-14',evidence:'limited',origin:'web'};
 const html=renderToStaticMarkup(React.createElement(FoodReviewForm,{food,busy:false,onAction(){}}));
 assert.match(html,/포드맵 분류/);assert.match(html,/섭취량·조건/);assert.match(html,/출처 URL/);assert.match(html,/초안 저장/);assert.match(html,/승인하고 식품 등록/);assert.match(html,/출처와 분류를 검토했습니다/);
 const initial=renderToStaticMarkup(React.createElement(AdminDashboard));
 assert.match(initial,/로그인 상태를 확인/);assert.doesNotMatch(initial,/웹에서 조사|승인하고 식품 등록/);
});
test('recipe editor exposes ingredients and steps and requires a separate publication action',()=>{
 const recipe={id:'draft',name:'새 재료 밥',summary:'한 끼 예시',imageSrc:'/menus/recipe-placeholder.svg',mainIngredientIds:['target'],ingredients:[{id:'target',amount:'20g'}],steps:['씻기','익히기','담기'],note:'임상 검증이 아닌 예시'};
 const html=renderToStaticMarkup(React.createElement(RecipeReviewForm,{recipe,foods:[{id:'target',name:'새 승인 재료'}],target:'target',busy:false,onAction(){}}));
 assert.match(html,/새 승인 재료/);assert.match(html,/조리 순서/);assert.match(html,/레시피 초안 저장/);assert.match(html,/승인하고 메뉴 공개/);assert.match(html,/재료와 분량, 조리법을 검토했습니다/);
});
