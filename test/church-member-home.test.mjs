import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read=path=>readFile(new URL(`../${path}`,import.meta.url),'utf8');

test('church-local My Page is user-facing and separated from admin operations',async()=>{
  const [html,app,publicIndex,publicScript]=await Promise.all([
    read('my/index.html'),read('my/app.js'),read('index.html'),read('script.js')
  ]);
  assert.match(html,/EKODI CHURCH · MY PAGE/);
  assert.match(html,/noindex,nofollow,noarchive/);
  assert.match(html,/https:\/\/ekodi\.kr\/auth\/\?site=church/);
  assert.match(html,/data-ekodi-header-actions/);
  assert.match(html,/\.\/language\.js/);
  assert.doesNotMatch(html,/https:\/\/ekodi\.kr\/my\//);
  assert.doesNotMatch(html,/내 EKODI|MY EKODI|다른 EKODI 활동/);
  assert.doesNotMatch(html,/운영자 기능은 별도 관리자 화면에서 처리합니다/);
  assert.doesNotMatch(html,/church_worship_materials|current_site_access|tenant_admin/);
  assert.match(app,/sb-\.\*-auth-token/);
  assert.match(app,/clearAuthReturnFragment/);
  assert.match(app,/location\.hash\.startsWith\('#ekodi_'\)/);
  assert.doesNotMatch(publicIndex.match(/<nav id="main-nav"[\s\S]*?<\/nav>/)?.[0] || '', /마이페이지/);
  assert.match(publicIndex,/href="\/qtin\/church"/);
  assert.match(publicScript,/href: '\/qtin\/church'/);
  assert.doesNotMatch(publicIndex,/href="https:\/\/ekodi\.kr\/ekodichurch\/my/);
  assert.doesNotMatch(publicScript,/href: 'https:\/\/ekodi\.kr\/ekodichurch\/my/);
});

test('legacy worship console remains separate from the member home',async()=>{
  const [member,worship]=await Promise.all([read('my/index.html'),read('mypage/index.html')]);
  assert.match(worship,/에코디교회 예배준비실/);
  assert.match(worship,/id="originalWorkbench" hidden/);
  assert.match(worship,/id="originalLinkManage"/);
  assert.doesNotMatch(member,/PPT 다운로드|모두 준비하기|church_worship_materials/);
});


test('member-home label is translated across all nine public locales',async()=>{
  const [core,extended,shell]=await Promise.all([
    read('church-i18n.js'),read('church-i18n-extended.js'),read('church-shell-i18n.js')
  ]);
  assert.match(core, /'마이페이지':\{en:'My Page','zh-CN':'我的页面',ja:'マイページ'\}/);
  assert.match(extended, /add\('마이페이지'.*'Trang của tôi'.*'Миний хуудас'.*'Halaman saya'\)/);
  for(const locale of ['en','zh-CN','ja','my','kac','vi','mn','id']) assert.match(shell,new RegExp(locale.replace('-','\\-')+':'));
  assert.match(shell, /'마이페이지':\{/);
});
