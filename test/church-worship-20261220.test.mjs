import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const get=p=>readFileSync(new URL('../worship/2026-12-20/'+p,import.meta.url),'utf8');
const html=get('index.html'),js=get('worship.js'),packet=JSON.parse(get('materials.json'));
const registry='요한일서 2:12–17';

test('December 20 draft uses the approved EKODI 2026-12 common reading (1 John 2:12–17) and its title',()=>{
  assert.equal(packet.date,'2026-12-20');assert.equal(packet.scripture,registry);
  assert.equal(packet.title,'세상도 그 정욕도 지나가되');assert.equal(packet.stage,'draft');assert.equal(packet.broadcastSafe,true);
  assert.equal(packet.occasion,'대림절 넷째 주일');
  assert.equal(packet.commonScripture.registry,'ekodi-common-scripture-2026-12');
  assert.deepEqual(packet.devotion,[['12/20',registry],['12/21','요한일서 2:18–27'],['12/22','요한일서 2:28–3:10'],['12/23','요한일서 3:11–24'],['12/24','요한일서 4:1–6'],['12/25','요한일서 4:7–13'],['12/26','요한일서 4:14–21']]);
  assert.equal(packet.lectionary.status,'partially-verified');assert.match(packet.lectionary.note,/총회 공식 사이트 원본은 확인필요/);assert.equal(packet.lectionary.readings.length,4);
  assert.match(html,/요한일서 2:12–17/);assert.doesNotMatch(html,/스스로 살피고|2026-12-13|대림절 셋째|예레미야애가 3:40/);
  assert.doesNotMatch(get('prayer/index.html'),/2026-12-13|2026\.12\.06/);
});

test('Thirty-one 16:9 text slides keep the worship order, unconfirmed songs are marked, score pages withheld',()=>{
  assert.equal(packet.slides.length,31);assert.equal((js.match(/"title":/g)||[]).length,31);
  assert.deepEqual(packet.slides.slice(1,10).map(s=>s.kicker),['경배찬양','예배부름','입례찬송','공동고백','Community Confession','회개찬송','대표기도','말씀봉독','말씀찬송']);
  for(const i of [1,9,21])assert.deepEqual(packet.slides[i].lines,['찬양곡: 확인필요','다같이'],String(i));
  assert.deepEqual([3,6,24].map(i=>packet.slides[i].lines[0]),['예수 우리 왕이여','나 주님의 기쁨되기 원하네','이 땅의 황무함을 보소서'],'fixed songs follow the Google original');
  assert.ok(packet.slides.every(s=>!s.image&&s.title&&Array.isArray(s.lines)));
  assert.deepEqual(packet.slideSource.omittedPages,[3,4,5,6,9,10,14,18,19,31,34]);
  assert.equal(packet.slideSource.sourcePages,44);assert.equal(packet.slideSource.publishedPages,33);
  assert.equal(packet.slides[8].lines[0],registry);assert.equal(packet.slides[22].title,'이번 주 매일묵상 · 12/20–12/26');
  assert.equal(packet.slides[11].title,'세상도 그 정욕도\n지나가되');assert.deepEqual(packet.slides[11].lines,['2026.12.20 · 요한일서 2:12–17']);
  assert.match(js,/ekodi-church-worship-20261220/);assert.match(js,/ekodi:church:worship:2026-12-20:slide/);assert.doesNotMatch(js,/20261213|2026-12-13|\(초안\)|예레미야애가/);
  assert.match(js,/en:'The World and Its Desires Are Passing Away\.'/);
  assert.equal(packet.slides[23].lines[0],'오늘은 대림절 넷째 주일입니다');
  assert.equal(packet.youtube.status,'metadata-prepared-not-scheduled');assert.match(packet.youtube.title,/2026\.12\.20/);
  assert.doesNotMatch(JSON.stringify(packet),/streamKey|stream_key|rtmp|검토본|최종 확인 필요|임진명/i);
  assert.deepEqual(Object.fromEntries(Object.entries(packet.sources).map(([k,v])=>[k,v.title])),{bulletin:'261220에코디주보',slides:'261220에코디PPT',sermon:'261220에코디설교'});
  for(const v of Object.values(packet.sources)){assert.match(v.url,/^https:\/\/docs\.google\.com\/(?:document|presentation)\/d\/[A-Za-z0-9_-]+\/edit$/);assert.ok(v.url.includes(v.fileId));}
  assert.doesNotMatch(JSON.stringify(packet.sources),/1YTXsLSZOx64v2hc|1_8w9WQ1jT1iEhdH|1sFr7uHOxFXQTjOS/,'new week links new Google file IDs, not last week\'s');
  new Function(js);
});

