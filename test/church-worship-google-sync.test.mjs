import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const parser = require('../worship/google-sync/parse-bulletin.js');
const tree = JSON.parse(readFileSync(new URL('./fixtures/google-bulletin-tree-20261129.json', import.meta.url), 'utf8'));
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('Google 주보 original becomes the bulletin overlay fields', () => {
  const { bulletin, songs } = parser.parseBulletin(tree);
  assert.equal(bulletin.week.length, 7);
  assert.deepEqual(bulletin.week[0], ['일 11/29', '고전 15:1-11']);
  assert.ok(bulletin.announce.includes('12월 5일은 목포무지개교회와 함께 연탄봉사가 있어요.'));
  assert.deepEqual(bulletin.serve[1], ['찬양', '박은희권사']);
  assert.equal(bulletin.stats.length, 4);
  assert.deepEqual(bulletin.committee[0], ['구분', '11/15', '11/22', '11/29', '12/06', '12/13']);
  assert.equal(bulletin.sponsors.at(-1), '목포 무지개교회');
  assert.equal(bulletin.questions.length, 2);
  assert.match(bulletin.questions[0], /^내가 처음 받은 복음은 무엇이었고, 지금/);
  assert.deepEqual(bulletin.order, { 말씀봉독: '고린도전서 15:1–11', 말씀선포: '내가 받은 복음을 전하다' });
  assert.match(songs, /^경배찬양: 기뻐하며 왕께/);
  assert.match(songs, /\n파송찬송: 주의 은혜라$/);
});

test('personal health and recovery prayer lines never leave the Google 주보', () => {
  const { bulletin, dropped } = parser.parseBulletin(tree);
  assert.equal(dropped, 1);
  assert.ok(!bulletin.announce.some(a => /홍길동|회복/.test(a)));
  for (const line of ['김OO 집사의 수술을 위해', '박OO 성도 쾌유를 빕니다', '입원 중인 분들을 위해']) assert.match(line, parser.HEALTH);
  const sql = read('worship/google-sync/README.md');
  assert.match(sql, /회복\|치유/);
});

test('song titles from the original replace slots without wiping the printed ones', () => {
  const data = read('worship/bulletin-data.js');
  assert.match(data, /Nothing typed or synced yet: keep the titles printed/);
  assert.match(data, /renderOrder\(b && b\.order\)/);
  assert.match(read('worship/bulletin-editor.js'), /Keep slots this editor has no field for/);
  assert.match(read('worship/2026-11-29/index.html'), /bulletin-data\.js\?v=20261206photo/);
});

test('the Apps Script template never carries a real sync key', () => {
  const gs = read('worship/google-sync/apps-script.gs');
  assert.match(gs, /SYNC_KEY = '__EKODI_SYNC_KEY__'/);
  assert.doesNotMatch(gs, /SYNC_KEY = '[0-9a-f]{40,}'/);
});

test('the bulletin photo and its caption are picked out of the Google 주보', () => {
  const marked = JSON.parse(JSON.stringify(tree));
  let done = false;
  const mark = nodes => nodes.forEach(n => {
    if (!done && typeof n.p === 'string' && /영암 국화축제장/.test(n.p)) { n.img = 0; done = true; }
    if (n.t) n.t.forEach(r => r.forEach(mark));
  });
  mark(marked);
  assert.deepEqual(parser.parseBulletin(marked).photo, { img: 0, caption: '2026년 10월 31일, 영암 국화축제장에서' });
  assert.equal(parser.parseBulletin(tree).photo, null);
  const gs = read('worship/google-sync/apps-script.gs');
  assert.match(gs, /setSharing\(DriveApp\.Access\.ANYONE_WITH_LINK, DriveApp\.Permission\.VIEW\)/);
  assert.match(gs, /'https:\/\/drive\.google\.com\/thumbnail\?id=' \+ fileId \+ '&sz=w1600'/);
});
