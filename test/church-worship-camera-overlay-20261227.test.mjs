import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const c = readFileSync('worship/camera-overlay.js', 'utf8');
test('2026-12-27: 발표 화면 카메라는 오른쪽 아래가 기본이고 진행화면에서 켜고 옮긴다', () => {
  assert.match(c, /DEFAULTS = \{ x: 1, y: 1,/);
  for (const t of ['카메라 보이기', '카메라 숨기기', '오른쪽 아래로', '원형']) assert.ok(c.includes(t), t);
  assert.match(c, /setPointerCapture/);
  assert.match(c, /data-blackout=true\] \.cam-box/); // 「화면 가리기」 때 카메라도 가린다
});
test('카메라 영상은 창끼리만 주고받고 외부로 보내지 않는다', () => {
  assert.doesNotMatch(c, /fetch\(|WebSocket|iceServers|MediaRecorder|audio:/);
});
test('진행화면·스크린·9:16 에서만 불러온다', () => {
  assert.match(readFileSync('worship/review-gate.js', 'utf8'), /operator\|stage\|vertical[\s\S]{0,320}camera-overlay\.js\?v=2026122802/);
});
