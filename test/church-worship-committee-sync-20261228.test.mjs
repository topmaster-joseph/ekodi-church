// 2026-12-28 소유자 지시: 사이트관리 예배위원 ↔ 주보 예배위원표 일자별 일치, 예배순서에도 해당 일자 위원 표시.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const data = read('worship/bulletin-data.js'), admin = read('my/admin-roster.js');
const head = ['구분', '12/27', '01/03'];

test('주보에서 고친 칸만, 연도를 넘겨도 맞는 날짜로 배정에 보낸다', () => {
  const src = data.match(/const ROSTER_ROLES[\s\S]*?\n  \}\n(?=  async function pushRoster)/)[0];
  const f = new Function('slot', 'date', src + 'return committeeChanges;')(v => String(v || '').replace(/[*\s]/g, ''), '2026-12-27');
  const out = f([head, ['대표기도', '박은희', '정결'], ['기타', 'a', 'b']], [head, ['대표기도', '박은희', '정찬균'], ['기타', 'x', 'b']]);
  assert.deepEqual(out.map(o => [o.service_date, o.role, o.person_name]), [['2027-01-03', '대표기도', '정찬균']]);
  assert.deepEqual(f([head, ['대표기도', '박은희', '정결']], [head, ['대표기도', '', '확인필요']]), []);
});
test('배정을 바꾸면 주보 표의 같은 날짜·역할 칸만 바뀐다', () => {
  const src = admin.match(/function withName\([\s\S]*?\n  \}\n/)[0];
  const f = new Function('mdOf', src + 'return withName;')(d => d.slice(5).replace('-', '/'));
  const t = [head, ['대표기도', '박은희', '정결'], ['식사준비', '박은희', '박은희']];
  assert.deepEqual(f(t, '2027-01-03', '대표기도', '정찬균')[1], ['대표기도', '박은희', '정찬균']);
  assert.equal(f(t, '2026-12-27', '대표기도', '박은희'), null);
  assert.deepEqual(f(t, '2027-01-10', '대표기도', '정진')[0], [...head, '01/10']);
  assert.equal(t[1][2], '정결', '원본 표는 그대로');
});
test('예배순서 인도자·설교자 칸은 그 주일 위원 이름을 쓴다', () => {
  assert.match(data, /nameOf\('예배인도'\)/); assert.match(data, /nameOf\('말씀선포'\)/);
});
