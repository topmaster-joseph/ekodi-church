import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('22:24 마이페이지 간결화: 작은 탭 버튼, 설명 최소화, 사이트관리는 묶음 탭 → 세부 탭',()=>{
  const html=read('my/index.html'),css=read('my/styles.css'),adopt=read('my/admin-adopt.js');
  assert.doesNotMatch(html,/말씀·예배·교제·참여를 하나의 자리에서/);
  assert.match(css,/\.member-tabs \[role="tab"\] small,\.member-tabs \.member-tab-link small\{display:none!important\}/);
  assert.match(css,/\.member-panel-heading\{display:none!important\}/);
  assert.match(css,/\.ekodi-mypage__tab\{flex:0 0 auto!important;min-height:34px!important/);
  for(const c of ['예배','출결','교인','사역','재정','소통'])assert.match(adopt,new RegExp("\\['"+c+"', \\["));
  assert.match(adopt,/'교적 · 가정': '교적 상세'/);
  assert.match(adopt,/hubFrame\.hidden = true;/);
});
