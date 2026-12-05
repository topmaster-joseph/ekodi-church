import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const W = require('../worship/google-sync/write-back.js');
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('write-back keeps hidden prayer lines and placeholders in the original', () => {
  const plan = W.planList(['- 환영', '- 홍길동의 회복을 위해 기도', '- 화요모임', '- 연탄: 확인필요'], ['환영', '화요모임 변경', '새 소식']);
  assert.deepEqual(plan.set, [[2, '화요모임 변경']]);
  assert.deepEqual(plan.remove, []);
  assert.equal(plan.insertAfter, 2);
  assert.deepEqual(plan.insert, ['새 소식']);
  const fewer = W.planList(['- 가', '- 나', '- 다'], ['가']);
  assert.deepEqual(fewer.remove, [1, 2]);
  assert.deepEqual(W.planList(['- 같은 줄'], ['같은 줄']).set, [], 'unchanged lines are not rewritten');
});

test('songs, questions and the Apps Script hook', () => {
  assert.deepEqual(W.songMap('경배찬양: A · B\n입례찬송: 찬양곡: 확인필요\n결단찬송: C'), { 경배찬양: 'A · B', 결단찬송: 'C' });
  assert.deepEqual(W.groupQuestions(['1. 첫 줄', '   이어짐', '2. 둘째']).map(q => q.text), ['첫 줄 이어짐', '둘째']);
  const gs = read('worship/google-sync/apps-script.gs');
  assert.match(gs, /church_worship_sync_pending/);
  assert.match(gs, /EkodiWriteBack\.apply\(doc/);
  assert.match(gs, /church_worship_sync_ack/);
  assert.match(gs, /SYNC_KEY = '__EKODI_SYNC_KEY__'/);
});

test('예배준비실 edits the bulletin as the printed front and back sheets', () => {
  const html = read('mypage/index.html');
  assert.match(html, /data-panel="panelSheet"[^>]*>주보 앞·뒤 편집</);
  assert.match(html, /id="sheetHost"/);
  assert.match(html, /bulletin-sheet\.js\?v=/);
  assert.match(read('my/prep-tab.js'), /\/ekodichurch\/mypage\/bulletin-sheet\.js/);
  const js = read('mypage/bulletin-sheet.js');
  assert.match(js, /_pendingOriginal: \{ at, from: 'web-sheet' \}/);
  assert.match(js, /s\.dataset\.manual = '1'/);
  assert.match(read('worship/bulletin-data.js'), /if \(!\(script && script\.dataset\.manual\)\) load\(\)/);
  assert.match(read('mypage/app.js'), /bulletin\._pendingOriginal=\{at:patch\.updated_at,from:'mypage-form'\}/);
});
