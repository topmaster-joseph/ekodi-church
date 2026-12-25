import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
test('2026-12-26: 주보·말씀나눔 화면만 교회 사이트 머리글·바닥글(발표·진행자·인쇄 제외)', () => {
  const js = read('worship/site-frame.js');
  assert.match(js, /doc\.querySelector\('header\.site-header #main-nav'\)/);
  assert.match(js, /doc\.querySelector\('footer\[data-ekodi-service-footer\]'\)/);
  assert.match(js, /@media print\{\.wsh-header,\.wsh-footer\{display:none!important\}\}/);
  const gate = read('worship/review-gate.js');
  assert.match(gate, /if \(!\(\(weekly && view === 'bulletin'\) \|\| sermon\)/);
  assert.match(gate, /\/ekodichurch\/worship\/site-frame\.js\?v=2026122601/);
});
