// 마이페이지 공통 로그인 토큰: 만료된 접근 토큰을 갱신 토큰으로 한 번만 새로 받아 저장합니다.
// 등록 단계 표시(membership.js)와 예배준비실 탭(prep-tab.js)이 같은 토큰을 쓰도록 하여,
// 로그인 1시간 뒤 '방문자'로 보이거나 예배준비실 탭이 사라지는 문제를 막습니다(2026-12-08).
(() => {
  'use strict';
  const URL_ = 'https://renzehysxirjilvdxacv.supabase.co';
  const PUBLIC_KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const KEY = 'sb-renzehysxirjilvdxacv-auth-token';
  let inflight = null;
  function read() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      const session = raw && (raw.currentSession || raw.session || raw);
      return { raw, session: session && typeof session === 'object' ? session : null };
    } catch { return { raw: null, session: null }; }
  }
  function fresh(session) {
    return !!(session && session.access_token && Number(session.expires_at || 0) > Date.now() / 1000 + 30);
  }
  // 같은 창에서는 storage 이벤트가 오지 않는다. 갱신을 알리지 않으면 만료된 토큰을 먼저 본 공통 탭
  // (/shell/site-mypage.js: 마이페이지·사이트관리·플랫폼관리)이 로그아웃으로 알고 숨은 채 남는다(2026-12-30).
  function announce() {
    try { window.dispatchEvent(new CustomEvent('ekodi:auth-state', { detail: { signedIn: true, source: 'church-session' } })); } catch {}
  }
  async function refresh(previous) {
    const response = await fetch(URL_ + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', cache: 'no-store',
      headers: { apikey: PUBLIC_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ refresh_token: previous.session.refresh_token })
    });
    if (!response.ok) return '';
    const data = await response.json();
    if (!data || !data.access_token) return '';
    const latest = read();
    // Another tab or the header may already have refreshed, signed out or switched accounts.
    if (latest.session?.access_token !== previous.session.access_token) {
      if (!fresh(latest.session)) return '';
      announce();
      return latest.session.access_token;
    }
    const next = { ...previous.session, ...data,
      expires_at: Number(data.expires_at) || Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600) };
    const value = previous.raw?.currentSession ? { ...previous.raw, currentSession: next }
      : previous.raw?.session ? { ...previous.raw, session: next } : { ...previous.raw, ...next };
    localStorage.setItem(KEY, JSON.stringify(value));
    announce();
    return next.access_token;
  }
  async function token() {
    const current = read();
    if (fresh(current.session)) return current.session.access_token;
    if (!current.session?.refresh_token) return '';
    if (!inflight) inflight = refresh(current).catch(() => '').finally(() => { setTimeout(() => { inflight = null; }, 0); });
    return inflight;
  }
  window.ekodiChurchToken = token;
})();
