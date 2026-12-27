import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ed = readFileSync('worship/bulletin-editor.js', 'utf8');
const data = readFileSync('worship/bulletin-data.js', 'utf8');
test('2026-12-27: 주보 대표기도·예배위원표는 예배위원 배정에서 자동 입력, 수정 시 배정도 갱신', () => {
  assert.match(ed, /data-be="prayer"/);
  assert.match(ed, /table=church_worship_committee&from=/);
  assert.match(ed, /function applyCommittee\(\)/);
  assert.match(ed, /savePrayerToRoster\(bulletin\.prayer\)/);
  assert.match(ed, /void syncCommittee\(\)/);
  assert.match(data, /b\.prayer\.trim\(\)/);
});
