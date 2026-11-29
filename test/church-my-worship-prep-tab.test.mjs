import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('예배준비실 lives inside 마이페이지 as a manager-only tab, with /mypage/ as its single source',()=>{
  const html=read('my/index.html'),js=read('my/prep-tab.js'),app=read('mypage/app.js');
  assert.match(html,/id="tab-prep" role="tab" data-member-tab="prep"[^>]*hidden><small>WORSHIP ROOM<\/small><strong>예배준비실<\/strong>/);
  assert.match(html,/id="panel-prep" role="tabpanel"[^>]*hidden><\/section>/);
  assert.match(html,/<script src="\.\/prep-tab\.js\?v=\d+" defer><\/script>/);
  assert.match(js,/rpc\/current_site_access/);assert.match(js,/a\.role === 'tenant_admin'/);
  assert.match(js,/fetch\('\/ekodichurch\/mypage\/'/);assert.match(js,/'\/ekodichurch\/mypage\/app\.js/);
  assert.match(js,/'#panel-prep ' \+ sel/,'예배준비실 styles are scoped to the panel');
  assert.match(app,/location\.replace\('\/ekodichurch\/my\/\?tab=prep'\)/,'old address forwards into 마이페이지 after login');
});
