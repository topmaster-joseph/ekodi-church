// 2026-12-26 소유자 지시: 휴대폰 주보 편집 화면 개선, 하단 계좌 안내는 왼쪽·오른쪽 칸 중앙.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('주보 하단 계좌 안내는 어느 화면에서나 두 칸 중앙에 놓인다', () => {
  const js = read('worship/bulletin-data.js');
  assert.match(js, /\.bp-sheet footer\.bp-foot\{display:grid!important;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)!important/);
  assert.match(js, /text-align:center/);
});

test('주보 편집 화면은 인쇄 폭으로 휴대폰 화면을 넓히지 않는다', () => {
  const js = read('mypage/bulletin-sheet.js');
  const css = read('mypage/styles.css');
  assert.match(css, /\.sheet-host\{contain:inline-size/);
  assert.match(js, /if \(!box\.clientWidth\) return;/);
  assert.match(js, /classList\.toggle\('sheet-large', phone\.matches && !printView\)/);
  assert.match(read('mypage/index.html'), /id="sheetView" hidden/);
});
