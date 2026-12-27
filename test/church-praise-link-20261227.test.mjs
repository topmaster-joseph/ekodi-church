import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
test('2026-12-27: 찬양설정은 /church/praise·/mission/praise만 — worship/songs 삭제', () => {
  assert.equal(existsSync('worship/songs'), false);
  const editor = readFileSync('worship/bulletin-editor.js', 'utf8');
  assert.match(editor, /https:\/\/ekodi\.kr\/church\/praise/);
  assert.doesNotMatch(editor, /worship\/songs/);
});
