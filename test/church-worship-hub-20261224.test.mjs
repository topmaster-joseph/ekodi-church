import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('2026-12-24: 사이트관리 › 예배 starts with 「예배자료」, gathering view/send/edit for every linked worship', () => {
  const html = read('my/index.html'), panel = html.slice(html.indexOf('id="panel-chapel"'), html.indexOf('id="panel-presence"'));
  assert.match(html, /id="tab-chapel"[^>]*hidden>예배자료<\/button>\n\s*<button[^>]*id="tab-prep"/);
  assert.match(read('my/admin-adopt.js'), /\['예배', \['예배자료', '주보설정', '찬양설정', '방송설정', '채널 관리', '검색·홍보', '예배위원', '진행화면'\]\]/);
  for (const href of ['/ekodichurch/christmas/261225/?screen=1', '/ekodichurch/christmas/261225/presenter/', '/church/christmas/2026#order-worship', '/church/christmas/2026#christmas-message', '/mission/christmas/2026#order-meal', '/ekodimission/prep/']) assert.ok(panel.includes('href="' + href + '"'), href);
  for (const id of ['tab-prep', 'tab-broadcast']) assert.ok(panel.includes('data-hub-open="' + id + '"') && html.includes('id="' + id + '"'));
  assert.equal((html.match(/id="tab-chapel"/g) || []).length, 1);
  assert.doesNotMatch(html, /<<<<|>>>>>>>/);
});
test('Sunday links come from the canonical weekly index; every listed key exists in the panel', () => {
  const js = read('my/worship-hub.js'), html = read('my/index.html');
  assert.match(js, /worship\/weekly\.json/);
  for (const key of ['page', 'stage', 'operator', 'sermonPage', 'bulletin', 'slides', 'sermon']) assert.ok(html.includes('data-sunday="' + key + '"'), key);
});
test('an unknown address gets its own page with absolute assets', () => {
  const page = read('404.html');
  assert.match(page, /주소를 확인해 주세요/);
  for (const [, url] of page.matchAll(/(?:href|src)="([^"]+)"/g)) assert.ok(url.startsWith('/'), url);
});
