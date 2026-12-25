import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
test('2026-12-25: 휴대폰에서도 마이페이지 탭을 줄바꿈해 한 화면에, 예배 화면은 마이페이지 안에서 연다', () => {
  const css = read('my/styles.css');
  assert.match(css, /@media\(max-width:620px\)\{\.member-tabs-inner\{flex-wrap:wrap;/);
  assert.doesNotMatch(css, /\.member-tabs-inner\{flex-wrap:nowrap;overflow-x:auto/);
  const js = read('my/worship-hub.js');
  assert.match(js, /if \(url\.origin !== location\.origin \|\| !\/\^\\\/ekodichurch\\\/worship\\\/\/\.test\(url\.pathname\)\) return;/);
  assert.match(js, /frame\.src = url\.href;/);
  assert.match(js, /data-viewer-close>← 예배자료</);
});
