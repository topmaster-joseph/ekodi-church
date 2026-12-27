import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const WO = createRequire(import.meta.url)('../praise/order.js');
const show = (songs, type = 'sunday') => WO.withFixed(WO.parseSongs(songs), type).map(i => i.section + ':' + i.title);
test('2026-12-27: 입례·회개·결단찬송은 빈 자리에만 매주 같은 곡으로 들어간다', () => {
  const all = ['입례찬송:예수 우리 왕이여', '회개찬송:나 주님의 기쁨되기 원하네', '결단찬송:나의 갈 길 다 가도록'];
  assert.deepEqual(show(''), all);
  assert.deepEqual(show('결단찬송: 확인필요'), all);
  assert.deepEqual(show('경배찬양: 가\n결단찬송: 다른 곡').sort(), ['경배찬양:가', '결단찬송:다른 곡', all[0], all[1]].sort());
  assert.equal(show('결단찬양: 다른 곡').filter(s => s.startsWith('결단')).length, 1);
  assert.deepEqual(show('', 'saturday'), []);
});
