import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('예배준비실 is the single Sunday editor: list, AI command and common-scripture gate moved in',()=>{
  const app=read('mypage/app.js'),page=read('mypage/index.html');
  assert.match(page,/id="aiCommand"/);
  assert.match(page,/날짜 분석 · 초안 준비/);
  assert.match(page,/주일 목록 · 최종 검토 · 공개/);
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
  const fn=new Function(body+';return worshipDateFromCommand;')();
  assert.deepEqual(fn('2026년 12월 13일 주일모임 예배 및 유튜브 셋팅'),{date:'2026-12-13',youtube:true});
  assert.throws(()=>fn('2026년 12월 12일 주일모임 예배'),/일요일/);
  assert.throws(()=>fn('안녕하세요 반갑습니다'),/명령/);
});
