import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('공동의회 세부 탭은 누른 내용만 보여 주고, 인쇄에는 전체가 나온다', () => {
  const js = read('assembly/2026/assembly.js'), css = read('assembly/2026/assembly.css');
  assert.match(js, /s\.hidden = s\.id !== id/);
  assert.match(js, /\$\('assembly-nav'\)\.addEventListener\('click', onSection\)/);
  assert.match(js, /showSection\(current\);\n    toolbar\(\);/, '저장·새로고침 뒤에도 보던 탭 유지');
  assert.match(css, /@media screen\{\.as-sec\[hidden\]\{display:none!important\}\}/);
  assert.match(css, /@media print\{\.as-sec\[hidden\]\{display:block!important\}\}/);
});
test('사이트관리 세부 메뉴는 묶음 탭 줄에서 바로 열린다(공통 두 단 메뉴와 겹치지 않음)', () => {
  const js = read('my/admin-adopt.js');
  assert.match(js, /host\.__ekodiHubItems/);
  assert.match(js, /host\.__ekodiHubOpenKey\(i\.key\)/);
  assert.match(js, /new MutationObserver\(syncSelected\)\.observe\(hubFrame/);
  assert.match(read('my/styles.css'), /\[data-church-flat\] \.ekodi-admin-hub__items/);
});
