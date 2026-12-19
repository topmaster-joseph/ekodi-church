import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../church-account-header.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../church-account-header.css', import.meta.url), 'utf8');
const KEY = 'sb-renzehysxirjilvdxacv-auth-token';

class Element {
  constructor(tag) {
    this.tagName = tag;
    this.children = [];
    this.dataset = {};
    this.listeners = {};
    this.hidden = false;
    this.textContent = '';
  }
  append(...items) { this.children.push(...items); }
  setAttribute(key, value) { (this.attributes ||= {})[key] = value; }
  removeAttribute(key) { if (this.attributes) delete this.attributes[key]; }
  addEventListener(type, callback) { this.listeners[type] = callback; }
  querySelector() { return null; }
  querySelectorAll() { return this.children; }
  before(item) { this.beforeItem = item; }
  get classList() { const self = this; return { add: c => { (self.classes ||= new Set()).add(c); } }; }
}

function setup({ session = null, user = null, profile = null, platformAdmin = false, siteAccess = null, path = '/ekodichurch/my/' } = {}) {
  const header = new Element('header');
  const intro = new Element('section');
  const map = new Map();
  if (session) map.set(KEY, JSON.stringify(session));
  const localStorage = {
    getItem: key => map.get(key) || null,
    setItem: (key, value) => map.set(key, value),
    removeItem: key => map.delete(key),
  };
  const events = {};
  const requests = [];
  let reloads = 0;
  const location = { origin: 'https://ekodi.kr', pathname: path, search: '', reload: () => { reloads++; } };
  const document = {
    querySelector: value => value === 'header.site-header' ? header : value === '.member-intro' ? intro : null,
    createElement: tag => new Element(tag),
    documentElement: { dataset: {}, lang: 'ko' },
    getElementById: () => null,
  };
  const window = {
    location,
    addEventListener: (name, fn) => { events[name] = fn; },
    dispatchEvent: event => { events[event.type]?.(event); },
  };
  const fetch = async (url, options) => {
    requests.push({ url: String(url), options });
    if (String(url).endsWith('/auth/v1/user')) return { ok: Boolean(user), json: async () => user };
    if (String(url).endsWith('/profile-api/me')) return { ok: Boolean(profile), json: async () => profile };
    if (String(url).includes('/auth/v1/logout')) return { ok: true };
    if (String(url).endsWith('/rpc/is_platform_admin')) return { ok: true, json: async () => platformAdmin };
    if (String(url).endsWith('/rpc/current_site_access')) return { ok: true, json: async () => siteAccess };
    throw new Error('unexpected network call: ' + url);
  };
  runInNewContext(script, { document, window, location, localStorage, fetch, Event, URL,
    AbortController, setTimeout, clearTimeout, Date, URLSearchParams, MutationObserver: class { observe() {} } });
  const account = header.children.at(-1);
  const [langs, login, signed] = account.children;
  const [name, logout] = signed.children;
  const quick = intro.children[0];
  const [qtin, sosik, platformLink, siteLink] = quick ? quick.children : [];
  return { header, langs, login, signed, quick, qtin, sosik, platformLink, siteLink, name, logout, account, map, events, requests,
    get reloads() { return reloads; } };
}
const tick = () => new Promise(resolve => setTimeout(resolve, 15));

test('homepage loads the church account module and mobile-safe styles', () => {
  assert.ok(html.includes('church-account-header.js'));
  assert.ok(html.includes('church-account-header.css'));
  assert.ok(css.includes('max-width:1023px'));
  assert.ok(css.includes('[hidden]'));
});

