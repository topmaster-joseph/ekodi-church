import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('2026-12-26: 조작판 첫 줄 [이전][n/N][다음], 둘째 줄 [암전][전체화면], 슬라이드 공통본문 표기 제거', () => {
  const js = readFileSync(new URL('../worship/review-gate.js', import.meta.url), 'utf8');
  assert.match(js, /br\.className = 'sc-break'/);
  assert.match(js, /next\.after\(br\);/);
  assert.match(js, /br\.after\(blackout\); blackout\.after\(full\);/);
  assert.match(js, /grid-template-columns:minmax\(104px,1fr\) auto minmax\(104px,1fr\)/);
  assert.match(js, /foot\.textContent = foot\.textContent\.split\(\/\\s·\\s\/\)\[0\]/);
  assert.doesNotMatch(js, /stage-next-top/);
});
test('2026-12-25: 예배자료 메뉴에 「매일묵상」 탭 — 말씀나눔 원고의 매일묵상 단락만 보인다', () => {
  const js = readFileSync(new URL('../worship/review-gate.js', import.meta.url), 'utf8');
  assert.match(js, /a\.href = '\.\/sermon\/\?part=devotion'; a\.dataset\.devotionTab = '1'; a\.textContent = '매일묵상';/);
  assert.match(js, /const isDevotion = h => \/\^매일\\s\*묵상\//);
  assert.match(js, /new MutationObserver\(\(\) => \{ if \(apply\(\)\)/);
});
