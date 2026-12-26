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
  // 하나의 고정 주소(2026-12-27 소유자 지시): ?type=&date=가 없으면 다가오는 모임 중 가장 가까운 것을 고르고, 위 목록에서 바꾼다.
  const qs = new URLSearchParams(location.search);
  const say = t => { $('sgStatus').textContent = t; };
  const DECK_OK = u => /^https:\/\/docs\.google\.com\/presentation\/d\/[\w-]+(\/[\w#=&?.-]*)?$/.test(String(u || '').trim());
  const ALIAS = k => (/찬송$/.test(k) ? k.replace(/찬송$/, '찬양') : k.replace(/찬양$/, '찬송'));
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const TYPES = { sunday: { name: '주일모임', org: '에코디교회', time: '일요일 오전 11시', slots: ['경배찬양', '말씀찬송', '결단찬송'] },
                  saturday: { name: '토요모임', org: '에코디선교회', time: '토요일 오전 11시', slots: ['여는찬양', '결단찬양'] } };
  let type = TYPES[qs.get('type')] ? qs.get('type') : 'sunday';
  let date = ISO.test(qs.get('date') || '') ? qs.get('date') : '';
  const kst = n => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
  const label = (t, d) => { const [, m, dd] = d.split('-').map(Number); const w = '일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()]; return `${m}/${dd}(${w}) ${TYPES[t].org} ${TYPES[t].name}`; };
  let slots = [], fixed = {}, row = null;
  $('sgLoginLink').href = 'https://ekodi.kr/auth/?site=church&direct=1&return_to=' + encodeURIComponent(location.href);

  function session() { try { const raw = JSON.parse(localStorage.getItem(SESSION) || 'null'); return raw && (raw.currentSession || raw.session || raw); } catch { return null; } }
  // 로그인 토큰: 주보 검토 화면(review-gate)과 같은 순서 — 목사 세션 → EKODI 공용 토큰 → Supabase 저장 세션.
  function sharedToken() {
    const now = Date.now() / 1000 + 30;
    try { const p = JSON.parse(sessionStorage.getItem('ekodi-church-pastor-session') || 'null'); if (p && p.accessToken && Number(p.expiresAt) > now) return p.accessToken; } catch {}
    try { const t = sessionStorage.getItem('ekodi-auth-token'); if (t && jwt(t).exp > now) return t; } catch {}
    return '';
  }
  function jwt(t) { try { return JSON.parse(atob(String(t).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) || {}; } catch { return {}; } }
  async function token(force) {
    const cur = session();
    if (!force) { const sh = sharedToken(); if (sh) return sh; }
    if (!cur || !cur.access_token) return sharedToken();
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
  async function who() {
    const t = await token(false);
    const email = t ? jwt(t).email : '';
    $('sgLogin').hidden = false;
    $('sgLoginMsg').textContent = email ? `로그인: ${email}` : '찬양곡을 저장하려면 로그인해 주세요. (에코디교회·에코디선교회 관리자 또는 사이트 관리자)';
    $('sgLoginLink').textContent = email ? '다른 계정으로 로그인' : '로그인하기';
    return email;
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
    slots = []; fixed = {};
    if (type !== 'sunday') { slots = TYPES[type].slots.slice(); return; }
    const html = await fetch(`/ekodichurch/worship/${date}/`, { cache: 'no-store' }).then(r => (r.ok ? r.text() : ''));
    const doc = new DOMParser().parseFromString(html, 'text/html');
    [...doc.querySelectorAll('.bp-order table tr')].forEach(tr => {
      const k = String((tr.children[0] && tr.children[0].textContent) || '').replace(/[*\s]/g, '');
      if (!/^[가-힣]{2,6}(찬양|찬송)$/.test(k)) return;
      const c = tr.querySelector('.bp-detail'); const v = c ? c.textContent.replace(/\s+/g, ' ').trim() : '';
      slots.push(k); fixed[k] = v && !/확인필요/.test(v) ? v : '';
    });
    if (!slots.length) slots = TYPES.sunday.slots.slice();
  }
  function draw() {
    const saved = parseSongs(row && row.songs);
    const links = (row && row.bulletin && row.bulletin.songLinks) || {};
    $('sgSlots').innerHTML = '';
    Object.keys(saved).forEach(k => { if (!slots.includes(k) && !slots.includes(ALIAS(k))) slots.push(k); });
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
    if (!(await who())) { say('로그인 후 저장할 수 있습니다. 위 [로그인하기]를 눌러 주세요.'); return; }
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
      const body = { songs, bulletin, updated_at: new Date().toISOString() };
      let r = await call(API + '?service_type=eq.' + type + '&service_date=eq.' + date, { method: 'PATCH', headers: { 'content-type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(body) });
      let rows = r.ok ? await r.json().catch(() => []) : [];
      if (r.ok && !rows.length) {  // 아직 그 날 자료가 없으면 공개 전 상태로 새로 만든다(관리자 권한은 서버 규칙이 판정).
        r = await call(API, { method: 'POST', headers: { 'content-type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ service_type: type, service_date: date, service_name: TYPES[type].name, service_time: TYPES[type].time, is_published: false, ...body }) });
        rows = r.ok ? await r.json().catch(() => []) : [];
      }
      if (!r.ok || !rows.length) throw Object.assign(new Error(), { code: r.ok ? '권한 없음' : r.status });
      row = rows[0];
      say('저장했습니다. ' + label(type, date) + ' 순서지에 곡명이 반영되었습니다.');
    } catch (e) {
      const email = await who();
      say('저장되지 않았습니다. ' + (email ? email + ' 계정은 ' + TYPES[type].org + ' 관리자·사이트 관리자로 등록되어 있지 않거나 로그인이 만료되었습니다. [다른 계정으로 로그인]을 눌러 다시 로그인해 주세요.' : '로그인이 필요합니다. 위 [로그인하기]를 눌러 주세요.') + ' (' + (e.code || '오류') + ')');
    } finally { $('sgSave').disabled = false; }
  });
  async function open(t, d) {
    type = t; date = d;
    history.replaceState(null, '', location.pathname + '?type=' + t + '&date=' + d);
    $('sgTitle').textContent = label(t, d) + ' 찬양곡';
    $('sgView').hidden = t !== 'sunday';
    $('sgView').href = `/ekodichurch/worship/${d}/`;
    $('sgLoginLink').href = 'https://ekodi.kr/auth/?site=church&direct=1&return_to=' + encodeURIComponent(location.href);
    $('sgPick').value = t + '|' + d;
    say('불러오는 중…'); row = null;
    try { await loadOrder(); } catch { slots = TYPES[t].slots.slice(); }
    try {
      const r = await call(API + '?select=songs,bulletin&service_type=eq.' + t + '&service_date=eq.' + d + '&limit=1');
      if (r.ok) row = (await r.json())[0] || null;
    } catch {}
    draw();
    say('');
  }
  async function choices() {
    const today = kst(0), set = new Map();
    const add = (t, d) => { if (TYPES[t] && ISO.test(d) && d >= today) set.set(t + '|' + d, [t, d]); };
    for (let i = 0; i < 21; i++) { const d = kst(i), w = new Date(d + 'T00:00:00Z').getUTCDay(); if (w === 0) add('sunday', d); if (w === 6) add('saturday', d); }
    try {
      const r = await call(API + '?select=service_type,service_date&service_date=gte.' + today + '&order=service_date&limit=20');
      if (r.ok) (await r.json()).forEach(x => add(x.service_type, x.service_date));
    } catch {}
    if (date) set.set(type + '|' + date, [type, date]);
    const list = [...set.values()].sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]));
    $('sgPick').innerHTML = '';
    list.forEach(([t, d]) => { const o = document.createElement('option'); o.value = t + '|' + d; o.textContent = label(t, d); $('sgPick').append(o); });
    return list;
  }
  $('sgPick').addEventListener('change', () => { const [t, d] = $('sgPick').value.split('|'); open(t, d); });
  (async () => {
    await who();
    const list = await choices();
    const first = date ? [type, date] : list[0];
    if (first) await open(first[0], first[1]);
  })();
})();
