import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('사이트관리 holds 예배설정 and 방송설정 as tab buttons, each opening right below', () => {
  const html = read('my/index.html');
  const extras = html.slice(html.indexOf('id="churchAdminExtras"'), html.indexOf('id="panel-studio"') + 400);
  assert.match(extras, /role="tablist" aria-label="교회 관리 메뉴"/);
  assert.match(extras, /id="tab-prep"[^>]*>주보설정</);
  assert.match(extras, /id="tab-broadcast" aria-controls="panel-studio"[^>]*>방송설정</);
  assert.match(extras, /id="panel-studio" role="tabpanel"[^>]*data-studio-src="\/live\/church\/\?mode=studio&amp;activity=sunday&amp;embed=church-mypage"/);
  assert.doesNotMatch(extras, /<a href="\/live\/church\/\?mode=studio&amp;activity=sunday">방송 준비실<\/a>/, 'no separate page link any more');
  assert.match(html, /studio-tab\.js\?v=2026122401/);
});

test('tab buttons are exclusive and the studio frame mounts only when 방송설정 is open', () => {
  const adopt = read('my/admin-adopt.js');
  assert.match(adopt, /function select\(btn\)/);
  assert.match(adopt, /ekodi:church-admin-tab/);
  assert.match(adopt, /get\('tab'\) === 'live'/);
  const studio = read('my/studio-tab.js');
  assert.match(studio, /\['tab-broadcast', 'panel-studio', ''\]/);
  assert.match(studio, /getElementById\(tabId\)/);
  assert.match(studio, /addEventListener\('ekodi:church-admin-tab', refresh\)/);
  assert.match(studio, /frame\.src = \(activity !== .sunday. \|\| title \|\| date \|\| studioTab\) \? studioUrl\(true\) : slot\.dataset\.studioSrc/);
  assert.match(studio, /방송 준비실 새 창으로 열기/, 'falls back to a new-window link if the frame is refused');
});

test('2026-12-20: 방송 준비 links land in 사이트관리 > 방송설정, never the standalone studio', () => {
  const home = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(home, /href="\/live\/church\/\?mode=studio/, 'homepage has no standalone studio link');
  assert.equal((home.match(/href="\/ekodichurch\/my\/\?tab=live&amp;activity=(?:sunday|event)/g) || []).length, 4);
  assert.match(readFileSync(new URL('../church-weekly-worship.js', import.meta.url), 'utf8'), /new URL\('\/ekodichurch\/my\/',location\.origin\);\n  url\.searchParams\.set\('tab','live'\)/);
  const js = readFileSync(new URL('../my/studio-tab.js', import.meta.url), 'utf8');
  assert.match(js, /ACTIVITIES = \['sunday', 'prayer', 'fellowship', 'event', 'mission'\]/);
  assert.match(js, /slice\(0, 150\)/);
  assert.match(js, /q\.set\('embed', 'church-mypage'\)/);
});

test('2026-12-20: every 사이트관리 church screen is a tab button in one row; content opens only when clicked', () => {
  const html = read('my/index.html');
  for (const [tab, panel, label] of [['tab-presence', 'panel-presence', '현장 출결'], ['tab-roster', 'panel-roster', '예배위원']]) {
    assert.match(html, new RegExp('id="' + tab + '" aria-controls="' + panel + '"[^>]*hidden>' + label + '<'));
    assert.match(html, new RegExp('id="' + panel + '" role="tabpanel"[^>]*hidden>'));
  }
  assert.doesNotMatch(html, /id="tab-membership"/, '2026-12-20 18:51: 교회 등록 관리 버튼 삭제');
  assert.match(html, /id="panel-membership"[^>]*><div id="adminMembership"/);
  assert.match(html, /id="panel-roster"[^>]*><div id="adminRoster" class="admin-roster" hidden>/);
  const adopt = read('my/admin-adopt.js');
  assert.match(adopt, /querySelector\('\.ekodi-admin-hub__groups'\)/, 'church buttons join the shared 사이트관리 button row');
  assert.match(adopt, /bar\.prepend\(/);
  assert.match(adopt, /hubFrame\.hidden = Boolean\(btn\)/, 'only one screen is open at a time');
});

test('2026-12-24: 「채널설정」 sits right of 방송설정 and opens the studio on its 송출(채널) tab', () => {
  const html = read('my/index.html');
  assert.match(html, />방송설정<\/button>\n(?:.*\n)?\s*<button type="button" role="tab" id="tab-channel" aria-controls="panel-channel"[^>]*>채널설정<\/button>/);
  assert.match(html, /id="panel-channel" role="tabpanel" aria-labelledby="tab-channel" data-studio-tab="delivery" hidden/);
  assert.match(read('my/admin-adopt.js'), /pair\('tab-channel', 'panel-channel'\)/);
  const studio = read('my/studio-tab.js');
  assert.match(studio, /\['tab-channel', 'panel-channel', 'delivery'\]/);
  assert.match(studio, /if \(studioTab\) q\.set\('studioTab', studioTab\)/);
});
