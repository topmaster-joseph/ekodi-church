import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('2026-12-27: 헌금/출결은 가장 최신 로그인 세션을 쓴다', () => {
  for (const f of ['my/giving/app.js', 'my/attendance/app.js']) {
    const s = readFileSync(f, 'utf8');
    assert.match(s, /list\.sort\(\(a,b\)=>Number\(b\.expiresAt\|\|0\)-Number\(a\.expiresAt\|\|0\)\)/, f);
  }
  assert.match(readFileSync('my/inline-pages.js', 'utf8'), /v: '20261227'/);
});
