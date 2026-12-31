import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../worship/2026-12-31/index.html',import.meta.url),'utf8');
test('New Year\'s Eve gathering page keeps the announced time and the 2027-01-01 common scripture (owner 2026-12-31)',()=>{
  assert.match(html,/2026년 12월 31일\(목\) 밤 11시 30분/);
  assert.match(html,/열왕기상 1:1–10/);
  assert.match(html,/스스로 높여 왕이 되려 한 아도니야/);
  assert.equal((html.match(/<li value="/g)||[]).length,16);
  assert.doesNotMatch(html,/assembly\/2026|요한삼서/);
});
