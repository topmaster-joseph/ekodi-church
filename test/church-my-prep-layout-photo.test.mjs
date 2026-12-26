import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('예배준비실 fills the same width as the header and footer', () => {
  const css = read('my/styles.css');
  assert.match(css, /#panel-prep>\.wrap\.prep-wrap\{width:100%;max-width:none;margin:0/);
  assert.match(css, /footer\.site-footer\.church-footer\.church-member-shared-footer \.church-footer-inner\{width:min\(var\(--church-member-width\),calc\(100% - 40px\)\)!important/);
  assert.match(css, /#panel-prep \.prep-wrap \.card small[^{]*\{letter-spacing:normal/);
  assert.match(read('my/index.html'), /prep-tab\.js\?v=\d+/);
  assert.match(read('my/prep-tab.js'), /mypage\/(styles\.css|app\.js)\?v=\d{8}-[a-z-]+/);
});

test('bulletin photo defaults to the previous week, with a preview', () => {
  const app = read('mypage/app.js');
  assert.match(app, /service_date=lt\.'\+date\+'&photo_url=not\.is\.null&order=service_date\.desc&limit=1/);
  assert.match(app, /지난주\(\$\{box\.dataset\.inheritDate/);
  assert.match(app, /patch\.photo_url=\$\('bulletinEditor'\)\.dataset\.inherit/);
  assert.match(read('mypage/index.html'), /id="bePhotoPreview" hidden><img alt="주보 사진 미리보기"><p id="bePhotoNote">/);
  const page = read('worship/bulletin-data.js');
  assert.match(page, /show the most recent earlier week's photo/);
  assert.match(page, /ALLOWED_IMAGE\.test\(String\(p\.photo_url/);
});

test('예배준비실 shows only the upcoming Sunday, with originals and the same web document below for editing (2026-12-20)', () => {
  const app = read('mypage/app.js');
  assert.match(app, /const shown=SITE==='church'\?items\.slice\(0,1\)/);
  assert.match(app, /list\.innerHTML=tabs\+shown\.map\(/);
  assert.match(app, /class="review-web-frame" src="\$\{esc\(v\.page\|\|\('\/ekodichurch\/worship\/'\+v\.date\+'\/'\)\)\}"/);
  assert.match(read('mypage/styles.css'), /\.review-web-frame\{/);
});

test('주보편집 and 모임 정보 fill leaders, preacher and worship committee from the previous week (2026-12-20)', () => {
  const app = read('mypage/app.js');
  assert.match(read('mypage/index.html'), />주보편집</);
  assert.match(app, /service_date=lt\.'\+date\+'&order=service_date\.desc&limit=1'/);
  assert.match(app, /for\(const k of \['serve','stats','committee','sponsors'\]\)/);
  assert.match(app, /prayer:latest\?\.prayer\|\|'',meal:latest\?\.meal\|\|''/);
});
