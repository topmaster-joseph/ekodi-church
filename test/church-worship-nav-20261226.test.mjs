import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
test('2026-12-26: QR 「참여 체크」, 예배 준비 접기 메뉴 없이 같은 줄 탭, 메뉴에 「바로 편집」', () => {
  assert.match(read('worship/bulletin-data.js'), /cap\.textContent = '참여 체크';/);
  const gate = read('worship/review-gate.js');
  assert.match(gate, /prep\.querySelectorAll\('\.mode-nav-prep-links a'\)\.forEach\(a => main\.append\(a\)\);/);
  assert.match(gate, /prep\.remove\(\);/);
  const ed = read('worship/bulletin-editor.js');
  assert.match(ed, /b\.dataset\.navEdit = '1'; b\.className = 'nav-edit'; b\.textContent = '✎ 바로 편집';/);
});
