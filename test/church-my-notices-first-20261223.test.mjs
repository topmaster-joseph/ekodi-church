import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
test('마이페이지 첫 화면은 공지사항이고 읽기 전용이다', async () => {
  const [html, tabs, js] = await Promise.all([read('my/index.html'), read('my/tabbed-home.js'), read('my/notices-inline.js')]);
  assert.equal(html.match(/data-member-tab="([^"]+)"/)[1], 'notices');
  assert.match(html, /id="panel-notices"[^>]*tabindex="0">/);
  assert.match(html, /notices-inline\.js/);
  assert.match(tabs, /\[\/\\\/ekodichurch\\\/notices\/, 'notices'\]/, '머리글 공지사항은 이 탭을 연다');
  assert.match(js, /categoryId === 'notice'/);
  assert.match(js, /post\.locked/);
  assert.doesNotMatch(js, /innerHTML|method:\s*'(?:POST|PATCH|PUT|DELETE)'/);
});
