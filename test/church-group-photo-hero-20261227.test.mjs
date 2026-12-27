import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url));
test('the main hero shows the church group photo, with files small enough for phones', () => {
  const html = read('index.html').toString();
  const hero = html.slice(html.indexOf('<section class="hero">'), html.indexOf('</section>', html.indexOf('<section class="hero">')));
  assert.match(hero, /<figure class="hero-photo">[\s\S]*church-group-photo\.webp[\s\S]*church-group-photo\.jpg[\s\S]*alt="[^"]+"/);
  assert.ok(hero.indexOf('hero-photo') < hero.indexOf('overview-grid'));
  assert.ok(read('church-group-photo.webp').length < 300 * 1024);
  assert.equal(read('church-group-photo.jpg')[0], 0xff);
});
