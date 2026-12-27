import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('2026-12-27: 찬양 자리는 전체 순서의 그 줄 아래에 펼쳐지고 다시 누르면 접힌다', () => {
  const app = read('praise/app.js'), css = read('praise/styles.css');
  assert.match(app, /show\(id===active&&!id\.startsWith\('@'\)\?'@order':id\)/);
  assert.match(app, /row\.append\(panel\);panel\.hidden=false/);
  assert.match(app, /aria-expanded="\$\{open\}"/);
  // 목록을 다시 그리기 전에 입력칸을 밖으로 빼야 입력이 사라지지 않는다.
  assert.ok(app.indexOf("$('panelOrder').append(panel)") < app.indexOf("$('orderList').innerHTML="));
  assert.match(css, /\.slot-panel \.song\{display:flex/);
});
