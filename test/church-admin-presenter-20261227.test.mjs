import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const s = readFileSync('my/admin-adopt.js', 'utf8');
test('2026-12-27: 사이트관리 예배 세부 메뉴에 진행화면(이번 주일 view=operator)', () => {
  assert.match(s, /'예배위원', '진행화면'\]/);
  assert.match(s, /\/\?view=operator/);
  assert.match(s, /findSunday[\s\S]{0,700}method: 'HEAD'/); // 다음 주일 자료가 없으면 최근 주일
  assert.match(s, /if \(!praiseOnly && !bar\.querySelector\('\[data-church-presenter\]'\)\)/);
});
