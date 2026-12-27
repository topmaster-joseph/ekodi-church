import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const d = readFileSync('worship/broadcast-dock.js', 'utf8');
test('라이브방송 열기: 슬라이드 아래 방송 설정, 슬라이드가 방송 화면', () => {
  assert.match(d, /getElementById\('cameraSource'\)/);
  assert.match(d, /source\.srcObject = feed/);
  assert.match(d, /html:not\(\.slides-on\) \.compact-panel #goLiveButton/); // 슬라이드 연결 전 방송 금지
});
test('방송 시작은 사람이 누른다. 방송 중에는 닫히지 않는다', () => {
  assert.doesNotMatch(d, /goLiveButton'?\)?\.click|endLiveButton'?\)?\.click/);
  assert.match(d, /if \(live\(\)\) \{ say\('방송 중입니다/);
});
test('review-gate 가 진행화면에서만 불러온다', () => assert.match(readFileSync('worship/review-gate.js', 'utf8'), /broadcast-dock\.js\?v=2026122801/));
