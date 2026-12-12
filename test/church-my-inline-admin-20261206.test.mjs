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
  assert.equal((html.match(/href="\/live\/church\/"/g) || []).length, 1, 'EKODI Live appears once (실시간 연결)');
  const admin = read('my/admin-tab.js');
  assert.match(admin, /\/ekodichurch\/admin\/\?embed=my/);
  assert.match(admin, /a\.role === 'tenant_admin'/);
  assert.match(admin, /getElementById\('adminMembership'\)/);
});
