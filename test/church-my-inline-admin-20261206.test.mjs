import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('giving and attendance lists show in place, scoped to their tab', () => {
  const html = read('my/index.html');
  assert.match(html, /id="inlineGiving"/);
  assert.match(html, /id="inlineAttendance"/);
  assert.doesNotMatch(html, /나의 헌금내역<\/strong>|나의 예배·모임 출결 열기|나의 출결 통계 보기/);
  const inline = read('my/inline-pages.js');
  assert.match(inline, /script\.dataset\.root = page\.slot/);
  for (const app of ['my/giving/app.js', 'my/attendance/app.js']) {
    const js = read(app);
    assert.match(js, /^\(\(\)=>\{/);
    assert.match(js, /ROOT\.querySelector\('#'\+CSS\.escape\(id\)\)/);
  }
});

test('manager tools live in one 교회 관리 tab, no duplicate menus', () => {
  const html = read('my/index.html');
  assert.equal((html.match(/mode=studio/g) || []).length, 1, '방송 준비실 appears once (예배·방송 > 실시간 연결)');
  assert.equal((html.match(/id="presenceAdminLink"/g) || []).length, 1);
  assert.equal((html.match(/href="\/live\/church\/"/g) || []).length, 0, '2026-12-20: 마이페이지는 교인 메뉴만 — 시청 링크는 머리글 「예배·방송」에서');
  const admin = read('my/admin-tab.js');
  // SITE-ADMIN-HUB-001: 메뉴·권한은 에코디 공통 모듈(site-chrome/access)이 정하고, 이 탭은 표시만.
  assert.match(admin, /ekodi:site-admin-hub/);
  assert.match(admin, /detail\.subject !== 'ekodi-church'/);
  assert.match(admin, /getElementById\('adminMembership'\)/);
  assert.doesNotMatch(admin, /fetch\(|innerHTML/);
  assert.match(html, /data-ekodi-site-admin-hub="ekodi-church"/);
  assert.match(html, /<script src="\/shell\/site-admin-hub\.js\?v=[^"]+" defer><\/script>/);
  assert.match(html, /<strong>사이트관리<\/strong>/);
});
