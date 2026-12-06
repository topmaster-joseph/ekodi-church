import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const pages=['index.html','devotion/index.html','notices/index.html','schedule/index.html','together/index.html','community/index.html','assembly/2026/index.html','my/index.html','my/giving/index.html','my/attendance/index.html','presence/index.html','live/index.html'];

test('header order is 공지사항 first and QTIN stays last in the markup',()=>{
  for(const page of pages){
    const html=read(page);
    const nav=html.match(/<nav (?:id="main-nav"|class="church-shell-nav")[^>]*>([\s\S]*?)<\/nav>/)[1];
    const labels=[...nav.matchAll(/<a[^>]*>([^<]*)<\/a>/g)].map(m=>m[1].trim());
    assert.deepEqual(labels,['공지사항','매일묵상','예배·방송','주보','주요일정','함께하기','큐티인 신청'],page);
    assert.match(html,/<script src="\/ekodichurch\/church-qtin-period\.js"><\/script>/,page);
  }
  assert.match(read('script.js'),/label: '공지사항' },\n    \{ href: '\/ekodichurch\/devotion\/'/);
});

test('QTIN menu is visible and emphasized only in the open application window',()=>{
  const css=read('church-site-shell.css');
  assert.match(css,/html:not\(\[data-qtin-open\]\) header\.site-header #main-nav a\[href="\/qtin\/church"\],\nhtml:not\(\[data-qtin-open\]\) header\.church-shell-header \.church-shell-nav a\[href="\/qtin\/church"\]\{display:none!important\}/);
  assert.match(css,/html\[data-qtin-open\] header\.site-header #main-nav a\[href="\/qtin\/church"\]/);
  assert.match(css,/html\[data-qtin-open\] header\.church-shell-header \.church-shell-nav a\[href="\/qtin\/church"\]/);
  assert.doesNotMatch(css.replace(/html(?::not\()?\[data-qtin-open\]\)?[^{]*\{[^}]*\}/g,''),/a\[href="\/qtin\/church"\]/,'no unconditional QTIN rule');
});

async function run({now,health,stored=null}){
  const dataset={},store=new Map(stored?[['ekodi:qtin-period:v1',JSON.stringify(stored)]]:[]);
  let fetched=0;
  const ctx={
    document:{documentElement:{dataset}},
    sessionStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
    window:{},AbortController,setTimeout,clearTimeout,JSON,
    Date:class extends Date{constructor(...a){super(...(a.length?a:[now]))} static now(){return now.getTime()}},
    fetch:async()=>{fetched++;if(health instanceof Error)throw health;return {json:async()=>health}}
  };
  ctx.window=ctx;
  vm.runInNewContext(read('church-qtin-period.js'),ctx);
  const first=dataset.qtinOpen;
  await new Promise(r=>setTimeout(r,10));
  return {first,final:dataset.qtinOpen,fetched,store};
}

test('service state decides emphasis; calendar 15~25 KST is only the fallback',async()=>{
  // 2026-12-06 KST: outside the window; service also closed → no emphasis.
  let r=await run({now:new Date('2026-12-06T01:00:00Z'),health:{campaign:{state:'closed'}}});
  assert.equal(r.first,undefined);assert.equal(r.final,undefined);
  // 15th 00:30 KST (still 14th UTC) → calendar says open immediately.
  r=await run({now:new Date('2026-12-14T15:30:00Z'),health:{campaign:{state:'open'}}});
  assert.equal(r.first,'true');assert.equal(r.final,'true');
  // Admin force-open outside the window wins over the calendar.
  r=await run({now:new Date('2026-12-06T01:00:00Z'),health:{campaign:{state:'open'}}});
  assert.equal(r.final,'true');
  // Admin force-close inside the window wins too.
  r=await run({now:new Date('2026-12-20T01:00:00Z'),health:{campaign:{state:'closed'}}});
  assert.equal(r.first,'true');assert.equal(r.final,undefined);
  // Network failure keeps the calendar result (26th KST → closed).
  r=await run({now:new Date('2026-12-25T15:30:00Z'),health:new Error('offline')});
  assert.equal(r.final,undefined);
  // Unknown payload is ignored.
  r=await run({now:new Date('2026-12-20T01:00:00Z'),health:{ok:false}});
  assert.equal(r.final,'true');
  // Fresh cache skips the network.
  r=await run({now:new Date('2026-12-06T01:00:00Z'),health:{campaign:{state:'closed'}},stored:{open:true,at:new Date('2026-12-06T00:55:00Z').getTime()}});
  assert.equal(r.fetched,0);assert.equal(r.final,'true');
});
