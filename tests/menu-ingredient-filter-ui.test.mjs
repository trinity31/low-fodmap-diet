import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {IngredientFilter} from '../components/ingredient-filter.tsx';
import {SelectedIngredients} from '../components/selected-ingredients.tsx';

const foods=[
  {id:'egg',name:'달걀(계란)',aliases:['달걀']},
  {id:'green-onion-top',name:'대파 초록 부분'},
  {id:'tomato',name:'토마토'},
];
const defaults={foods,selectedIds:['egg'],query:'',onChange(){},onQueryChange(){}};
function elements(node) {
  if(!React.isValidElement(node))return [];
  return [node,...React.Children.toArray(node.props.children).flatMap(elements)];
}

test('direct selection offers the full catalog, including ingredients outside the fridge',()=>{
  const html=renderToStaticMarkup(React.createElement(IngredientFilter,defaults));
  assert.match(html,/선택한 재료를 모두 포함하는 메뉴만 표시/);
  assert.match(html,/aria-label="필터 재료 검색"/);
  assert.match(html,/aria-label="달걀\(계란\) 필터" aria-pressed="true"/);
  assert.match(html,/aria-label="토마토 필터" aria-pressed="false"/);
  assert.doesNotMatch(html,/냉장고.*먼저|type="checkbox"/);
});

test('search narrows candidates by Korean name or alias and keeps selected chips visible',()=>{
  const html=renderToStaticMarkup(React.createElement(IngredientFilter,{...defaults,query:' 토마토 '}));
  assert.match(html,/aria-label="토마토 필터"/);
  assert.doesNotMatch(html,/aria-label="달걀\(계란\) 필터"/);
  assert.match(html,/aria-label="달걀\(계란\) 삭제"/);
  const alias=renderToStaticMarkup(React.createElement(IngredientFilter,{...defaults,foods:[{id:'egg',name:'달걀',aliases:['계란']}],query:'계란'}));
  assert.match(alias,/aria-label="달걀 필터"/);
  const missing=renderToStaticMarkup(React.createElement(IngredientFilter,{...defaults,query:'없는재료'}));
  assert.match(missing,/검색한 재료가 없어요/);
  assert.match(missing,/aria-label="달걀\(계란\) 삭제"/);
});

test('selection, removal, search and clear update only the independent filter state',()=>{
  const fridge=Object.freeze(['green-onion-top']);
  let selected=['egg'],query='';
  const props={...defaults,onChange:ids=>{selected=ids;},onQueryChange:value=>{query=value;}};
  let controls=elements(IngredientFilter({...props,selectedIds:selected}));
  controls.find(node=>node.props['aria-label']==='토마토 필터').props.onClick();
  assert.deepEqual(selected,['egg','tomato']);
  controls=elements(IngredientFilter({...props,selectedIds:selected}));
  controls.find(node=>node.type==='input').props.onChange({currentTarget:{value:'토마토'}});
  assert.equal(query,'토마토');
  assert.deepEqual(selected,['egg','tomato']);
  controls.find(node=>node.type===SelectedIngredients).props.onRemove('egg');
  assert.deepEqual(selected,['tomato']);
  controls=elements(IngredientFilter({...props,selectedIds:selected,query}));
  controls.find(node=>node.type==='button'&&node.props.children==='선택 해제').props.onClick();
  assert.deepEqual(selected,[]);
  assert.deepEqual(fridge,['green-onion-top']);
});
