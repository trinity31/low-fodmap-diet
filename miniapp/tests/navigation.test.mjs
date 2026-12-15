import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute,routePath,isRouteState,initialRoute,backAction} from '../src/navigation.ts';
test('registered feature links resolve inside the miniapp',()=>{
 assert.deepEqual(parseRoute('intoss://low-fodmap-diet/foods?q=%EB%91%90%EB%B6%80'),{tab:'foods',query:'두부'});
 assert.deepEqual(parseRoute('https://low-fodmap-diet.apps.tossmini.com/menu/rice-egg-spinach-bowl'),{tab:'home',menuId:'rice-egg-spinach-bowl'});
 assert.deepEqual(parseRoute('intoss://low-fodmap-diet/fridge'),{tab:'fridge'});
 assert.deepEqual(parseRoute('intoss://low-fodmap-diet/favorites'),{tab:'favorites'});
 assert.deepEqual(parseRoute('intoss://low-fodmap-diet/unknown'),{tab:'home'});
});
test('route construction never changes the current origin or renders unknown routes',()=>{
 assert.equal(routePath({tab:'foods',query:'양파'}),'/foods?q=%EC%96%91%ED%8C%8C');
 assert.equal(routePath({tab:'home',menuId:'a/b'}),'/menu/a%2Fb');
 assert.equal(isRouteState({app:'low-fodmap-diet',depth:1,route:{tab:'foods'}}),true);
 assert.equal(isRouteState({app:'other',depth:1,route:{tab:'foods'}}),false);
 assert.equal(isRouteState({app:'low-fodmap-diet',depth:-1,route:{tab:'foods'}}),false);
 assert.equal(isRouteState({app:'low-fodmap-diet',depth:0,route:{tab:'admin'}}),false);
});
test('a root SDK URL preserves an explicit browser route, while a feature link takes priority',()=>{
 assert.deepEqual(initialRoute('intoss://low-fodmap-diet/','http://127.0.0.1:3108/foods?q=두부'),{tab:'foods',query:'두부'});
 assert.deepEqual(initialRoute('intoss://low-fodmap-diet/menu/recipe-a','https://low-fodmap-diet.apps.tossmini.com/'),{tab:'home',menuId:'recipe-a'});
});
test('back from search and other tabs returns home instead of closing the app',()=>{
 for(const tab of ['foods','fridge','favorites']){
  const route={tab};
  assert.equal(backAction(route,{app:'low-fodmap-diet',depth:0,route}),'home');
  assert.equal(backAction(route,{app:'low-fodmap-diet',depth:1,route}),'home');
  assert.equal(backAction(route,null),'home');
 }
 assert.equal(backAction({tab:'home'},null),'close');
 assert.equal(backAction({tab:'home'},{app:'low-fodmap-diet',depth:1,route:{tab:'home'}}),'close');
});
test('recipe back preserves its parent and existing internal history',()=>{
 const route={tab:'foods',menuId:'rice-egg-spinach-bowl'};
 assert.equal(backAction(route,{app:'low-fodmap-diet',depth:1,route}),'history');
 assert.equal(backAction(route,null),'parent');
});
