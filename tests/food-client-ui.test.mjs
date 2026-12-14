import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FoodCatalog } from '../components/food-catalog.tsx';
import { IngredientPills } from '../components/menu-card.tsx';
import seed from '../data/foods-seed.json' with { type: 'json' };
import { parseFoodList } from '../lib/food-client.ts';

test('all actual seed rows omit empty serving copy while retaining names, categories, three labels and source details', () => {
 const { items } = parseFoodList({ items: seed, total: seed.length, offset: 0, limit: 1000, researchAvailable: false });
 assert.equal(items.length, 201);
 assert.ok(items.every((record) => record.serving === ''));
 assert.deepEqual([...new Set(items.map((record) => record.fodmap))].sort(), ['고포드맵', '저포드맵', '주의'].sort());
 const html = renderToStaticMarkup(React.createElement(FoodCatalog, { ...props, snapshot: { ...snapshot, items, records: items, total: items.length, nextOffset: items.length } }));
 const rows = [...html.matchAll(/<article class="fodmap-row">([\s\S]*?)<\/article>/g)].map((match) => match[1]);
 assert.equal(rows.length, 201);
 const markup = (tag, className, text) => renderToStaticMarkup(React.createElement(tag, className ? { className } : null, text));
 for (const [index, record] of items.entries()) {
  const row = rows[index];
  assert.ok(row.includes(markup('h2', 'fodmap-name', record.name)), record.id);
  const portion = row.match(/<p class="fodmap-portion">([\s\S]*?)<\/p>/)?.[1];
  assert.ok(portion !== undefined, record.id);
  assert.doesNotMatch(portion, /1회| · $/, record.id);
  assert.ok(row.includes(markup('p', 'fodmap-portion', record.category)), record.id);
  const level = record.fodmap === '저포드맵' ? 'low' : record.fodmap === '주의' ? 'mid' : 'high';
  assert.ok(row.includes(markup('span', `fodmap-badge badge-${level}`, record.fodmap)), record.id);
  assert.match(row, /<details class="food-source"><summary>출처·기준 보기<\/summary>/);
  assert.ok(row.includes(markup('p', null, `공개자료 초기목록 · 확인일 ${record.checkedAt.slice(0, 10)}`)), record.id);
  assert.ok(row.includes(markup('p', null, record.note)), record.id);
  for (const url of record.sourceUrls) {
   const link = renderToStaticMarkup(React.createElement('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, `${new URL(url).hostname} ↗`));
   assert.ok(row.includes(link), record.id);
  }
 }
});
const food={id:'new',name:'추가 재료',category:'채소',fodmap:'주의',serving:'30g',note:'상세 근거만 펼쳐서 표시',aliases:[],sourceUrls:['https://www.monashfodmap.com/'],checkedAt:'2026-12-13',evidence:'limited',origin:'web'};
const snapshot={query:'',items:[food],records:[food],total:1001,nextOffset:1000,researchAvailable:true,loading:false,researching:false,status:'ready',error:'',notice:''};
const props={snapshot,client:{setQuery(){},research(){},search(){},loadMore(){}},fridge:['new'],favorites:[],onToggleFridge(){},onToggleFavorite(){},fallback:[]};
test('catalog renders compact sourced rows, true total and selectable researched IDs',()=>{
 const html=renderToStaticMarkup(React.createElement(FoodCatalog,props));
 assert.match(html, /<p class="fodmap-portion">채소 · 1회 30g<\/p>/);
 assert.match(html,/추가 재료/); assert.match(html,/주의/); assert.match(html,/<details[^>]*>/); assert.match(html,/AI 웹조사/); assert.match(html,/2026-12-13/); assert.match(html,/총 1001개/); assert.match(html,/더 보기/); assert.match(html,/aria-pressed="true"/);
 assert.doesNotMatch(html,/DB 검색 결과|현재 \d+개 표시/);
 const pills=renderToStaticMarkup(React.createElement(IngredientPills,{ids:['new'],foods:[food]})); assert.match(pills,/추가 재료/); assert.doesNotMatch(pills,/>new</);
});
test('missing food exposes explicit disabled setup action and failure labels legacy fallback',()=>{
 const setup=renderToStaticMarkup(React.createElement(FoodCatalog,{...props,snapshot:{...snapshot,query:'없는 식품',items:[],records:[],total:0,researchAvailable:false}}));
 assert.match(setup,/웹에서 찾아 추가/); assert.match(setup,/disabled/); assert.match(setup,/설정이 필요/);
 const ready=renderToStaticMarkup(React.createElement(FoodCatalog,{...props,snapshot:{...snapshot,query:'없는 식품',items:[],records:[],total:0}}));
 assert.match(ready,/웹에서 찾아 추가/);
 assert.doesNotMatch(ready,/등록되지 않은 식품은 버튼이나 Enter|웹 조사는 AI API 비용|입력만으로는 조사하지/);
 const failure=renderToStaticMarkup(React.createElement(FoodCatalog,{...props,snapshot:{...snapshot,status:'error',error:'DB 연결 실패'},fallback:[food]}));
 assert.match(failure,/DB 연결 실패/); assert.match(failure,/기존 오프라인 목록/);
});
