import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../worship/2026-12-31/index.html',import.meta.url),'utf8');
test('New Year\'s Eve gathering page keeps the announced time and the approved common scripture',()=>{
  assert.match(html,/2026년 12월 31일\(목\) 밤 11시 30분/);
  assert.match(html,/요한삼서 1:1–15/);
  assert.match(html,/진리 안에서 행하는 기쁨/);
  assert.equal((html.match(/<li value="/g)||[]).length,21);
  assert.doesNotMatch(html,/assembly\/2026/);
});
