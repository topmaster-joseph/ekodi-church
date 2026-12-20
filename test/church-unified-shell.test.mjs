import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL('../' + path, import.meta.url),'utf8');
const publicPages = ['index.html','devotion/index.html','notices/index.html','schedule/index.html','together/index.html'];
const memberPages = ['my/index.html','my/giving/index.html','my/attendance/index.html','presence/index.html'];
const routes = [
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
test('five canonical Church destinations appear in identical order on all menus',async()=>{
 for (const page of [...publicPages,...memberPages,'live/index.html']){
  const html=await read(page);
  const anchors=mainNavigation(html);
  assert.deepEqual(anchors.map(x=>x.href),routes, page);
  assert.deepEqual(anchors.map(x=>x.label),['공지사항','매일묵상','예배·방송','주요일정','함께하기'],page);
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
test('my page exposes three member tabs (헌금/출결 merged 2026-12-20) plus direct community links (plus manager-only 교회 관리), with 실시간 연결 and a manager-only 예배준비실 inside 예배·방송, and nested safe attendance categories',async()=>{
 const [html,script]=await Promise.all([read('my/index.html'),read('my/tabbed-home.js')]);
 const tabs=[...html.matchAll(/data-member-tab="([^"]+)"/g)].map(x=>x[1]);
 assert.deepEqual(tabs,['worship','devotion','newsletter','records','admin'],'소식지는 마이페이지 안 탭(2026-12-19: 신청 전 받기 신청, 신청 후 받은 목록)');
 assert.match(html,/data-ekodi-newsletter-panel="church"/);
 const direct=[...html.matchAll(/class="member-tab-link" href="([^"]+)"/g)].map(x=>x[1]);
 assert.deepEqual(direct,['/qtin/church','/ekodichurch/#together','/ekodichurch/schedule/','/ekodichurch/notices/','/ekodichurch/community/']);
 assert.match(html,/id="tab-admin"[^>]*hidden>/,'교회 관리 tab is hidden until a manager is confirmed');
 const worshipTabs=[...html.matchAll(/data-worship-tab="([^"]+)"/g)].map(x=>x[1]);
 assert.deepEqual(worshipTabs,[],'예배·방송 is the member view only; 예배준비실 moved into 사이트관리 (2026-12-20)');
 assert.match(html,/id="tab-prep"[^>]*hidden>/,'예배준비실 tab is hidden until a manager is confirmed');
 const worship=html.slice(html.indexOf('id="panel-worship"'),html.indexOf('id="panel-devotion"'));
 assert.match(worship,/class="member-subtabs member-quicktabs"/);
 for(const href of ['/ekodichurch/#weekly-worship','/ekodichurch/#worship','/live/church/','https://www.youtube.com/@ekodichurch'])assert.ok(worship.includes('href="'+href+'"'),href);
 assert.ok(!worship.includes('mode=studio'),'방송 준비실 is an admin menu (사이트관리)');
 const admin=html.slice(html.indexOf('id="churchAdminExtras"'));
 assert.ok(admin.includes('data-studio-src="/live/church/?mode=studio&amp;activity=sunday&amp;embed=church-mypage"'),'방송설정 opens the existing 방송 준비실 inside 사이트관리 (2026-12-20)');
 assert.match(await read('my/admin-adopt.js'),/\[data-ekodi-mypage-panel="site"\]/);
 assert.doesNotMatch(worship,/member-action-grid|worship-panel-service|worship-panel-live/);
 assert.doesNotMatch(worship,/id="panel-prep"/);
 assert.match(script,/worshipKinds\.has\(name\)/,'old ?tab=live / ?tab=prep addresses open the matching sub-tab');
 for(const id of tabs)assert.match(html,new RegExp('id="panel-'+id+'"'));
 for(const id of ['service','onsite'])assert.match(html,new RegExp('data-attendance-tab="'+id+'"'));
 assert.match(html,/id="presenceAdminLink"[^>]*hidden style="display:none"/);
 assert.match(html,/개인 출결 API에서 현장활동의 별도 집계는 지원하지 않습니다/);
 assert.match(script,/scrollTabsToTop/);
 assert.match(script,/aria-selected/);
 const guard=await read('my/presence-admin-link.js');
 assert.match(guard,/response\.ok/);
 assert.match(guard,/link\.hidden=true/);
});
