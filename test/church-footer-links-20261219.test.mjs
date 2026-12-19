// CHURCH-FOOTER-002 (2026-12-19 소유자 「푸터 내용 개선」): 모든 교회 화면 바닥글에 모임 안내·바로가기.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { globSync } from 'node:fs';

const pages = globSync('**/*.html', { cwd: new URL('..', import.meta.url).pathname }).filter(p => !p.startsWith('node_modules') && !p.startsWith('test/'));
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
