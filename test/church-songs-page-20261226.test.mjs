import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const page = readFileSync('worship/songs/index.html', 'utf8');
const js = readFileSync('worship/songs/songs.js', 'utf8');
const editor = readFileSync('worship/bulletin-editor.js', 'utf8');
const data = readFileSync('worship/bulletin-data.js', 'utf8');
test('찬양곡 설정 전용 화면: 곡별/한꺼번에 입력, 주보 없음', () => {
  assert.match(page, /곡별로 입력/); assert.match(page, /한꺼번에 입력/);
  assert.match(page, /noindex/); assert.doesNotMatch(page, /bp-sheet/);
  assert.match(js, /칸에 나누어 넣었습니다/); assert.match(js, /songLinks/);
  assert.match(js, /docs\\\.google\\\.com\\\/presentation/);
  assert.doesNotMatch(js, /storage\/v1\/object/); // 악보 파일 업로드 없음
});
test('공유 버튼은 전용 화면 주소를 보낸다', () => {
  assert.match(editor, /'\/ekodichurch\/worship\/songs\/'/);
  assert.doesNotMatch(editor, /pathname \+ '\?edit=songs'/);
  assert.match(editor, /songLinks\) \|\| \{\}/);
});
test('곡명 없는 찬양 슬라이드에 곡명 자막', () => {
  assert.match(data, /songCap/); assert.match(data, /slide-song-cap/);
});
test('2026-12-27: 하나의 고정 주소에서 다가오는 모임·날짜 선택', () => {
  assert.match(page, /id="sgPick"/);
  assert.match(js, /saturday: \{ name: '토요모임'/);
  assert.match(js, /service_date=gte\./);
  assert.match(js, /history\.replaceState/);
});
test('2026-12-27: 로그인 상태 항상 표시, 공용 토큰 사용, 권한 없음 안내', () => {
  assert.match(js, /ekodi-auth-token/); assert.match(js, /ekodi-church-pastor-session/);
  assert.match(js, /다른 계정으로 로그인/); assert.match(page, /id="sgLoginMsg"/);
});
