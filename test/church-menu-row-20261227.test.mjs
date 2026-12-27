// CHURCH-MENU-ROW-001 / CHURCH-HEADER-NAME-001 (2026-12-27 소유자 지시)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('휴대폰·태블릿 머리글은 접힌 버튼 대신 메뉴를 둘째 줄에 바로 보인다', () => {
  const css = read('church-account-header.css'), row = css.slice(css.indexOf('CHURCH-MENU-ROW-001'));
  assert.match(row, /\.menu-button\{display:none!important\}/);
  assert.match(row, /#main-nav#main-nav\{[^}]*display:flex!important;flex-flow:row nowrap!important;flex:1 0 100%!important[^}]*overflow-x:auto!important/s);
  // 로그인 머리글을 한 줄로 묶던 규칙은 메뉴와 카드를 화면 밖으로 밀어냈다.
  assert.doesNotMatch(css, /flex-wrap:nowrap!important/);
});
test('모든 화면이 같은 버전의 머리글 파일을 읽는다', () => {
  for (const f of ['index.html', 'church-shell.js', 'schedule/index.html', 'notices/index.html', 'devotion/index.html', 'together/index.html', 'community/index.html', 'assembly/2026/index.html']) assert.match(read(f), /church-account-header\.css\?v=20261227a/, f);
});
test('이름을 확인하는 동안 「EKODI 회원」으로 바뀌지 않고, 로그아웃하면 기억한 이름을 지운다', () => {
  const js = read('church-account-header.js');
  assert.doesNotMatch(js, /'EKODI 회원'/);
  assert.match(js, /member\(knownName\(user\.id\) \|\| safeName\(null, user\)\)/);
  assert.match(js, /keepName\('', ''\)/);
});
