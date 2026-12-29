import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const get=p=>readFileSync(new URL('../worship/2027-01-03/'+p,import.meta.url),'utf8');
const html=get('index.html'),js=get('worship.js'),packet=JSON.parse(get('materials.json'));
const registry='열왕기상 1:22–31';

test('January 3 draft uses the approved EKODI 2027-01 common reading (1 Kings 1:22–31) and its title',()=>{
  assert.equal(packet.date,'2027-01-03');assert.equal(packet.scripture,registry);
  assert.equal(packet.title,'맹세한 대로 오늘 이루리라');assert.equal(packet.stage,'draft');assert.equal(packet.broadcastSafe,true);
  assert.equal(packet.occasion,'성탄 후 둘째 주일');
  assert.equal(packet.commonScripture.registry,'ekodi-common-scripture-2027-01');
  assert.deepEqual(packet.devotion,[['1/3',registry],['1/4','열왕기상 1:31–40'],['1/5','열왕기상 1:41–53'],['1/6','열왕기상 2:1–9'],['1/7','열왕기상 2:10–18'],['1/8','열왕기상 2:19–27'],['1/9','열왕기상 2:28–35']]);
  assert.equal(packet.lectionary.status,'needs-verification');assert.match(packet.lectionary.note,/확인필요/);assert.equal(packet.lectionary.readings.length,0);
  assert.match(html,/열왕기상 1:22–31/);assert.doesNotMatch(html,/2026-12-27|요한일서|세상을 이기는 믿음|송구영신|공동의회/);
  assert.doesNotMatch(get('prayer/index.html'),/2026-12-27|2026\.12\.27/);
});

