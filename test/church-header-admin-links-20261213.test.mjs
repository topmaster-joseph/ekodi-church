import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('every church user page with the shared shell gets the account header (전체관리·사이트관리)', () => {
  const shell = read('church-shell.js');
  assert.match(shell, /function mountAccountControls\(\)/);
  assert.match(shell, /\/ekodichurch\/church-account-header\.js/);
  assert.match(shell, /\/ekodichurch\/church-account-header\.css/);
  assert.match(shell, /ekodichurch\\\/admin/, 'not on admin pages');
  assert.ok(shell.indexOf('mountAccountControls();') < shell.indexOf('if (isHome) return;'), 'home and subpages alike');
});

test('admin buttons left the church header for 마이페이지 바로가기 (display only, server-checked)', () => {
  const js = read('church-account-header.js');
  assert.match(js, /workspace-api\/v1\/site-chrome\/access\?subject_key=ekodi-church/);
  assert.match(js, /signed\.append\(name, logout\);/, '머리글은 사용자명·로그아웃만');
  assert.match(js, /quick\.append\(qtin, sosik, platformAdmin, siteAdmin\);/);
  assert.match(js, /name\.href = '\/ekodichurch\/my\/';/);
  assert.match(js, /document\.querySelector\('\[data-church-account\]'\)\) return/, 'never mounted twice');
  const my = read('my/index.html');
  assert.match(my, /id="tab-admin" role="tab" data-member-tab="admin"[^>]*hidden>/);
});
