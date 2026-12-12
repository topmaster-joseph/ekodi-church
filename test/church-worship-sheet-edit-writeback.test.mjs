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

test('write-back changes only the edited parts of a real 주보 structure', async () => {
  const { fakeDocument, DocumentApp } = await import('./helpers/fake-docs.mjs');
  globalThis.DocumentApp = DocumentApp;
  const P = require('../worship/google-sync/parse-bulletin.js');
  const tree = JSON.parse(readFileSync(new URL('./fixtures/google-bulletin-tree-20261129.json', import.meta.url), 'utf8'));
  const doc = fakeDocument(tree);
  const toTree = n => n.children.map(c => c.type === 'TABLE' ? { t: c.children.map(r => r.children.map(cell => toTree(cell))) } : { p: c.getText() });
  const before = P.parseBulletin(toTree(doc.getBody())).bulletin;
  const edited = JSON.parse(JSON.stringify(before));
  edited.announce[1] = '매주 화요일 오전 10시 30분, 평공목 모임이 있습니다.';
  edited.announce.push('새로 추가한 소식');
  edited.serve[0][1] = '정찬균 목사';
  edited.questions[1] = '바뀐 둘째 질문입니까?';
  edited.order = { 말씀봉독: '고린도전서 15:1–11', 말씀선포: '바뀐 설교 제목' };
  const changed = W.apply(doc, { bulletin: edited, songs: '입례찬송: 새 곡\n회개찬송: 찬양곡: 확인필요' }, {});
  assert.ok(changed >= 5);
  const all = doc.getBody().getText();
  assert.match(all, /홍길동의 회복/, 'the hidden prayer line stays in the original');
  const after = P.parseBulletin(toTree(doc.getBody()));
  assert.deepEqual(after.bulletin.announce, edited.announce);
  assert.deepEqual(after.bulletin.serve[0], ['대표', '정찬균 목사']);
  assert.equal(after.bulletin.questions[1], '바뀐 둘째 질문입니까?');
  assert.equal(after.bulletin.questions[0], before.questions[0]);
  assert.equal(after.bulletin.order.말씀선포, '바뀐 설교 제목');
  assert.match(after.songs, /입례찬송: 새 곡/);
  assert.match(after.songs, /회개찬송: 나 주님의 기쁨되기/, 'placeholders never overwrite the original');
  assert.deepEqual(after.bulletin.week, before.week);
  assert.deepEqual(after.bulletin.committee, before.committee);
  assert.equal(W.apply(doc, { bulletin: edited, songs: '입례찬송: 새 곡' }, {}), 0, 'a second run changes nothing');
});

test('sponsors are written to the sponsors table, never the weekly scripture table (Apps Script fresh wrappers)', async () => {
  const { fakeDocument, DocumentApp } = await import('./helpers/fake-docs.mjs');
  globalThis.DocumentApp = DocumentApp;
  const P = require('../worship/google-sync/parse-bulletin.js');
  const tree = JSON.parse(readFileSync(new URL('./fixtures/google-bulletin-tree-20261129.json', import.meta.url), 'utf8'));
  const doc = fakeDocument(tree, { freshWrappers: true });
  const toTree = n => { n = n.children ? n : n; return n.children.map(c => c.type === 'TABLE' ? { t: c.children.map(r => r.children.map(cell => toTree(cell))) } : { p: c.getText() }); };
  const before = P.parseBulletin(toTree(doc.getBody())).bulletin;
  const edited = JSON.parse(JSON.stringify(before));
  edited.sponsors = [...before.sponsors, '새 협력기관'];
  W.apply(doc, { bulletin: edited, songs: '' }, {});
  const after = P.parseBulletin(toTree(doc.getBody())).bulletin;
  assert.deepEqual(after.week, before.week, 'weekly scripture table untouched');
  assert.deepEqual(after.sponsors, edited.sponsors);
});
