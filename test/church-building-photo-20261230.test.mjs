import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url));
test('오시는 길 shows the church building photo, light enough for phones and loaded lazily', () => {
  const html = read('index.html').toString();
  const start = html.indexOf('id="location"');
  const visit = html.slice(start, html.indexOf('</section>', start));
  assert.match(visit, /<figure class="visit-building-photo">[\s\S]*church-building-photo\.webp[\s\S]*church-building-photo\.jpg[\s\S]*alt="[^"]+"[^>]*loading="lazy"/);
  assert.ok(visit.includes('visit-facts'));
  assert.ok(read('church-building-photo.webp').length < 300 * 1024);
  assert.equal(read('church-building-photo.jpg')[0], 0xff);
});
