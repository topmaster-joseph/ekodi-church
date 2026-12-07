import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

for (const d of ['2026-12-06','2026-12-13']) {
  test(`${d} bulletin menu: member tabs first, prep tools folded, print as an action`,()=>{
    const html=read(`worship/${d}/index.html`);
    const main=html.slice(html.indexOf('class="mode-nav-main"'),html.indexOf('class="mode-nav-prep"'));
    assert.match(main,/data-mode-link="bulletin">주보</);
    assert.match(main,/>말씀나눔</);assert.match(main,/>주기도문 발음</);
    assert.doesNotMatch(main,/operator|stage|vertical/);
    assert.match(html,/<summary>예배 준비<\/summary>[\s\S]*data-mode-link="operator"[\s\S]*data-mode-link="stage"[\s\S]*data-mode-link="vertical"/);
    assert.match(html,/id="print-bulletin" type="button" class="nav-print" aria-label="주보 인쇄"/);
    assert.match(read(`worship/${d}/worship.js`),/link\.closest\('\.mode-nav-prep'\)/);
    assert.match(read(`worship/${d}/worship.css`),/\.mode-nav-main\{display:flex/);
  });
}
