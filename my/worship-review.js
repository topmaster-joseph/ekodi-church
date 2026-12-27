// 사이트관리 › 예배자료 › 주일모임 「자동셋팅 검토」 (CHURCH-SUNDAY-SETUP-REVIEW-001, 2026-12-26 소유자 지시)
// - 월요일 자동 준비가 만든 자료를 이번 주·다음 주로 나눠 완료 / 확인필요 / 없음으로 보여 준다(토요모임 점검표와 같은 표기).
// - 이 화면은 자료 내용을 고치지 않는다. 바꾸는 것은 「최종 검토 완료 · 공개」·「비공개로」의 공개 상태뿐이다.
// - 읽기·공개 권한은 데이터베이스 규칙(교회 tenant_admin)이 지킨다.
(function (root) {
  'use strict';
  const NEEDS = /확인\s*필요/;
  const GOOGLE = /^https:\/\/docs\.google\.com\/(document|presentation)\/d\/[\w-]+\/edit/;
  const SONG_SLOTS = ['경배찬양', '입례찬송', '회개찬송', '말씀찬송', '결단찬송', '파송찬송'];
  const text = v => String(v ?? '').replace(/\s+/g, ' ').trim();
  const slot = v => String(v || '').replace(/[*\s]/g, '');
  const same = (a, b) => text(a).replace(/[–—]/g, '-').replace(/\s/g, '') === text(b).replace(/[–—]/g, '-').replace(/\s/g, '');
  const md = v => { const m = String(v || '').match(/(\d{1,2})\s*\/\s*(\d{1,2})/); return m ? Number(m[1]) + '/' + Number(m[2]) : ''; };
  const dayOf = date => { const [, m, d] = String(date).split('-').map(Number); return m + '/' + d; };
  const list = v => (Array.isArray(v) ? v : []);
  const isSong = name => /(찬양|찬송)$/.test(name);
  const label = (names, max = 3) => names.slice(0, max).join(', ') + (names.length > max ? ' 외 ' + (names.length - max) : '');

  // KST 기준 이번 주(당일 포함)와 다음 주 주일.
  function sundays(now = Date.now()) {
    const k = new Date(now + 9 * 3600e3);
    const base = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() + (7 - k.getUTCDay()) % 7);
    return [0, 7].map(n => new Date(base + n * 864e5).toISOString().slice(0, 10));
  }

  // 당일 시작 1시간 전 자동 공개(CHURCH-WORSHIP-AUTO-PUBLISH-001). 실제 공개는 데이터베이스 예약이 한다. 여기서는 시각만 안내한다.
  function autoOpenMinutes(value) {
    const t = String(value || ''), m = t.match(/(\d{1,2})\s*(?::|시)\s*(\d{1,2})?/);
    let at = 660;
    if (m && Number(m[1]) < 24 && Number(m[2] || 0) < 60) {
      let h = Number(m[1]);
      if (/오후/.test(t) && h < 12) h += 12;
      if (/오전/.test(t) && h === 12) h = 0;
      at = h * 60 + Number(m[2] || 0);
    }
    return Math.max(0, at - 60);
  }
  function autoOpen(value) {
    const at = autoOpenMinutes(value);
    const h = Math.floor(at / 60);
    return (h < 12 ? '오전 ' : '오후 ') + ((h + 11) % 12 + 1) + ':' + String(at % 60).padStart(2, '0');
  }

  // 그 시각이 지났으면(관리자가 비공개로 돌린 경우 등) 다시 자동으로 열리지 않으므로 안내하지 않는다.
  const autoPending = (date, value, now = Date.now()) => now < Date.parse(date + 'T00:00:00+09:00') + autoOpenMinutes(value) * 60e3;

  // 준비된 주보 화면(HTML)의 기본값. 저장·동기화된 값이 없는 칸은 화면에 이 내용이 그대로 보인다.
  function pageDefaults(doc) {
    const box = name => doc.querySelector('[data-b="' + name + '"]');
    const table = el => (el ? [...el.querySelectorAll('tr')].map(tr => [...tr.children].map(c => text(c.textContent))) : []);
    const week = table(box('week'));
    const songs = {};
    for (const tr of doc.querySelectorAll('.bp-order tr')) {
      const key = slot(tr.children[0] && tr.children[0].textContent);
      if (isSong(key)) songs[key] = text(tr.querySelector('.bp-detail')?.textContent);
    }
    return {
      week: week.length === 2 ? week[0].map((h, i) => [h, week[1][i] || '']) : [],
      announce: [...(box('announce')?.querySelectorAll('li') || [])].map(li => text(li.textContent)),
      committee: table(box('committee')),
      songs
    };
  }

  // 주보 화면(worship/bulletin-data.js)과 같은 규칙: '자리: 곡' 줄, 결단찬양은 결단찬송 자리에 들어간다.
  function songsBySlot(value, base) {
    const out = { ...base };
    for (const line of String(value || '').split('\n')) {
      const m = line.trim().match(/^([가-힣]{2,6}?)(찬양|찬송)?\s*[:：·-]\s*(.+)$/);
      if (!m) continue;
      let key = m[2] ? m[1] + m[2] : m[1] + '찬양';
      if (!(key in out) && key === '결단찬양') key = '결단찬송';
      if (key in out) out[key] = text(m[3]);
    }
    return out;
  }

  function review({ date, row, src, page = null, packet = null, common = {} } = {}) {
    const items = [];
    const add = (key, name, state, value = '', note = '') => items.push({ key, label: name, state, value: text(value), note });
    const b = row?.bulletin && typeof row.bulletin === 'object' ? row.bulletin : {};
    const use = key => (list(b[key]).length ? list(b[key]) : list(page?.[key]));

    const scripture = text(row?.scripture), title = text(row?.title);
    const notes = [];
    if (!scripture && !title) add('word', '본문·제목', 'none', '', common.passage ? '승인된 공통본문: ' + common.passage : '이 날짜의 공통본문이 등록되지 않았습니다');
    else {
      if (!scripture) notes.push('본문이 없습니다');
      if (!title) notes.push('제목이 없습니다');
      if (NEEDS.test(scripture + title)) notes.push('「확인필요」 문구가 남아 있습니다');
      if (scripture && common.passage && !same(scripture, common.passage)) notes.push('공통본문(' + common.passage + ')과 다릅니다');
      if (title && text(b.order?.말씀선포) && !same(title, b.order.말씀선포)) notes.push('주보 원본 제목은 「' + text(b.order.말씀선포) + '」입니다');
      if (scripture && text(b.order?.말씀봉독) && !same(scripture, b.order.말씀봉독)) notes.push('주보 원본 본문은 ' + text(b.order.말씀봉독) + '입니다');
      add('word', '본문·제목', notes.length ? 'check' : 'done', [scripture, title].filter(Boolean).join(' · '), notes.join(' · '));
    }

    const week = use('week');
    if (!page) add('bulletin', '주보', 'none');
    else {
      const open = week.filter(r => !text(r?.[1]) || NEEDS.test(r[1])).map(r => md(r?.[0]) || text(r?.[0]));
      const why = [];
      if (!week.length) why.push('매일묵상 표가 없습니다');
      else if (md(week[0][0]) && md(week[0][0]) !== dayOf(date)) why.push('매일묵상 날짜가 ' + md(week[0][0]) + '부터입니다');
      if (open.length) why.push('매일묵상 ' + label(open, 7) + ' 본문이 비어 있습니다');
      if (!src?.bulletin_url) why.push('주보 원본이 연결되지 않았습니다');
      add('bulletin', '주보', why.length ? 'check' : 'done', '매일묵상 ' + (week.length - open.length) + '일치', why.join(' · '));
    }

    const slides = list(packet?.slides);
    if (!slides.length) add('slides', 'PPT', 'none');
    else {
      const why = [];
      const open = slides.map((s, i) => (NEEDS.test(JSON.stringify([s?.title, s?.lines])) && !isSong(slot(s?.kicker)) ? i + 1 : 0)).filter(Boolean);
      if (open.length) why.push(label(open.map(n => n + '번'), 5) + ' 화면에 「확인필요」가 있습니다');
      if (!src?.slides_url) why.push('PPT 원본이 연결되지 않았습니다');
      add('slides', 'PPT', why.length ? 'check' : 'done', '웹 화면 ' + slides.length + '장', why.join(' · '));
    }

    const sections = list(row?.sermon?.sections);
    if (!sections.length) add('sermon', '설교 원고', src?.sermon_url ? 'check' : 'none', '', src?.sermon_url ? '원본은 있으나 웹에 아직 반영되지 않았습니다' : '');
    else {
      const open = sections.filter(s => NEEDS.test(JSON.stringify(s))).map(s => text(s?.title) || '제목 없는 단락');
      add('sermon', '설교 원고', open.length ? 'check' : 'done', sections.length + '개 단락', open.length ? '「확인필요」: ' + label(open) : '');
    }

    const base = page && Object.keys(page.songs || {}).length ? page.songs : Object.fromEntries(SONG_SLOTS.map(s => [s, '']));
    const songs = songsBySlot(row?.songs, base);
    const lack = Object.keys(songs).filter(k => !songs[k] || NEEDS.test(songs[k]));
    const filled = Object.keys(songs).length - lack.length;
    add('songs', '찬양', !filled ? 'none' : lack.length ? 'check' : 'done', filled ? filled + '곡 입력' : '', filled && lack.length ? label(lack, 6) + ' 곡이 없습니다' : '');

    const committee = use('committee');
    const column = list(committee[0]).findIndex(h => md(h) === dayOf(date));
    if (!committee.length) add('committee', '예배위원', 'none');
    else if (column < 1) add('committee', '예배위원', 'check', '', dayOf(date) + ' 칸이 없습니다');
    else {
      const open = committee.slice(1).filter(r => !text(r?.[column]) || NEEDS.test(r[column])).map(r => text(r?.[0]));
      add('committee', '예배위원', open.length ? 'check' : 'done', committee.length - 1 - open.length + '개 순서 배정', open.length ? label(open, 5) + ' 담당이 없습니다' : '');
    }

    const news = use('announce').map(text).filter(Boolean);
    const openNews = news.filter(v => NEEDS.test(v));
    add('announce', '교회소식', !news.length ? 'none' : openNews.length ? 'check' : 'done', news.length ? news.length + '건' : '', openNews.length ? '「확인필요」: ' + label(openNews.map(v => (v.length > 26 ? v.slice(0, 26) + '…' : v)), 2) : '');
    return items;
  }

  const api = { sundays, pageDefaults, songsBySlot, review, autoOpen, autoPending };
  root.EkodiSundayReview = api;
  if (typeof document === 'undefined') return;

  const panel = document.getElementById('panel-chapel');
  const tab = document.getElementById('tab-chapel');
  const box = panel?.querySelector('[data-sunday-review]');
  if (!box || !tab) return;
  const SUPABASE = 'https://renzehysxirjilvdxacv.supabase.co/rest/v1/';
  const KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const STATE = { done: '완료', check: '확인필요', none: '없음' };
  let current = '', serial = 0, busy = false;

  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k !== null && k !== undefined && k !== '')); return n; };
  async function rest(path, init = {}) {
    const token = typeof root.ekodiChurchToken === 'function' ? await root.ekodiChurchToken() : '';
    if (!token) throw new Error('로그인이 만료되었습니다. 다시 로그인해 주세요.');
    const r = await fetch(SUPABASE + path, { cache: 'no-store', ...init, headers: { apikey: KEY, authorization: 'Bearer ' + token, 'content-type': 'application/json', ...(init.headers || {}) } });
    if (!r.ok) throw new Error('자료를 처리하지 못했습니다 (' + r.status + ').');
    return r.json();
  }
  const site = (path, as) => fetch(path, { cache: 'no-store', credentials: 'omit' }).then(r => {
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('자료를 불러오지 못했습니다 (' + r.status + ').');
    return r[as]();
  });

  async function load(date) {
    const path = '/ekodichurch/worship/' + date + '/';
    const query = 'service_type=eq.sunday&service_date=eq.' + date;
    const [rows, sources, weekly, common] = await Promise.all([
      rest('church_worship_materials?select=service_date,service_time,scripture,title,songs,sermon,bulletin,is_published,updated_at&' + query),
      rest('church_worship_sources?select=bulletin_url,sermon_url,slides_url&' + query),
      site('/ekodichurch/worship/weekly.json', 'json'),
      site('/api/public/scripture/common?date=' + date, 'json')
    ]);
    const listed = list(weekly?.services).some(s => s?.date === date && s.page === path);
    const [html, packet] = listed ? await Promise.all([site(path, 'text'), site(path + 'materials.json', 'json')]) : [null, null];
    const page = html ? pageDefaults(new DOMParser().parseFromString(html, 'text/html')) : null;
    const data = { date, path: page ? path : '', row: rows[0] || null, src: sources[0] || {}, page, packet: packet?.date === date ? packet : null,
      common: common?.found && common.status === 'approved' ? { passage: common.passage, title: common.title || '' } : {} };
    return { ...data, items: review(data) };
  }

  function action(key, data, first) {
    const link = (name, href, inside) => el('a', { textContent: name, href, ...(inside ? {} : { target: '_blank', rel: 'noopener' }) });
    const google = url => (GOOGLE.test(url || '') ? link('원본', url) : null);
    if (key === 'slides') return google(data.src.slides_url);
    if (key === 'sermon') return google(data.src.sermon_url);
    // 찬양곡은 주보가 아니라 전용 화면에서 넣는다. 보고 있던 주일의 입력창이 바로 열린다(2026-12-27 소유자 지시).
    if (key === 'songs') return link('입력', '/church/praise#d=' + data.date, true);
    if (key === 'word') return data.row ? link('수정', '/ekodichurch/mypage/') : null;
    if (key === 'committee' || key === 'announce') {
      if (first && data.path) { const b = el('button', { type: 'button', textContent: '편집' }); b.dataset.hubOpen = 'tab-prep'; return b; }
      return google(data.src.bulletin_url);
    }
    return data.path ? link('주보', data.path, true) : null;
  }

  function badge(data, dates) {
    if (data.date !== dates[0]) return;
    const toggle = box.closest('.worship-hub-card')?.querySelector('.worship-hub-toggle');
    if (!toggle) return;
    const left = data.items.filter(i => i.state !== 'done').length;
    const mark = toggle.querySelector('.worship-review-badge') || toggle.appendChild(el('span', { className: 'worship-review-badge' }));
    mark.dataset.state = left ? 'check' : 'done';
    mark.textContent = (left ? '확인 ' + left : '점검 완료') + (data.row?.is_published ? ' · 공개됨' : ' · 비공개');
  }

  function draw(data, dates, message = '') {
    const left = data.items.filter(i => i.state !== 'done');
    const pub = data.row?.is_published === true;
    const first = data.date === dates[0];
    const reload = el('button', { type: 'button', textContent: '새로고침', onclick: () => { void show(current); } });
    const rows = el('ul', { className: 'worship-review-list' }, ...data.items.map(i => {
      const li = el('li', {}, el('span', { className: 'worship-review-state', textContent: STATE[i.state] }),
        el('div', { className: 'worship-review-main' }, el('b', { textContent: i.label }), el('span', { textContent: i.value }), i.note ? el('small', { textContent: i.note }) : ''),
        el('div', { className: 'worship-review-act' }, action(i.key, data, first)));
      li.dataset.state = i.state;
      return li;
    }));
    const wait = data.path ? '' : el('p', { className: 'worship-review-note', textContent: first ? '이번 주 자료 화면이 아직 없습니다. 월요일 자동 준비 결과를 확인해 주세요.' : '주보·PPT·원고는 그 주 월요일 새벽 자동 준비에서 만들어집니다.' });
    const publish = el('button', { type: 'button', className: pub ? '' : 'primary', textContent: pub ? '비공개로' : '최종 검토 완료 · 공개', disabled: !pub && (!data.row || !data.path), onclick: () => { void setPublic(!pub, dates); } });
    const auto = pub || !data.row || !autoPending(data.date, data.row.service_time) ? '' : el('p', { className: 'worship-review-note', textContent: '공개하지 않아도 ' + dayOf(data.date) + '(일) ' + autoOpen(data.row.service_time) + '에 자동으로 공개됩니다. 미리 공개하려면 아래 버튼을 누르세요.' });
    const status = el('p', { className: 'worship-review-note', textContent: message });
    status.setAttribute('role', 'status');
    const top = head(dates);
    top.append(reload);
    // 이번 주 상태는 바깥 한 줄의 표시(badge)와 같은 말이라 되풀이하지 않는다(2026-12-27 소유자 지시). 다음 주만 여기에 적는다.
    const sum = first ? '' : el('p', { className: 'worship-review-note', textContent: (left.length ? '확인 ' + left.length : '점검 완료') + ' · ' + (pub ? '공개됨' : '비공개') });
    box.replaceChildren(top, sum, rows, wait, auto, el('div', { className: 'worship-review-foot' }, publish), status);
    badge(data, dates);
  }

  function head(dates) {
    return el('div', { className: 'worship-review-head' }, el('strong', { textContent: '자동셋팅 검토' }), ...dates.map((d, i) => {
      const b = el('button', { type: 'button', textContent: i ? '다음 주 ' + dayOf(d) : '이번 주', onclick: () => { void show(d); } });
      b.setAttribute('aria-pressed', String(d === current));
      return b;
    }));
  }

  async function show(date, message = '') {
    const dates = sundays();
    current = dates.includes(date) ? date : dates[0];
    const turn = ++serial;
    if (!box.querySelector('.worship-review-list')) box.replaceChildren(head(dates), el('p', { className: 'worship-review-note', textContent: '점검하는 중입니다…' }));
    try {
      const data = await load(current);
      if (turn === serial) draw(data, dates, message);
    } catch (error) {
      if (turn !== serial) return;
      box.replaceChildren(head(dates), el('p', { className: 'worship-review-note', textContent: error.message }), el('button', { type: 'button', textContent: '다시 점검', onclick: () => { void show(current); } }));
    }
  }

  async function setPublic(next, dates) {
    if (busy) return;
    busy = true;
    const date = current;
    try {
      // 누르기 직전의 자료로 다시 점검하고, 그 뒤에 내용이 바뀌었으면(updated_at) 공개하지 않는다.
      const data = await load(date);
      if (date !== current) return;
      if (!data.row) { await show(date, '예배 기록이 없습니다.'); return; }
      const left = data.items.filter(i => i.state !== 'done');
      const warn = left.length ? '\n\n아직 확인할 항목이 있습니다:\n' + left.map(i => '- ' + i.label + ': ' + (i.note || STATE[i.state])).join('\n') + '\n\n그래도 공개할까요?' : '';
      if (!root.confirm(next ? date + ' 예배자료(주보·PPT·말씀나눔)를 최종 검토했고 일반에 공개합니다.' + warn : date + ' 예배자료를 다시 비공개로 돌립니다.')) { draw(data, dates); return; }
      const saved = await rest('church_worship_materials?service_type=eq.sunday&service_date=eq.' + date + '&updated_at=eq.' + encodeURIComponent(data.row.updated_at), { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ is_published: next, updated_at: new Date().toISOString() }) });
      await show(date, saved.length ? (next ? '공개했습니다.' : '비공개로 돌렸습니다.') : '바뀌지 않았습니다. 방금 내용이 수정되었거나 권한이 없습니다. 다시 확인해 주세요.');
    } catch (error) { if (date === current) await show(date, error.message); }
    finally { busy = false; }
  }

  const open = () => { if (tab.getAttribute('aria-selected') === 'true') void show(current); };
  document.addEventListener('ekodi:church-admin-tab', open);
  // 주보를 열어 고치고 돌아오면 바로 다시 점검한다.
  document.addEventListener('click', e => { if (e.target.closest?.('[data-viewer-close]')) open(); });
  // 찬양 입력 등 다른 화면에서 뒤로 돌아왔을 때도 새로 점검한다.
  root.addEventListener('pageshow', e => { if (e.persisted) open(); });
  open();
})(typeof window !== 'undefined' ? window : globalThis);
