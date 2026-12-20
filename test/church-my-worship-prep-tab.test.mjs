import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('예배준비실 lives inside 마이페이지 as a manager-only tab, with /mypage/ as its single source',()=>{
  const html=read('my/index.html'),js=read('my/prep-tab.js'),app=read('mypage/app.js');
  // 2026-12-20: 예배준비실은 교인 화면(예배·방송)이 아니라 「사이트관리」 탭 안의 관리 묶음에 있다.
  const extras=html.slice(html.indexOf('id="churchAdminExtras"'));
  assert.match(extras,/<button type="button" role="tab" id="tab-prep" aria-controls="panel-prep" aria-selected="false" aria-expanded="false" hidden>예배설정<\/button>/); // 2026-12-20: 탭 이름 예배설정
  assert.match(extras,/id="panel-prep"[^>]*hidden><\/section>/);
  assert.doesNotMatch(html,/data-worship-tab="prep"/);
  assert.match(html,/<script src="\.\/prep-tab\.js\?v=\d+" defer><\/script>/);
  assert.match(js,/rpc\/current_site_access/);assert.match(js,/a\.role === 'tenant_admin'/);
  assert.match(js,/fetch\('\/ekodichurch\/mypage\/'/);assert.match(js,/'\/ekodichurch\/mypage\/app\.js/);
  assert.match(js,/'#panel-prep ' \+ sel/,'예배준비실 styles are scoped to the panel');
  assert.match(app,/location\.replace\('\/ekodichurch\/my\/\?tab=prep'\)/,'old address forwards into 마이페이지 after login');
});
