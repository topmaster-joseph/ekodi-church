// 송구영신모임 순서지: 고정 탭. 누르면 해당 내용만 보인다. 스크립트가 없으면 전체가 이어서 보인다.
(() => {
  const main = document.querySelector('.ng-main'), nav = document.querySelector('.ng-jump');
  const tabs = [...nav.querySelectorAll('[role=tab]')], ids = tabs.map(t => t.hash.slice(1));
  const header = document.querySelector('.site-header');
  const place = () => {
    const fixed = header && /fixed|sticky/.test(getComputedStyle(header).position);
    main.style.setProperty('--ng-top', (fixed ? Math.round(header.getBoundingClientRect().height) : 0) + 'px');
  };
  function show(id, move) {
    if (!ids.includes(id)) id = ids[0];
    for (const t of tabs) {
      const on = t.hash === '#' + id;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      document.getElementById(t.hash.slice(1)).classList.toggle('is-on', on);
    }
    if (!move) return;
    // 메뉴가 고정된 상태에서 새 내용의 첫 줄부터 보이게 한다.
    const panel = document.getElementById(id), top = parseFloat(main.style.getPropertyValue('--ng-top')) || 0;
    const y = panel.getBoundingClientRect().top + scrollY - top - nav.offsetHeight - 16;
    if (scrollY > y) scrollTo({ top: Math.max(0, y), behavior: 'instant' });
  }
  main.classList.add('ng-tabs'); place();
  if (header && 'ResizeObserver' in window) new ResizeObserver(place).observe(header);
  addEventListener('resize', place);
  main.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || !ids.includes(a.hash.slice(1))) return;
    e.preventDefault(); history.replaceState(null, '', a.hash); show(a.hash.slice(1), true);
  });
  nav.addEventListener('keydown', e => {
    const i = tabs.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (i < 0 || !d) return;
    e.preventDefault(); const t = tabs[(i + d + tabs.length) % tabs.length]; t.focus(); t.click();
  });
  addEventListener('hashchange', () => show(location.hash.slice(1), true));
  document.getElementById('ng-print').addEventListener('click', () => print());
  show(location.hash.slice(1), false);

  // 말씀 원고(목회자 전용, 2026-12-31 소유자 지시): 이 페이지와 코드에는 원고나 문서 주소를 싣지 않는다.
  // 주소는 서버 권한(RLS)이 교회 관리자에게만 내주는 church_worship_sources에서 읽는다.
  const API = 'https://renzehysxirjilvdxacv.supabase.co/rest/v1/church_worship_sources?select=sermon_url&service_type=eq.sunday&service_date=eq.2026-12-31&limit=1';
  const KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const box = document.getElementById('ng-sermon'), login = box.innerHTML;
  function token() {
    const now = Date.now() / 1000 + 15;
    try { const s = JSON.parse(localStorage.getItem('sb-renzehysxirjilvdxacv-auth-token') || 'null'), v = s && (s.currentSession || s.session || s); if (v && v.access_token && Number(v.expires_at || 0) > now) return v.access_token; } catch { /* storage blocked */ }
    try { const p = JSON.parse(sessionStorage.getItem('ekodi-church-pastor-session') || 'null'); if (p && p.accessToken && Number(p.expiresAt) > now) return p.accessToken; } catch { /* storage blocked */ }
    try { return sessionStorage.getItem('ekodi-auth-token') || ''; } catch { return ''; }
  }
  const say = text => { const p = document.createElement('p'); p.textContent = text; box.replaceChildren(p); };
  async function sermon() {
    const key = token(); if (!key) { box.innerHTML = login; return; }
    say('원고를 불러오는 중입니다.');
    try {
      const r = await fetch(API, { headers: { apikey: KEY, authorization: 'Bearer ' + key }, cache: 'no-store' });
      if (r.status === 401) { box.innerHTML = login; return; }
      if (!r.ok) throw new Error(r.status);
      const url = ((await r.json())[0] || {}).sermon_url || '';
      if (!/^https:\/\/docs\.google\.com\//.test(url)) { say('이 계정에는 원고를 볼 권한이 없습니다.'); return; }
      const a = document.createElement('a'); a.className = 'ng-open'; a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = '원고 열기'; box.replaceChildren(a);
    } catch { say('원고를 불러오지 못했습니다. 잠시 뒤 「원고」를 다시 눌러 주세요.'); }
  }
  document.getElementById('tab-sermon').addEventListener('click', sermon);
  if (location.hash === '#sermon') sermon();
})();
