import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const s = readFileSync('my/admin-roster.js', 'utf8');
test('2026-12-27: 예배위원 기본값과 대표기도 순환', () => {
  assert.match(s, /예배안내: '박은희', 식사준비: '박은희', 예배인도: '정찬균', 말씀선포: '정찬균'/);
  assert.match(s, /start: '2027-01-03', order: \['정결', '정진', '정성'\]/);
  const fn = new Function('ROLES', s.match(/const DEFAULTS[\s\S]*?\n  async function fillDefaults/)[0].replace(/async function fillDefaults$/, '') + 'return defaultFor;')([]);
  assert.equal(fn('2027-01-03', '대표기도'), '정결');
  assert.equal(fn('2027-01-10', '대표기도'), '정진');
  assert.equal(fn('2027-01-17', '대표기도'), '정성');
  assert.equal(fn('2027-01-24', '대표기도'), '정결');
  assert.equal(fn('2026-12-27', '대표기도'), '');
  assert.equal(fn('2027-01-03', '식사준비'), '박은희');
});
