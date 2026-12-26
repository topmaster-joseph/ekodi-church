// 찬양곡 설정 전용 화면(2026-12-26 소유자 지시): 찬양팀이 [공유] 링크로 열어 이 주 예배순서의 찬양만 곡별/한꺼번에 등록.
// 저장하면 주보 예배순서 곡명(church_worship_materials.songs)과 곡별·전체 PPT 링크(bulletin.songLinks·songDeck)에 바로 반영된다.
// 저장 권한은 서버 규칙(교회 관리자)이 정한다. 악보 파일은 웹에 올리지 않는다.
(() => {
  'use strict';
  const SUPABASE_URL = 'https://renzehysxirjilvdxacv.supabase.co';
  const KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const API = SUPABASE_URL + '/rest/v1/church_worship_materials';
  const SESSION = 'sb-renzehysxirjilvdxacv-auth-token';
  const $ = id => document.getElementById(id);
  const date = new URLSearchParams(location.search).get('date') || '';
  const say = t => { $('sgStatus').textContent = t; };
  const DECK_OK = u => /^https:\/\/docs\.google\.com\/presentation\/d\/[\w-]+(\/[\w#=&?.-]*)?$/.test(String(u || '').trim());
  const ALIAS = k => (/찬송$/.test(k) ? k.replace(/찬송$/, '찬양') : k.replace(/찬양$/, '찬송'));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { say('주소에 날짜가 없습니다. 공유받은 링크를 다시 열어 주세요.'); return; }
  const [y, m, d] = date.split('-').map(Number);
  $('sgTitle').textContent = `${m}월 ${d}일 주일모임 찬양곡`;
  $('sgView').href = `/ekodichurch/worship/${date}/`;
  $('sgLoginLink').href = 'https://ekodi.kr/auth/?site=church&direct=1&return_to=' + encodeURIComponent(location.href);
  let slots = [], fixed = {}, row = null;

  function session() { try { const raw = JSON.parse(localStorage.getItem(SESSION) || 'null'); return raw && (raw.currentSession || raw.session || raw); } catch { return null; } }
  async function token(force) {
    const cur = session();
    if (!cur || !cur.access_token) return '';
    if (!force && Number(cur.expires_at || 0) > Date.now() / 1000 + 60) return cur.access_token;
    if (!cur.refresh_token) return '';
    const r = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: cur.refresh_token }) });
    const dd = await r.json().catch(() => null);
    if (!r.ok || !dd || !dd.access_token) return '';
    const raw = JSON.parse(localStorage.getItem(SESSION) || '{}');
    const next = { ...cur, ...dd, expires_at: Number(dd.expires_at) || Math.floor(Date.now() / 1000) + Number(dd.expires_in || 3600) };
    localStorage.setItem(SESSION, JSON.stringify(raw.currentSession ? { ...raw, currentSession: next } : raw.session ? { ...raw, session: next } : { ...raw, ...next }));
    return next.access_token;
  }
  async function call(url, init = {}) {
    let t = await token(false);
    const headers = () => ({ apikey: KEY, authorization: 'Bearer ' + (t || KEY), ...(init.headers || {}) });
    let r = await fetch(url, { ...init, headers: headers(), cache: 'no-store' });
    if ([401, 403].includes(r.status) && session()) { t = await token(true); r = await fetch(url, { ...init, headers: headers(), cache: 'no-store' }); }
    return r;
  }
  function parseSongs(text) {
    const out = {};
    String(text || '').split(/\n+/).forEach(line => { const mm = line.match(/^\s*([가-힣]{2,6}(?:찬양|찬송))\s*[:：]\s*(.+)$/); if (mm) out[mm[1]] = mm[2].trim(); });
    return out;
  }
  async function loadOrder() {
    const html = await fetch(`/ekodichurch/worship/${date}/`, { cache: 'no-store' }).then(r => (r.ok ? r.text() : ''));
    const doc = new DOMParser().parseFromString(html, 'text/html');
    [...doc.querySelectorAll('.bp-order table tr')].forEach(tr => {
      const k = String((tr.children[0] && tr.children[0].textContent) || '').replace(/[*\s]/g, '');
      if (!/^[가-힣]{2,6}(찬양|찬송)$/.test(k)) return;
      const c = tr.querySelector('.bp-detail'); const v = c ? c.textContent.replace(/\s+/g, ' ').trim() : '';
      slots.push(k); fixed[k] = v && !/확인필요/.test(v) ? v : '';
    });
    if (!slots.length) slots = ['경배찬양', '말씀찬송', '결단찬송'];
  }
  function draw() {
    const saved = parseSongs(row && row.songs);
    const links = (row && row.bulletin && row.bulletin.songLinks) || {};
    $('sgSlots').innerHTML = '';
    slots.forEach(s => {
      const box = document.createElement('div'); box.className = 'sg-slot';
      box.innerHTML = `<b></b><div class="sg-row"><input type="text" maxlength="200" placeholder="곡명 (여러 곡은 쉼표)" data-song><input type="url" class="sg-link" placeholder="곡 PPT 링크(선택)" data-link></div>`;
      box.querySelector('b').textContent = s;
      box.dataset.slot = s;
      box.querySelector('[data-song]').value = saved[s] || saved[ALIAS(s)] || fixed[s] || '';
      box.querySelector('[data-link]').value = links[s] || '';
      $('sgSlots').append(box);
    });
    $('sgDeck').value = (row && row.bulletin && row.bulletin.songDeck) || '';
  }
  document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    document.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== b.dataset.tab; });
  }));
  $('sgApply').addEventListener('click', () => {
    const lines = $('sgBulk').value.split(/\n+/).map(l => l.trim()).filter(Boolean);
    const boxes = [...document.querySelectorAll('.sg-slot')];
    let i = 0;
    lines.forEach(line => {
      const mm = line.match(/^([가-힣]{2,6}(?:찬양|찬송))\s*[:：]\s*(.+)$/);
      const box = mm ? boxes.find(b => b.dataset.slot === mm[1] || b.dataset.slot === ALIAS(mm[1])) : boxes[i++];
      if (box) box.querySelector('[data-song]').value = (mm ? mm[2] : line).trim();
    });
    document.querySelector('[data-tab="each"]').click();
    say('칸에 나누어 넣었습니다. 확인한 뒤 [저장]을 눌러 주세요.');
  });
  $('sgSave').addEventListener('click', async () => {
    if (!session()) { $('sgLogin').hidden = false; say('로그인 후 저장할 수 있습니다.'); return; }
    const deck = $('sgDeck').value.trim();
    if (deck && !DECK_OK(deck)) { say('찬양곡 PPT는 Google 프레젠테이션 링크만 넣을 수 있습니다.'); return; }
    const entries = [...document.querySelectorAll('.sg-slot')].map(b => [b.dataset.slot, b.querySelector('[data-song]').value.trim(), b.querySelector('[data-link]').value.trim()]);
    const bad = entries.find(([, , l]) => l && !DECK_OK(l));
    if (bad) { say(bad[0] + ' PPT 링크는 Google 프레젠테이션 링크만 넣을 수 있습니다.'); return; }
    const prev = parseSongs(row && row.songs);
    const keep = Object.keys(prev).filter(k => !slots.includes(k) && !slots.includes(ALIAS(k))).map(k => `${k}: ${prev[k]}`);
    const songs = entries.filter(([, v]) => v).map(([s, v]) => `${s}: ${v}`).concat(keep).join('\n');
    const songLinks = Object.fromEntries(entries.filter(([, , l]) => l).map(([s, , l]) => [s, l]));
    const bulletin = { ...((row && row.bulletin) || {}), songDeck: deck, songLinks };
    $('sgSave').disabled = true; say('저장하는 중…');
    try {
      if (!row) throw Object.assign(new Error(), { code: 'norow' });
      const r = await call(API + '?service_type=eq.sunday&service_date=eq.' + date, { method: 'PATCH', headers: { 'content-type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ songs, bulletin, updated_at: new Date().toISOString() }) });
      const rows = r.ok ? await r.json().catch(() => []) : [];
      if (!r.ok || !rows.length) throw Object.assign(new Error(), { code: r.status });
      row = rows[0];
      say('저장했습니다. 주보 예배순서에 곡명이 반영되었습니다.');
    } catch (e) {
      say(e.code === 'norow' ? '이 주 주보 자료가 아직 준비되지 않았습니다. 교회 관리자에게 알려 주세요.'
        : '저장 권한이 없습니다. 교회 관리자 계정으로 로그인했는지 확인해 주세요. (' + (e.code || '오류') + ')');
    } finally { $('sgSave').disabled = false; }
  });
  (async () => {
    if (!session()) $('sgLogin').hidden = false;
    try { await loadOrder(); } catch {}
    try {
      const r = await call(API + '?select=songs,bulletin&service_type=eq.sunday&service_date=eq.' + date + '&limit=1');
      if (r.ok) row = (await r.json())[0] || null;
    } catch {}
    draw();
    say(row ? '' : (session() ? '저장된 찬양곡이 없거나 볼 권한이 없습니다.' : ''));
  })();
})();
