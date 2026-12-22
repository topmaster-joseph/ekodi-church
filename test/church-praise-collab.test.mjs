import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

// EKODI-PRAISE-COLLAB-001 → EKODI-PRAISE-ORDER-002 (2026-12-15)
// 찬양 담당자 전용 링크 — 교회(주일)·선교회(토요) 같은 구조, 예배 순서 탭, 날짜별 순서지 보기.
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const page=read('praise/index.html');
const praise=read('praise/app.js');
const prepHtml=read('mypage/index.html');
const prep=read('mypage/app.js');
const WO=createRequire(import.meta.url)('../praise/order.js');

test('praise page is a private, link-only form with order tabs, slides tab first and per-song image',()=>{
  assert.match(page,/<meta name="robots" content="noindex,nofollow">/);
  assert.match(page,/<meta name="referrer" content="no-referrer">/);
  for(const id of ['tabs','panelSlides','panelOrder','panelSlot','slidesUrl','songs','addSong'])assert.match(page,new RegExp(`id="${id}"`));
  assert.ok(page.indexOf('src="/ekodichurch/praise/order.js')<page.indexOf('src="/ekodichurch/praise/app.js'));
  assert.match(page,/accept="image\/jpeg,image\/png,image\/webp"/);
  // 탭 순서: 구글 슬라이드 → 전체 순서 → 찬양 자리들
  assert.match(praise,/const tabs=\[\['@slides','구글 슬라이드'\],\['@order','전체 순서'\],\.\.\.slots\.map/);
});

test('praise page only talks to the token-checked database functions and the private bucket',()=>{
  assert.match(praise,/\/\^\[a-f0-9\]\{40\}\$\/\.test\(token\)/);
  assert.match(praise,/location\.hash/);
  assert.match(praise,/rpc\('worship_praise_get'/);
  assert.match(praise,/rpc\('worship_praise_submit'/);
  assert.match(praise,/const BUCKET='worship-praise'/);
  assert.match(praise,/'x-upsert':'false'/);
  assert.doesNotMatch(praise,/\/object\/sign\/|\/object\/list\//);
  assert.doesNotMatch(praise,/is_published|\/rest\/v1\/church_|access_token|service_role/);
  assert.match(praise,/\^https:\\\/\\\/\(docs\|drive\)\\\.google\\\.com\\\//);
});

test('existing songs (fixed hymns) are loaded into their tabs so saving never drops them',()=>{
  assert.match(praise,/meeting\.items\.length\?meeting\.items:ORDER\.parseSongs\(meeting\.songs\)/);
  // 저장은 예배 순서대로 보내 같은 자리가 이어지게 합니다.
  assert.match(praise,/const order=\[\.\.\.slots,\.\.\.\[\.\.\.bySlot\.keys\(\)\]\.filter/);
});

test('worship order: sunday uses that date\'s materials order, saturday a default; song slots detected',async()=>{
  const sunday=await WO.worshipOrder('sunday','2026-12-20',async()=>({ok:true,headers:{get:()=>'application/json'},json:async()=>({date:'2026-12-20',order:[['경배찬양','다같이'],['예배부름 *','인도자'],['말씀봉독 — 요한일서 2:12–17','다같이'],['결단찬송','다같이']]})}));
  assert.equal(sunday.source,'materials');
  assert.deepEqual(sunday.rows.map(r=>[r.name,r.song]),[['경배찬양',true],['예배부름',false],['말씀봉독',false],['결단찬송',true]]);
  assert.equal(sunday.rows[2].detail,'요한일서 2:12–17');
  const fallback=await WO.worshipOrder('sunday','2026-12-27',async()=>({ok:false}));
  assert.equal(fallback.source,'default');
  assert.deepEqual(fallback.rows.filter(r=>r.song).map(r=>r.name),['경배찬양','입례찬송','회개찬송','말씀찬송','결단찬송','파송찬송']);
  const sat=await WO.worshipOrder('saturday','2026-12-19');
  assert.deepEqual(sat.rows.filter(r=>r.song).map(r=>r.name),['여는찬양','결단찬양']);
});

test('songs text round-trips: parse the 찬양 칸 and rebuild it in worship order',()=>{
  const text='입례찬송: 예수 우리 왕이여\n경배찬양: 시선, 행군나팔소리에\n파송찬송: 이 땅의 황무함을 보소서';
  const items=WO.parseSongs(text);
  assert.deepEqual(items.map(i=>i.section+'|'+i.title),['입례찬송|예수 우리 왕이여','경배찬양|시선','경배찬양|행군나팔소리에','파송찬송|이 땅의 황무함을 보소서']);
  const rows=WO.normalize(WO.DEFAULT_ORDER.sunday);
  assert.equal(WO.songsText(items,rows),'경배찬양: 시선, 행군나팔소리에\n입례찬송: 예수 우리 왕이여\n파송찬송: 이 땅의 황무함을 보소서');
  assert.equal(WO.songsText([{section:'',title:'자유곡'},{section:'특송',title:'A'}],rows),'특송: A\n자유곡');
  assert.deepEqual(WO.parseSongs(''),[]);
});

test('prep console: choosing a date shows its order sheet and the praise link, drafts auto-created',()=>{
  assert.match(prepHtml,/id="aiCommandCard" hidden/);
  assert.doesNotMatch(prepHtml,/panelPraise/);
  assert.ok(prepHtml.indexOf('praise/order.js')<prepHtml.indexOf('mypage/app.js'));
  assert.match(prep,/await autoDrafts\(dates\.slice\(1\)\);/);
  assert.match(prep,/resolution=ignore-duplicates,return=minimal/);
  assert.match(prep,/is_published:false,created_by/);
  assert.match(prep,/data-praise-link="\$\{esc\(v\.date\)\}">찬양 링크<\/button>/);
  assert.match(prep,/<div class="date-sheet" data-sheet="\$\{esc\(v\.date\)\}"><\/div>/);
  assert.match(prep,/rpc\/worship_praise_issue_link/);
  assert.match(prep,/rpc\/worship_praise_revoke_link/);
  assert.match(prep,/SITE==='mission'\?'https:\/\/ekodi\.kr\/ekodimission\/praise\/':'https:\/\/ekodi\.kr\/ekodichurch\/praise\/'/);
  // 반영은 공개 전 행만 바꿉니다.
  assert.match(prep,/&is_published=eq\.false',\{method:'PATCH',body:\{songs:text/);
});

test('PPT download includes uploaded song images after the 찬양 slide',()=>{
  assert.match(prep,/function pptHtml\(p,songImages=\[\]\)/);
  // 주일은 3번째(찬양) 슬라이드 뒤, 토요모임은 여는찬양 슬라이드 뒤(MISSION-SATURDAY-SHEET-001).
  assert.match(prep,/const imgAt=sat\?1:2;/);
  assert.match(prep,/\(i===imgAt\?imageSlides:''\)/);
  assert.match(prep,/async function praiseImagesForPpt\(date=\$\('serviceDate'\)\.value\)/);
});
