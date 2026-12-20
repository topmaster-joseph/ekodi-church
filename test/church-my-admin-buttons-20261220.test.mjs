import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('사이트관리 18:51: 현장 출결 opens 현장 출결 관리 in place, 교회 등록 관리·교회 현황 removed, 예배위원 uses the 교인명부 ledger',()=>{
  const html=read('my/index.html'),adopt=read('my/admin-adopt.js'),roster=read('my/admin-roster.js'),headers=read('_headers'),embed=read('presence/embed.js');
  assert.match(html,/id="presenceEmbed" data-presence-src="\/ekodichurch\/presence\/\?embed=my"/);
  assert.match(adopt,/e\.detail\?\.tab === 'tab-presence'\) mountPresence\(\)/);
  assert.match(adopt,/textContent\.trim\(\) === '교회 현황'\) b\.hidden = true/);
  assert.doesNotMatch(adopt,/pair\('tab-membership'/);
  assert.match(roster,/sheet-ledger\/roster\/ekodichurch/);
  assert.match(roster,/host\.replaceChildren\(committee\)/);
  assert.match(headers,/\/presence\/\*\n  ! Content-Security-Policy\n  Content-Security-Policy: [^\n]*frame-ancestors 'self'/);
  assert.match(embed,/window\.top === window/);
  assert.match(embed,/a\.target = '_top'/);
});
