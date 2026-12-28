// 2026-12-28 소유자 신고: 방송설정과 진행화면이 동시에 떠 있었다. 진행화면도 다른 교회 화면과 서로 닫아 준다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const s = readFileSync(new URL('../my/admin-adopt.js', import.meta.url), 'utf8');
test('진행화면을 열면 열려 있던 교회 화면을 먼저 접는다', () => {
  const click = s.slice(s.indexOf("go.addEventListener('click'"));
  assert.ok(click.indexOf('select(null)') > 0 && click.indexOf('select(null)') < click.indexOf('setPresenter(true)'));
});
test('교회 화면을 열면 진행화면과 그 선택 표시를 함께 끈다', () => {
  assert.match(s, /function select\(btn\) \{\n\s+if \(btn\) setPresenter\(false\);/);
  assert.match(s, /\[data-church-presenter\]'\)\?\.setAttribute\('aria-selected', String\(presenterOn\)\)/);
});
test('회의록은 「기타」가 아니라 「행정」에 둔다', () => assert.match(s, /\['행정', \[[^\]]*'회의록'/));
