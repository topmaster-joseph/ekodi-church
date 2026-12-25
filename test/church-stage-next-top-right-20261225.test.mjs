import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('2026-12-25: 발표 화면 「다음 →」은 항상 오른쪽 위(모든 주간 화면 공통 review-gate.js)', () => {
  const js = readFileSync(new URL('../worship/review-gate.js', import.meta.url), 'utf8');
  assert.match(js, /next\.classList\.add\('stage-next-top'\);\n\s*stage\.appendChild\(next\);/);
  assert.match(js, /body\[data-view=stage\] #next\.stage-next-top,body\[data-view=vertical\] #next\.stage-next-top,#presentation:fullscreen #next\.stage-next-top\{position:fixed;top:max\(10px/);
});
