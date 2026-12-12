import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('주보 tab sits right after 예배·방송 on every Church header and points to the latest-bulletin page', () => {
  for (const path of ['index.html', 'devotion/index.html', 'notices/index.html', 'schedule/index.html', 'together/index.html']) {
    const nav = read(path).match(/<nav id="main-nav"[\s\S]*?<\/nav>/)?.[0] || '';
    assert.match(nav, /예배·방송<\/a>\s*<a href="\/ekodichurch\/worship\/">주보<\/a>/, path);
  }
  const page = read('worship/index.html');
  assert.match(page, /<script src="\.\/latest\.js\?v=20261207" defer><\/script>/);
  assert.doesNotMatch(page, /<script>(?!<)/, 'no inline script (CSP script-src self)');
});

async function runLatest(services, now) {
  const elements = { status: { textContent: '' }, link: { href: '' } };
  let replaced = null;
  const context = {
    Date: class extends Date { static now() { return now; } },
    document: { querySelector: sel => (sel.includes('status') ? elements.status : elements.link) },
    location: { replace: url => { replaced = url; } },
    fetch: async () => ({ ok: true, json: async () => ({ services }) }),
  };
  vm.runInNewContext(read('worship/latest.js'), context);
  await new Promise(resolve => setTimeout(resolve, 10));
  return { replaced, elements };
}

test('latest bulletin = newest Sunday on or before today (KST), else the last registered one', async () => {
  const services = ['2026-11-29', '2026-12-06', '2026-12-13'].map(date => ({ date, page: `/ekodichurch/worship/${date}/` }));
  const mon = await runLatest(services, Date.parse('2026-12-07T03:00:00+09:00'));
  assert.equal(mon.replaced, '/ekodichurch/worship/2026-12-06/');
  const sun = await runLatest(services, Date.parse('2026-12-13T08:00:00+09:00'));
  assert.equal(sun.replaced, '/ekodichurch/worship/2026-12-13/');
  const early = await runLatest(services, Date.parse('2026-11-01T08:00:00+09:00'));
  assert.equal(early.replaced, '/ekodichurch/worship/2026-12-13/');
  const none = await runLatest([], Date.now());
  assert.equal(none.replaced, null);
});
