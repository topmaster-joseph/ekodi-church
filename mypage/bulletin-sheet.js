// 예배준비실 → 주보 앞·뒤 편집: the week's bulletin is shown exactly as the
// printed A4 sheets (front and back) and edited in place. Saving writes the
// same fields the bulletin page reads (church_worship_materials.bulletin /
// .songs) and marks them for the Google 주보 original: the pastor's Apps Script
// writes them into the original within a minute or two (write-back.js), so the
// printed 주보 and the web stay one text.
(() => {
  'use strict';
  if (window.EkodiBulletinSheet) return;
  window.EkodiBulletinSheet = true;
  const SUPABASE_URL = 'https://renzehysxirjilvdxacv.supabase.co';
  const KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const API = SUPABASE_URL + '/rest/v1/church_worship_materials';
  const EDITABLE = ['week', 'announce', 'serve', 'stats', 'committee', 'sponsors', 'questions'];
  const $ = id => document.getElementById(id);
  const text = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const slot = label => String(label || '').replace(/[*\s]/g, '');
  let date = '';
  let current = { bulletin: {}, songs: '' };
  let dirty = false;
  let baseCommittee = null; // 열었을 때의 예배위원표 — 고친 칸만 사이트관리 배정에 저장한다(2026-12-28).

  function token() {
    try {
      const s = JSON.parse(localStorage.getItem('sb-renzehysxirjilvdxacv-auth-token') || 'null');
      const v = s && (s.currentSession || s.session || s);
      if (v && v.access_token) return v.access_token;
    } catch { /* storage blocked */ }
    return '';
  }
  const headers = (extra = {}) => ({ apikey: KEY, authorization: 'Bearer ' + (token() || KEY), accept: 'application/json', ...extra });
  const say = msg => { const el = $('sheetStatus'); if (el) el.textContent = msg; };
  const host = () => $('sheetHost');

  // Same A4-landscape sheets as the bulletin page, scaled to the panel width.
  // 휴대폰(2026-12-26 소유자 지시): 기본은 한 줄로 이어지는 「크게 보기」, 버튼으로 「인쇄 모양」을 확인한다.
  // 같은 화면 요소를 모양만 바꿔 보이므로 고친 글자와 저장 내용은 두 보기에서 같다.
  const phone = window.matchMedia('(max-width: 700px)');
  let printView = false;
  function applyView() {
    const box = host();
    if (!box) return;
    box.classList.toggle('sheet-large', phone.matches && !printView);
    const button = $('sheetView');
    if (button) { button.hidden = !phone.matches; button.textContent = printView ? '크게 보기' : '인쇄 모양 보기'; }
  }

  function fit() {
    const box = host();
    if (!box) return;
    applyView();
    // 접힌 탭 안에서는 폭이 0이다. 이때 인쇄 폭(1123px)으로 그리면 휴대폰 화면 전체가 넓어진다.
    if (!box.clientWidth) return;
    box.querySelectorAll('.bp-frame').forEach(frame => {
      const scale = Math.min(1, (box.clientWidth || 1123) / 1123);
      frame.style.setProperty('--bp-scale', String(scale));
      frame.style.width = Math.floor(1123 * scale) + 'px';
      frame.style.height = Math.floor(794 * scale) + 'px';
      frame.style.margin = '0 auto';
    });
  }

  function useCss(href) {
    let link = document.getElementById('sheetCss');
    if (link && link.getAttribute('href') === href) return;
    if (!link) { link = document.createElement('link'); link.id = 'sheetCss'; link.rel = 'stylesheet'; document.head.appendChild(link); }
    link.href = href;
  }

  // 다가오는 주일(당일 포함)을 한국시간으로 계산한다. 예전에는 기기 날짜를 UTC로 바꾸며
  // 0시~오전 9시에 하루 앞(토요일)으로 밀렸다(2026-12-26 수정).
  function nextSunday(now = Date.now()) {
    const k = new Date(now + 9 * 3600e3);
    return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() + (7 - k.getUTCDay()) % 7)).toISOString().slice(0, 10);
  }

  function pickDate() {
    const select = $('originalDate');
    const value = select && select.value;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return value;
    return nextSunday();
  }

  async function open() {
    date = pickDate();
    const base = `/ekodichurch/worship/${date}/`;
    say('주보를 불러오는 중…');
    $('sheetDate').textContent = date + '(일) 주일모임';
    const response = await fetch(base, { cache: 'no-store' });
    if (!response.ok) { host().innerHTML = '<p class="sheet-empty">이 날짜의 웹 주보가 아직 없습니다.</p>'; say(''); return; }
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const pages = doc.querySelector('[data-bulletin-date]');
    if (!pages) { host().innerHTML = '<p class="sheet-empty">이 날짜의 웹 주보가 아직 없습니다.</p>'; say(''); return; }
    pages.querySelectorAll('img[src^="./"]').forEach(img => img.setAttribute('src', base + img.getAttribute('src').slice(2)));
    const css = doc.querySelector('link[href*="bulletin.css"]');
    useCss(css ? new URL(css.getAttribute('href'), location.origin + base).pathname + new URL(css.getAttribute('href'), location.origin + base).search : base + 'bulletin.css');
    host().replaceChildren(document.importNode(pages, true));
    fit();
    // The bulletin page's own overlay (saved edits, songs, photo) on these sheets.
    await new Promise(resolve => {
      const s = document.createElement('script');
      s.src = '/ekodichurch/worship/bulletin-data.js?v=20261226foot';
      s.dataset.date = date;
      s.dataset.manual = '1';
      s.onload = resolve; s.onerror = resolve;
      document.body.appendChild(s);
    });
    const loaded = window.EkodiBulletinData && window.EkodiBulletinData.load ? await window.EkodiBulletinData.load().catch(() => null) : null;
    current = { bulletin: (loaded && loaded.bulletin) || {}, songs: (loaded && loaded.songs) || '' };
    makeEditable();
    baseCommittee = fromSheets().b.committee;
    fit();
    dirty = false;
    say('글자를 눌러 바로 고치세요. 다 고치면 [저장]을 누릅니다.');
  }

  // Song titles, scripture and sermon title in the worship order, and the photo caption.
  function makeEditable() {
    const box = host();
    EDITABLE.forEach(name => { const el = box.querySelector(`[data-b="${name}"]`); if (el) { el.contentEditable = 'true'; el.classList.add('sheet-edit'); } });
    box.querySelectorAll('.bp-order table tr').forEach(tr => {
      const label = slot(tr.children[0] && tr.children[0].textContent);
      // Original-style weeks have a separate detail column (td.bp-detail).
      const detail = tr.querySelector('.bp-detail');
      const cell = detail || tr.children[1];
      if (!cell) return;
      if (detail && (/(찬양|찬송)$/.test(label) || label === '말씀봉독' || label === '말씀선포')) {
        const value = (cell.querySelector('.bp-song') || cell).textContent.trim();
        const span = document.createElement(label.startsWith('말씀') && !/(찬양|찬송)$/.test(label) ? 'span' : 'small');
        span.className = /(찬양|찬송)$/.test(label) ? 'bp-song sheet-song sheet-edit' : 'sheet-edit sheet-order';
        span.dataset.slot = label;
        span.contentEditable = 'true';
        span.textContent = value;
        cell.replaceChildren(span);
        return;
      }
      if (/(찬양|찬송)$/.test(label)) {
        let song = cell.querySelector('.bp-song');
        if (!song) { song = document.createElement('small'); song.className = 'bp-song'; cell.appendChild(song); }
        song.textContent = song.textContent.replace(/^\s*·\s*/, '');
        song.classList.add('sheet-song', 'sheet-edit');
        song.dataset.slot = label;
        song.contentEditable = 'true';
      } else if (label === '말씀봉독' || label === '말씀선포') {
        const raw = cell.textContent;
        const m = raw.match(/^(.*?)(\s*[:：]\s*|\s+-\s+)(.*)$/);
        cell.textContent = m ? m[1] + m[2] : raw + ': ';
        const value = document.createElement('span');
        value.className = 'sheet-edit sheet-order';
        value.dataset.slot = label;
        value.contentEditable = 'true';
        value.textContent = m ? m[3] : '';
        cell.appendChild(value);
      }
    });
    const caption = box.querySelector('[data-b="photo"] figcaption');
    if (caption) { caption.contentEditable = 'true'; caption.classList.add('sheet-edit'); }
    box.querySelectorAll('.sheet-edit').forEach(el => el.addEventListener('input', () => { dirty = true; say('고친 내용이 있습니다. [저장]을 눌러 주세요.'); }));
  }

  // Read the sheets back into the same shape the bulletin page and the Google
  // sync use.
  function fromSheets() {
    const box = host();
    const block = name => box.querySelector(`[data-b="${name}"]`);
    const trs = el => (el ? [...el.querySelectorAll('tr')].map(tr => [...tr.children].map(text)) : []);
    const b = {};
    const wk = trs(block('week'));
    if (wk.length >= 2) b.week = wk[0].map((h, i) => [h, wk[1][i] || '']);
    const lines = el => [...(el?.querySelectorAll('li') || [])].map(text).filter(Boolean);
    b.announce = lines(block('announce'));
    b.serve = trs(block('serve')).slice(1).flatMap(r => [[r[0], r[1]], [r[2], r[3]]]).filter(r => r[0] || r[1]);
    b.stats = trs(block('stats')).slice(1).flatMap(r => [r.slice(0, 4), r.slice(4, 8)]).filter(r => r.some(Boolean));
    b.committee = trs(block('committee')).filter(r => r.some(Boolean));
    b.sponsors = lines(block('sponsors'));
    b.questions = lines(block('questions'));
    const order = {};
    box.querySelectorAll('.sheet-order').forEach(el => { if (text(el)) order[el.dataset.slot] = text(el); });
    if (Object.keys(order).length) b.order = order;
    const caption = box.querySelector('[data-b="photo"]:not([hidden]) figcaption');
    if (caption && text(caption)) b.photoCaption = text(caption).replace(/^\((.*)\)$/, '$1');
    const songs = [...box.querySelectorAll('.sheet-song')].filter(el => text(el) && !/확인\s*필요/.test(text(el))).map(el => `${el.dataset.slot}: ${text(el)}`);
    return { b, songs: songs.join('\n') };
  }

  async function save() {
    if (!date) return;
    const button = $('sheetSave');
    button.disabled = true;
    say('저장 중…');
    try {
      const { b, songs } = fromSheets();
      const at = new Date().toISOString();
      const bulletin = { ...current.bulletin, ...b, _pendingOriginal: { at, from: 'web-sheet' } };
      delete bulletin._sync;
      const body = { bulletin, updated_at: at };
      if (songs) body.songs = songs;
      const response = await fetch(`${API}?service_type=eq.sunday&service_date=eq.${date}`, {
        method: 'PATCH', headers: headers({ 'content-type': 'application/json', Prefer: 'return=representation' }), body: JSON.stringify(body), cache: 'no-store'
      });
      if (!response.ok) throw new Error('저장이 거부되었습니다 (' + response.status + ')');
      const rows = await response.json().catch(() => []);
      if (!Array.isArray(rows) || !rows.length) throw new Error('이 날짜의 예배자료가 아직 없습니다. 먼저 [주보 편집 · 사진]에서 한 번 저장해 주세요.');
      current = { bulletin, songs: songs || current.songs };
      dirty = false;
      let note = '';
      try { if (baseCommittee && window.EkodiBulletinData?.pushRoster) { await window.EkodiBulletinData.pushRoster(baseCommittee, b.committee, token()); baseCommittee = b.committee; } }
      catch { note = ' 다만 사이트관리 예배위원에는 저장하지 못했습니다.'; }
      say('저장했습니다. 웹 주보에 바로 반영되고, Google 주보 원본에도 1~2분 안에 같은 내용이 들어갑니다.' + note);
    } catch (error) {
      say(error.message || '저장에 실패했습니다.');
    } finally {
      button.disabled = false;
    }
  }

  function wire() {
    const tab = document.querySelector('[data-panel="panelSheet"]');
    if (!tab || !host()) return false;
    tab.addEventListener('click', () => { if (!host().children.length || !dirty) open().catch(e => say(e.message || '불러오지 못했습니다.')); });
    $('sheetSave').addEventListener('click', save);
    $('sheetReload').addEventListener('click', () => { if (!dirty || confirm('저장하지 않은 수정이 있습니다. 다시 불러올까요?')) open().catch(e => say(e.message)); });
    $('originalDate')?.addEventListener('change', () => { if (!$('panelSheet').hidden && (!dirty || confirm('저장하지 않은 수정이 있습니다. 다른 날짜로 바꿀까요?'))) open().catch(e => say(e.message)); });
    window.addEventListener('resize', fit);
    $('sheetView')?.addEventListener('click', () => { printView = !printView; fit(); window.EkodiBulletinData?.fitColumns?.(); });
    if (window.ResizeObserver) { let width = 0; new ResizeObserver(() => { const w = host().clientWidth; if (w !== width) { width = w; fit(); } }).observe(host()); }
    window.addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
    return true;
  }
  if (!wire()) {
    const timer = setInterval(() => { if (wire()) clearInterval(timer); }, 300);
    setTimeout(() => clearInterval(timer), 15000);
  }
  window.EkodiBulletinSheet = { open, fromSheets, save, nextSunday };
})();
