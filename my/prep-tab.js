// 예배준비실 inside 마이페이지 › 예배설정 (2026-12-20): opening 예배설정 shows the 예배준비실
// right below the tab for church worship managers; other members see where to find the materials.
// The 예배준비실 markup, styles and app stay in /ekodichurch/mypage/ as the single
// source; this tab loads them into the member page on first open.
(() => {
  'use strict';
  const SUPABASE_URL = 'https://renzehysxirjilvdxacv.supabase.co';
  const KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const tab = document.getElementById('tab-worship');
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
    link.href = '/ekodichurch/mypage/styles.css?v=20261208-date-tabs';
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
    const app = document.createElement('script');
    app.src = '/ekodichurch/mypage/app.js?v=20261208-date-tabs';
    document.body.append(app);
    const sheet = document.createElement('script');
    sheet.src = '/ekodichurch/mypage/bulletin-sheet.js?v=20261206';
    document.body.append(sheet);
  }

  const worshipOpen = () => tab.getAttribute('aria-selected') === 'true';
  let manager = null;
  function refresh() {
    if (manager === true && worshipOpen()) void load();
  }
  document.addEventListener('ekodi:member-tab', refresh);
  tab.addEventListener('click', () => setTimeout(refresh, 0));
  isManager().then(ok => {
    manager = ok;
    panel.dataset.prepState = ok ? 'manager' : 'member';
    if (ok) { refresh(); return; }
    // 관리자가 아니면 예배준비실은 열리지 않는다.
    panel.innerHTML = '<p class="prep-loading">예배준비실은 교회 예배 담당 관리자에게만 열립니다. 이번 주 예배자료는 <a href="/ekodichurch/#weekly-worship">주일모임 예배자료</a>에서 볼 수 있습니다.</p>';
  });
})();
