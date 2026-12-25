// 2026-12-26 소유자 지시: 주보설정은 언제 열어도 정확한 주일(한국시간)을 연다. 새벽에 토요일로 밀리던 오류의 재발 방지.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const src = read('mypage/bulletin-sheet.js');
const nextSunday = vm.runInNewContext('(' + src.match(/function nextSunday[\s\S]*?\n  \}/)[0] + ')', { Date });

test('한국시간 새벽·낮·주일 당일·자정 직후 모두 정확한 주일', () => {
  const at = iso => nextSunday(Date.parse(iso + '+09:00'));
  assert.equal(at('2026-12-26T02:53:00'), '2026-12-27');
  assert.equal(at('2026-12-27T00:01:00'), '2026-12-27');
  assert.equal(at('2026-12-27T08:59:00'), '2026-12-27');
  assert.equal(at('2026-12-27T23:59:00'), '2026-12-27');
  assert.equal(at('2026-12-28T00:00:00'), '2027-01-03');
});
test('두 주 동안 매시간 확인해도 늘 일요일이고 지난 날짜가 아니다', () => {
  for (let h = 0; h < 24 * 14; h++) {
    const now = Date.parse('2026-12-26T00:00:00+09:00') + h * 3600e3, day = nextSunday(now);
    assert.equal(new Date(day + 'T00:00:00Z').getUTCDay(), 0, day);
    assert.ok(day >= new Date(now + 9 * 3600e3).toISOString().slice(0, 10));
  }
});
test('화면은 이 계산만 쓰고, 고친 파일을 새로 받는다', () => {
  assert.match(src, /return nextSunday\(\);/);
  assert.doesNotMatch(src, /getDay\(\)/);
  assert.match(read('my/prep-tab.js'), /bulletin-sheet\.js\?v=2026122602/);
});
