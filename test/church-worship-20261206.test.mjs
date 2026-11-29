import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const get=p=>readFileSync(new URL('../worship/2026-12-06/'+p,import.meta.url),'utf8');
const html=get('index.html'),js=get('worship.js'),packet=JSON.parse(get('materials.json'));
const registry='예레미야애가 1:1–9a';

test('December 6 draft uses the approved EKODI 2026-12 common reading (Lam 1:1–9a) and its title',()=>{
  const common=packet;
  assert.equal(packet.date,'2026-12-06');assert.equal(packet.scripture,registry);
  assert.equal(packet.title,'슬프다 이 성이여');assert.equal(packet.stage,'draft');assert.equal(packet.broadcastSafe,true);
  assert.equal(packet.occasion,'대림절 둘째 주일');
  assert.equal(packet.commonScripture.registry,'ekodi-common-scripture-2026-12');
  assert.deepEqual(packet.devotion,[['12/06',registry],['12/07','예레미야애가 1:9b–15'],['12/08','예레미야애가 1:16–22'],['12/09','예레미야애가 2:1–12'],['12/10','예레미야애가 2:13–22'],['12/11','예레미야애가 3:1–18'],['12/12','예레미야애가 3:19–39']]);
  assert.equal(packet.lectionary.status,'needs-verification');assert.equal(common.lectionary.readings.length,4);
  assert.match(html,/예레미야애가 1:1–9a/);assert.doesNotMatch(html,/고린도전서|내가 받은 복음을 전하다|2026-11-29|대림절 첫째/);
  assert.doesNotMatch(get('prayer/index.html'),/2026-11-29/);
});

test('Thirty-one 16:9 text slides keep the worship order, unconfirmed songs are marked, score pages withheld',()=>{
  assert.equal(packet.slides.length,31);assert.equal((js.match(/"title":/g)||[]).length,31);
  assert.deepEqual(packet.slides.slice(1,10).map(s=>s.kicker),['경배찬양','예배부름','입례찬송','공동고백','Community Confession','회개찬송','대표기도','말씀봉독','말씀찬송']);
  for(const i of [1,3,6,9,21,24])assert.deepEqual(packet.slides[i].lines,['찬양곡: 확인필요','다같이'],String(i));
  assert.ok(packet.slides.every(s=>!s.image&&s.title&&Array.isArray(s.lines)));
  assert.deepEqual(packet.slideSource.omittedPages,[3,4,5,6,9,13,17,29,32]);
  assert.equal(packet.slideSource.sourcePages,42);assert.equal(packet.slideSource.publishedPages,33);
  assert.equal(packet.slides[8].lines[0],registry);assert.equal(packet.slides[22].title,'이번 주 매일묵상 · 12/06–12/12');
  assert.equal(packet.slides[11].title,'슬프다\n이 성이여');assert.deepEqual(packet.slides[11].lines,['2026.12.06 · 예레미야애가 1:1–9a']);
  assert.match(js,/ekodi-church-worship-20261206/);assert.match(js,/ekodi:church:worship:2026-12-06:slide/);assert.doesNotMatch(js,/20261129|2026-11-29|\(초안\)/);
  assert.match(js,/en:'Alas, the City Sits Alone\.'/);
  assert.equal(packet.slides[23].lines[0],'오늘은 대림절 둘째 주일입니다');
  assert.equal(packet.youtube.status,'metadata-prepared-not-scheduled');assert.match(packet.youtube.title,/2026\.12\.06/);
  assert.doesNotMatch(JSON.stringify(packet),/streamKey|stream_key|rtmp|검토본|최종 확인 필요|임진명/i);
  assert.deepEqual(Object.fromEntries(Object.entries(packet.sources).map(([k,v])=>[k,v.title])),{bulletin:'261206에코디주보',slides:'261206에코디PPT',sermon:'261206에코디설교'});
  for(const v of Object.values(packet.sources)){assert.match(v.url,/^https:\/\/docs\.google\.com\/(?:document|presentation)\/d\/[A-Za-z0-9_-]+\/edit$/);assert.ok(v.url.includes(v.fileId));}
  assert.doesNotMatch(JSON.stringify(packet.sources),/1_WGaxbh3Gsx3Br60|1SU9kPcjIO_cL6pX|11lpOWW-SDbS4gpf/,'new week links new Google file IDs, not last week\'s');
  new Function(js);
});