test('guest: header keeps only the common menu, KO/EN and 로그인', async () => {
  const ui = setup({ path: '/ekodichurch/' });
  await tick();
  assert.equal(ui.login.hidden, false);
  assert.equal(ui.signed.hidden, true);
  assert.equal(ui.quick, undefined, 'no 바로가기 outside 마이페이지');
  assert.deepEqual(ui.langs.children.map(b => b.textContent), ['KO', 'EN']);
  assert.ok(ui.login.href.includes('site=church'));
  assert.ok(ui.login.href.includes('return_to=https%3A%2F%2Fekodi.kr%2Fekodichurch%2F'));
  assert.ok(ui.header.classes.has('church-header-simple'));
  assert.match(css, /church-header-simple #main-nav a\[href\^="\/qtin"\]/);
  assert.match(css, /church-header-simple \[data-ekodi-newsletter-link\]/);
  assert.match(css, /church-header-simple \[data-ekodi-language-control\]/);
});

// CHURCH-HEADER-USER-001 (2026-12-19 23:01 소유자 지시): 머리글 = 「사용자명」(→ 교회 마이페이지) + 「로그아웃」.
test('signed in: header shows the user name (to the church mypage) and logout; 소식지 opens the mypage tab', async () => {
  const session = { access_token: 'token-1', expires_at: Math.floor(Date.now() / 1000) + 1800, user: { id: 'person-1', email: 'secret@example.com', user_metadata: { name: 'provider' } } };
  const ui = setup({ session, user: session.user, profile: { profile: { display_name: '교회 공동체 회원' } } });
  await tick();
  assert.equal(ui.login.hidden, true);
  assert.equal(ui.signed.hidden, false);
  assert.equal(ui.signed.children.length, 2);
  assert.equal(ui.name.textContent, '교회 공동체 회원');
  assert.equal(ui.name.href, '/ekodichurch/my/');
  assert.equal(ui.name.attributes['aria-label'], '교회 공동체 회원 · 마이페이지');
  assert.equal(ui.name.dataset.ekodiUserContent, '', '사람 이름은 번역하지 않는다');
  assert.doesNotMatch(ui.name.textContent, /secret|@|person-1/);
  assert.equal(ui.quick.hidden, false);
  assert.equal(ui.qtin.textContent, '큐티인 신청');
  assert.equal(ui.sosik.textContent, '소식지');
  assert.equal(ui.sosik.href, '/ekodichurch/my/?tab=newsletter');
  assert.equal(ui.quick.children.length, 4, '로그아웃은 머리글에 있다');
  assert.equal(ui.logout.textContent, '로그아웃');
  ui.logout.listeners.click();
  await tick();
  assert.equal(ui.map.has(KEY), false);
  assert.equal(ui.requests.filter(x => x.url.includes('/auth/v1/logout')).length, 1);
  assert.equal(ui.reloads, 1);
});

test('token and verified user mismatch never becomes signed-in state', async () => {
  const session = { access_token: 'token-other', expires_at: Math.floor(Date.now() / 1000) + 1800, user: { id: 'person-a' } };
  const ui = setup({ session, user: { id: 'person-b', user_metadata: { name: 'wrong' } } });
  await tick();
  assert.equal(ui.signed.hidden, true);
  assert.equal(ui.quick.hidden, true);
});

test('전체관리·사이트관리 follow server-checked roles inside 마이페이지 바로가기', async () => {
  const mk = id => ({ access_token: 'token-'+id, expires_at: Math.floor(Date.now() / 1000) + 1800, user: { id } });
  const a = mk('p-admin'); const top = setup({ session: a, user: a.user, platformAdmin: true });
  await tick();
  assert.equal(top.platformLink.hidden, false); assert.equal(top.siteLink.hidden, false);
  assert.equal(top.platformLink.href, 'https://ekodi.kr/admin'); assert.equal(top.siteLink.href, '/ekodichurch/my/?tab=admin');
  const b = mk('p-site'); const site = setup({ session: b, user: b.user, siteAccess: { status: 'active', role: 'tenant_admin' } });
  await tick();
  assert.equal(site.platformLink.hidden, true); assert.equal(site.siteLink.hidden, false);
  const c = mk('p-member'); const member = setup({ session: c, user: c.user, siteAccess: { status: 'active', role: 'member' } });
  await tick();
  assert.equal(member.platformLink.hidden, true); assert.equal(member.siteLink.hidden, true);
});
