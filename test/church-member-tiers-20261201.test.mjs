import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('notices and schedules send the sign-in token and show a login link for locked items', () => {
  const js = read('church-public-updates.js');
  assert.match(js, /getJson\(BASE\+'\/posts',\{headers:readHeaders\(\)\}\)/);
  assert.match(js, /locked:post\.locked===true/);
  assert.match(js, /일정 상세 안내는 로그인한 뒤 볼 수 있습니다/);
  assert.match(js, /url\.searchParams\.set\('site','church'\)/);
  const cal = read('church-shared-schedules.js');
  assert.match(cal, /response\.status===401/);
  assert.match(cal, /authorization:'Bearer '\+signedIn/);
});

test('community board: server decides the tier, official categories stay off, own-post controls only', () => {
  const js = read('community/community.js');
  assert.match(js, /const OFFICIAL = new Set\(\['notice', 'schedule', 'assembly'\]\)/);
  assert.match(js, /const canWrite = \(\) => tier === 'member' \|\| tier === 'minister'/);
  assert.match(js, /if \(post\.own\)/);
  assert.match(js, /call\('\/me'\)/);
  for (const line of js.split('\n').filter(l => l.includes('innerHTML'))) {
    // Only fixed markup (plus the numeric post id) is ever assigned as HTML; user text uses textContent.
    assert.match(line, /innerHTML = '</, line);
    assert.doesNotMatch(line.replace(/' \+ post\.id \+ '/g, ''), /\+/, line);
  }
  const html = read('community/index.html');
  assert.match(html, /<meta name="robots" content="noindex,nofollow,noarchive">/);
  for (const src of [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map(m => m[1])) assert.ok(src.startsWith('/ekodichurch/') || src === '/points-presence-boot.js' || src === '/sosik/embed.js', src); // same-origin EKODI points boot (#6739)
});

test('my page shows the tier, the registration request, and minister approvals', () => {
  const html = read('my/index.html');
  assert.match(html, /id="churchMembership"/);
  assert.match(html, /<script src="\.\/membership\.js(\?v=\d+)?" defer><\/script>/);
  assert.match(html, /href="\/ekodichurch\/community\/"><small>BOARD<\/small><strong>교인 게시판<\/strong>/);
  const js = read('my/membership.js');
  for (const label of ['방문자', '홈페이지 회원', '교회 등록회원', '사역자']) assert.match(js, new RegExp(label));
  assert.match(js, /call\('\/membership-requests', 'POST'/);
  assert.match(js, /call\('\/membership-requests\/decision', 'POST', \{personId: p\.personId, decision\}\)/);
  assert.match(js, /if \(m\.role === 'member'\)/, 'only plain members can be released from the page');
});

test('prayer (기도제목) category: members choose it, see its tab and badge; others are told it is member-only', () => {
  const js = read('community/community.js');
  assert.match(js, /<option value="prayer">기도제목 \(교회 등록회원만 보기\)<\/option>/);
  assert.match(js, /if \(canWrite\(\)\) items\.push\(\['prayer', CATEGORY\.prayer\]\)/);
  assert.match(js, /기도제목은 교회 등록회원만 볼 수 있습니다/);
  assert.match(js, /\.\.\.\(categoryId \? \{categoryId\} : \{\}\)/);
  assert.match(js, /'PATCH', \{title, body, categoryId\}/);
});

test("prayer '응답됨': badge for everyone who receives it, toggle only for the author or a minister", () => {
  const js = read('community/community.js');
  assert.match(js, /if \(post\.answered === true\) button\.append\(el\('span', 'community-answered', '응답됨 ✓'\)\)/);
  assert.match(js, /if \(post\.own \|\| full\.own \|\| tier === 'minister'\)/);
  assert.match(js, /call\('\/posts\/' \+ post\.id \+ '\/answered', 'POST', \{answered: !answered\}\)/);
  assert.match(js, /작성자와 사역자만 바꿀 수 있습니다/);
});
