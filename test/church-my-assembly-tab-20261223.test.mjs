import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const html = read('my/index.html'), inline = read('my/assembly-inline.js'), page = read('assembly/2026/assembly.js');

test('마이페이지 「공동의회」 탭이 자료를 그릴 자리를 모두 갖추고 처음 열 때 불러온다', () => {
  assert.match(html, /data-member-tab="assembly" aria-controls="panel-assembly"/);
  for (const id of ['title', 'lead', 'meta', 'draft', 'nav', 'content']) assert.equal(html.split(`id="assembly-${id}"`).length, 2, id);
  assert.match(html, /assembly-inline\.js\?v=/);
  assert.match(inline, /if \(loaded \|\| panel\.hidden\) return/);
  assert.match(inline, /dataset\.view = 'member'/);
});
test('수정은 사이트관리 안 프레임에서만 열리고, 교인 화면·전체 화면은 보기만 한다', () => {
  const member = html.slice(html.indexOf('id="panel-assembly" '), html.indexOf('id="panel-devotion"'));
  assert.doesNotMatch(member, /assembly-editbar|assembly-edit/);
  const admin = html.slice(html.indexOf('id="churchAdminExtras"'), html.indexOf('id="siteAdminHub"'));
  assert.match(admin, /id="tab-assembly-edit"[^>]*hidden>공동의회 수정</);
  assert.match(admin, /data-assembly-src="\/ekodichurch\/assembly\/2026\/\?embed=my&amp;edit=1" hidden/);
  assert.match(page, /window\.top === window \|\| q\.get\('embed'\) !== 'my' \|\| q\.get\('edit'\) !== '1'/);
  assert.match(page, /if \(!EDIT_MODE\) \{ bar\.hidden = true; bar\.innerHTML = ''; return; \}/);
  assert.match(page, /if \(!EDIT_MODE\) \{[^\n]*return; \}\n    \$\('assembly-content'\)\.addEventListener\('click', onEditClick\)/);
  assert.match(read('my/admin-adopt.js'), /pair\('tab-assembly-edit', 'panel-assembly-edit'\)/);
  assert.match(read('my/assembly-edit-tab.js'), /me\?\.authenticated === true && me\.manage === true/);
});
test('저장하면 열린 교인 화면이 따라 바뀌고, 프레임은 같은 사이트에서만 허용된다', () => {
  assert.match(page, /channel\?\.postMessage\('saved'\)/);
  assert.match(page, /channel\?\.addEventListener\('message', refresh\)/);
  const headers = read('_headers');
  assert.match(headers.slice(headers.indexOf('/assembly/*')), /^\/assembly\/\*\n  ! Content-Security-Policy\n  Content-Security-Policy: [^\n]*frame-ancestors 'self'/);
});
