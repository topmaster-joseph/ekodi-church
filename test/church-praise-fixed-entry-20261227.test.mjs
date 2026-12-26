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
test('saving marks the Google original for sunday only and keeps the bulletin',()=>{
  const p=P.patchFor('sunday',{bulletin:{week:[1],_sync:{}}},'경배찬양: A','T');
  assert.deepEqual(p,{songs:'경배찬양: A',updated_at:'T',bulletin:{week:[1],_pendingOriginal:{at:'T',from:'web-praise'}}});
  assert.equal('bulletin' in P.patchFor('saturday',{bulletin:{a:1}},'여는찬양: A','T'),false);
  assert.equal('bulletin' in P.patchFor('sunday',{bulletin:{a:1}},'','T'),false);
});
test('checklist opens the fixed praise address, never a dated one, and publishing stays untouched',()=>{
  assert.match(read('my/worship-review.js'),/key === 'songs'\) return link\('입력', '\/ekodichurch\/praise\/', true\)/);
  const pick=read('praise/pick.js');
  assert.match(pick,/access\?\.role !== 'tenant_admin'/);
  assert.doesNotMatch(pick,/is_published: true/);
  const html=read('praise/index.html');
  assert.ok(html.indexOf('my/session.js')<html.indexOf('praise/pick.js')&&html.indexOf('praise/pick.js')<html.indexOf('praise/app.js'));
});
