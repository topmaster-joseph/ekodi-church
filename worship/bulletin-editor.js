// In-page bulletin editor for worship reviewers (loaded by review-gate.js
// only while a week is still unpublished and the viewer may manage worship).
// Edits are saved to church_worship_materials (.bulletin, .songs) — the same
// fields My Page edits — so the published page shows exactly what was saved.
// Song scores are never uploaded here: they stay in the Google PPT.
(() => {
  'use strict';
  const SUPABASE_URL = 'https://renzehysxirjilvdxacv.supabase.co';
  const KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const API = SUPABASE_URL + '/rest/v1/church_worship_materials';
  const review = window.EkodiReview || {};
  const data = window.EkodiBulletinData;
  const pages = document.querySelector('[data-bulletin-date]');
  const date = review.date || (data && data.date);
  let key = review.key || '';
  if (!pages || !data || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !key || window.EkodiBulletinEditor) return;
  // 2026-12-25: 화면을 연 지 1시간이 지나 로그인 토큰이 만료되면 [저장]이 「거부(401)」로 끝났다.
  // 저장·업로드 직전에 저장된 로그인 세션을 확인해 만료가 가까우면 갱신 토큰으로 새로 받고, 401이면 한 번 더 갱신해 다시 보낸다.
  const SESSION_KEY = 'sb-renzehysxirjilvdxacv-auth-token';
  const jwtExp = t => { try { return JSON.parse(atob(String(t).split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp || 0; } catch { return 0; } };
  async function freshKey(force = false) {
    try {
      const raw = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      const cur = raw && (raw.currentSession || raw.session || raw);
      // 2026-12-26: 사진 업로드(Storage)는 Supabase 로그인 토큰만 받는다(다른 형식이면 400). 저장된 로그인 세션이 있으면 그것을 먼저 쓴다.
      if (!force && cur && cur.access_token && Number(cur.expires_at || 0) > Date.now() / 1000 + 60) return (key = cur.access_token);
      if (!force && !cur && jwtExp(key) > Date.now() / 1000 + 60) return key;
      if (cur && cur.access_token && cur.access_token !== key && Number(cur.expires_at || 0) > Date.now() / 1000 + 60) return (key = cur.access_token);
      if (!cur || !cur.refresh_token) return key;
      const r = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: cur.refresh_token }) });
      const d = await r.json().catch(() => null);
      if (!r.ok || !d || !d.access_token) return key;
      const next = { ...cur, ...d, expires_at: Number(d.expires_at) || Math.floor(Date.now() / 1000) + Number(d.expires_in || 3600) };
      localStorage.setItem(SESSION_KEY, JSON.stringify(raw.currentSession ? { ...raw, currentSession: next } : raw.session ? { ...raw, session: next } : { ...raw, ...next }));
      return (key = next.access_token);
    } catch { return key; }
  }
  async function authed(url, init, build) {
    await freshKey();
    let response = await fetch(url, { ...init, headers: build() });
    if ([400, 401, 403].includes(response.status) && init.retry !== false) { await freshKey(true); response = await fetch(url, { ...init, headers: build() }); }
    return response;
  }
  window.EkodiBulletinEditor = true;

  const EDITABLE = ['week', 'announce', 'serve', 'stats', 'committee', 'sponsors', 'questions'];
  // 찬양 곡명 칸(2026-12-25 소유자 지시): 이 주 예배순서에 있는 찬양·찬송을 순서대로 모두 보이고,
  // 순서지에 이미 정해진 곡(예: 입례찬송·회개찬송·파송찬송)은 칸에 미리 넣는다. 「찬양곡: 확인필요」는 빈칸.
  const ORDER_SONGS = (() => {
    const table = document.querySelector('.bp-order table');
    if (!table) return [];
    return [...table.querySelectorAll('tr')].map(tr => {
      const k = String((tr.children[0] && tr.children[0].textContent) || '').replace(/[*\s]/g, '');
      const cell = tr.querySelector('.bp-detail');
      const d = cell ? cell.textContent.replace(/\s+/g, ' ').trim() : '';
      return { k, fixed: d && !/확인필요/.test(d) ? d : '' };
    }).filter(x => /^[가-힣]{2,6}(찬양|찬송)$/.test(x.k));
  })();
  const SLOTS = ORDER_SONGS.length ? ORDER_SONGS.map(x => x.k) : ['경배찬양', '헌신찬양', '결단찬양'];
  const FIXED = Object.fromEntries(ORDER_SONGS.map(x => [x.k, x.fixed]));
  const ALIAS = k => (/찬송$/.test(k) ? k.replace(/찬송$/, '찬양') : k.replace(/찬양$/, '찬송'));
  const MAX_IMAGES = 6;
  const headers = (extra = {}) => ({ apikey: KEY, authorization: 'Bearer ' + key, accept: 'application/json', ...extra });
  const block = name => pages.querySelector(`[data-b="${name}"]`);
  const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  let current = { bulletin: {}, songs: '', photo_url: null, exists: false };
  let images = [];
  let editing = false;

  const style = document.createElement('style');
  style.textContent = '.be-panel{position:fixed;right:16px;bottom:16px;z-index:60;width:min(380px,calc(100vw - 32px));max-height:calc(100vh - 120px);overflow:auto;background:#fff;color:#183c33;border:1px solid #c9d6cd;border-radius:14px;box-shadow:0 12px 40px #0003;font:14px/1.5 "Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif}'
    + '.be-panel header{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:12px 14px;background:#183c33;color:#fff;border-radius:14px 14px 0 0;position:sticky;top:0}'
    + '.be-panel header strong{font-size:15px}.be-panel header button{background:#ffffff26;color:#fff;border:0;border-radius:8px;padding:4px 10px;font:inherit;cursor:pointer}'
    + '.be-body{padding:12px 14px;display:grid;gap:12px}.be-body h4{margin:0 0 4px;font-size:13px}'
    + '.be-body label{display:grid;gap:3px;font-size:13px}.be-body input[type=text]{border:1px solid #c9d6cd;border-radius:8px;padding:7px 9px;font:inherit}'
    + '.be-body .be-row{display:flex;flex-wrap:wrap;gap:8px}.be-body button{border:1px solid #c9d6cd;border-radius:9px;padding:8px 12px;background:#fff;color:#183c33;font:inherit;font-weight:700;cursor:pointer}'
    + '.be-body button.primary{background:#183c33;color:#fff;border-color:#183c33}.be-body button[disabled]{opacity:.5;cursor:wait}'
    + '.be-body > div[hidden]{display:none!important}'
    + '.be-song-row{display:flex;gap:6px;align-items:center}.be-song-row input{flex:1;min-width:0}'
    + '.be-song-link{flex:0 0 auto;padding:8px 10px;border:1px solid #c9d6cc;border-radius:8px;background:#f3f8f4;color:#183c33;font-size:13px;font-weight:700;text-decoration:none;white-space:nowrap}'
    + '.be-song-link[aria-disabled=true]{opacity:.4;pointer-events:none}'
    + '.be-note{font-size:12px;color:#5a6b63;margin:0}.be-status{font-size:13px;font-weight:700;margin:0;min-height:1.4em}'
    + '.be-thumbs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.be-thumbs figure{margin:0;position:relative}.be-thumbs img{width:100%;height:70px;object-fit:cover;border-radius:6px}'
    + '.be-thumbs button{position:absolute;top:2px;right:2px;padding:0 6px;font-size:12px;background:#fff}'
    + '.be-open{position:fixed;right:16px;bottom:16px;z-index:59;border:0;border-radius:99px;padding:12px 18px;background:#183c33;color:#fff;font:700 14px "Malgun Gothic",system-ui,sans-serif;box-shadow:0 8px 24px #0003;cursor:pointer}'
    + '[data-be-editing] [data-b]:not([data-b=photo]):not([data-b=images]){outline:2px dashed #e0a800;outline-offset:2px;border-radius:4px;background:#fffbe8}'
    + '@media print{.be-panel,.be-open{display:none!important}}';
  document.head.appendChild(style);

  // --- read the bulletin back from the page (same shape My Page saves) ---
  function fromPage() {
    const b = {};
    const trs = el => (el ? [...el.querySelectorAll('tr')].map(tr => [...tr.children].map(text)) : []);
    const wk = trs(block('week'));
    if (wk.length === 2) b.week = wk[0].map((h, i) => [h, wk[1][i] || '']);
    b.announce = [...(block('announce')?.querySelectorAll('li') || [])].map(text).filter(Boolean);
    const sv = trs(block('serve')).slice(1);
    b.serve = sv.flatMap(r => [[r[0], r[1]], [r[2], r[3]]]).filter(r => r[0] || r[1]);
    const st = trs(block('stats')).slice(1);
    b.stats = st.flatMap(r => [r.slice(0, 4), r.slice(4, 8)]).filter(r => r.some(Boolean));
    b.committee = trs(block('committee'));
    b.sponsors = [...(block('sponsors')?.querySelectorAll('li') || [])].map(text).filter(Boolean);
    b.questions = [...(block('questions')?.querySelectorAll('li') || [])].map(text).filter(Boolean);
    return b;
  }

  async function loadRow() {
    const url = API + '?select=bulletin,photo_url,songs&service_type=eq.sunday&service_date=eq.' + date + '&limit=1';
    const response = await authed(url, { cache: 'no-store' }, () => headers());
    if (!response.ok) throw new Error('불러오기 실패 (' + response.status + ')');
    const row = (await response.json())[0];
    current = { bulletin: (row && row.bulletin) || {}, songs: (row && row.songs) || '', photo_url: row ? row.photo_url : null, exists: !!row };
    images = Array.isArray(current.bulletin.images) ? current.bulletin.images.slice() : [];
    if (row) data.render(row.bulletin, row.photo_url, row.songs);
  }

  async function save(patch) {
    const stamp = new Date().toISOString();
    const body = { ...patch, updated_at: stamp };
    const filter = '?service_type=eq.sunday&service_date=eq.' + date;
    const patched = await authed(API + filter, { method: 'PATCH', body: JSON.stringify(body), cache: 'no-store' }, () => headers({ 'content-type': 'application/json', Prefer: 'return=representation' }));
    if (!patched.ok) throw new Error('저장이 거부되었습니다 (' + patched.status + ')');
    const rows = await patched.json().catch(() => []);
    if (Array.isArray(rows) && rows.length) return;
    // No row yet: create it unpublished from this week's packet.
    const packet = await fetch(new URL('materials.json', location.href), { cache: 'no-store' }).then(r => r.json()).catch(() => ({}));
    const row = { service_type: 'sunday', service_date: date, service_name: '주일모임', service_time: '일요일 오전 11시', scripture: packet.scripture || '', title: packet.title || '', preacher: packet.preacher || '', is_published: false, ...body };
    const created = await authed(API + '?on_conflict=service_type,service_date', { method: 'POST', body: JSON.stringify(row), cache: 'no-store' }, () => headers({ 'content-type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }));
    if (!created.ok) throw new Error('저장이 거부되었습니다 (' + created.status + ')');
  }

  // Phone photos are re-encoded as a right-sized JPEG before upload.
  async function shrink(file) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve(b) : reject(new Error('이미지를 처리하지 못했습니다'))), 'image/jpeg', 0.86));
  }

  async function upload(file, kind = 'image') {
    const blob = await shrink(file);
    const path = `sunday/${date}/${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
    const response = await authed(`${SUPABASE_URL}/storage/v1/object/church-bulletin/${path}`, { method: 'POST', body: blob }, () => ({ apikey: KEY, authorization: 'Bearer ' + key, 'content-type': 'image/jpeg', 'x-upsert': 'true' }));
    if (!response.ok) {
      const info = await response.json().catch(() => ({}));
      const msg = String(info.message || info.error || '');
      const why = /jwt|token|auth/i.test(msg) ? '로그인이 만료됐습니다. 화면을 새로고침한 뒤 다시 올려 주세요.'
        : /mime|type/i.test(msg) ? 'JPG·PNG·WebP 사진만 올릴 수 있습니다.'
        : /size|large|exceed/i.test(msg) ? '사진이 너무 큽니다(5MB 이하).'
        : /row-level|policy|unauthor/i.test(msg) ? '이 계정에는 주보 사진을 올릴 권한이 없습니다. 교회 사이트 관리자 계정으로 로그인해 주세요.'
        : '잠시 뒤 다시 올려 주세요.';
      throw new Error('사진을 올리지 못했습니다 — ' + why + ' (' + response.status + ')');
    }
    return `${SUPABASE_URL}/storage/v1/object/public/church-bulletin/${path}`;
  }

  // --- panel ---
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'be-open';
  open.textContent = '✎ 주보 바로 편집';
  const panel = document.createElement('section');
  panel.className = 'be-panel';
  panel.hidden = true;
  panel.setAttribute('aria-label', '주보 바로 편집');
  panel.innerHTML = '<header><strong>주보 바로 편집 · 공개 전</strong><button type="button" data-be="close">닫기</button></header>'
    + '<div class="be-body">'
    + '<div><h4>주보 사진 · 최근 한 달 단체사진 추천</h4><div data-be="suggest"></div><label>사진 설명<input type="text" data-be="photocap" maxlength="120" placeholder="예: 2026년 12월 05일, 에코디교회에서"></label><p class="be-note">추천 사진을 누르면 주보 1면 사진 자리에 바로 들어가고 저장됩니다(Google 주보 원본에도 1~2분 안에 반영). 얼굴이 나온 단체사진은 당사자 동의를 확인한 뒤 골라 주세요.</p></div>'
    + '<div class="be-prayer"><h4>대표기도</h4><label>맡은이<input type="text" data-be="prayer" maxlength="30" placeholder="예배위원 배정에서 자동"></label><p class="be-note">사이트관리 예배위원 순서대로 자동으로 들어갑니다. 여기서 바꾸고 [저장]하면 예배위원 배정도 함께 바뀝니다.</p></div>'
    + '<div><h4>공통본문</h4><label>말씀봉독 본문<input type="text" data-be="scripture" maxlength="80" placeholder="예: 요한일서 5:1–5"></label><p class="be-note">주보 예배순서에만 표시됩니다(슬라이드 아래쪽에는 표시하지 않음). Google 주보 원본에서 자동으로 채워지고, 여기서 고칠 수 있습니다.</p></div>'
    + '<div><h4>찬양곡 설정</h4>' + SLOTS.map(s => `<label>${s}<span class="be-song-row"><input type="text" data-song="${s}" maxlength="200" placeholder="곡명 (여러 곡은 쉼표)"><a class="be-song-link" data-song-image="${s}" target="_blank" rel="noopener" aria-disabled="true">이미지</a><a class="be-song-link" data-song-ppt target="_blank" rel="noopener" aria-disabled="true">PPT</a></span></label>`).join('') + '<p class="be-note">곡명만 주보 예배순서에 표시됩니다. 악보는 저작권 때문에 웹에 올리지 않고 Google PPT에만 넣습니다.</p></div>'
    + '<div class="be-deck"><h4>찬양곡 전체 PPT</h4><label>Google PPT 링크<span class="be-song-row"><input type="url" data-be="deck" placeholder="https://docs.google.com/presentation/d/…/edit"><a class="be-song-link" data-be="deckopen" target="_blank" rel="noopener" aria-disabled="true">열기</a><button type="button" class="be-song-link" data-be="deckshare">공유</button></span></label><p class="be-note">찬양팀이 만든 찬양곡 PPT 링크를 넣고 [저장]하면 곡별 [PPT] 버튼이 이 PPT를 엽니다. [공유]로 이 편집 화면 주소를 찬양팀에 보내 링크를 직접 넣게 할 수 있습니다(교회 관리자 로그인 필요).</p></div>'
    + '<div class="be-edit-hidden" hidden><button type="button" data-be="edit"></button></div>'
    + '<div><h4>사진·안내 이미지 (최대 ' + MAX_IMAGES + '장)</h4><div class="be-thumbs" data-be="thumbs"></div><label>설명(선택)<input type="text" data-be="caption" maxlength="120" placeholder="예: 11월 15일 공동의회"></label><div class="be-row"><label class="be-file"><input type="file" accept="image/*" multiple data-be="file" hidden><button type="button" data-be="pick">이미지 추가</button></label></div><p class="be-note">추가한 이미지는 주보 3면에 실립니다. 얼굴이 나온 단체 사진은 당사자 동의를 확인한 뒤 올려 주세요.</p></div>'
    + '<div class="be-row"><button type="button" class="primary" data-be="save">저장</button><button type="button" data-be="reload">다시 불러오기</button></div>'
    + '<p class="be-status" role="status" aria-live="polite"></p></div>';
  document.body.append(open, panel);
  const $ = name => panel.querySelector(`[data-be="${name}"]`);
  const say = msg => { panel.querySelector('.be-status').textContent = msg; };

  // 곡명 옆 [이미지]·[PPT] 바로가기(2026-12-25 소유자 지시): 이미지는 그 곡명으로 악보·가사 이미지를 찾는 검색 창,
  // PPT는 이 주 Google PPT 원본(materials.json 정본). 악보 파일은 웹에 올리지 않고 PPT에만 넣는다.
  function songLinks() {
    panel.querySelectorAll('[data-song-image]').forEach(a => {
      const v = panel.querySelector(`[data-song="${a.dataset.songImage}"]`).value.split(',')[0].trim();
      if (v) { a.href = 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(v + ' 악보'); a.removeAttribute('aria-disabled'); a.title = v + ' 이미지 찾기'; }
      else { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); }
    });
  }
  fetch('./materials.json', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(m => {
    const url = m && m.sources && m.sources.slides && m.sources.slides.url;
    if (!/^https:\/\/docs\.google\.com\/presentation\/d\/[\w-]+\/edit$/.test(url || '')) return;
    weekDeck = url; deckLinks();
  }).catch(() => {});
  // 공통본문(2026-12-26 소유자 지시): 슬라이드에서는 빼고 주보 예배순서(말씀봉독)에만 — 저장값 → 순서표 순으로 채운다.
  const READING = '말씀봉독';
  function readingRowText() {
    const tr = [...document.querySelectorAll('.bp-order table tr')].find(r => String((r.children[0] && r.children[0].textContent) || '').replace(/[*\s]/g, '') === READING);
    const cell = tr && (tr.querySelector('.bp-detail') || tr.children[1]);
    return cell ? cell.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  function fillScripture() {
    const o = current.bulletin && current.bulletin.order;
    $('scripture').value = (o && typeof o[READING] === 'string' && o[READING].trim()) || readingRowText();
  }
  // 찬양곡 전체 PPT(2026-12-26): 링크를 저장하면 곡별 [PPT]가 이 PPT를 연다. [공유]는 이 편집 화면 주소를 보낸다.
  const DECK_OK = u => /^https:\/\/docs\.google\.com\/presentation\/d\/[\w-]+(\/[\w#=&?.-]*)?$/.test(String(u || '').trim());
  let weekDeck = '';
  function deckLinks() {
    const v = $('deck').value.trim();
    const url = DECK_OK(v) ? v : weekDeck;
    const o = $('deckopen');
    if (DECK_OK(v)) { o.href = v; o.removeAttribute('aria-disabled'); } else { o.removeAttribute('href'); o.setAttribute('aria-disabled', 'true'); }
    const own = (current && current.bulletin && current.bulletin.songLinks) || {};  // 찬양곡 설정 화면에서 넣은 곡별 PPT 링크 우선
    panel.querySelectorAll('[data-song-ppt]').forEach(a => { const u = DECK_OK(own[a.dataset.songPpt]) ? own[a.dataset.songPpt] : url; if (u) { a.href = u; a.removeAttribute('aria-disabled'); } });
  }
  function fillSongs() {
    const parsed = data.parseSongs(current.songs);
    SLOTS.forEach((s, i) => { panel.querySelector(`[data-song="${s}"]`).value = parsed[s] || parsed[ALIAS(s)] || (i === 0 ? parsed.기타.join(', ') : '') || FIXED[s] || ''; });
    songLinks();
    fillScripture();
    $('deck').value = (current.bulletin && typeof current.bulletin.songDeck === 'string') ? current.bulletin.songDeck : '';
    deckLinks();
  }
  // 예배위원 연동(2026-12-27 소유자 지시): 사이트관리 예배위원 배정(church-pastor-api)을 읽어 주보 예배위원표와 예배순서 대표기도 맡은이를 채운다.
  const PASTOR_API = 'https://renzehysxirjilvdxacv.supabase.co/functions/v1/church-pastor-api';
  let committeeRows = [];
  const iso = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  async function loadCommittee() {
    try {
      const t = await freshKey(); if (!t) return;
      const r = await fetch(PASTOR_API + '?table=church_worship_committee&from=' + iso(date, -35) + '&to=' + iso(date, 35), { cache: 'no-store', headers: { authorization: 'Bearer ' + t } });
      const out = r.ok ? await r.json().catch(() => []) : [];
      committeeRows = Array.isArray(out) ? out : [];
    } catch { committeeRows = []; }
  }
  const committeeName = (day, role) => { const hit = committeeRows.find(a => a.service_date === day && a.role === role && a.person_name); return hit ? hit.person_name : ''; };
  function prayerCell() {
    const tr = [...document.querySelectorAll('.bp-order table tr')].find(r => String((r.children[0] && r.children[0].textContent) || '').replace(/[*\s]/g, '') === '대표기도');
    return tr ? tr.children[tr.children.length - 1] : null;
  }
  function showPrayer(name) { const c = prayerCell(); if (c && name) c.textContent = name; }
  // 주보 예배위원표(첫 줄 = 날짜 MM/DD, 첫 칸 = 역할)의 칸을 배정 이름으로 바꾼다. 바뀐 칸이 있으면 true.
  function applyCommittee() {
    const box = block('committee'); if (!box || !committeeRows.length) return false;
    const trs = [...box.querySelectorAll('tr')]; if (trs.length < 2) return false;
    const heads = [...trs[0].children].map(c => c.textContent.trim());
    const year = Number(date.slice(0, 4)), month = Number(date.slice(5, 7));
    const dayOf = h => { const m = h.match(/^(\d{1,2})\/(\d{1,2})$/); if (!m) return ''; let y = year; if (Number(m[1]) > month + 6) y--; if (Number(m[1]) + 6 < month) y++; return y + '-' + m[1].padStart(2, '0') + '-' + m[2].padStart(2, '0'); };
    let changed = false;
    trs.slice(1).forEach(tr => {
      const role = String((tr.children[0] && tr.children[0].textContent) || '').trim();
      heads.forEach((h, i) => { if (!i) return; const name = committeeName(dayOf(h), role); const cell = tr.children[i]; if (name && cell && cell.textContent.trim() !== name) { cell.textContent = name; changed = true; } });
    });
    return changed;
  }
  // 예배위원표의 이번 주 대표기도 칸 — 예배순서의 맡은이와 항상 같은 이름이다.
  function tablePrayerCell() {
    const trs = [...(block('committee')?.querySelectorAll('tr') || [])]; if (trs.length < 2) return null;
    const col = [...trs[0].children].findIndex(c => c.textContent.trim() === date.slice(5).replace('-', '/'));
    const tr = trs.find(r => String((r.children[0] && r.children[0].textContent) || '').replace(/\s/g, '') === '대표기도');
    return tr && col > 0 ? tr.children[col] : null;
  }
  function putPrayer(name) { showPrayer(name); const c = tablePrayerCell(); if (c && name) c.textContent = name; }
  async function syncCommittee() {
    await loadCommittee();
    const fromRoster = committeeName(date, '대표기도');
    const saved = (current.bulletin && typeof current.bulletin.prayer === 'string') ? current.bulletin.prayer : '';
    const inTable = (tablePrayerCell()?.textContent || '').trim();
    const name = fromRoster || (/확인\s*필요/.test(inTable) ? '' : inTable) || saved;
    $('prayer').value = name; putPrayer(name);
    const tableChanged = applyCommittee();
    if (!current.exists || (!tableChanged && name === saved)) return;
    try {  // 배정이 바뀐 것만 주보 자료에 바로 반영(다른 편집 중인 글은 건드리지 않음)
      const bulletin = { ...current.bulletin, committee: fromPage().committee, prayer: name };
      await save({ bulletin }); current.bulletin = bulletin;
      say('예배위원 배정을 주보에 반영했습니다.');
    } catch { /* 권한 없으면 화면에만 표시 */ }
  }
  async function savePrayerToRoster(name) {
    if (!name || name === committeeName(date, '대표기도')) return;
    const t = await freshKey(); if (!t) return;
    const r = await fetch(PASTOR_API + '?table=church_worship_committee', { method: 'POST', cache: 'no-store', headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify({ service_date: date, role: '대표기도', person_name: name, member_id: null, sort_order: 2 }) });
    if (r.ok) committeeRows = committeeRows.filter(a => !(a.service_date === date && a.role === '대표기도')).concat([{ service_date: date, role: '대표기도', person_name: name }]);
  }
  function songsText() {
    // Keep slots this editor has no field for (입례·회개·말씀·파송찬송 synced
    // from the Google 주보) instead of dropping them on save.
    const parsed = data.parseSongs(current.songs);
    const others = Object.keys(parsed).filter(k => k !== '기타' && !SLOTS.includes(k) && !SLOTS.includes(ALIAS(k)) && parsed[k]).map(k => `${k}: ${parsed[k]}`);
    return SLOTS.map(s => [s, panel.querySelector(`[data-song="${s}"]`).value.trim()]).filter(([, v]) => v).map(([s, v]) => `${s}: ${v}`).concat(others).join('\n');
  }
  function drawThumbs() {
    $('thumbs').innerHTML = images.map((img, i) => `<figure><img src="${img.url.replace(/"/g, '&quot;')}" alt=""><button type="button" data-remove="${i}" aria-label="이미지 삭제">✕</button></figure>`).join('');
  }
  function setEditing(on) {
    editing = on;
    if (on) pages.setAttribute('data-be-editing', ''); else pages.removeAttribute('data-be-editing');
    EDITABLE.forEach(n => { const el = block(n); if (el) el.contentEditable = on ? 'true' : 'false'; });
    $('edit').textContent = on ? '본문 직접 고치기 끄기' : '본문 직접 고치기 켜기';
  }
  // Re-draw only the song titles and the image sheet; unsaved text edits stay.
  function refresh() {
    const b = current.bulletin || {};
    const caption = $('photocap') ? $('photocap').value.trim() : b.photoCaption;
    data.render({ images, photoMode: b.photoMode, photoCaption: caption, photoText: b.photoText }, current.photo_url, songsText());
  }

  // Recommended group photo → upload as this week's bulletin photo and save.
  async function pickPhoto(item) {
    const suggest = window.EkodiPhotoSuggest;
    say('사진을 넣는 중… (' + item.date + ')');
    try {
      const url = await upload(await suggest.blob(item.src), 'photo');
      const caption = suggest.caption(item);
      const bulletin = { ...current.bulletin, photoMode: 'photo', photoCaption: caption, _pendingOriginal: { at: new Date().toISOString(), from: 'worship-page-photo' } };
      delete bulletin._sync;
      await save({ photo_url: url, bulletin });
      current.photo_url = url; current.bulletin = bulletin; current.exists = true;
      $('photocap').value = caption;
      refresh();
      say('주보 사진을 바꿨습니다. 설명을 고치려면 위 칸을 고친 뒤 [저장]을 누르세요.');
    } catch (error) { say(error.message || '사진을 넣지 못했습니다.'); }
  }
  // 사진 설명 초안(2026-12-25 소유자 지시): 저장된 설명이 없으면 가장 최근 추천 사진의 날짜·행사명으로 칸을 미리 채운다(저장은 [저장]을 눌러야).
  let suggested = [];
  function draftCaption() {
    const input = $('photocap');
    if (!input || input.value.trim() || !suggested.length || !window.EkodiPhotoSuggest) return;
    input.value = window.EkodiPhotoSuggest.caption(suggested[0]);
    input.dataset.draft = '1';
  }
  function mountSuggest() {
    if (window.EkodiPhotoSuggest) window.EkodiPhotoSuggest.mount($('suggest'), date, pickPhoto).then(items => { suggested = items || []; draftCaption(); }).catch(() => {});
    else $('suggest').innerHTML = '<p class="be-note">사진 추천을 불러오지 못했습니다. 아래 [이미지 추가]로 올려 주세요.</p>';
  }

  open.addEventListener('click', () => { panel.hidden = false; open.hidden = true; });
  // 화면 메뉴(주보 · 말씀나눔 · …)에 「바로 편집」(2026-12-26 소유자 지시): 누르면 주보 화면으로 가서 편집 창을 연다.
  // 주보 글은 이미 화면 위에서 바로 고칠 수 있는 상태(노란 점선 칸)다.
  const navMain = document.querySelector('.mode-nav-main');
  if (navMain && !navMain.querySelector('[data-nav-edit]')) {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.navEdit = '1'; b.className = 'nav-edit'; b.textContent = '✎ 바로 편집';
    b.addEventListener('click', () => {
      const p = new URLSearchParams(location.search).get('view');
      if (p && p !== 'bulletin') { location.href = location.pathname + '?view=bulletin&edit=1'; return; }
      panel.hidden = false; open.hidden = true;
      pages.scrollIntoView({ block: 'start' });
    });
    navMain.append(b);
  }
  if (new URLSearchParams(location.search).get('edit')) { panel.hidden = false; open.hidden = true; }
  // [공유]로 받은 찬양팀 링크(?edit=songs, 2026-12-26 소유자 지시): 찬양곡 설정·찬양곡 전체 PPT와 [저장]만 보인다.
  if (new URLSearchParams(location.search).get('edit') === 'songs') {
    panel.querySelector('header strong').textContent = '찬양곡 설정 · ' + date;
    panel.querySelectorAll('.be-body > div').forEach(d => {
      const h = d.querySelector('h4');
      const keep = (h && /찬양곡/.test(h.textContent)) || d.querySelector('[data-be="save"]');
      d.hidden = !keep;
    });
    const r = panel.querySelector('[data-be="reload"]'); if (r) r.hidden = true;
  }
  $('close').addEventListener('click', () => { panel.hidden = true; open.hidden = false; });
  $('edit').addEventListener('click', () => setEditing(!editing));
  $('pick').addEventListener('click', () => $('file').click());
  panel.querySelectorAll('[data-song]').forEach(input => input.addEventListener('input', () => { refresh(); songLinks(); }));
  $('deck').addEventListener('input', deckLinks);
  $('deckshare').addEventListener('click', async () => {
    // 2026-12-26 소유자 지시: 받은 사람은 주보 없이 찬양곡 설정 전용 화면(곡별·한꺼번에 등록)만 본다.
    const url = 'https://ekodi.kr/church/praise';  // 정식 찬양설정 주소(2026-12-27 소유자 지시)
    const text = '다가오는 주일모임·토요모임 찬양곡을 이 화면에서 모임을 고른 뒤 곡별로 또는 한꺼번에 넣고 [저장]해 주세요.';
    try { if (navigator.share) { await navigator.share({ title: '찬양곡 설정', text, url }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(text + '\n' + url); say('편집 화면 주소를 복사했습니다. 찬양팀에 보내 주세요.'); } catch { say(url); }
  });
  $('prayer').addEventListener('input', () => putPrayer($('prayer').value.trim()));
  block('committee')?.addEventListener('input', () => { const name = (tablePrayerCell()?.textContent || '').trim(); if (name) { $('prayer').value = name; showPrayer(name); } });
  $('photocap').addEventListener('input', refresh);
  $('thumbs').addEventListener('click', event => {
    const i = event.target && event.target.dataset ? event.target.dataset.remove : undefined;
    if (i === undefined) return;
    images.splice(Number(i), 1);
    drawThumbs();
    refresh();
    say('이미지를 뺐습니다. [저장]을 눌러야 반영됩니다.');
  });
  $('file').addEventListener('change', async event => {
    const files = [...(event.target.files || [])].filter(f => /^image\//.test(f.type));
    event.target.value = '';
    if (!files.length) return;
    if (images.length + files.length > MAX_IMAGES) { say(`이미지는 최대 ${MAX_IMAGES}장까지 넣을 수 있습니다.`); return; }
    const caption = $('caption').value.trim();
    $('pick').disabled = true;
    try {
      for (const file of files) {
        say('이미지 올리는 중… (' + file.name + ')');
        images.push({ url: await upload(file), caption });
      }
      $('caption').value = '';
      drawThumbs();
      refresh();
      say('이미지를 올렸습니다. [저장]을 눌러 확정하세요.');
    } catch (error) { say(error.message || '이미지 업로드에 실패했습니다.'); } finally { $('pick').disabled = false; }
  });
  $('save').addEventListener('click', async () => {
    $('save').disabled = true;
    say('저장 중…');
    try {
      const bulletin = { ...current.bulletin, ...fromPage(), images, _pendingOriginal: { at: new Date().toISOString(), from: 'worship-page' }, photoCaption: $('photocap').value.trim() };
      const deck = $('deck').value.trim();
      if (deck && !DECK_OK(deck)) throw new Error('찬양곡 PPT는 Google 프레젠테이션 링크(https://docs.google.com/presentation/…)만 넣을 수 있습니다.');
      bulletin.songDeck = deck;
      const reading = $('scripture').value.trim();
      if (reading) bulletin.order = { ...(current.bulletin && current.bulletin.order), [READING]: reading };
      bulletin.prayer = $('prayer').value.trim();
      try { await savePrayerToRoster(bulletin.prayer); applyCommittee(); } catch { /* 예배위원 배정 저장 실패는 주보 저장을 막지 않음 */ }
      putPrayer(bulletin.prayer); bulletin.committee = fromPage().committee;
      delete bulletin._sync;
      const songs = songsText();
      await save({ bulletin, songs });
      current.bulletin = bulletin; current.songs = songs; current.exists = true;
      setEditing(true);
      data.render(bulletin, current.photo_url, songs);
      say('저장했습니다. 공개하면 이 내용 그대로 보입니다.');
    } catch (error) { say(error.message || '저장에 실패했습니다.'); } finally { $('save').disabled = false; }
  });
  $('reload').addEventListener('click', async () => {
    say('불러오는 중…');
    try { await loadRow(); fillSongs(); drawThumbs(); $('photocap').value = (current.bulletin && current.bulletin.photoCaption) || ''; draftCaption(); setEditing(true); say('저장된 내용을 불러왔습니다.'); } catch (error) { say(error.message); }
  });

  mountSuggest();
  loadRow().then(() => { void syncCommittee(); fillSongs(); drawThumbs(); $('photocap').value = (current.bulletin && current.bulletin.photoCaption) || ''; draftCaption(); setEditing(true); say(current.exists ? '저장된 내용을 불러왔습니다.' : '아직 저장된 내용이 없습니다. 고친 뒤 [저장]을 누르세요.'); })
    .catch(error => say(error.message || '불러오기에 실패했습니다.'));
})();
