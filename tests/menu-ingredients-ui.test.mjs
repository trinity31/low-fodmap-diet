import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {IngredientPills} from '../components/menu-card.tsx';
import {RecipeDetail} from '../components/recipe-detail.tsx';

test('expanded ingredient names display in Korean instead of raw IDs on menu cards',()=>{
 const html=renderToStaticMarkup(React.createElement(IngredientPills,{ids:['eggplant','plain_chicken','green_beans']}));
 for(const name of ['가지','닭고기(무양념)','그린빈'])assert.ok(html.includes(name),name);
 assert.doesNotMatch(html,/plain_chicken|green_beans|eggplant/);
});

test('recipe details show expanded ingredients, amounts and the alcohol warning',()=>{
 const menu={id:'test',name:'조리 예시',summary:'테스트',imageSrc:'/menus/test.webp',mainIngredientIds:['plain_fish'],ingredients:[{id:'plain_fish',amount:'120g'},{id:'beer',amount:'30ml'}],steps:['속까지 익힙니다.'],note:'알코올이 남을 수 있습니다.'};
 const html=renderToStaticMarkup(React.createElement(RecipeDetail,{menu,fridge:[],saved:false,onClose(){},onToggleSave(){}}));
 assert.ok(html.includes('생선(무양념) · 120g'));
 assert.ok(html.includes('맥주 · 30ml'));
 assert.ok(html.includes(menu.note));
});
