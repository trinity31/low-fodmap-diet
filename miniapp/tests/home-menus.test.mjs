import test from 'node:test';
import assert from 'node:assert/strict';
import {selectHomeMenus} from '../src/home-menus.ts';

const menus=[
  {id:'rice-egg',ingredients:[{id:'rice'},{id:'egg'}]},
  {id:'rice-only',ingredients:[{id:'rice'}]},
  {id:'carrot-only',ingredients:[{id:'carrot'}]},
];

test('fridge and favorite filters show no menus when no ingredients are selected',()=>{
  for(const mode of ['fridge','favorites'])assert.deepEqual(selectHomeMenus(menus,mode,[]),[]);
});
test('fridge and favorites show only menus containing at least one selected ingredient',()=>{
  for(const mode of ['fridge','favorites']){
    assert.deepEqual(new Set(selectHomeMenus(menus,mode,['rice','egg']).map(menu=>menu.id)),new Set(['rice-egg','rice-only']));
    assert.deepEqual(selectHomeMenus(menus,mode,['missing']),[]);
  }
});
test('all mode retains every menu while direct selection requires every selected ingredient',()=>{
  assert.equal(selectHomeMenus(menus,'none',[]).length,3);
  assert.deepEqual(selectHomeMenus(menus,'ingredients',[]),[]);
  assert.deepEqual(selectHomeMenus(menus,'ingredients',['rice','egg']).map(menu=>menu.id),['rice-egg']);
});
