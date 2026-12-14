import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {FoodReviewForm} from '../components/admin-food-review.tsx';
import {AdminDashboard} from '../components/admin-dashboard.tsx';

test('food review presents editable classification, portions and cited sources before explicit approval',()=>{
 const food={id:'draft',name:'새 재료',category:'채소',fodmap:'주의',serving:'',note:'분량 확인 필요',aliases:[],sourceUrls:['https://www.monashfodmap.com/'],checkedAt:'2026-12-14',evidence:'limited',origin:'web'};
 const html=renderToStaticMarkup(React.createElement(FoodReviewForm,{food,busy:false,onAction(){}}));
 assert.match(html,/포드맵 분류/);assert.match(html,/섭취량·조건/);assert.match(html,/출처 URL/);assert.match(html,/초안 저장/);assert.match(html,/승인하고 식품 등록/);assert.match(html,/출처와 분류를 검토했습니다/);
 const initial=renderToStaticMarkup(React.createElement(AdminDashboard));
 assert.match(initial,/로그인 상태를 확인/);assert.doesNotMatch(initial,/웹에서 조사|승인하고 식품 등록/);
});
