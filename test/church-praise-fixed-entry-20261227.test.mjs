import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const P=createRequire(import.meta.url)('../praise/pick.js');
test('choices start on the meeting day itself in Korean time',()=>{
  assert.deepEqual(P.dates('sunday',3,Date.parse('2026-12-27T00:17:00+09:00')),['2026-12-27','2027-01-03','2027-01-10']);
  assert.equal(P.dates('sunday',1,Date.parse('2026-12-26T23:59:00+09:00'))[0],'2026-12-27');
  assert.equal(P.dates('sunday',1,Date.parse('2026-12-28T00:01:00+09:00'))[0],'2027-01-03');
  assert.equal(P.dates('saturday',1,Date.parse('2026-12-27T00:17:00+09:00'))[0],'2027-01-02');
});
test('a later edit wins, nothing filled on either side is dropped',()=>{
  const sent=[{section:'경배찬양',title:'A',note:'G키',image_path:'x'},{section:'입례찬송',title:'B'}];
  const T='2026-12-26T10:00:00Z',later='2026-12-26T11:00:00Z',before='2026-12-26T09:00:00Z';
  assert.deepEqual(P.mergeItems([], '입례찬송: B',null,later),[{section:'입례찬송',title:'B'}]);
  assert.deepEqual(P.mergeItems(sent,'경배찬양: A\n입례찬송: C',T,later).map(i=>i.title+(i.note||'')),['AG키','C']);
  assert.deepEqual(P.mergeItems(sent,'경배찬양: Z\n파송찬송: D',T,before).map(i=>i.title),['A','B','D']);
  assert.equal(P.mergeItems(sent,'경배찬양: A\n입례찬송: B',T,later),sent);
});
test('the page names the signed-in account in plain words',()=>{
  assert.equal(P.accountName('identity+kakao.0123456789abcdef0123456789abcdef@ekodi.kr'),'카카오 로그인');
  assert.equal(P.accountName('team@example.org'),'team@example.org');
  assert.equal(P.accountName('identity+x.0@ekodi.kr'),'');
});
test('checklist opens the entry form of the Sunday being reviewed, and publishing stays untouched',()=>{
  assert.match(read('my/worship-review.js'),/key === 'songs'\) return link\('입력', '\/church\/praise#d=' \+ data\.date, true\)/);
  const pick=read('praise/pick.js');
  // 로그인하고 돌아와도 고른 날짜가 이어지고, 곡명이 빈 자리는 저장할 때 알려 준다.
  assert.match(pick,/if \(!signed\) keepDate\(\);/);assert.match(pick,/picked\(\) \|\| backDate\(\)/);
  assert.match(read('praise/app.js'),/아직 곡명이 없는 순서/);
  // 권한 판단과 저장은 데이터베이스 함수가 하고, 권한이 없으면 다른 계정 로그인 버튼을 준다.
  assert.match(pick,/if \(!access\?\.allowed\)/);
  assert.match(pick,/login\(true\)/);
  assert.match(pick,/select_account=1/);
  assert.match(pick,/worship_praise_apply/);
  assert.doesNotMatch(pick,/church_worship_materials|is_published: true/);
  const html=read('praise/index.html');
  assert.ok(html.indexOf('my/session.js')<html.indexOf('praise/pick.js')&&html.indexOf('praise/pick.js')<html.indexOf('praise/app.js'));
});
test('inside My Page the praise form is as wide as the menu above and every tab is visible',()=>{
  const css=read('praise/styles.css');
  assert.match(css,/\.is-embed main\.praise-page\{width:100%;max-width:none/);
  assert.match(css,/\.is-embed \.praise-page \.tabs\{position:static;flex-wrap:wrap;overflow:visible/);
});
