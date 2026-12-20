import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('마이페이지 예배·방송 goes straight to the 예배 안내 page',()=>{
  const html=readFileSync(new URL('../my/index.html',import.meta.url),'utf8');
  assert.match(html,/<a class="member-tab-link member-tab-worship" href="\/ekodichurch\/#worship"><small>WORSHIP<\/small><strong>예배·방송<\/strong><\/a>/);
  assert.doesNotMatch(html,/data-member-tab="worship"/,'no in-page 예배·방송 panel any more');
});
