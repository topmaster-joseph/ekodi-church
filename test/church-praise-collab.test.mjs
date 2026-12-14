import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// EKODI-PRAISE-COLLAB-001 (2026-12-14): 찬양 담당자 전용 링크 — 교회(주일)·선교회(토요) 같은 구조.
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const page=read('praise/index.html');
const praise=read('praise/app.js');
const prepHtml=read('mypage/index.html');
const prep=read('mypage/app.js');

test('praise page is a private, link-only form with order, title, slides link and per-song image',()=>{
  assert.match(page,/<meta name="robots" content="noindex,nofollow">/);
  assert.match(page,/<meta name="referrer" content="no-referrer">/);
  for(const cls of ['sec','title','note','file-input'])assert.match(page,new RegExp(`class="${cls}"`));
  assert.match(page,/id="slidesUrl"/);
  assert.match(page,/accept="image\/jpeg,image\/png,image\/webp"/);
  assert.match(page,/src="\/ekodichurch\/praise\/app\.js/);
});

test('praise page only talks to the token-checked database functions and the private bucket',()=>{
  assert.match(praise,/\/\^\[a-f0-9\]\{40\}\$\/\.test\(token\)/);
  assert.match(praise,/location\.hash/);
  assert.match(praise,/rpc\('worship_praise_get'/);
  assert.match(praise,/rpc\('worship_praise_submit'/);
  assert.match(praise,/const BUCKET='worship-praise'/);
  assert.match(praise,/'x-upsert':'false'/);
  // Link holders cannot read the private bucket (folder names are tokens); no signed URLs here.
  assert.doesNotMatch(praise,/\/object\/sign\/|\/object\/list\//);
  // Never publishes, never writes tables directly, never needs an account.
  assert.doesNotMatch(praise,/is_published|\/rest\/v1\/church_|access_token|service_role/);
  assert.match(praise,/\^https:\\\/\\\/\(docs\|drive\)\\\.google\\\.com\\\//);
});

test('prep console issues, rotates and revokes the praise link for its own site',()=>{
  assert.match(prepHtml,/data-panel="panelPraise"/);
  assert.match(prepHtml,/id="panelPraise" hidden/);
  for(const id of ['praiseCopy','praiseRotate','praiseRevoke','praiseResult'])assert.match(prepHtml,new RegExp(`id="${id}"`));
  assert.match(prep,/rpc\/worship_praise_issue_link/);
  assert.match(prep,/rpc\/worship_praise_revoke_link/);
  assert.match(prep,/SITE==='mission'\?'https:\/\/ekodi\.kr\/ekodimission\/praise\/':'https:\/\/ekodi\.kr\/ekodichurch\/praise\/'/);
  assert.match(prep,/PRAISE_PAGE\+'#t='\+res\.token/);
  assert.match(prep,/function praiseService\(\)\{return SITE==='mission'\?'saturday':service\}/);
});

test('song list text groups consecutive songs of the same section like the database does',()=>{
  const src=prep.match(/function praiseSongsText\(items\)\{.*?return lines\.join\('\\n'\)\}/s)?.[0];
  assert.ok(src,'praiseSongsText present');
  const praiseSongsText=new Function(src+';return praiseSongsText')();
  assert.equal(praiseSongsText([
    {section:'경배찬양',title:'A'},{section:'경배찬양',title:'B'},{section:'헌신찬양',title:'C'},
    {section:'',title:'D'},{section:'',title:'E'},{section:'결단찬양',title:''},{section:'결단찬양',title:'F'}
  ]),'경배찬양: A, B\n헌신찬양: C\nD\nE\n결단찬양: F');
  assert.equal(praiseSongsText([]),'');
});

test('PPT download includes uploaded song images after the 찬양 slide',()=>{
  assert.match(prep,/function pptHtml\(p,songImages=\[\]\)/);
  assert.match(prep,/\(i===2\?imageSlides:''\)/);
  assert.match(prep,/async function downloadPpt\(\)\{saveLocal\(\);const p=payload\(\);let songImages=\[\];try\{songImages=await praiseImagesForPpt\(\)\}/);
});
