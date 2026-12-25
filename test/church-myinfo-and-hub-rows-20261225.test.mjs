import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('2026-12-25: 로그인 마이페이지 첫 탭은 「내정보」(계정·교인정보·활동이력)', () => {
  const html = read('my/index.html');
  assert.match(html, /<button type="button" id="tab-myinfo" role="tab" data-member-tab="myinfo" aria-controls="panel-myinfo" aria-selected="true" tabindex="0">/);
  assert.match(html, /id="panel-myinfo" role="tabpanel" aria-labelledby="tab-myinfo" tabindex="0">/);
  assert.match(html, /<h3 class="myinfo-h">활동이력<\/h3>/);
  assert.match(html, /myinfo-tab\.js\?v=/);
  const js = read('my/myinfo-tab.js');
  assert.match(js, /church-member-attendance-api/);
  assert.match(js, /authorization: 'Bearer ' \+ token/);
  assert.doesNotMatch(js, /method:\s*'(?:POST|PATCH|PUT|DELETE)'/);
});

test('2026-12-25: 예배자료는 한 줄 목록이고 누르면 자세히 펼친다', () => {
  const js = read('my/worship-hub.js');
  assert.match(js, /btn\.className = 'worship-hub-toggle'/);
  assert.match(js, /btn\.setAttribute\('aria-expanded', 'false'\)/);
  assert.match(js, /body\.hidden = !open/);
  const css = read('my/styles.css');
  assert.match(css, /\.worship-hub-card\[hidden\]\{display:none!important\}/);
  assert.match(css, /\.worship-hub-body\[hidden\]\{display:none\}/);
});
