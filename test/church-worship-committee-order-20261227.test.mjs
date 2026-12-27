// 2026-12-27 소유자 지시: 예배위원표는 이번 주가 왼쪽에서 두 번째, 대표기도는 표의 해당 일자 이름으로 자동 입력.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const js = readFileSync(new URL('../worship/bulletin-data.js', import.meta.url), 'utf8');
const src = js.match(/function arrangeCommittee\(table, day\) \{[\s\S]*?\n  \}\n/)[0];
const arrange = new Function(src + 'return arrangeCommittee;')();
const table = [['구분', '12/06', '12/13', '12/20', '12/27', '01/03'], ['경배찬양', '박은희', '박은희', '박은희', '박은희', '박은희'], ['대표기도', '정진', '정성', '정찬균', '박은희', '확인필요'], ['식사준비', '박은희', '박은희', '박은희', '박은희', '']];

test('이번 주가 「구분」 바로 옆 칸에 오고 다음 4주가 이어진다', () => {
  const out = arrange(table, '2026-12-27');
  assert.deepEqual(out[0], ['구분', '12/27', '01/03', '01/10', '01/17', '01/24']);
  assert.deepEqual(out[2], ['대표기도', '박은희', '정결', '정진', '정성', '정결']);
  assert.deepEqual(out[1].slice(1), Array(5).fill('박은희'));
  assert.deepEqual(arrange(out, '2026-12-27'), out, '다시 정렬해도 같다');
});
test('저장된 이름이 기본 순서보다 우선하고, 다음 주에는 다음 주가 두 번째 칸이 된다', () => {
  const t = table.map(r => [...r]); t[2][5] = '홍길동';
  const out = arrange(t, '2027-01-03');
  assert.equal(out[0][1], '01/03'); assert.equal(out[2][1], '홍길동');
});
test('정해지지 않은 이름은 지어내지 않고, 지난 주보는 그대로 둔다', () => {
  const t = table.map(r => [...r]); t[2][4] = '';
  assert.equal(arrange(t, '2026-12-27')[2][1], '확인필요');
  assert.deepEqual(arrange(table, '2026-12-13'), table);
});
test('예배순서 대표기도는 예배위원표의 이번 주 이름을 쓴다', () => {
  assert.match(js, /=== '대표기도'\) \|\| \[\]\)\[col\]/);
  assert.match(js, /renderCommittee\(b && b\.committee\)/);
});
test('대표기도 이름은 가운데 칸, 오른쪽 칸은 「맡은이」(2026-12-28)', () => {
  const fn = js.match(/function showPrayer\(name\) \{[\s\S]*?\n  \}\n/)[0];
  const cells = [{ textContent: '대표기도' }, { textContent: 'Congregational Prayer' }, { textContent: '' }, { textContent: '맡은이' }];
  const tr = { children: cells, querySelector: () => cells[2] };
  new Function('document', 'slot', fn + "showPrayer('정찬균');")({ querySelectorAll: () => [tr] }, v => v);
  assert.equal(cells[2].textContent, '정찬균'); assert.equal(cells[3].textContent, '맡은이');
});
