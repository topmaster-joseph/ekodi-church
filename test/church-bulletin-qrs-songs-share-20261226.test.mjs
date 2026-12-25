import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
test('2026-12-26: 주보 매 페이지 왼쪽 위 홈페이지 QR·오른쪽 위 참여 체크 QR, 공유 링크는 찬양곡 부분만', () => {
  const d = read('worship/bulletin-data.js');
  assert.match(d, /const heads = \[\.\.\.pages\.querySelectorAll\('\.bp-sheet \.bp-head'\)\];/);
  assert.match(d, /qr\(head, 'bp-home-qr', HOME_URL, '홈페이지', 'left'/);
  assert.match(d, /qr\(head, 'bp-checkin', checkin, '참여 체크', 'right'/);
  const e = read('worship/bulletin-editor.js');
  assert.match(e, /get\('edit'\) === 'songs'/);
  assert.match(e, /\.be-body > div\[hidden\]\{display:none!important\}/);
});
