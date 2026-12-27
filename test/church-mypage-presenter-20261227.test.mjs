import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('2026-12-27: 진행화면은 마이페이지 안 3단(원고·PPT·방송화면)', () => {
  const p = readFileSync('worship/presenter.js', 'utf8');
  assert.match(p, /get\('embed'\) === 'mypage'/);
  assert.match(p, /p3-manuscript/); assert.match(p, /p3-broadcast/);
  const a = readFileSync('my/admin-adopt.js', 'utf8');
  assert.match(a, /view=operator&embed=mypage/);
  assert.match(a, /church-presenter-inline/);
  assert.doesNotMatch(a, /window\.open\('\/ekodichurch\/worship\//);
});
