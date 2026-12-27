import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
test('2026-12-25: 주일모임 진행자 화면은 3단(예배순서 · 지금/다음 화면 · 설교 원고/방송실/진행 안내)', () => {
  const js = read('worship/presenter.js');
  assert.match(js, /get\('view'\) !== 'operator'/);
  assert.match(js, /picker\.value = String\(i\); picker\.dispatchEvent\(new Event\('change'\)\)/);
  assert.match(js, /data-p3="sermon" aria-selected="true">설교 원고<\/button><button type="button" role="tab" data-p3="studio"/);
  assert.match(js, /\/live\/church\/\?mode=studio&activity=sunday&embed=church-mypage/);
  assert.match(js, /grid-template-columns:220px minmax\(0,1fr\) minmax\(320px,30vw\)/);
  assert.match(read('worship/review-gate.js'), /\/ekodichurch\/worship\/presenter\.js\?v=20261[0-9]+/);
});
