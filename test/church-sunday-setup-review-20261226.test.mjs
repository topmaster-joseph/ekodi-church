// CHURCH-SUNDAY-SETUP-REVIEW-001 (2026-12-26 소유자 지시): 주일모임 자동셋팅을 사이트관리에서 검토. 자동 공개는 없다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(read('my/worship-review.js'), ctx);
const R = ctx.window.EkodiSundayReview;
const slots = ['경배찬양', '입례찬송', '회개찬송', '말씀찬송', '결단찬송', '파송찬송'];
const ready = () => ({
  date: '2027-01-03',
  row: { scripture: '열왕기상 1:22–31', title: '맹세한 대로', songs: slots.map(s => s + ': 곡').join('\n'), sermon: { sections: [{ title: '첫째', paras: ['글'] }] },
    bulletin: { order: { 말씀봉독: '열왕기상 1:22-31', 말씀선포: '맹세한 대로' }, week: [['일 1/3', '왕상 1:22-31'], ['월 1/4', '왕상 1:31-40']], committee: [['구분', '12/27', '01/03'], ['대표기도', '가', '나']], announce: ['환영합니다.'] } },
  src: { bulletin_url: 'b', slides_url: 'p', sermon_url: 's' },
  page: { week: [], announce: [], committee: [], songs: Object.fromEntries(slots.map(s => [s, '찬양곡: 확인필요'])) },
  packet: { slides: [{ title: '표지', lines: [] }, { kicker: '말씀찬송', lines: ['확인필요'] }] },
  common: { passage: '열왕기상 1:22-31', title: '맹세한 대로' }
});
const states = d => Object.fromEntries(R.review(d).map(i => [i.key, i.state]));
const note = (d, key) => R.review(d).find(i => i.key === key).note;

test('모두 갖춰지면 전 항목 완료', () => {
  assert.deepEqual([...new Set(Object.values(states(ready())))], ['done']);
  assert.deepEqual(R.review(ready()).map(i => i.label).join(), '본문·제목,주보,PPT,설교 원고,찬양,예배위원,교회소식');
});
test('「확인필요」와 빈 칸을 항목별로 짚어 준다', () => {
  const d = ready();
  d.row.bulletin.week[1][1] = '확인필요'; d.row.bulletin.committee[1][2] = '확인필요'; d.row.bulletin.announce.push('송구영신예배 시간은 확인필요.');
  d.row.songs = '입례찬송: 예수 우리 왕이여'; d.row.sermon.sections[0].paras = ['확인필요'];
  const s = states(d);
  for (const k of ['bulletin', 'committee', 'announce', 'songs', 'sermon']) assert.equal(s[k], 'check', k);
  assert.match(note(d, 'bulletin'), /1\/4/); assert.match(note(d, 'committee'), /대표기도/); assert.match(note(d, 'songs'), /경배찬양/); assert.doesNotMatch(note(d, 'songs'), /입례찬송/);
});
test('지난주 날짜가 남은 주보, 공통본문·주보 원본과 다른 본문은 확인필요', () => {
  const d = ready(); d.row.bulletin.week[0][0] = '일 12/27'; d.row.scripture = '시편 1:1-6'; d.row.bulletin.committee[0] = ['구분', '12/20', '12/27'];
  assert.match(note(d, 'bulletin'), /12\/27부터/); assert.match(note(d, 'word'), /공통본문\(열왕기상 1:22-31\)과 다릅니다/); assert.match(note(d, 'committee'), /1\/3 칸이 없습니다/);
});
test('준비 전 주간은 없음으로 보이고 오류가 나지 않는다', () => {
  const s = states({ date: '2027-01-03', row: { scripture: '', title: '' }, src: {} });
  assert.deepEqual([...new Set(Object.values(s))], ['none']);
  assert.deepEqual([...new Set(Object.values(states({ date: '2027-01-03' })))], ['none']);
});
test('저장값이 없으면 준비된 주보 화면의 값을 쓴다', () => {
  const d = ready(); d.page.announce = ['화면 소식']; delete d.row.bulletin.announce;
  assert.equal(states(d).announce, 'done');
  assert.equal(R.songsBySlot('결단찬양: 가', { 결단찬송: '' }).결단찬송, '가');
});
test('이번 주·다음 주 주일은 한국시간 기준, 주일 당일 포함', () => {
  const at = iso => [...R.sundays(Date.parse(iso))];
  assert.deepEqual(at('2026-12-26T02:00:00+09:00'), ['2026-12-27', '2027-01-03']);
  assert.deepEqual(at('2026-12-27T23:59:00+09:00'), ['2026-12-27', '2027-01-03']);
  assert.deepEqual(at('2026-12-28T00:01:00+09:00'), ['2027-01-03', '2027-01-10']);
});
test('화면 연결: 주일모임 카드 안, 공개 상태만 저장하고 충돌을 확인한다', () => {
  const html = read('my/index.html'), js = read('my/worship-review.js');
  const card = html.slice(html.indexOf('data-sunday-card'), html.indexOf('data-weekday="6"'));
  assert.match(card, /data-sunday-review/);
  assert.ok(html.indexOf('worship-hub.js') < html.indexOf('worship-review.js'));
  assert.equal((js.match(/method: '/g) || []).length, 1);
  assert.match(js, /JSON\.stringify\(\{ is_published: next, updated_at: new Date\(\)\.toISOString\(\) \}\)/);
  assert.match(js, /'&updated_at=eq\.' \+ encodeURIComponent/);
  assert.doesNotMatch(js, /innerHTML/);
});
test('당일 시작 1시간 전 자동 공개 시각을 안내한다 (CHURCH-WORSHIP-AUTO-PUBLISH-001)', () => {
  assert.equal(R.autoOpen('일요일 오전 11시'), '오전 10:00');
  assert.equal(R.autoOpen('11:00'), '오전 10:00');
  assert.equal(R.autoOpen('오후 3시 30분'), '오후 2:30');
  assert.equal(R.autoOpen(''), '오전 10:00');
  const at = iso => R.autoPending('2026-12-27', '일요일 오전 11시', Date.parse(iso));
  assert.equal(at('2026-12-27T09:59:00+09:00'), true);
  assert.equal(at('2026-12-27T10:00:00+09:00'), false);
  assert.match(read('worship/review-gate.js'), /당일 1시간 전 자동 공개/);
});
