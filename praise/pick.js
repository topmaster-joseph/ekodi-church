// 찬양곡 입력 고정 주소 (EKODI-PRAISE-FIXED-ENTRY-003, 2026-12-27 소유자 지시)
// 주소는 늘 하나이고(교회 /church/praise, 선교회 /mission/praise), 들어와서 모임 날짜를 고른다.
// - 운영관리자와 등록된 찬양 담당자(EKODI-PRAISE-CONTRIBUTOR-004)가 로그인해 날짜를 고른다. 날짜별 링크(#t=토큰)는 전처럼 로그인 없이 쓴다.
// - 권한이 없는 계정으로 들어오면 어느 계정인지 알려 주고 바로 다른 계정으로 로그인할 수 있게 한다.
// - 저장하면 공개된 자료에도 바로 반영하고, 주일은 Google 주보 원본에도 써 넣도록 표시한다(주보 편집과 같은 방식).
// - 권한은 데이터베이스 함수(worship_praise_*)가 지킨다. 담당자는 찬양 칸만 바꿀 수 있다.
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
  // 지금 로그인된 계정을 사람이 알아볼 말로. 카카오·네이버 로그인은 이메일 대신 내부 주소를 쓴다.
  function accountName(email) {
    const v = text(email), m = v.match(/^identity\+(kakao|naver)[._-]/i);
    return m ? (m[1].toLowerCase() === 'kakao' ? '카카오' : '네이버') + ' 로그인' : /^identity\+/i.test(v) ? '' : v;
  }
  const api = { dates, mergeItems, accountName };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  const SUPABASE = 'https://renzehysxirjilvdxacv.supabase.co/rest/v1/';
  const KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const MISSION = /^\/(?:ekodimission|mission)\//i.test(location.pathname);
  const SERVICE = MISSION ? 'saturday' : 'sunday', SITE = MISSION ? 'mission' : 'church';
  const PATH = MISSION ? '/mission/praise' : '/church/praise';
  const ORG = MISSION ? '에코디선교회' : '에코디교회', KIND = MISSION ? '토요모임' : '주일모임';
  const EMBED = new URLSearchParams(location.search).get('embed') === 'my';
  if (EMBED) document.documentElement.classList.add('is-embed');
  const box = document.getElementById('state');
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(Boolean)); return n; };
  const say = (title, body, ...more) => { box.replaceChildren(el('h1', { textContent: title }), el('p', { textContent: body }), ...more.filter(Boolean)); return ''; };
  const day = d => { const [, m, n] = d.split('-').map(Number); return m + '/' + n + (SERVICE === 'sunday' ? '(일)' : '(토)'); };
  const picked = () => { const d = new URLSearchParams(location.hash.slice(1)).get('d') || ''; return dates(SERVICE).includes(d) ? d : ''; };
  // other: 이미 로그인되어 있어도 로그인 방식 선택부터 다시 한다.
  const login = other => el('a', { className: 'entry', textContent: other ? '다른 계정으로 로그인' : '로그인', target: EMBED ? '_top' : '', href: 'https://ekodi.kr/auth/?site=' + SITE + (other ? (MISSION ? '&switch=1' : '&select_account=1') : '') + '&return_to=' + encodeURIComponent('https://ekodi.kr' + PATH) });
  const signedAs = () => { try { const v = JSON.parse(localStorage.getItem('sb-renzehysxirjilvdxacv-auth-token') || 'null'); return accountName((v?.currentSession || v?.session || v)?.user?.email); } catch { return ''; } };

  async function rpc(name, args) {
    const token = typeof root.ekodiChurchToken === 'function' ? await root.ekodiChurchToken() : '';
    if (!token) throw Object.assign(new Error('로그인이 만료되었습니다. 다시 로그인해 주세요.'), { login: true });
    const r = await fetch(SUPABASE + 'rpc/' + name, { method: 'POST', cache: 'no-store', headers: { apikey: KEY, authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify(args) });
    const raw = await r.text();
    let data = null; try { data = raw ? JSON.parse(raw) : null; } catch { /* 본문 없음 */ }
    if (!r.ok) throw Object.assign(new Error('자료를 처리하지 못했습니다 (' + r.status + ').'), { login: r.status === 401 });
    return data;
  }
  let date = '', row = null;
  // 운영관리자: 이 사이트의 찬양 담당자만 등록·해제한다(교회와 선교회 명단은 따로).
  function team(people) {
    const flash = el('p', { className: 'hint' }); flash.setAttribute('role', 'status');
    const list = el('ul', { className: 'team' });
    const draw = items => list.replaceChildren(...(items.length ? items.map(p => el('li', {}, el('span', {}, el('b', { textContent: p.name || '이름 없음' }), el('small', { textContent: p.email })),
      el('button', { type: 'button', className: 'ghost', textContent: '해제', onclick: () => { if (root.confirm((p.name || p.email) + ' 님의 ' + ORG + ' 찬양 담당 권한을 해제할까요?')) void save(p.email, '', false); } }))) : [el('li', { textContent: '등록된 찬양 담당자가 없습니다.' })]));
    const name = el('input', { maxLength: 40, placeholder: '이름', autocomplete: 'off' }), email = el('input', { type: 'email', maxLength: 200, placeholder: '로그인 이메일', required: true, autocomplete: 'off' });
    name.setAttribute('aria-label', '찬양 담당자 이름'); email.setAttribute('aria-label', '찬양 담당자 로그인 이메일');
    const add = el('button', { type: 'submit', textContent: '등록' });
    async function save(address, who, on) {
      add.disabled = true;
      try {
        await rpc('worship_praise_set_contributor', { p_service_type: SERVICE, p_email: address, p_name: who, p_active: on });
        const next = await rpc('worship_praise_dates', { p_service_type: SERVICE });
        draw(next?.contributors || []); flash.textContent = on ? '등록했습니다.' : '해제했습니다.';
        if (on) { name.value = ''; email.value = ''; }
      } catch (error) { flash.textContent = '저장하지 못했습니다. ' + error.message; } finally { add.disabled = false; }
    }
    const form = el('form', { className: 'team-form', onsubmit: e => { e.preventDefault(); void save(email.value.trim(), name.value.trim(), true); } }, name, email, add);
    draw(people);
    return el('section', { className: 'team-box' }, el('h2', { textContent: ORG + ' 찬양 담당자' }), el('p', { className: 'hint', textContent: '여기 등록된 계정은 ' + ORG + ' ' + KIND + ' 찬양곡만 입력할 수 있습니다.' }), list, form, flash);
  }
  function choose(rows, people) {
    const list = dates(SERVICE);
    const at = Object.fromEntries(rows.map(r => [r.service_date, r]));
    const buttons = list.map((d, i) => {
      const n = ORDER.parseSongs(at[d]?.songs).filter(s => s.title && !/확인\s*필요/.test(s.title)).length;
      const b = el('button', { type: 'button', onclick: () => { location.hash = 'd=' + d; } },
        el('b', { textContent: day(d) + (i === 0 ? ' 이번 주' : i === 1 ? ' 다음 주' : '') }), el('span', { textContent: at[d]?.title || '' }), el('em', { textContent: n ? n + '곡 입력' : '아직 없음' }));
      b.dataset.date = d;
      return b;
    });
    return say(KIND + ' 찬양곡 입력', '모임 날짜를 선택해 주세요.', el('div', { className: 'dates' }, ...buttons), people ? team(people) : null);
  }

  // 날짜를 지정해 들어왔는데 로그인이 필요하면, 로그인하고 돌아온 뒤 그 날짜를 바로 연다(10분 안, 한 번만).
  const WANT = 'ekodi:praise:want:' + SITE;
  const keepDate = () => { try { const d = picked(); if (d) sessionStorage.setItem(WANT, JSON.stringify({ d, at: Date.now() })); } catch { /* 저장소가 막힌 브라우저 */ } };
  const backDate = () => {
    try {
      const v = JSON.parse(sessionStorage.getItem(WANT) || 'null'); sessionStorage.removeItem(WANT);
      return v && Date.now() - v.at < 6e5 && dates(SERVICE).includes(v.d) ? v.d : '';
    } catch { return ''; }
  };

  // 고정 주소로 들어왔을 때: 로그인·권한 확인 → 날짜 선택 → 그 날짜의 입력 토큰. 화면을 대신 그렸으면 ''.
  async function open() {
    const brand = document.getElementById('siteName'); if (brand) brand.textContent = ORG;
    document.title = '찬양설정 · ' + ORG + ' ' + KIND;
    // 로그인에서 돌아올 때 붙는 일회용 값은 쓰지 않고 지운다(같은 사이트에 저장된 로그인을 쓴다).
    if (/ekodi_token=/.test(location.hash) || !picked()) {
      const d = picked() || backDate();
      history.replaceState(null, '', location.pathname + location.search + (d ? '#d=' + d : ''));
    }
    try {
      const signed = typeof root.ekodiChurchToken === 'function' ? await root.ekodiChurchToken() : '';
      if (!signed) keepDate();
      if (!signed) return say('로그인이 필요합니다', KIND + ' 찬양곡은 등록된 찬양 담당자나 운영관리자 계정으로 입력합니다.', login());
      const access = await rpc('worship_praise_dates', { p_service_type: SERVICE });
      if (!access?.allowed) {
        keepDate();
        const who = signedAs();
        return say('다른 계정으로 로그인해 주세요', (who ? '지금은 「' + who + '」 상태입니다. ' : '') + '이 계정은 찬양 담당자로 등록되어 있지 않습니다. 등록된 계정으로 로그인하면 바로 입력할 수 있습니다.', login(true),
          el('p', { className: 'hint', textContent: '아직 등록되지 않았다면 사용하는 로그인 이메일을 목사님께 알려 주세요.' }));
      }
      date = picked();
      if (!date) return choose(access.rows || [], access.admin === true ? access.contributors || [] : null);
      row = (access.rows || []).find(r => r.service_date === date) || null;
      const link = await rpc('worship_praise_issue_link', { p_service_type: SERVICE, p_service_date: date, p_rotate: false });
      if (!link?.token) throw new Error('입력 화면을 열지 못했습니다.');
      api.direct = true;
      api.admin = access.admin === true;
      api.name = text(access.name);
      return link.token;
    } catch (error) {
      return say('잠시 연결할 수 없습니다', error.message, error.login ? login() : el('button', { type: 'button', textContent: '다시 시도', onclick: () => location.reload() }));
    }
  }

  // 입력 저장(worship_praise_submit) 뒤, 공개 여부와 관계없이 찬양 칸에 반영한다. 주일은 Google 주보 원본에도 쓰도록 함수가 표시한다.
  const apply = songs => rpc('worship_praise_apply', { p_service_type: SERVICE, p_service_date: date, p_songs: songs });

  Object.assign(api, { open, apply, direct: false, admin: false, name: '', items: m => mergeItems(m.submitted_at ? m.items : [], m.songs, m.submitted_at, row?.updated_at) });
  root.EkodiPraisePick = api;
  // 날짜 선택·뒤로 가기 모두 같은 주소의 # 뒤만 바뀐다.
  root.addEventListener('hashchange', () => { if (!/(^#|&)t=/.test(location.hash)) location.reload(); });
})(typeof window !== 'undefined' ? window : globalThis);
