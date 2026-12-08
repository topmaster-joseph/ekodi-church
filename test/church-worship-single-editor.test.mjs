import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('예배준비실 is the single Sunday editor: list, AI command and common-scripture gate moved in',()=>{
  const app=read('mypage/app.js'),page=read('mypage/index.html');
  assert.match(page,/id="aiCommand"/);
  assert.match(page,/날짜 분석 · 초안 준비/);
  assert.match(page,/<h2>목록<\/h2>/);
  assert.match(app,/data-review-tab=/);
  assert.match(app,/reviewTab=items\[1\]\?\.date/);
  assert.match(app,/r.hidden=r.dataset.date!==reviewTab/);
  assert.match(page,/id="commonNote"/);
  assert.match(app,/function worshipDateFromCommand/);
  assert.match(app,/\/api\/public\/scripture\/common\?date=/);
  assert.match(app,/날짜별 승인 공통본문/);
  assert.match(app,/data-load-date/);
  // Saving still goes through the same table and tenant_admin RLS session; no new write path.
  assert.match(app,/const TABLE='church_worship_materials'/);
});

test('AI command date parser accepts Sundays only',()=>{
  const src=read('mypage/app.js');
  const body=src.slice(src.indexOf('function worshipDateFromCommand'),src.indexOf('async function openServiceDate'));
  const fn=new Function('SITE_SERVICE','SITE_INFO',body+';return worshipDateFromCommand;')('sunday',{meeting:'주일모임'});
  assert.deepEqual(fn('2026년 12월 13일 주일모임 예배 및 유튜브 셋팅'),{date:'2026-12-13',youtube:true});
  assert.throws(()=>fn('2026년 12월 12일 주일모임 예배'),/일요일/);
  assert.throws(()=>fn('안녕하세요 반갑습니다'),/명령/);
});

test('에코디선교회 모임준비실: same console, path picks mission site and Saturday only',()=>{
  const app=read('mypage/app.js'),page=read('mypage/index.html');
  assert.match(app,/const SITE=\/\^\\\/\(\?:ekodimission\|mission\)\\\/\/i\.test\(location\.pathname\)/);
  assert.match(app,/SITE==='mission'\?'saturday':'sunday'/);
  assert.match(app,/\{p_site_key:SITE\}/);
  assert.match(app,/auth\/\?site=\$\{SITE\}/);
  assert.match(app,/https:\/\/ekodi\.kr\/ekodimission\/prep\//);
  assert.match(app,/에코디선교회/);
  assert.match(app,/function applySiteMode/);
  assert.doesNotMatch(app,/service_type=eq\.sunday&order=/,'list follows the site meeting');
  // assets load by absolute path so the console also works at /ekodimission/prep/
  assert.match(page,/src="\/ekodichurch\/mypage\/app\.js\?v=/);
  assert.match(page,/href="\/ekodichurch\/mypage\/styles\.css\?v=/);
});

test('mission AI command accepts Saturdays only',()=>{
  const src=read('mypage/app.js');
  const body=src.slice(src.indexOf('function worshipDateFromCommand'),src.indexOf('async function openServiceDate'));
  const fn=new Function('SITE_SERVICE','SITE_INFO',body+';return worshipDateFromCommand;')('saturday',{meeting:'토요모임'});
  assert.equal(fn('2026년 12월 12일 토요모임 준비').date,'2026-12-12');
  assert.throws(()=>fn('2026년 12월 13일 토요모임 준비'),/토요일/);
});

test('both 준비실 link to each other at the top of the console',()=>{
  const app=read('mypage/app.js');
  assert.match(app,/id='prepRoomSwitch'|nav\.id='prepRoomSwitch'/);
  assert.match(app,/'\/ekodichurch\/my\/\?tab=prep'/);
  assert.match(app,/'\/ekodimission\/prep\/'/);
  assert.match(app,/anchor\.before\(nav\)/);
  assert.match(app,/aria-current','page'/);
});

test('mission room says 순서지, hides Sunday bulletin tabs, and tabs scroll their content into view',()=>{
  const app=read('mypage/app.js'),css=read('mypage/styles.css');
  assert.match(app,/const DOC_NAME=SITE==='mission'\?'순서지':'주보'/);
  assert.match(app,/\['panelSheet','panelBulletin'\]\.forEach/);
  assert.match(app,/replaceAll\('주보','순서지'\)/);
  assert.match(app,/closest\('\.panel-tabs'\)\?\.scrollIntoView/);
  assert.match(css,/@media\(max-width:640px\)\{\.panel-tabs\{display:grid;grid-template-columns:1fr 1fr/);
});
