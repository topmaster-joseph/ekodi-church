// EKODI Church sermon page: when the Google 설교 원고 original has been synced
// (church_worship_materials.sermon, written by the pastor's Apps Script), show
// it in place of the prepared text. Otherwise the prepared page stays as is.
// Text only — everything is escaped; no HTML from the original is trusted.
(() => {
  'use strict';
  const SUPABASE_URL = 'https://renzehysxirjilvdxacv.supabase.co';
  const KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const match = location.pathname.match(/\/worship\/(\d{4}-\d{2}-\d{2})\//);
  const script = document.currentScript;
  const date = (script && script.dataset.date) || (match && match[1]) || '';
  const main = document.querySelector('main.doc');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !main) return;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const str = v => (typeof v === 'string' ? v.trim() : '');

  function token() {
    try {
      const s = JSON.parse(localStorage.getItem('sb-renzehysxirjilvdxacv-auth-token') || 'null');
      const v = s && (s.currentSession || s.session || s);
      if (v && v.access_token && Number(v.expires_at || 0) > Date.now() / 1000 + 15) return v.access_token;
    } catch { /* storage blocked */ }
    return '';
  }

  function render(sermon) {
    if (!sermon || !Array.isArray(sermon.sections)) return false;
    const sections = sermon.sections.filter(s => s && str(s.title) && Array.isArray(s.paras) && s.paras.some(p => str(p)));
    if (!sections.length) return false;
    const h1 = main.querySelector('h1');
    const sub = str(sermon.sub) || (main.querySelector('p.sub') ? main.querySelector('p.sub').textContent : '');
    const meta = (Array.isArray(sermon.meta) ? sermon.meta : []).map(str).filter(Boolean);
    const html = [
      h1 ? h1.outerHTML : '',
      sub ? `<p class="sub">${esc(sub)}</p>` : '',
      ...meta.map(m => `<p>${esc(m)}</p>`),
      ...sections.map(s => `<h2>${esc(s.title)}</h2>` + s.paras.map(str).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join(''))
    ].join('\n');
    main.innerHTML = html;
    main.dataset.source = 'google-original';
    return true;
  }

  // 핵심 이미지(worship/key-images.js). 원고가 원본으로 바뀌어도 다시 넣는다.
  function keyImages() {
    const put = () => window.EkodiKeyImages && window.EkodiKeyImages.place(main, 'h2', { date, service: 'sunday' }).catch(() => { /* text stays */ });
    if (window.EkodiKeyImages) return put();
    const tag = document.createElement('script');
    tag.src = '/ekodichurch/worship/key-images.js?v=20270101';
    tag.onload = put;
    document.head.appendChild(tag);
  }

  async function load() {
    const key = token();
    const url = `${SUPABASE_URL}/rest/v1/church_worship_materials?select=sermon&service_type=eq.sunday&service_date=eq.${date}&limit=1`;
    const response = await fetch(url, { headers: { apikey: KEY, authorization: 'Bearer ' + (key || KEY) }, cache: 'no-store' });
    if (!response.ok) return;
    const list = await response.json();
    const row = Array.isArray(list) ? list[0] : null;
    if (row) render(row.sermon);
  }
  window.EkodiSermonData = { date, render, load, keyImages };
  load().catch(() => { /* keep the prepared sermon text */ }).then(keyImages);
})();
