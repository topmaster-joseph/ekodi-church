// 예배준비실 inside 마이페이지: shown only to church worship managers.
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

  function session() {
    try {
      const raw = localStorage.getItem('sb-renzehysxirjilvdxacv-auth-token');
      const s = raw && JSON.parse(raw);
      const v = s && (s.currentSession || s.session || s);
      return v && v.access_token && Number(v.expires_at || 0) > Date.now() / 1000 + 15 ? v : null;
    } catch { return null; }
  }

  async function isManager() {
    const s = session();
    if (!s) return false;
    try {
      const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/current_site_access', { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + s.access_token, 'content-type': 'application/json' }, body: JSON.stringify({ p_site_key: 'church' }), cache: 'no-store' });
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
    link.href = '/ekodichurch/mypage/styles.css?v=20261207-single-editor';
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
    app.src = '/ekodichurch/mypage/app.js?v=20261207-single-editor';
    document.body.append(app);
    const sheet = document.createElement('script');
    sheet.src = '/ekodichurch/mypage/bulletin-sheet.js?v=20261206';
    document.body.append(sheet);
  }

  tab.addEventListener('click', () => { void load(); });
  const wanted = new URLSearchParams(location.search).get('tab') === 'prep';
  isManager().then(ok => {
    if (ok) {
      tab.hidden = false;
      if (wanted) { tab.click(); void load(); }
    } else if (wanted) {
      panel.hidden = true;
      document.getElementById('tab-worship')?.click();
    }
  });
})();