test('Online bulletin keeps the two-sheet shape, new issue number and no private items',()=>{
  assert.equal((html.match(/class="bp-sheet"/g)||[]).length,2);
  for(const part of ['This Week’s Scripture for Meditation and Sharing · 12/06–12/12','Community Announce','Community Confession','Those who serve','[Community Sunday Worship Service]','[Worship committee]','[Sponsor or Cooperation(ABC)]','[Application question]','발행 26.12.06(49)','<th class="bp-now">12/06</th>','<td>애 1:1-9a</td>','<td>애 3:19-39</td>','Scripture Reading: 예레미야애가 1:1–9a','Sermon - 슬프다 이 성이여','<td class="bp-now">정진</td>'])assert.ok(html.includes(part),part);
  assert.doesNotMatch(html,/임진명/,'personal recovery prayer stays off the public web');
  assert.doesNotMatch(html,/핑크뮬리|국화축제/,'group photo stays off the public web');
  assert.doesNotMatch(html,/연탄봉사|추수감사주일|기뻐하며 왕께|무덤에 머물러/,'last week\'s notices and songs are not carried over');
  assert.match(html,/\/live\/church\/\?mode=studio&amp;activity=sunday&amp;date=2026-12-06/);
  for(const b of ['week','announce','photo','serve','stats','committee','sponsors','questions'])assert.match(html,new RegExp(`data-b="${b}"`),b);
  assert.match(html,/bulletin-data\.js\?v=\w+" data-date="2026-12-06"/);
  const sermon=get('sermon/index.html');
  assert.match(sermon,/<h1>261206 \| 에코디교회 주일모임 말씀나눔<\/h1>/);
  for(const h of ['설교 한 문장','본문 내용 요약','설교 배경설명 4','들어가는 말','첫째 | 홀로 앉은 성','둘째 |','셋째 |','그리스도의 복음 |','마치는 말','네 가지 응답','세 가지 질문','5분 공동체 실천','공동체의 응답','마침기도'])assert.ok(sermon.includes(h),h);
  assert.match(sermon,/확인필요/,'unverified lectionary is marked, not guessed');
  assert.doesNotMatch(sermon,/예배 전 확인|봉사 예정|최종 확인 필요|\(초안\)|스트림 키|임진명/,'internal checklist is not published');
});

test('Homepage, live viewer and weekly index point to December 6 (prepared, behind the review gate)',()=>{
  const home=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.match(home,/data-weekly-bulletin href="\/ekodichurch\/worship\/2026-12-06\/"/);assert.match(home,/date=2026-12-06/);
  const live=readFileSync(new URL('../live/index.html',import.meta.url),'utf8');assert.match(live,/id="viewerBulletinLink" href="\/ekodichurch\/worship\/2026-12-06\/"/);
  const weekly=JSON.parse(readFileSync(new URL('../worship/weekly.json',import.meta.url),'utf8'));
  assert.equal(weekly.services.at(-1).date,'2026-12-06');assert.equal(weekly.services.at(-1).status,'prepared');
  assert.equal(weekly.services.filter(s=>s.status==='prepared').length,1);
  for(const [p,rel] of [['index.html','../review-gate.js'],['sermon/index.html','../../review-gate.js'],['prayer/index.html','../../review-gate.js']])
    assert.ok(get(p).includes(`<script src="${rel}" data-date="2026-12-06"></script>`),p);
});
