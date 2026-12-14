import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {AdminImageReview} from '../components/admin-image-review.tsx';
const id='11111111-2222-4333-8444-555555555555';
const item={recipe:{name:'레디시 밥'},imageDraftId:null,imageApprovedId:null,recipePublished:true,imaging:false,processing:false};
const props={item,busy:false,available:true,dirty:false,onGenerate(){},onApprove(){}};
test('published menus can generate an image, and a draft uses only the authenticated preview endpoint',()=>{
 const initial=renderToStaticMarkup(React.createElement(AdminImageReview,props));assert.match(initial,/이미지 생성/);assert.doesNotMatch(initial,/<img/);
 const draft=renderToStaticMarkup(React.createElement(AdminImageReview,{...props,item:{...item,imageDraftId:id}}));
 assert.match(draft,new RegExp(`/api/admin/menu-images/${id}`));assert.match(draft,/이미지 승인·공개/);assert.match(draft,/레시피의 재료와 조리 형태/);assert.match(draft,/AI 생성 이미지/);
 assert.doesNotMatch(draft,/src="\/api\/menu-images/);
});
test('unsaved recipe edits prevent paid generation and approval',()=>{
 const html=renderToStaticMarkup(React.createElement(AdminImageReview,{...props,dirty:true,item:{...item,imageDraftId:id}}));
 assert.match(html,/수정한 레시피를 먼저 저장/);assert.match(html,/<button[^>]*disabled=""[^>]*>이미지 다시 생성/);
});