test('PPT is shown on the web as the Google original: all 42 pages (owner 2026-12-27), original language links kept',()=>{
  assert.equal(packet.slides.length,42);assert.equal((js.match(/"title":/g)||[]).length,42);
  assert.ok(packet.slides.every((s,i)=>s.image===`./slides/p${String(i+1).padStart(2,'0')}.webp`&&s.sourcePage===i+1&&s.title&&Array.isArray(s.lines)));
  for(let i=1;i<=42;i++)assert.ok(readFileSync(new URL(`../worship/2027-01-03/slides/p${String(i).padStart(2,'0')}.webp`,import.meta.url)).length>5000,String(i));
  assert.deepEqual(packet.slides.filter(s=>s.score).map(s=>s.sourcePage),[3,4,5,8,9,13,17,29,32]);
  assert.equal(packet.slideSource.type,'google-slides-export');assert.equal(packet.slideSource.fileId,packet.sources.slides.fileId);
  assert.equal(packet.slideSource.exportedPages,42);assert.equal(packet.slideSource.publishedPages,42);
  assert.deepEqual(packet.slideSource.omittedPages,[]);
  const byPage=p=>packet.slides.find(s=>s.sourcePage===p);
  assert.equal(byPage(15).lines[0],registry);assert.equal(byPage(18).title,'맹세한 대로 오늘 이루리라');
  assert.equal(byPage(37).title,'주기도문 · 日本語');
  for(const p of [18,33,39,40,41,42]){const s=byPage(p);assert.equal(s.links.length,5,String(p));for(const l of s.links){assert.ok(packet.slides[l.to]);assert.ok(l.x>=0&&l.y>=0&&l.x+l.w<=100&&l.y+l.h<=100);}}
  assert.deepEqual(byPage(33).links.map(l=>packet.slides[l.to].sourcePage),[34,35,36,37,38]);
  assert.deepEqual(byPage(18).links.map(l=>packet.slides[l.to].sourcePage),[18,39,40,41,42]);
  assert.match(js,/function renderLinks/);assert.match(get('worship.css'),/\.slide-link\{/);
  assert.match(js,/ekodi-church-worship-20270103/);assert.match(js,/ekodi:church:worship:2027-01-03:slide/);assert.doesNotMatch(js,/20261227|2026-12-27|\(초안\)|세상을 이기는|Overcomes the World/);
  assert.match(js,/en:'Today I Will Do as I Have Sworn'/);
  assert.equal(packet.youtube.status,'metadata-prepared-not-scheduled');assert.match(packet.youtube.title,/2027\.01\.03/);
  assert.doesNotMatch(JSON.stringify(packet),/streamKey|stream_key|rtmp|검토본|최종 확인 필요|임진명/i);
  assert.deepEqual(Object.fromEntries(Object.entries(packet.sources).map(([k,v])=>[k,v.title])),{bulletin:'270103에코디주보',slides:'270103에코디PPT',sermon:'270103에코디설교'});
  for(const v of Object.values(packet.sources)){assert.match(v.url,/^https:\/\/docs\.google\.com\/(?:document|presentation)\/d\/[A-Za-z0-9_-]+\/edit$/);assert.ok(v.url.includes(v.fileId));}
  for(const old of ['1oW8PYFNv5nd_ILcPkllQw3KvGrm1XskFS8rcZqvzSrU','16B3nbQF9y9D5pFJWXNbiyfCMAbq_RBPQSRXK9wF1M9A','1_-0tdBKjzmxmqfc9fCTS_CsQZivClc69adNMG8gGtr4'])
    assert.doesNotMatch(html+JSON.stringify(packet),new RegExp(old),'new Google copies, not last week\'s ids');
  new Function(js);
});

test('Online bulletin keeps the two-sheet shape, new issue number, roster-matched committee and no private items',()=>{
  assert.equal((html.match(/class="bp-sheet"/g)||[]).length,2);
  for(const part of ['This Week’s Scripture for Meditation and Sharing</h3>','Community Announce','Community Confession','Those who serve','[Community Sunday Worship Service]','예배위원 Worship Committee','협력기관 Sponsors &amp; Cooperation','적용질문 Application Question','발행 27.01.03(53)','<th>일 <b>1/3</b></th>','<td>왕상 1:22-31</td>','<td>왕상 2:28-35</td>','<th>Scripture Reading</th><td class="bp-detail">열왕기상 1:22–31</td>','<th>Proclamation of the Word</th><td class="bp-detail">맹세한 대로 오늘 이루리라</td>','<th class="bp-now">01/03</th>','<tr><td>대표기도</td><td class="bp-now">정찬균</td><td>정진</td><td>정성</td><td>정결</td><td>정진</td></tr>'])assert.ok(html.includes(part),part);
  assert.equal((html.match(/<ol class="bp-q">(.*?)<\/ol>/s)[1].match(/<li>/g)||[]).length,3,'three application questions');
  assert.doesNotMatch(html,/임진명/,'personal recovery prayer stays off the public web');
  assert.doesNotMatch(html,/핑크뮬리|국화축제/,'group photo stays off the public web');
  assert.doesNotMatch(html,/믿음으로 이겨야 할 세상의 것|12월 31일|한 해를 마무리/,'last week\'s questions and notices are not carried over');
  for(const s of ['<th>Praise &amp; Worship</th><td class="bp-detail">찬양곡: 확인필요</td>','<th>Processional Hymn</th><td class="bp-detail">예수 우리 왕이여</td>','<th>Hymn of Repentance</th><td class="bp-detail">나 주님의 기쁨되기 원하네</td>','<th>Hymn before the Sermon</th><td class="bp-detail">찬양곡: 확인필요</td>','<th>Hymn of Commitment</th><td class="bp-detail">나의 갈 길 다 가도록</td>','<th>Sending Hymn</th><td class="bp-detail">찬양곡: 확인필요</td>'])assert.ok(html.includes(s),s);
  assert.match(html,/\/live\/church\/\?mode=studio&amp;activity=sunday&amp;date=2027-01-03/);
  for(const b of ['week','announce','photo','serve','stats','committee','sponsors','questions'])assert.match(html,new RegExp(`data-b="${b}"`),b);
  assert.match(html,/bulletin-data\.js\?v=\w+" data-date="2027-01-03"/);
  const sermon=get('sermon/index.html');
  assert.match(sermon,/<h1>270103 \| 에코디교회 주일모임 말씀나눔<\/h1>/);
  for(const h of ['설교 한 문장','본문 내용 요약','설교 배경설명 4','들어가는 말','첫째 | 침묵을 깨는 증언','둘째 | 환난에서 건지신 하나님','셋째 | 오늘 이루리라','그리스도의 복음 |','마치는 말','네 가지 응답','세 가지 질문','5분 공동체 실천','공동체의 응답','마침기도'])assert.ok(sermon.includes(h),h);
  assert.match(sermon,/확인필요/,'unverified lectionary is marked, not guessed');
  assert.doesNotMatch(sermon,/예배 전 확인|봉사 예정|최종 확인 필요|\(초안\)|스트림 키|임진명|요한일서|2026-12-27/,'internal checklist is not published');
});

test('Homepage, live viewer and weekly index point to January 3 (prepared, behind the review gate)',()=>{
  const home=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.match(home,/data-weekly-bulletin href="\/ekodichurch\/worship\/2027-01-03\/"/);assert.match(home,/date=2027-01-03/);
  const live=readFileSync(new URL('../live/index.html',import.meta.url),'utf8');assert.match(live,/id="viewerBulletinLink" href="\/ekodichurch\/worship\/2027-01-03\/"/);
  const weekly=JSON.parse(readFileSync(new URL('../worship/weekly.json',import.meta.url),'utf8'));
  assert.equal(weekly.services.at(-1).date,'2027-01-03');assert.equal(weekly.services.at(-1).status,'prepared');
  assert.equal(weekly.services.filter(s=>s.status==='prepared').length,1);
  for(const [p,rel] of [['index.html','../review-gate.js'],['sermon/index.html','../../review-gate.js'],['prayer/index.html','../../review-gate.js']])
    assert.ok(get(p).includes(`<script src="${rel}" data-date="2027-01-03"></script>`),p);
});

test('January 3 bulletin keeps the Google original arrangement and never overlaps the footer',()=>{
  const page2=html.slice(html.indexOf('aria-label="주보 2면"'));
  const order=page2.indexOf('bp-col-order'),committee=page2.indexOf('예배위원 Worship Committee'),sponsors=page2.indexOf('협력기관 Sponsors'),questions=page2.indexOf('적용질문 Application Question');
  assert.ok(order>0&&order<committee&&committee<sponsors&&sponsors<questions);
  assert.equal((page2.match(/<td class="bp-detail">/g)||[]).length,14);
  assert.equal((html.match(/class="bp-fit"/g)||[]).length,3);
  assert.match(get('bulletin.css'),/\.bp-col\{min-height:0;overflow:hidden/);
  assert.equal((html.match(/교회와 이웃 섬김을 위한 후원은/g)||[]).length,2);
});

test('1월 3일 주보가 1월 10일 엘림전원교회 연합예배를 알리고, 시간 미정 일정도 달력에 표시된다', () => {
  const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  assert.match(read('worship/2027-01-03/index.html'), /1월 10일\(주일\) 오전 11시, 엘림전원교회와 연합예배를 드립니다\(장소: 엘림전원교회\)/);
  assert.match(read('church-shared-schedules.js'), /x\.time===''\|\|/);
  assert.match(read('church-public-updates.js'), /item\.time===''\|\|/);
});
