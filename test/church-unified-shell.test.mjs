import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL('../' + path, import.meta.url),'utf8');
const publicPages = ['index.html','devotion/index.html','notices/index.html','schedule/index.html','together/index.html'];
const memberPages = ['my/index.html','my/giving/index.html','my/attendance/index.html','presence/index.html'];
const routes = [
 '/ekodichurch/history',
 '/ekodichurch/notices/',
 '/ekodichurch/devotion/',
 '/ekodichurch/#worship',
 '/ekodichurch/schedule/',
 '/ekodichurch/#together',
];
function mainNavigation(html){
 const match = html.match(/<nav (?:id="main-nav"|class="church-shell-nav")[^>]*>([\s\S]*?)<\/nav>/);
 assert.ok(match,'canonical site menu must exist');
 const anchors = [...match[1].matchAll(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
 return anchors.map(a=>({href:a[1],label:a[2].replace(/<[^>]+>/g,'').trim()}));
}
test('six canonical Church destinations appear in identical order on all menus',async()=>{
 for (const page of [...publicPages,...memberPages,'live/index.html']){
  const html=await read(page);
  const anchors=mainNavigation(html);
  assert.deepEqual(anchors.map(x=>x.href),routes, page);
  assert.deepEqual(anchors.map(x=>x.label),['연혁','공지사항','매일묵상','예배·방송','주요일정','함께하기'],page);
  assert.match(html,/church-site-shell\.css/,page);
  assert.match(html,/class="site-footer church-footer/,page);
  assert.match(html,/data-ekodi-service-footer/,page);
 }
});
test('member and site headers use original first-party login and shared footer, not global My EKODI',async()=>{
 for(const page of memberPages){
  const html=await read(page);
  assert.match(html,/class="site-header church-member-shared-header"/,page);
  assert.match(html,/data-ekodi-header-actions/,page);
  assert.match(html,/church-member-navigation\.js/,page);
  assert.match(html,/church-shell\.js/,page);
  assert.match(html,/class="church-footer-inner"/,page);
  assert.doesNotMatch(html,/href="https:\/\/ekodi\.kr\/my\//,page);
 }
 for(const page of publicPages){
  const html=await read(page);
  assert.match(html,/church-account-header\.js/,page);
 }
});
test('shared header, main content and footer honor 1120px measure and responsive breakpoints',async()=>{
 const css=await read('church-site-shell.css');
 assert.match(css,/--church-content-width:1120px/);
 assert.match(css,/header\.site-header/);
 assert.match(css,/footer\.site-footer\.church-footer/);
 assert.match(css,/body>main\.wrap/);
 assert.match(css,/@media\(max-width:1023px\)/);
 assert.match(css,/@media\(max-width:560px\)/);
});
test('my page shows member menus only (2026-12-20): devotion·QTIN·board·newsletter·records, header duplicates removed, admin screens inside 사이트관리',async()=>{
 const [html,script]=await Promise.all([read('my/index.html'),read('my/tabbed-home.js')]);
 const tabs=[...html.matchAll(/data-member-tab="([^"]+)"/g)].map(x=>x[1]);
 assert.deepEqual(tabs,['myinfo','notices','assembly','devotion','newsletter','records','admin'],'예배·방송 탭은 머리글과 겹쳐 삭제');
 assert.match(html,/id="tab-myinfo"[^>]*aria-selected="true" tabindex="0"/,'첫 화면은 내정보(2026-12-25)');
 assert.match(html,/id="panel-devotion"[^>]*hidden>/);
 assert.match(html,/data-ekodi-newsletter-panel="church"/);
 const direct=[...html.matchAll(/class="member-tab-link" href="([^"]+)"/g)].map(x=>x[1]);
 assert.deepEqual(direct,['/qtin/church','/ekodichurch/community/'],'공지사항·주요일정·함께하기는 머리글 메뉴와 겹쳐 삭제');
 assert.doesNotMatch(html,/id="panel-worship"/);
 assert.match(html,/id="tab-admin"[^>]*hidden>/,'교회 관리 tab is hidden until a manager is confirmed');
 assert.match(html,/id="tab-prep"[^>]*hidden>/,'예배준비실 tab is hidden until a manager is confirmed');
 const admin=html.slice(html.indexOf('id="churchAdminExtras"'));
 assert.ok(admin.includes('data-studio-src="/live/church/?mode=studio&amp;activity=sunday&amp;embed=church-mypage"'),'방송설정 opens the existing 방송 준비실 inside 사이트관리 (2026-12-20)');
 assert.match(await read('my/admin-adopt.js'),/\[data-ekodi-mypage-panel="site"\]/);
 assert.match(script,/if \(!kinds\.has\(name\)\) name = tabs\[0\]/,'unknown or removed tabs fall back to the first member tab');
 for(const id of tabs)assert.match(html,new RegExp('id="panel-'+id+'"'));
 for(const id of ['service','onsite'])assert.match(html,new RegExp('data-attendance-tab="'+id+'"'));
 assert.match(html,/id="presenceAdminLink"[^>]*hidden style="display:none"/);
 assert.match(html,/현장활동 개인 집계는 아직 제공하지 않습니다/);
 assert.match(script,/scrollTabsToTop/);
 assert.match(script,/aria-selected/);
 const guard=await read('my/presence-admin-link.js');
 assert.match(guard,/response\.ok/);
 assert.match(guard,/link\.hidden=true/);
});
