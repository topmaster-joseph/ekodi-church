import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('2026-12-25: 예배자료 is a day-grouped list ordered by date and time', () => {
  const html = read('my/index.html');
  assert.match(html, /data-date="2026-12-25" data-time="11:00" data-until="2026-12-25">\n\s*<h3>성탄축하예배/);
  assert.match(html, /data-sunday-card data-weekday="0" data-time="11:00"/);
  assert.match(html, /data-weekday="6" data-time="11:00">\n\s*<h3>토요모임/);
  const js = read('my/worship-hub.js');
  assert.match(js, /\(a\.dataset\.date \+ a\.dataset\.time\)\.localeCompare\(b\.dataset\.date \+ b\.dataset\.time\)/);
  assert.match(js, /head\.className = 'worship-hub-day'/);
  assert.match(js, /card\.dataset\.date = next\.date; arrange\(\);/);
  const css = read('my/styles.css');
  assert.match(css, /\.worship-hub\{display:flex;flex-direction:column/);
  assert.match(css, /\.worship-hub-day\{/);
});
