import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../church-homepage-layout.css', import.meta.url), 'utf8');
test('YouTube card has one readable action and the channel link only once', () => {
  const card = html.slice(html.indexOf('class="ministry-card media-card'), html.indexOf('class="ministry-card live-card'));
  assert.equal((card.match(/에코디교회 채널 ↗/g) || []).length, 1);
  assert.doesNotMatch(card, /youtube-direct-actions">[\s\S]*?class="button text"[\s\S]*?<\/div>/);
  assert.match(css, /media-card \.compact-video\{margin-top:18px\}/);
  assert.match(css, /youtube-direct-actions \.button\.primary\{background:#fff;color:var\(--deep\)/);
});
