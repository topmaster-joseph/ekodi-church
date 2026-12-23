// MISSION-SATURDAY-SHEET-001 (2026-12-23 소유자 지시): 토요모임은 에코디선교회 토요모임 — 순서지·PPT·방송 제목 소속,
// 3칸 순서지(순서·내용·담당), 하브루타 나눔원고·마침기도·방송 설정. 공개는 '검토 완료 · 공개'로만.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('../mypage/app.js',import.meta.url),'utf8');
const pick=name=>{const i=src.indexOf('function '+name+'(');assert.ok(i>=0,name);let d=0,j=src.indexOf('{',i);for(;j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'&&--d===0)break}return src.slice(i,j+1)};
const ctx={URLSearchParams};vm.createContext(ctx);
vm.runInContext(['esc','orgFor','songsFor','sharingSections','sharingQuestions','yymmdd','broadcastInfo','pptHtml','bulletinHtml'].map(pick).join('\n')+';this.api={orgFor,songsFor,sharingQuestions,broadcastInfo,pptHtml,bulletinHtml};',ctx);
const {orgFor,songsFor,sharingQuestions,broadcastInfo,pptHtml,bulletinHtml}=ctx.api;
const sat={service:'saturday',serviceName:'토요모임',date:'2026-12-26',time:'토요일 오전 11시',scripture:'요한일서 4:14-21',title:'온전한 사랑이 두려움을 내쫓나니',preacher:'정찬균 목사',songs:'여는찬양: 새찬송가 115장 기쁘다 구주 오셨네\n결단찬양: 새찬송가 304장 그 크신 하나님의 사랑',prayer:'사랑이신 하나님 … 아멘.',notice:'안내',questions:['질문 하나','질문 둘']};

test('토요모임 순서지·PPT 소속은 에코디선교회, 주일은 에코디교회',()=>{
  assert.equal(orgFor(sat),'에코디선교회');assert.equal(orgFor({service:'sunday'}),'에코디교회');
  const ppt=pptHtml(sat);assert.match(ppt,/<h1>에코디선교회 토요모임<\/h1>/);assert.doesNotMatch(ppt,/에코디교회/);
  const sheet=bulletinHtml(sat);assert.match(sheet,/<h1>에코디선교회 토요모임 순서지<\/h1>/);assert.doesNotMatch(sheet,/에코디교회|EKODI CHURCH/);assert.match(sheet,/<b>마침기도<\/b>/);
  assert.match(pptHtml({...sat,service:'sunday',serviceName:'주일모임'}),/<h1>에코디교회 주일모임<\/h1>/);
});
test('토요모임 PPT는 기본 순서대로: 여는찬양 → 말씀 읽기 → 하브루타 나눔 → 나눔 질문 → 결단찬양 → 마침기도',()=>{
  const heads=[...pptHtml(sat).matchAll(/<h1>([^<]*)<\/h1>/g)].map(m=>m[1]);
  assert.deepEqual(heads,['에코디선교회 토요모임','여는찬양','말씀 읽기','하브루타 나눔','나눔 질문 1','나눔 질문 2','결단찬양','마침기도','모임 소식','보냄']);
  assert.match(pptHtml(sat),/새찬송가 115장 기쁘다 구주 오셨네/);
  assert.equal(songsFor(sat.songs,'결단찬양'),'새찬송가 304장 그 크신 하나님의 사랑');
});
test('나눔 질문은 sermon 섹션 제목에 「질문」이 있는 것에서 읽고, 방송 제목은 선교회로',()=>{
  assert.deepEqual([...sharingQuestions({sections:[{title:'본문 요약',paras:['a']},{title:'하브루타 질문',paras:['q1','','q2']}]})],['q1','q2']);
  assert.deepEqual([...sharingQuestions(null)],[]);
  const b=broadcastInfo(sat);
  assert.equal(b.title,'온전한 사랑이 두려움을 내쫓나니 | 에코디선교회 토요모임 | 261226');
  assert.match(b.studio,/^\/ekodimission\/live\?mode=studio&/);
});
test('토요모임 순서지 화면: 3칸 순서지·나눔원고·방송 설정, 공개 확인 문구도 선교회',()=>{
  assert.match(src,/function missionOrderHtml\(rows,row,bySlot,songHtml\)/);
  assert.match(src,/하브루타 나눔원고/);assert.match(src,/방송 예약·송출은 자동으로 시작하지 않습니다/);
  assert.match(src,/에코디선교회 토요모임 순서지·나눔원고'/);
  assert.match(src,/is_published'\+\(SITE==='mission'\?',sermon':''\)/);
});
