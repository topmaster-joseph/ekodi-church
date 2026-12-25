// 주보설정(예배준비실) inside 마이페이지 › 사이트관리: shown only to church worship managers.
// The 예배준비실 markup, styles and app stay in /ekodichurch/mypage/ as the single
// source; this tab loads them into the member page on first open.
(() => {
  'use strict';
  const SUPABASE_URL = 'https://renzehysxirjilvdxacv.supabase.co';
  const KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const tab = document.getElementById('tab-prep');
  const panel = document.getElementById('panel-prep');
  if (!tab || !panel) return;
  let loaded = false;

  async function accessToken() {
    if (typeof window.ekodiChurchToken === 'function') { try { return await window.ekodiChurchToken(); } catch { return ''; } }
    return '';
  }

  async function isManager() {
    const t = await accessToken();
    if (!t) return false;
    try {
      const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/current_site_access', { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify({ p_site_key: 'church' }), cache: 'no-store' });
      const a = r.ok ? await r.json() : null;
      return !!a && a.status === 'active' && a.role === 'tenant_admin';
    } catch { return false; }
  }

  // Scope the 예배준비실 stylesheet to this panel so it cannot restyle the page.
  function scope(rules) {
    for (const rule of [...rules]) {
      if (rule.cssRules && !rule.selectorText) { scope(rule.cssRules); continue; }
      if (!rule.selectorText) continue;
      rule.selectorText = rule.selectorText.split(',').map(sel => {
        sel = sel.trim();
        if (sel === 'body' || sel === 'html' || sel === ':root') return '#panel-prep';
        return '#panel-prep ' + sel;
      }).join(', ');
    }
  }

  async function load() {
    if (loaded) return;
    loaded = true;
    panel.innerHTML = '<p class="prep-loading">예배준비실을 불러오는 중입니다…</p>';
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/ekodichurch/mypage/styles.css?v=20261220-prevweek';
    link.addEventListener('load', () => { try { scope(link.sheet.cssRules); } catch { /* keep unscoped */ } });
    const html = await fetch('/ekodichurch/mypage/', { cache: 'no-store' }).then(r => r.text());
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const main = doc.querySelector('main');
    const wrap = document.createElement('div');
    wrap.className = 'wrap prep-wrap';
    wrap.append(...[...main.childNodes].map(node => document.importNode(node, true)));
    wrap.querySelectorAll('script').forEach(s => s.remove());
    document.head.append(link);
    panel.replaceChildren(wrap);
    const script = src => new Promise(resolve => {
      const s = document.createElement('script');
      s.src = src;
      s.addEventListener('load', resolve); s.addEventListener('error', resolve);
      document.body.append(s);
    });
    await Promise.all([
      script('/ekodichurch/mypage/app.js?v=20261220-prevweek'),
      script('/ekodichurch/mypage/bulletin-sheet.js?v=2026122601')
    ]);
    bulletinFirst(wrap);
  }

  // 주보설정 (2026-12-20 18:44 소유자 지시): 열면 「주보 앞·뒤 편집」이 맨 위에 바로 펼쳐지고,
  // 그 아래 목록(주일모임 · 설교/주보/PPT 원본 · 원본 변경 · 공개 상태 · 검토 완료·공개)이 바로 보인다.
  // 단독 예배준비실(/ekodichurch/mypage/)은 그대로 두고, 마이페이지에 넣은 사본만 순서를 바꾼다.
  async function bulletinFirst(wrap) {
    const sheet = wrap.querySelector('#panelSheet');
    const review = wrap.querySelector('#reviewCard');
    if (!sheet || !review) return;
    // 두 스크립트가 주보 탭 버튼에 연결될 때까지 잠깐 기다린 뒤, 탭 묶음에서 빼서 늘 펼쳐 둔다.
    for (let i = 0; i < 50 && !(window.EkodiBulletinSheet && window.EkodiBulletinSheet.open); i++) await new Promise(r => setTimeout(r, 100));
    review.before(sheet);
    wrap.querySelector('.panel-tabs [data-panel="panelSheet"]')?.remove();
    sheet.hidden = false;
    sheet.classList.add('prep-sheet-first');
    // 2026-12-20 23:03 소유자 지시: 주보설정 화면에는 「주보 앞·뒤 편집」만 보인다(준비실 제목·설명·준비실 전환·목록·검토 카드 숨김).
    wrap.classList.add('prep-sheet-only');
    try { await window.EkodiBulletinSheet?.open?.(); } catch { /* 시트가 안내 문구를 보여 준다 */ }
  }

  tab.addEventListener('click', () => { void load(); });
  const wanted = new URLSearchParams(location.search).get('tab') === 'prep';
  isManager().then(ok => {
    if (ok) {
      tab.hidden = false;
      const chapel = document.getElementById('tab-chapel');
      if (chapel) chapel.hidden = false;
      if (wanted) { void load(); }
      else if (tab.getAttribute('aria-expanded') === 'true') void load();
    } else if (wanted) {
      panel.hidden = true;
      // 관리자가 아니면 예배준비실은 열리지 않는다.
    }
  });
})();
