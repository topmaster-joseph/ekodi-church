// MISSION-SATURDAY-AUTOSETUP-001 (2026-12-26 소유자 지시): 토요모임 자동셋팅과 검토. 자동 공개는 없다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const ctx={window:{}};vm.createContext(ctx);vm.runInContext(read('mypage/saturday-setup.js'),ctx);
const S=ctx.window.EkodiSaturdaySetup;
const common={passage:'요한일서 4:14-21',title:'온전한 사랑이 두려움을 내쫓나니'};
const blank={service_date:'2026-12-26',service_time:'11:00',scripture:'',title:'',preacher:'',songs:'',prayer:'',notice:'',sermon:null,bulletin:null,is_published:false};
const state=(row,c)=>Object.fromEntries(S.review(row,c).map(i=>[i.key,i.state]));

test('빈 초안은 승인 공통본문으로 채우고, 채운 글은 확인 전까지 확인필요',()=>{
  const patch=S.plan(blank,{date:'2026-12-26',common,preacher:'정찬균 목사'});
  assert.equal(patch.scripture,common.passage);assert.equal(patch.title,common.title);
  assert.match(patch.notice,/^12월 26일\(토\) 오전 11시 에코디선교회 토요모임\./);
  assert.ok(!('is_published' in patch));assert.ok(!('songs' in patch));
  const s=state({...blank,...patch},common);
  assert.deepEqual([s.scripture,s.title,s.preacher,s.songs,s.sermon,s.prayer,s.notice],['done','done','done','none','check','check','check']);
});
test('사람이 쓴 내용과 공개된 자료는 바꾸지 않는다',()=>{
  const mine={...blank,scripture:'시편 1:1-6',prayer:'내 기도',notice:'직접 쓴 안내'};
  const patch=S.plan(mine,{date:'2026-12-26',common});
  for(const k of ['scripture','prayer','notice','title'])assert.ok(!(k in patch),k);
  assert.equal(state(mine,common).scripture,'check');
  assert.equal(S.plan({...blank,is_published:true},{date:'2026-12-26',common}),null);
});
test('공통본문이 없으면 지어내지 않고, 승인된 뒤 한 번 더 채운다',()=>{
  const row={...blank,service_date:'2027-01-02',notice:'1월 2일 토요모임 순서지 초안입니다(자동 생성). 공통본문 확인필요.'};
  const patch=S.plan(row,{date:'2027-01-02',common:{}});
  assert.ok(!patch.scripture&&!patch.sermon&&!patch.prayer);
  const after={...row,...patch,bulletin:S.withSetup(row,{at:'x'})};
  assert.equal(state(after,{}).notice,'check');assert.equal(state(after,{}).scripture,'none');
  assert.equal(S.shouldAuto(after,{}),false);assert.equal(S.shouldAuto(after,common),true);
  assert.match(S.plan(after,{date:'2027-01-02',common}).notice,/요한일서 4:14-21/);
});
test('확인 기록은 내용이 바뀌면 풀리고, 확인필요 문구가 있으면 확인할 수 없다',()=>{
  const row={...blank,prayer:'기도합니다. 아멘.',bulletin:{keep:1}};
  const ok={...row,bulletin:S.markReviewed(row,'prayer')};
  assert.equal(ok.bulletin.keep,1);assert.equal(state(ok).prayer,'done');
  assert.equal(state({...ok,prayer:'고친 기도. 아멘.'}).prayer,'check');
  assert.equal(S.markReviewed({...row,prayer:'확인필요'},'prayer'),null);
});
test('나눔원고 글과 단락이 서로 그대로 바뀐다',()=>{
  const sermon={sub:'부제',sections:[{title:'핵심 문장',paras:['하나']},{title:'하브루타 질문',paras:['질문 1','질문 2']}]};
  assert.equal(JSON.stringify(S.textToSermon(S.sermonToText(sermon),sermon)),JSON.stringify(sermon));
  assert.equal(S.textToSermon('  '),null);
});
test('화면 연결: 선교회만, 비공개만 자동 저장, 충돌 확인, 공개는 최종 검토로만',()=>{
  const app=read('mypage/app.js'),html=read('mypage/index.html');
  assert.ok(html.indexOf('mypage/saturday-setup.js')<html.indexOf('mypage/app.js?'));
  assert.match(app,/if\(SITE==='mission'\)await missionAutoSetup\(rows,dates\)/);
  assert.match(app,/&updated_at=eq\.'\+encodeURIComponent\(row\.updated_at\)\+\(draftOnly\?'&is_published=eq\.false'/);
  assert.match(app,/async function publishWebsite\(\)\{if\(SITE==='mission'\)/);
  assert.doesNotMatch(read('mypage/saturday-setup.js'),/fetch\(|is_published:/);
});

test('당일 시작 1시간 전 자동 공개 시각을 안내한다 (MISSION-SATURDAY-AUTO-PUBLISH-001)',()=>{
  const S=ctx.window.EkodiSaturdaySetup,note=(time,now,pub=false)=>S.autoOpenNote({service_time:time,is_published:pub},'2027-01-02',Date.parse(now));
  assert.match(note('11:00','2026-12-26T22:00:00+09:00'),/1\/2\(토\) 오전 10:00에 자동으로 공개/);
  assert.match(note('토요일 오후 3시','2026-12-26T22:00:00+09:00'),/오후 2:00/);
  assert.equal(note('11:00','2027-01-02T10:00:00+09:00'),'');
  assert.equal(note('11:00','2026-12-26T22:00:00+09:00',true),'');
  assert.match(read('mypage/app.js'),/SS\.autoOpenNote\(row,date\)/);
});

test('2026-12-28: 나눔원고 빈칸을 저절로 채우고 확인필요 문구를 남기지 않는다',()=>{
  const fill=(passage,title)=>S.plan(blank,{date:'2027-01-02',common:{passage,title},preacher:'정찬균 목사'}).sermon;
  for(const p of ['열왕기상 1:11-21','열왕기상 2:28-35','열왕기상 5:1-6','열왕기상 7:27-39','열왕기상 8:54-61']){
    const s=fill(p,'제목');assert.equal(s.sections[0].paras.length,2,p);assert.doesNotMatch(JSON.stringify(s),/확인\s*필요/);
  }
  const other=fill('시편 1:1-6','제목');
  assert.match(other.sections[0].paras[0],/한 절씩 돌아가며/);assert.doesNotMatch(JSON.stringify(other),/확인\s*필요/);
});
