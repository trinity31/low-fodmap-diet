import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {SelectedIngredients} from '../components/selected-ingredients.tsx';

const foods=[{id:'egg',name:'달걀(계란)'},{id:'carrot',name:'당근'},{id:'spinach',name:'시금치'}];
const emptyMessage='담은 재료가 없어요.';
const render=props=>renderToStaticMarkup(React.createElement(SelectedIngredients,{foods,emptyMessage,onRemove(){},...props}));
function buttons(node) {
  if(!React.isValidElement(node))return [];
  return [...(node.type==='button'?[node]:[]),...React.Children.toArray(node.props.children).flatMap(buttons)];
}

test('saved ingredient lists show only their selected IDs, each with a separate remove button',()=>{
  const html=render({ids:['egg']});
  assert.match(html,/달걀\(계란\)/);
  assert.doesNotMatch(html,/당근|시금치|aria-pressed/);
  assert.match(html,/aria-label="달걀\(계란\) 삭제"/);
  assert.equal((html.match(/<button /g)??[]).length,1);
});

test('remove buttons target their own ingredient and render the remaining selection',()=>{
  let ids=['egg','carrot'];
  const onRemove=id=>{ids=ids.filter(selected=>selected!==id);};
  const view=SelectedIngredients({foods,ids,onRemove,emptyMessage});
  buttons(view).find(button=>button.props['aria-label']==='달걀(계란) 삭제').props.onClick();
  assert.deepEqual(ids,['carrot']);
  const html=render({ids,onRemove});
  assert.match(html,/당근/);assert.doesNotMatch(html,/달걀|시금치/);
});

test('missing food metadata still allows removal, and empty lists never display the full catalog',()=>{
  const unknown=render({ids:['saved-custom-id']});
  assert.match(unknown,/saved-custom-id/);assert.match(unknown,/삭제/);
  assert.doesNotMatch(unknown,/달걀|당근|시금치/);
  const empty=render({ids:[]});
  assert.match(empty,/role="status"/);assert.match(empty,/담은 재료가 없어요/);
  assert.doesNotMatch(empty,/<button|달걀|당근|시금치/);
});
