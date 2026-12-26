import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('2026-12-25: 같은 날 같은 행사 사진은 한 장만 추천한다', async () => {
  const photos = [
    { src: '/ekodichurch/events/a/1.webp', date: '2026-12-05', org: 'church', title: '재한 전주 미얀마 유학생 모임(KPMC) 순회 성탄 찬양팀 방문' },
    { src: '/ekodichurch/events/a/2.webp', date: '2026-12-05', org: 'church', title: '재한 전주 미얀마 유학생 모임(KPMC) 순회 성탄 찬양팀 방문' },
    { src: '/ekodichurch/events/a/3.webp', date: '2026-12-05', org: 'church', title: '재한 전주 미얀마 유학생 모임(KPMC) 순회 성탄 찬양팀 방문' },
    { src: '/ekodichurch/events/b/1.webp', date: '2026-12-20', org: 'mission', title: '토요모임' },
  ];
  const window = {};
  const ctx = { window, document: {}, fetch: async () => ({ ok: true, json: async () => ({ photos }) }), Date, Set, String, Number, Array, Promise };
  vm.runInNewContext(read('worship/photo-suggest.js'), ctx);
  const items = await window.EkodiPhotoSuggest.list('2026-12-27');
  assert.deepEqual(items.map(p => p.src), ['/ekodichurch/events/b/1.webp', '/ekodichurch/events/a/1.webp']);
  assert.equal(window.EkodiPhotoSuggest.caption(items[1]), '2026년 12월 05일, 재한 전주 미얀마 유학생 모임(KPMC) 순회 성탄 찬양팀 방문');
});

test('2026-12-25: 찬양 칸은 예배순서의 찬양·찬송을 모두 보이고 정해진 곡을 미리 넣으며, 사진 설명 초안을 채운다', () => {
  const js = read('worship/bulletin-editor.js');
  assert.match(js, /const ORDER_SONGS = \(\(\) => \{/);
  assert.match(js, /fixed: d && !\/확인필요\/\.test\(d\) \? d : ''/);
  assert.match(js, /parsed\[s\] \|\| parsed\[ALIAS\(s\)\] \|\| \(i === 0 \? parsed\.기타\.join\(', '\) : ''\) \|\| FIXED\[s\] \|\| ''/);
  assert.match(js, /!SLOTS\.includes\(ALIAS\(k\)\)/);
  assert.match(js, /function draftCaption\(\)/);
  assert.match(js, /suggested = items \|\| \[\]; draftCaption\(\);/);
  assert.match(read('worship/review-gate.js'), /bulletin-editor\.js\?v=202612260[45]/);
});

test('2026-12-25: 곡명 옆 [이미지]·[PPT] 버튼, 홈페이지 사진·영상도 추천 후보', () => {
  const js = read('worship/bulletin-editor.js');
  assert.match(js, /data-song-image="\$\{s\}" target="_blank" rel="noopener" aria-disabled="true">이미지<\/a><a class="be-song-link" data-song-ppt/);
  assert.match(js, /tbm=isch&q=' \+ encodeURIComponent\(v \+ ' 악보'\)/);
  assert.match(js, /\^https:\\\/\\\/docs\\\.google\\\.com\\\/presentation/);
  const idx = JSON.parse(read('events/index.json'));
  assert.ok(idx.photos.some(p => p.src.startsWith('/mission/assets/') && p.kind === 'video'));
  assert.match(read('worship/photo-suggest.js'), /mission\\\/assets/);
});

test('2026-12-25: 주보 바로 편집 저장은 만료된 로그인 토큰을 갱신하고 401이면 한 번 다시 보낸다', () => {
  const js = read('worship/bulletin-editor.js');
  assert.match(js, /async function freshKey\(force = false\)/);
  assert.match(js, /grant_type=refresh_token/);
  assert.match(js, /if \(\[400, 401, 403\]\.includes\(response\.status\) && init\.retry !== false\) \{ await freshKey\(true\);/);
  assert.match(js, /const patched = await authed\(API \+ filter/);
  assert.doesNotMatch(js, /const key = review\.key/);
});

test('2026-12-26: 주보 바로 편집에서 공통본문(말씀봉독)을 확인·수정 — 주보 예배순서에만', () => {
  const js = read('worship/bulletin-editor.js');
  assert.ok(js.includes('data-be=\"scripture\"'));
  assert.match(js, /if \(reading\) bulletin\.order = \{ \.\.\.\(current\.bulletin && current\.bulletin\.order\), \[READING\]: reading \};/);
});

test('2026-12-26: 찬양곡 설정·전체 PPT 링크·공유, 주보 글 항상 고치기, 사진 업로드 실패 안내', () => {
  const js = read('worship/bulletin-editor.js');
  assert.ok(js.includes('<h4>찬양곡 설정</h4>'));
  assert.ok(js.includes('data-be="deckshare">공유</button>'));
  assert.match(js, /bulletin\.songDeck = deck;/);
  assert.match(js, /draftCaption\(\); setEditing\(true\); say\(/);
  assert.ok(!js.includes('켜면 노란 점선 칸'));
  assert.match(js, /사진을 올리지 못했습니다 — /);
});
