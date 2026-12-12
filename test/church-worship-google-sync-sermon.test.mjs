import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const parser = require('../worship/google-sync/parse-sermon.js');
const tree = JSON.parse(readFileSync(new URL('./fixtures/google-sermon-tree-20261206.json', import.meta.url), 'utf8'));
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('Google 설교 원고 becomes the sermon page sections', () => {
  const { sermon } = parser.parseSermon(tree);
  assert.equal(sermon.sub, '2026년 12월 6일(일) 오전 11:00 · 대림절 둘째 주일');
  assert.deepEqual(sermon.meta.slice(1), ['말씀 제목: 슬프다 이 성이여', '말씀나눔: 정찬균 목사']);
  assert.equal(sermon.sections[0].title, '설교 한 문장');
  assert.equal(sermon.sections.at(-1).title, '마침기도');
  assert.equal(sermon.sections.length, 18);
});

test('internal checklist, placeholders and draft markers stay in the original', () => {
  const { sermon } = parser.parseSermon(tree);
  const text = JSON.stringify(sermon);
  assert.doesNotMatch(text, /확인필요|초안|□/);
  assert.ok(!sermon.sections.some(s => /예배 전 확인|봉사 예정|이번 주 매일묵상/.test(s.title)));
  const pending = parser.parseSermon([{ p: 'x', h: 2 }, { p: '김OO 집사 수술 회복을 위해 기도해 주세요' }, { p: '본문 설명' }]);
  assert.deepEqual(pending.sermon.sections[0].paras, ['본문 설명']);
  assert.equal(pending.dropped, 1);
});

test('sermon pages load the synced original; Apps Script syncs both documents', () => {
  for (const d of ['2026-11-29', '2026-12-06']) assert.match(read(`worship/${d}/sermon/index.html`), /sermon-data\.js\?v=20261206" data-date="/);
  const page = read('worship/sermon-data.js');
  assert.match(page, /select=sermon&service_type=eq\.sunday/);
  assert.doesNotMatch(page, /innerHTML = .*sermon\.(sub|meta)\b(?!.*esc)/);
  const gs = read('worship/google-sync/apps-script.gs');
  assert.match(gs, /church_worship_sync_sources/);
  assert.match(gs, /church_worship_sync_sermon/);
  assert.match(gs, /SYNC_KEY = '__EKODI_SYNC_KEY__'/);
});

test('presentation slides follow synced song titles, scripture and sermon title', () => {
  const worship = read('worship/2026-12-06/worship.js');
  assert.match(worship, /window\.EkodiWorshipSlides=\{/);
  assert.match(worship, /sermonTitleOverride\|\|SERMON_TITLES\[sermonLanguage\]/);
  const data = read('worship/bulletin-data.js');
  assert.match(data, /renderSlides\(songs, b && b\.order\)/);
  assert.match(read('worship/2026-12-06/index.html'), /worship\.js\?v=20261208-menu/); // 2026-12-08 menu layout bump
});
