import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('사이트관리 holds 예배설정 and 방송설정 as tab buttons, each opening right below', () => {
  const html = read('my/index.html');
  const extras = html.slice(html.indexOf('id="churchAdminExtras"'), html.indexOf('id="panel-studio"') + 400);
  assert.match(extras, /role="tablist" aria-label="예배 관리 메뉴"/);
  assert.match(extras, /id="tab-prep"[^>]*>예배설정</);
  assert.match(extras, /id="tab-broadcast" aria-controls="panel-studio"[^>]*>방송설정</);
  assert.match(extras, /id="panel-studio" role="tabpanel"[^>]*data-studio-src="\/live\/church\/\?mode=studio&amp;activity=sunday&amp;embed=church-mypage"/);
  assert.doesNotMatch(extras, /<a href="\/live\/church\/\?mode=studio&amp;activity=sunday">방송 준비실<\/a>/, 'no separate page link any more');
  assert.match(html, /studio-tab\.js\?v=20261220/);
});

test('tab buttons are exclusive and the studio frame mounts only when 방송설정 is open', () => {
  const adopt = read('my/admin-adopt.js');
  assert.match(adopt, /function select\(btn\)/);
  assert.match(adopt, /ekodi:church-admin-tab/);
  assert.match(adopt, /get\('tab'\) === 'live'/);
  const studio = read('my/studio-tab.js');
  assert.match(studio, /getElementById\('tab-broadcast'\)/);
  assert.match(studio, /addEventListener\('ekodi:church-admin-tab', refresh\)/);
  assert.match(studio, /frame\.src = slot\.dataset\.studioSrc/);
  assert.match(studio, /방송 준비실 새 창으로 열기/, 'falls back to a new-window link if the frame is refused');
});
