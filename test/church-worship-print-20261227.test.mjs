// 2026-12-27 소유자 지시: 주보를 인쇄하면 QR·주소·교회명 머리글과 바닥글이 매 장에 함께 나온다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const js = readFileSync(new URL('../worship/bulletin-data.js', import.meta.url), 'utf8');

test('인쇄 규칙이 주보 머리글을 다시 보이게 하고 사이트 머리글·바닥글만 숨긴다', () => {
  assert.match(js, /@media print\{'\s*\+ '\.bp-sheet header\.bp-head\{display:grid!important/);
  assert.match(js, /body>:not\(main\):not\(#_#_\),main>:not\(\.bulletin\):not\(#_#_\),\.bulletin>:not\(\.bp-pages\):not\(#_#_\)\{display:none!important\}/);
  assert.match(js, /\.bp-sheet footer\.bp-foot\{display:grid!important/);
});

test('주보는 A4 가로 한 장에 한 면씩, 마지막 뒤에 빈 장이 붙지 않는다', () => {
  assert.match(js, /@page\{size:A4 landscape;margin:5mm\}/);
  assert.match(js, /\.bp-frame:last-child\{break-after:auto\}/);
});
