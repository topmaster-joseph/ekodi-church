import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('2026-12-27: 예배자료 날짜는 나란한 탭이고 고른 날짜의 모임만 보인다', () => {
  const js = read('my/worship-hub.js'), css = read('my/styles.css');
  assert.match(js, /days\.className = 'worship-hub-days'/);
  assert.match(js, /classList\.toggle\('is-other-day', card\.dataset\.date !== date\)/);
  assert.match(js, /setAttribute\('aria-pressed'/);
  assert.match(css, /\.worship-hub-card\.is-other-day\{display:none!important\}/);
  assert.match(css, /\.worship-review-list li\{padding:3px 0\}/);
});
