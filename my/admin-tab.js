// 교회 관리 inside 마이페이지: shown only to church managers. The church admin
// (/ekodichurch/admin, same site) opens inside this tab with ?embed=my, so
// managers never leave My Page; access is still checked by the admin itself.
// The minister tools that used to sit above every tab (교회 등록 관리) move here.
(() => {
  'use strict';
  const SUPABASE_URL = 'https://renzehysxirjilvdxacv.supabase.co';
  const KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const tab = document.getElementById('tab-admin');
  const panel = document.getElementById('panel-admin');
  const frame = document.getElementById('adminFrame');
  if (!tab || !panel || !frame) return;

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

  function openFrame() {
    if (!frame.getAttribute('src')) frame.setAttribute('src', '/ekodichurch/admin/?embed=my');
  }
  // Minister tools (등록 신청 승인 등) live in this tab instead of above every tab.
  function moveMinisterTools() {
    const box = document.getElementById('churchMembership');
    const target = document.getElementById('adminMembership');
    if (box && target && box.parentElement !== target) target.appendChild(box);
  }

  tab.addEventListener('click', openFrame);
  const wanted = new URLSearchParams(location.search).get('tab') === 'admin';
  isManager().then(ok => {
    if (!ok) { tab.hidden = true; panel.hidden = true; return; }
    tab.hidden = false;
    moveMinisterTools();
    if (wanted) { tab.click(); openFrame(); }
  });
})();
