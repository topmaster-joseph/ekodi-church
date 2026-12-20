import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('주보 QR lands on 마이페이지 헌금/출결 and checks in that Sunday worship there',()=>{
  const js=read('my/worship-checkin.js'),html=read('my/index.html');
  assert.match(html,/<script src="\.\/worship-checkin\.js\?v=\d+" defer><\/script>/);
  assert.match(js,/params\.get\('checkin'\) !== 'worship'/);
  assert.match(js,/getElementById\('panel-records'\)/);
  assert.match(js,/action: 'worship_check_in', data: \{ date \}/);
  assert.match(js,/'\/checkin\/api\?tenant=ekodi-church'/);
  assert.match(js,/not_member/);
  assert.match(js,/searchParams\.delete\('checkin'\)/,'a reload does not repeat the check-in');
  assert.match(js,/return_to=' \+ encodeURIComponent\(location\.href/,'sign-in returns to the same check-in address');
  assert.doesNotMatch(js,/localStorage\.setItem/);
});
