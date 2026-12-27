import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('2026-12-27: 지난 주보 QR(w=지난 주일)은 이번 주일로 맞춘다', () => {
  const s = readFileSync('my/worship-checkin.js', 'utf8');
  assert.match(s, /if \(date < current\)/);
  assert.match(s, /history\.replaceState/);
  assert.match(readFileSync('my/index.html', 'utf8'), /worship-checkin\.js\?v=20261227/);
});
