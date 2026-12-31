// CHURCH-FOOTER-002 (2026-12-19 소유자 「푸터 내용 개선」): 모든 교회 화면 바닥글에 모임 안내·바로가기.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
function walk(dir, out = []) {
  for (const name of readdirSync(root + dir)) {
    if (name.startsWith('.') || name === 'node_modules' || name === 'test') continue;
    const rel = dir + name;
    if (statSync(root + rel).isDirectory()) walk(rel + '/', out); else if (name.endsWith('.html')) out.push(rel);
  }
  return out;
}
const pages = walk('');
test('every church footer keeps only information that is not already in the header or worship guide', () => {
  let footers = 0;
  for (const path of pages) {
    const html = readFileSync(new URL('../' + path, import.meta.url), 'utf8');
    if (!html.includes('church-footer-info')) continue;
    footers++;
    const footer = html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));
    // CHURCH-FOOTER-004 (2026-12-31 소유자 「푸터에도 불필요한 내용 삭제」): 예배안내와 겹치는 모임 시간, 머리글과 겹치는 마이페이지·소식지는 두지 않는다.
    assert.doesNotMatch(footer, /church-footer-hours|주일모임 매주|>소식지<|>마이페이지</, path);
    assert.match(footer, />에코디선교회<\/a>/, path);
    assert.match(footer, /고유번호 307-82-82097/, path);
    assert.doesNotMatch(footer, /010-/, path);
    // CHURCH-FOOTER-003 (2026-12-25 소유자 「불필요한 링크 문구 삭제」): 상단 메뉴와 겹치는 주요일정, 위 이메일과 겹치는 문의, 맨 위로 링크는 두지 않는다.
    assert.doesNotMatch(footer, />주요일정<\/a>/, path);
    assert.doesNotMatch(footer, />문의<\/a>/, path);
    assert.doesNotMatch(footer, /맨 위로/, path);
    assert.match(footer, /개인정보처리방침/, path);
    assert.match(footer, /이용약관/, path);
  }
  assert.ok(footers >= 12, 'all church user pages');
  const css = readFileSync(new URL('../church-footer.css', import.meta.url), 'utf8');
  assert.match(css, /\.church-footer-links a\{/);
});

test('worship guide lists each regular gathering once and nothing is injected into it', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const guide = html.slice(html.indexOf('<div class="schedule reveal">'), html.indexOf('id="message"'));
  for (const name of ['주일모임', '토요모임', '심야기도', '예배 문의']) assert.equal(guide.split('<span>' + name + '</span>').length, 2, name);
  assert.doesNotMatch(readFileSync(new URL('../script.js', import.meta.url), 'utf8'), /ekodiPublishedWorship|schedule\.prepend/);
});
