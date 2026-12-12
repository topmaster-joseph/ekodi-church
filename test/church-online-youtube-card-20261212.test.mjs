import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../church-homepage-layout.css', import.meta.url), 'utf8');
test('YouTube card has one readable action and the channel link only once', () => {
  const card = html.slice(html.indexOf('class="ministry-card media-card'), html.indexOf('class="ministry-card live-card'));
  assert.equal((card.match(/에코디교회 채널 ↗/g) || []).length, 1);
  assert.doesNotMatch(card, /youtube-direct-actions">[\s\S]*?class="button text"[\s\S]*?<\/div>/);
  assert.match(css, /media-card \.compact-video\{margin-top:14px\}/);
  assert.match(css, /youtube-direct-actions \.button\.primary\{background:#fff;color:var\(--deep\)/);
});
test('online section starts with the cards: no heading block, no footnote, no nested 도움 tab', () => {
  const section = html.slice(html.indexOf('id="online"'), html.indexOf('id="giving"'));
  assert.doesNotMatch(section, /online-head|07 · ONLINE|내부 방송·녹화 기본/);
  assert.match(css, /#online\.section\{padding-top:/);
  const live = readFileSync(new URL('../live/live.js', import.meta.url), 'utf8');
  assert.match(live, /ekodiUserAssist='off'/);
});
test('live caption overlay only shows while a broadcast video is actually playing', () => {
  const cap = readFileSync(new URL('../live/live-captions.js', import.meta.url), 'utf8');
  assert.match(cap, /\|\| !broadcastPlaying\(\)/);
  assert.match(cap, /!video\.paused && !video\.ended && video\.readyState >= 2/);
});
test('silence hallucination captions are dropped', () => {
  const cap = readFileSync(new URL('../live/live-captions.js', import.meta.url), 'utf8');
  const src = cap.match(/function isNoiseCaption\(text\) \{[\s\S]*?\n  \}/)[0];
  const isNoiseCaption = new Function(src + '; return isNoiseCaption;')();
  for (const t of ['한글자막 by 한효정', '고맙습니다.', '시청해 주셔서 감사합니다', '']) assert.equal(isNoiseCaption(t), true, t);
  for (const t of ['오늘 말씀은 고린도전서입니다.', '함께 기도하겠습니다.']) assert.equal(isNoiseCaption(t), false, t);
});
