import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const html = read('assembly/2026/index.html');
const js = read('assembly/2026/assembly.js');
const data = JSON.parse(read('assembly/2026/assembly.json'));
const sum = (rows, k) => rows.reduce((t, r) => t + r[k], 0);

test('assembly page is member-facing, not indexed, and uses only same-origin scripts', () => {
  assert.match(html, /<meta name="robots" content="noindex,nofollow,noarchive">/);
  const srcs = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map(m => m[1]);
  assert.ok(srcs.length >= 2);
  for (const s of srcs) assert.ok(s.startsWith('/ekodichurch/') || s === '/points-presence-boot.js' || s === '/sosik/embed.js', s); // + same-origin EKODI newsletter module (2026-12-12) // same-origin EKODI points boot (#6739)
  assert.doesNotMatch(html, /<script(?![^>]*src=)[^>]*>/);
  assert.match(js, /const STATIC = '\/ekodichurch\/assembly\/2026\/assembly\.json'/);
  assert.match(html, /<title>2026년 제3회 공동의회 \| 에코디교회<\/title>/);
  assert.equal(data.title, '2026년 에코디교회 제3회 공동의회');
});

test('2026 budget balances and matches the 13,200,000 total presented to the presbytery', () => {
  const b = data.budget2026;
  assert.equal(sum(b.income, 'budget'), 13200000);
  assert.equal(sum(b.expense, 'budget'), 13200000);
});

test('unverified 2026 actuals stay null so the page shows 확인필요 instead of guessing', () => {
  for (const r of [...data.budget2026.income, ...data.budget2026.expense]) assert.equal(r.actual, null, r.item);
  assert.match(js, /확인필요/);
});

test('2027 budget proposal balances and its prior-year column equals the 2026 budget', () => {
  const b = data.budget2027;
  assert.equal(sum(b.income, 'amount'), sum(b.expense, 'amount'));
  assert.equal(sum(b.income, 'amount'), 12000000);
  assert.equal(sum(b.income, 'prev'), sum(data.budget2026.income, 'budget'));
  assert.equal(sum(b.expense, 'prev'), sum(data.budget2026.expense, 'budget'));
  for (const r of [...b.income, ...b.expense]) assert.ok(Number.isInteger(r.amount) && r.amount >= 0, r.item);
});

test('meeting date stays marked as a proposal until confirmed; final settlement deferred to February', () => {
  assert.equal(data.meeting.dateConfirmed, false);
  assert.equal(data.status, 'draft');
  assert.ok(data.agenda.some(a => /2026년 결산 승인 공동의회 일정/.test(a.title)));
  assert.equal(data.plan2027.monthly.length, 12);
});

test('no personal data beyond the public church contact is published', () => {
  const all = JSON.stringify(data) + html;
  assert.doesNotMatch(all, /생년월일|건강보험|소득증명|355-0088|배우자/);
});

test('board data is trusted only when the server serves assembly as a manager-only official category', () => {
  assert.match(js, /posts\?category=assembly/);
  assert.match(js, /serverReady = list\?\.categoryId === 'assembly'/);
  assert.match(js, /item\.categoryId !== 'assembly'/);
  assert.match(js, /d\.assemblyId === ASSEMBLY_ID/);
  assert.equal(data.assemblyId, '2026-3');
});

test('editing is offered only to server-verified board managers and saves to the assembly category', () => {
  assert.match(js, /me\?\.authenticated === true && me\.manage === true && MANAGER_ROLES\.includes\(me\.role\)/);
  assert.match(js, /MANAGER_ROLES = \['owner', 'admin', 'moderator'\]/);
  assert.match(js, /categoryId: 'assembly'/);
  assert.match(js, /status === 401 \|\| r\.status === 403/);
  assert.ok(JSON.stringify(data).length < 19000, 'fits the board body limit');
});

test('edited text is read back as text and always escaped when rendered', () => {
  assert.match(js, /el\.textContent\.replace/);
  assert.doesNotMatch(js, /innerHTML\s*=\s*[a-z]+\.textContent(?!\))/);
  assert.match(js, /const T = \(path, value[^\n]*esc\(value\)/);
});

test('homepage notice and schedule use the existing official categories without duplicates', () => {
  assert.match(js, /p\.categoryId === 'notice' && p\.title === noticeTitle/);
  assert.match(js, /p\.categoryId === 'schedule' && p\.title === d\.title/);
  assert.match(js, /JSON\.stringify\(\{date: d\.meeting\.date, time: d\.meeting\.time, venue:/);
  assert.match(data.meeting.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(data.meeting.time, /^\d{2}:\d{2}$/);
});

test('print layout hides navigation, editing and the shared footer', () => {
  const css = read('assembly/2026/assembly.css');
  assert.match(css, /@page\{size:A4/);
  assert.match(css, /footer\.site-footer\.church-footer\[data-ekodi-service-footer\]\{display:none!important\}/);
  assert.match(css, /\.assembly-editbar/);
});

test('12/06 bulletin announces the 12/27 meeting one cycle ahead', () => {
  assert.match(read('worship/2026-12-06/index.html'), /12월 27일\(주일\) 주일모임 후 2026년 제3회 공동의회/);
  assert.match(read('worship/2026-12-06/materials.json'), /12\/27\(주일\) 주일모임 후 제3회 공동의회/);
});
