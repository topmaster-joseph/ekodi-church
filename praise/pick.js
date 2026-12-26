// 찬양곡 입력 고정 주소 (EKODI-PRAISE-FIXED-ENTRY-003, 2026-12-27 소유자 지시)
// 주소는 늘 /ekodichurch/praise/ (선교회는 /ekodimission/praise/) 하나이고, 들어와서 모임 날짜를 고른다.
// - 운영관리자로 로그인한 사람만 날짜를 고를 수 있다. 로그인 없는 담당자는 전처럼 날짜별 링크(#t=토큰)를 쓴다.
// - 저장하면 공개된 자료에도 바로 반영하고, 주일은 Google 주보 원본에도 써 넣도록 표시한다(주보 편집과 같은 방식).
// - 권한은 데이터베이스 규칙(tenant_admin)이 지킨다. 이 화면은 결과만 보여 준다.
(function (root) {
  'use strict';
  const ORDER = root.EkodiWorshipOrder || (typeof require === 'function' ? require('./order.js') : null);
  const text = v => String(v ?? '').trim();

  // KST 오늘(당일 포함)부터 해당 요일 날짜 n개.
  function dates(service, n = 6, now = Date.now()) {
    const k = new Date(now + 9 * 3600e3), want = service === 'saturday' ? 6 : 0;
    const base = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() + (want - k.getUTCDay() + 7) % 7);
    return Array.from({ length: n }, (_, i) => new Date(base + i * 7 * 864e5).toISOString().slice(0, 10));
  }
  const line = items => ORDER.songsText(items, []);
  // 담당자가 보낸 목록과 자료의 찬양 칸이 다르면, 나중에 고친 쪽을 보여 준다. 어느 쪽에만 있는 자리는 빠뜨리지 않는다.
  function mergeItems(items, songs, submittedAt, rowUpdatedAt) {
    const sent = Array.isArray(items) ? items : [], typed = ORDER.parseSongs(songs);
    if (!sent.length) return typed;
    if (!typed.length || line(sent) === line(typed)) return sent;
    if (Date.parse(rowUpdatedAt || 0) > Date.parse(submittedAt || 0) + 5000) {
      const pool = sent.slice();
      const kept = typed.map(t => { const i = pool.findIndex(s => s.section === t.section && text(s.title) === t.title); return i < 0 ? t : { ...pool.splice(i, 1)[0] }; });
      return [...kept, ...pool.filter(s => !text(s.title) && s.image_path)];
    }
    const have = new Set(sent.map(s => s.section));
    return [...sent, ...typed.filter(t => t.section && !have.has(t.section))];
  }
  // 저장할 값. 주일은 Google 원본에 쓸 때까지 _pendingOriginal 로 원본→웹 덮어쓰기를 막는다.
  function patchFor(service, row, songs, at) {
    const body = { songs, updated_at: at };
    if (service === 'sunday' && songs) {
      const bulletin = { ...(row?.bulletin && typeof row.bulletin === 'object' ? row.bulletin : {}), _pendingOriginal: { at, from: 'web-praise' } };
      delete bulletin._sync;
      body.bulletin = bulletin;
    }
    return body;
  }
  const api = { dates, mergeItems, patchFor };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  const SUPABASE = 'https://renzehysxirjilvdxacv.supabase.co/rest/v1/';
  const KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const TABLE = 'church_worship_materials';
  const MISSION = /^\/(?:ekodimission|mission)\//i.test(location.pathname);
  const SERVICE = MISSION ? 'saturday' : 'sunday', SITE = MISSION ? 'mission' : 'church';
  const PATH = MISSION ? '/ekodimission/praise/' : '/ekodichurch/praise/';
  const ORG = MISSION ? '에코디선교회' : '에코디교회', KIND = MISSION ? '토요모임' : '주일모임';
  const box = document.getElementById('state');
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
  const say = (title, body, ...more) => { box.replaceChildren(el('h1', { textContent: title }), el('p', { textContent: body }), ...more); return ''; };
  const day = d => { const [, m, n] = d.split('-').map(Number); return m + '/' + n + (SERVICE === 'sunday' ? '(일)' : '(토)'); };
  const picked = () => { const d = new URLSearchParams(location.hash.slice(1)).get('d') || ''; return dates(SERVICE).includes(d) ? d : ''; };
  const login = () => el('a', { className: 'entry', textContent: '로그인', href: 'https://ekodi.kr/auth/?site=' + SITE + '&return_to=' + encodeURIComponent('https://ekodi.kr' + PATH) });

  async function rest(path, { method = 'GET', body, prefer } = {}) {
    const token = typeof root.ekodiChurchToken === 'function' ? await root.ekodiChurchToken() : '';
    if (!token) throw Object.assign(new Error('로그인이 만료되었습니다. 다시 로그인해 주세요.'), { login: true });
    const r = await fetch(SUPABASE + path, { method, cache: 'no-store', headers: { apikey: KEY, authorization: 'Bearer ' + token, 'content-type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const raw = await r.text();
    let data = null; try { data = raw ? JSON.parse(raw) : null; } catch { /* 본문 없음 */ }
    if (!r.ok) throw Object.assign(new Error('자료를 처리하지 못했습니다 (' + r.status + ').'), { login: r.status === 401 });
    return data;
  }
  const where = date => '?service_type=eq.' + SERVICE + '&service_date=eq.' + date;
  const rowOf = async date => (await rest(TABLE + where(date) + '&select=songs,bulletin,is_published,updated_at'))?.[0] || null;

  let date = '', row = null;
  async function choose() {
    const list = dates(SERVICE);
    const rows = await rest(TABLE + '?select=service_date,title,songs,is_published&service_type=eq.' + SERVICE + '&service_date=in.(' + list.join(',') + ')') || [];
    const at = Object.fromEntries(rows.map(r => [r.service_date, r]));
    const buttons = list.map((d, i) => {
      const n = ORDER.parseSongs(at[d]?.songs).filter(s => s.title && !/확인\s*필요/.test(s.title)).length;
      const b = el('button', { type: 'button', onclick: () => { location.hash = 'd=' + d; } },
        el('b', { textContent: day(d) + (i === 0 ? ' 이번 주' : i === 1 ? ' 다음 주' : '') }), el('span', { textContent: at[d]?.title || '' }), el('em', { textContent: n ? n + '곡 입력' : '아직 없음' }));
      b.dataset.date = d;
      return b;
    });
    return say(KIND + ' 찬양곡 입력', '모임 날짜를 선택해 주세요.', el('div', { className: 'dates' }, ...buttons));
  }

  // 고정 주소로 들어왔을 때: 로그인·권한 확인 → 날짜 선택 → 그 날짜의 입력 토큰. 화면을 대신 그렸으면 ''.
  async function open() {
    document.getElementById('siteName').textContent = ORG;
    document.title = '찬양곡 입력 · ' + ORG + ' ' + KIND;
    // 로그인에서 돌아올 때 붙는 일회용 값은 쓰지 않고 지운다(같은 사이트에 저장된 로그인을 쓴다).
    if (/ekodi_token=/.test(location.hash)) history.replaceState(null, '', location.pathname);
    try {
      const signed = typeof root.ekodiChurchToken === 'function' ? await root.ekodiChurchToken() : '';
      if (!signed) return say('로그인이 필요합니다', KIND + ' 찬양곡은 ' + ORG + ' 운영관리자 계정으로 입력합니다.', login());
      const access = await rest('rpc/current_site_access', { method: 'POST', body: { p_site_key: SITE } });
      if (access?.status !== 'active' || access?.role !== 'tenant_admin') return say('권한이 필요합니다', ORG + ' 운영관리자 계정만 이 주소에서 입력할 수 있습니다. 찬양 담당자는 목사님께 받은 날짜별 링크를 열어 주세요.');
      date = picked();
      if (!date) return await choose();
      row = await rowOf(date);
      const link = await rest('rpc/worship_praise_issue_link', { method: 'POST', body: { p_service_type: SERVICE, p_service_date: date, p_rotate: false } });
      if (!link?.token) throw new Error('입력 화면을 열지 못했습니다.');
      api.direct = true;
      return link.token;
    } catch (error) {
      return say('잠시 연결할 수 없습니다', error.message, error.login ? login() : el('button', { type: 'button', textContent: '다시 시도', onclick: () => location.reload() }));
    }
  }

  // 담당자 저장(worship_praise_submit) 뒤, 공개 여부와 관계없이 자료에 반영한다. 그사이 다른 곳에서 고쳤으면 새로 읽어 한 번 더 한다.
  async function apply(songs) {
    for (let i = 0; i < 2; i++) {
      const now = await rowOf(date);
      if (!now) {
        const common = await fetch('/api/public/scripture/common?date=' + date, { cache: 'no-store', credentials: 'omit' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
        const ok = common?.found && common.status === 'approved';
        const made = await rest(TABLE + '?on_conflict=service_type,service_date', { method: 'POST', prefer: 'resolution=ignore-duplicates,return=representation', body: {
          service_type: SERVICE, service_date: date, service_name: MISSION ? '에코디 토요모임' : '주일모임', service_time: MISSION ? '토요일 오전 11시' : '일요일 오전 11시',
          scripture: ok ? text(common.passage) : '', title: ok ? text(common.title) : '', preacher: '정찬균 목사', is_published: false, ...patchFor(SERVICE, null, songs, new Date().toISOString()) } });
        if (made?.length) return { published: false };
        continue;
      }
      const saved = await rest(TABLE + where(date) + '&updated_at=eq.' + encodeURIComponent(now.updated_at), { method: 'PATCH', prefer: 'return=representation', body: patchFor(SERVICE, now, songs, new Date().toISOString()) });
      if (saved?.length) return { published: saved[0].is_published === true };
    }
    throw new Error('방금 다른 곳에서 자료가 바뀌었습니다. 한 번 더 저장해 주세요.');
  }

  Object.assign(api, { open, apply, direct: false, items: m => mergeItems(m.submitted_at ? m.items : [], m.songs, m.submitted_at, row?.updated_at) });
  root.EkodiPraisePick = api;
  // 날짜 선택·뒤로 가기 모두 같은 주소의 # 뒤만 바뀐다.
  root.addEventListener('hashchange', () => { if (!/(^#|&)t=/.test(location.hash)) location.reload(); });
})(typeof window !== 'undefined' ? window : globalThis);
