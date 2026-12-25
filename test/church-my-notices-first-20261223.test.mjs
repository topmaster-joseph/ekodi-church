import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
test('공지사항 탭(2026-12-25부터 두 번째, 첫 화면은 내정보)은 읽기 전용이다', async () => {
  const [html, tabs, js] = await Promise.all([read('my/index.html'), read('my/tabbed-home.js'), read('my/notices-inline.js')]);
  assert.deepEqual([...html.matchAll(/data-member-tab="([^"]+)"/g)].slice(0, 2).map(m => m[1]), ['myinfo', 'notices']);
  assert.match(html, /id="panel-notices"[^>]*tabindex="0" hidden>/);
  assert.match(html, /notices-inline\.js/);
  assert.match(tabs, /\[\/\\\/ekodichurch\\\/notices\/, 'notices'\]/, '머리글 공지사항은 이 탭을 연다');
  assert.match(js, /categoryId === 'notice'/);
  assert.match(js, /post\.locked/);
  assert.doesNotMatch(js, /innerHTML|method:\s*'(?:POST|PATCH|PUT|DELETE)'/);
});
