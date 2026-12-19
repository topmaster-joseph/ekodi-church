/* Church-local account controls. These are presentation only, never authorization. */
(() => {
  'use strict';
  // 교회 모든 사용자 화면의 머리글(홈·하위 페이지·마이페이지 공용 머리글).
  const header = document.querySelector('header.site-header');
  if (!header || location.origin !== 'https://ekodi.kr' || document.querySelector('[data-church-account]')) return;
  const KEY = 'sb-renzehysxirjilvdxacv-auth-token';
  const AUTH = 'https://renzehysxirjilvdxacv.supabase.co';
  const PUBLIC_KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const PROFILE = AUTH + '/functions/v1/profile-api/me';
  const account = document.createElement('div');
  account.className = 'church-account';
  account.dataset.churchAccount = '';
  account.setAttribute('role', 'group');
  account.setAttribute('aria-label', '에코디 계정');
  const login = document.createElement('a');
  login.className = 'church-account-login';
  login.textContent = '로그인';
  const signed = document.createElement('span');
  signed.className = 'church-account-signed';
  signed.hidden = true;
  // CHURCH-HEADER-USER-001 (2026-12-19 23:01 소유자 지시, CHURCH-HEADER-SIMPLIFY-001을 이어받음):
  // 로그인하면 머리글에는 「사용자명」(→ 교회 마이페이지)과 「로그아웃」을 둔다.
  // 큐티인 신청·소식지·전체관리·사이트관리는 마이페이지 안 「바로가기」에 있다.
  const name = document.createElement('a');
  name.className = 'church-account-name';
  // A verified user's display name may contain native-script characters.
  // Localize account UI controls, never translate or audit a person's own name.
  name.dataset.ekodiUserContent = '';
  name.href = '/ekodichurch/my/';
  name.setAttribute('aria-label', '내 교회 마이페이지');
  const logout = document.createElement('button');
  logout.className = 'church-account-logout';
  logout.type = 'button';
  logout.textContent = '로그아웃';
  // 관리 버튼: 서버가 확인한 권한일 때만 보인다. 보이기만 할 뿐, 실제 권한은 각 관리 화면이 다시 확인한다.
  const adminLinks = document.createElement('span');
  adminLinks.className = 'church-account-admin';
  adminLinks.hidden = true;
  const platformAdmin = document.createElement('a');
  platformAdmin.className = 'church-account-admin-link';
  platformAdmin.href = 'https://ekodi.kr/admin';
  platformAdmin.textContent = '전체관리';
  platformAdmin.hidden = true;
  const siteAdmin = document.createElement('a');
  siteAdmin.className = 'church-account-admin-link';
  // 사이트관리는 마이페이지 「사이트관리」 탭에서 연다(교회 머리글·바닥글 유지, SITE-ADMIN-HUB-001).
  siteAdmin.href = '/ekodichurch/my/?tab=admin';
  siteAdmin.textContent = '사이트관리';
  siteAdmin.hidden = true;
  adminLinks.append(platformAdmin, siteAdmin);
  signed.append(name, logout);
  // 언어: 한국어·영어를 KO·EN 버튼으로 바로 전환(기존 언어 선택 상자는 머리글에서 숨김).
  const langs = document.createElement('span');
  langs.className = 'church-account-lang';
  langs.setAttribute('role', 'group');
  langs.setAttribute('aria-label', '언어 Language');
  const currentLocale = () => {
    const q = new URLSearchParams(location.search).get('lang') || window.EKODIUserLanguage?.getLocale?.() ||
      document.documentElement.dataset.ekodiLocale || document.documentElement.lang || 'ko';
    return /^en/i.test(String(q)) ? 'en' : 'ko-KR';
  };
  for (const [code, label, title] of [['ko-KR', 'KO', '한국어'], ['en', 'EN', 'English']]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'church-account-lang-btn';
    b.textContent = label;
    b.title = title;
    b.lang = code === 'en' ? 'en' : 'ko';
    b.dataset.locale = code;
    b.addEventListener('click', () => {
      if (currentLocale() === code) return;
      try { window.EKODIUserLanguage?.setLocale?.(code); } catch {}
      const url = new URL(location.href);
      url.searchParams.set('lang', code);
      location.assign(url.toString());
    });
    langs.append(b);
  }
  const syncLang = () => langs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.locale === currentLocale())));
  syncLang();
  window.addEventListener('ekodi:locale-change', syncLang);
  account.append(langs, login, signed);
  header.append(account);
  header.classList.add('church-header-simple');

  // 마이페이지 안 「바로가기」: 큐티인 신청 · 소식지 · 전체관리 · 사이트관리 · 로그아웃.
  const quickHost = /^\/ekodichurch\/(my|mypage)(\/|$)/.test(location.pathname)
    ? document.querySelector('.member-intro') : null;
  const quick = document.createElement('nav');
  quick.className = 'church-my-quick';
  quick.setAttribute('aria-label', '마이페이지 바로가기');
  quick.hidden = true;
  if (quickHost) {
    const qtin = document.createElement('a');
    qtin.href = '/qtin/church';
    qtin.textContent = '큐티인 신청';
    // 소식지: 마이페이지 「소식지」 탭(신청 전이면 받기 신청, 신청했으면 받은 소식지 목록)을 연다.
    const sosik = document.createElement('a');
    sosik.href = '/ekodichurch/my/?tab=newsletter';
    sosik.textContent = '소식지';
    sosik.addEventListener('click', event => {
      const tab = document.getElementById('tab-newsletter');
      if (tab && !tab.hidden) { event.preventDefault(); tab.click(); tab.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    });
    platformAdmin.className = siteAdmin.className = 'church-my-quick-admin';
    siteAdmin.addEventListener('click', event => {
      const tab = document.getElementById('tab-admin');
      if (tab && !tab.hidden) { event.preventDefault(); tab.click(); tab.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    });
    quick.append(qtin, sosik, platformAdmin, siteAdmin);
    const anchor = quickHost.querySelector('#churchMembership');
    if (anchor) anchor.before(quick); else quickHost.append(quick);
    // 교회 머리글에는 소식지 버튼을 달지 않는다(/sosik/embed.js 가 교회·선교회를 마이페이지 소식지 탭으로 보낸다).
  }

  let generation = 0;
  let signingOut = false;
  function read() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      const session = raw?.currentSession || raw?.session || raw;
      return { raw, session, token: String(session?.access_token || '') };
    } catch {
      return { raw: null, session: null, token: '' };
    }
  }
  function loginUrl() {
    const url = new URL('/auth/', 'https://ekodi.kr');
    url.searchParams.set('site', 'church');
    url.searchParams.set('return_to', location.origin + location.pathname + location.search);
    return url.href;
  }
  function hideAdmin() {
    adminLinks.hidden = true;
    platformAdmin.hidden = true;
    siteAdmin.hidden = true;
  }
  async function rpc(fn, body, token) {
    try {
      const response = await request(AUTH + '/rest/v1/rpc/' + fn, {
        method: 'POST',
        headers: { apikey: PUBLIC_KEY, authorization: 'Bearer ' + token, 'content-type': 'application/json' },
        body: JSON.stringify(body || {})
      });
      return response.ok ? await response.json() : null;
    } catch { return null; }
  }
  // 에코디 공통 사이트 권한 확인(헤더 「사이트관리」·「전체관리」와 같은 원천). 실패하면 없는 것으로 본다.
  async function siteChrome(token) {
    try {
      const response = await request('https://ekodi.kr/workspace-api/v1/site-chrome/access?subject_key=ekodi-church', {
        headers: { authorization: 'Bearer ' + token, accept: 'application/json' }, credentials: 'omit'
      });
      return response.ok ? await response.json() : null;
    } catch { return null; }
  }
  async function showAdmin(token, version) {
    const [platform, site, chrome] = await Promise.all([
      rpc('is_platform_admin', {}, token),
      rpc('current_site_access', { p_site_key: 'church' }, token),
      siteChrome(token)
    ]);
    if (version !== generation || read().token !== token) return;
    const isPlatform = platform === true || chrome?.platformAdmin === true;
    // 최고관리자는 모든 사이트 관리 권한을 함께 가진다.
    const isSite = isPlatform || chrome?.canManage === true ||
      (site?.status === 'active' && ['tenant_admin', 'senior_pastor'].includes(String(site?.role || '')));
    platformAdmin.hidden = !isPlatform;
    siteAdmin.hidden = !isSite;
    adminLinks.hidden = !(isPlatform || isSite);
  }
  function guest() {
    hideAdmin();
    login.href = loginUrl();
    login.hidden = false;
    signed.hidden = true;
    name.textContent = '';
    name.removeAttribute('title');
    quick.hidden = true;
  }
  function shortName(value) {
    const normalized = String(value || '').replace(/\s+/g, ' ').trim();
    const chars = Array.from(normalized || 'EKODI 회원');
    return chars.length > 12 ? chars.slice(0, 12).join('') + '…' : chars.join('');
  }
  function safeName(profile, user) {
    const metadata = user?.user_metadata || {};
    // Never expose the email address, database UUID, access token or provider alias.
    return String(profile?.profile?.display_name || metadata.display_name ||
      metadata.full_name || metadata.name || 'EKODI 회원').replace(/\s+/g, ' ').trim();
  }
  function member(value) {
    name.textContent = shortName(value);
    name.title = '마이페이지 · ' + shortName(value);
    name.setAttribute('aria-label', shortName(value) + ' · 마이페이지');
    login.hidden = true;
    signed.hidden = false;
    quick.hidden = !quickHost;
  }
  async function request(url, options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);
    try {
      return await fetch(url, { ...options, cache: 'no-store', signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }
  async function currentToken() {
    const previous = read();
    if (!previous.token) return '';
    const expires = Number(previous.session?.expires_at || 0);
    if (!expires || expires > Date.now() / 1000 + 45) return previous.token;
    if (!previous.session?.refresh_token) return '';
    try {
      const response = await request(AUTH + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { apikey: PUBLIC_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({ refresh_token: previous.session.refresh_token })
      });
      if (!response.ok) return '';
      const refreshed = await response.json();
      if (!refreshed?.access_token) return '';
      const latest = read();
      // Never restore an account that another tab has just signed out or switched.
      if (latest.token !== previous.token) return latest.token;
      const next = { ...previous.session, ...refreshed,
        expires_at: Number(refreshed.expires_at) ||
          Math.floor(Date.now() / 1000) + Number(refreshed.expires_in || 3600) };
      const value = previous.raw?.currentSession
        ? { ...previous.raw, currentSession: next }
        : previous.raw?.session
          ? { ...previous.raw, session: next }
          : { ...previous.raw, ...next };
      localStorage.setItem(KEY, JSON.stringify(value));
      return next.access_token;
    } catch {
      return '';
    }
  }
  async function verify() {
    if (signingOut) return;
    const version = ++generation;
    let token = '';
    try { token = await currentToken(); } catch {}
    if (!token) {
      if (version === generation) guest();
      return;
    }
    try {
      const response = await request(AUTH + '/auth/v1/user', {
        headers: { apikey: PUBLIC_KEY, authorization: 'Bearer ' + token, accept: 'application/json' }
      });
      if (!response.ok) throw new Error('unverified');
      const user = await response.json();
      if (version !== generation || !user?.id || user.id !== read().session?.user?.id ||
          read().token !== token) return;
      member(safeName(null, user));
      void showAdmin(token, version);
      // The server-owned Person display name overrides optional provider metadata.
      try {
        const profileResponse = await request(PROFILE, {
          headers: { apikey: PUBLIC_KEY, authorization: 'Bearer ' + token, accept: 'application/json' }
        });
        if (!profileResponse.ok) return;
        const profile = await profileResponse.json();
        if (version === generation && read().token === token) member(safeName(profile, user));
      } catch { /* Verified provider display name remains visible. */ }
    } catch {
      if (version === generation) guest();
    }
  }
  async function signOut() {
    if (signingOut) return;
    signingOut = true;
    ++generation;
    logout.disabled = true;
    logout.textContent = '로그아웃 중';
    const previous = read();
    // Revoke this Supabase browser session; do not touch unrelated admin credentials.
    try {
      if (previous.token) {
        await request(AUTH + '/auth/v1/logout?scope=local', {
          method: 'POST', headers: { apikey: PUBLIC_KEY, authorization: 'Bearer ' + previous.token }
        });
      }
    } catch { /* Local sign-out must still work without network access. */ }
    try {
      if (read().token === previous.token) localStorage.removeItem(KEY);
    } catch {}
    window.dispatchEvent(new Event('ekodi:auth-state'));
    window.dispatchEvent(new Event('ekodi:auth-logout'));
    guest();
    window.location.reload(); // Preserve current church page and prevent auto-login redirects.
  }
  logout.addEventListener('click', () => { void signOut(); });
  window.addEventListener('storage', (event) => { if (event.key === KEY) void verify(); });
  window.addEventListener('pageshow', () => { void verify(); });
  window.addEventListener('focus', () => { void verify(); });
  window.addEventListener('ekodi:auth-state', () => { if (!signingOut) void verify(); });
  guest();
  void verify();
})();
