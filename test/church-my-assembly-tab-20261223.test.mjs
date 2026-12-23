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
test('마이페이지에는 관리기능이 없고, 수정은 전체 화면에서만 한다', () => {
  assert.doesNotMatch(html, /assembly-editbar|assembly-print/);
  assert.match(page, /if \(VIEW_ONLY\) \{[^\n]*return; \}\n    \$\('assembly-content'\)\.addEventListener\('click', onEditClick\)/);
  assert.match(read('assembly/2026/index.html'), /id="assembly-editbar"/);
});
