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

test('admin buttons follow the shared EKODI site access check as well as church RPCs (display only)', () => {
  const js = read('church-account-header.js');
  assert.match(js, /workspace-api\/v1\/site-chrome\/access\?subject_key=ekodi-church/);
  assert.match(js, /chrome\?\.platformAdmin === true/);
  assert.match(js, /chrome\?\.canManage === true/);
  assert.match(js, /platformAdmin\.textContent = '전체관리'/);
  assert.match(js, /siteAdmin\.textContent = '사이트관리'/);
  assert.match(js, /document\.querySelector\('\[data-church-account\]'\)\) return/, 'never mounted twice');
});