test('Online bulletin keeps the two-sheet shape, new issue number and no private items',()=>{
  assert.equal((html.match(/class="bp-sheet"/g)||[]).length,2);
  for(const part of ['This Week’s Scripture for Meditation and Sharing</h3>','Community Announce','Community Confession','Those who serve','[Community Sunday Worship Service]','예배위원 Worship Committee','협력기관 Sponsors &amp; Cooperation','적용질문 Application Question','발행 26.12.20(51)','<th class="bp-now">12/20</th>','<td>요일 2:12-17</td>','<td>요일 4:14-21</td>','<th>Scripture Reading</th><td class="bp-detail">요한일서 2:12–17</td>','<th>Proclamation of the Word</th><td class="bp-detail">세상도 그 정욕도 지나가되</td>','<td class="bp-now">확인필요</td>'])assert.ok(html.includes(part),part);
  assert.equal((html.match(/<ol class="bp-q">(.*?)<\/ol>/s)[1].match(/<li>/g)||[]).length,3,'three application questions');
  assert.doesNotMatch(html,/임진명/,'personal recovery prayer stays off the public web');
  assert.doesNotMatch(html,/핑크뮬리|국화축제/,'group photo stays off the public web');
  assert.doesNotMatch(html,/주는 완전합니다|천부여 의지 없어서|무너진 이웃을 위해/,'last week\'s weekly songs and questions are not carried over');
  for(const s of ['<th>Processional Hymn</th><td class="bp-detail">예수 우리 왕이여</td>','<th>Hymn of Repentance</th><td class="bp-detail">나 주님의 기쁨되기 원하네</td>','<th>Sending Hymn</th><td class="bp-detail">이 땅의 황무함을 보소서</td>','<th>Hymn before the Sermon</th><td class="bp-detail">찬양곡: 확인필요</td>'])assert.ok(html.includes(s),s);
  assert.match(html,/\/live\/church\/\?mode=studio&amp;activity=sunday&amp;date=2026-12-20/);
  for(const b of ['week','announce','photo','serve','stats','committee','sponsors','questions'])assert.match(html,new RegExp(`data-b="${b}"`),b);
  assert.match(html,/bulletin-data\.js\?v=\w+" data-date="2026-12-20"/);
  const sermon=get('sermon/index.html');
  assert.match(sermon,/<h1>261220 \| 에코디교회 주일모임 말씀나눔<\/h1>/);
  for(const h of ['설교 한 문장','본문 내용 요약','설교 배경설명 4','들어가는 말','첫째 | 너희는 누구인가','둘째 |','셋째 |','그리스도의 복음 |','마치는 말','네 가지 응답','세 가지 질문','5분 공동체 실천','공동체의 응답','마침기도'])assert.ok(sermon.includes(h),h);
  assert.match(sermon,/확인필요|미확인/,'unverified lectionary is marked, not guessed');
  assert.doesNotMatch(sermon,/예배 전 확인|봉사 예정|최종 확인 필요|\(초안\)|스트림 키|임진명|예레미야애가 3:40/,'internal checklist is not published');
});

test('Homepage, live viewer and weekly index point to December 20 (prepared, behind the review gate)',()=>{
  const home=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.match(home,/data-weekly-bulletin href="\/ekodichurch\/worship\/2026-12-20\/"/);assert.match(home,/date=2026-12-20/);
  const live=readFileSync(new URL('../live/index.html',import.meta.url),'utf8');assert.match(live,/id="viewerBulletinLink" href="\/ekodichurch\/worship\/2026-12-20\/"/);
  const weekly=JSON.parse(readFileSync(new URL('../worship/weekly.json',import.meta.url),'utf8'));
  assert.equal(weekly.services.at(-1).date,'2026-12-20');assert.equal(weekly.services.at(-1).status,'prepared');
  assert.equal(weekly.services.filter(s=>s.status==='prepared').length,1);
  for(const [p,rel] of [['index.html','../review-gate.js'],['sermon/index.html','../../review-gate.js'],['prayer/index.html','../../review-gate.js']])
    assert.ok(get(p).includes(`<script src="${rel}" data-date="2026-12-20"></script>`),p);
});

test('December 20 bulletin keeps the Google original arrangement and never overlaps the footer',()=>{
  const page2=html.slice(html.indexOf('aria-label="주보 2면"'));
  const order=page2.indexOf('bp-col-order'),committee=page2.indexOf('예배위원 Worship Committee'),sponsors=page2.indexOf('협력기관 Sponsors'),questions=page2.indexOf('적용질문 Application Question');
  assert.ok(order>0&&order<committee&&committee<sponsors&&sponsors<questions);
  assert.equal((page2.match(/<td class="bp-detail">/g)||[]).length,14);
  assert.equal((html.match(/class="bp-fit"/g)||[]).length,3);
  assert.match(get('bulletin.css'),/\.bp-col\{min-height:0;overflow:hidden/);
  assert.equal((html.match(/교회와 이웃 섬김을 위한 후원은/g)||[]).length,2);
});
