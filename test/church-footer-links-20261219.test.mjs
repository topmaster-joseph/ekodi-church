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
test('every church footer carries gatherings and quick links (소식지 → 마이페이지 소식지 탭)', () => {
  let footers = 0;
  for (const path of pages) {
    const html = readFileSync(new URL('../' + path, import.meta.url), 'utf8');
    if (!html.includes('church-footer-info')) continue;
    footers++;
    const footer = html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));
    assert.match(footer, /<p class="church-footer-hours" aria-label="모임 안내"><span>주일모임 매주 일요일 오전 11시<\/span><span>토요모임 매주 토요일 오전 11시<\/span><span>심야기도 매일 밤 11시 30분<\/span><\/p>/, path);
    assert.match(footer, /<a href="\/ekodichurch\/my\/\?tab=newsletter">소식지<\/a>/, path);
    assert.match(footer, /<a href="\/ekodichurch\/my\/">마이페이지<\/a>/, path);
    assert.match(footer, /고유번호 307-82-82097/, path);
    assert.doesNotMatch(footer, /010-/, path);
  }
  assert.ok(footers >= 12, 'all church user pages');
  const css = readFileSync(new URL('../church-footer.css', import.meta.url), 'utf8');
  assert.match(css, /\.church-footer-hours\{/);
  assert.match(css, /\.church-footer-links a\{/);
});
