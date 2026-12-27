// Editable bulletin content: the weekly worship page ships with the prepared
// bulletin, and anything the pastor edits in My Page (church_worship_materials
// .bulletin / .photo_url) replaces the matching block here.
(() => {
  'use strict';
  const SUPABASE_URL = 'https://renzehysxirjilvdxacv.supabase.co';
  const KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const script = document.currentScript;
  const date = script && script.dataset.date;
  const pages = document.querySelector('[data-bulletin-date]');
  if (!date || !pages) return;

  // EKODI-PRESENCE-QR-002 (2026-12-13) → EKODI-PRESENCE-WORSHIP-QR-001 (2026-12-19): 주보 출석 QR.
  // The QR now carries this bulletin's Sunday (ekodi.kr/checkin?site=church&w=YYYY-MM-DD): EKODI sign-in
  // checks 에코디교회 membership, members are recorded at once for this date's 주일예배 only, and
  // non-members are guided to the church introduction and registration. Drawn in the browser per date;
  // the generic checkin-qr.png (site QR) stays as the fallback. Placed in page 1's empty top-right
  // corner so the fixed-size sheet layout (and print) does not move.
  // 2026-12-26 소유자 지시: 주보 매 페이지 왼쪽 위에는 홈페이지 QR, 오른쪽 위에는 참여 체크 QR(두 번째 장에도).
  (function addBulletinQrs() {
    const heads = [...pages.querySelectorAll('.bp-sheet .bp-head')];
    if (!heads.length) return;
    const base = (script && script.src) || location.href;
    const checkin = /^\d{4}-\d{2}-\d{2}$/.test(date) ? 'https://ekodi.kr/checkin?site=church&w=' + date : 'https://ekodi.kr/checkin?site=church';
    const HOME_URL = 'https://ekodichurch.kr';
    const made = [];
    function qr(head, cls, target, caption, side, label, fallback) {
      if (head.querySelector('.' + cls)) return;
      const link = document.createElement('a');
      link.className = cls; link.href = target; link.setAttribute('aria-label', label);
      if (cls === 'bp-checkin') link.dataset.checkinDate = date;
      link.style.cssText = 'position:absolute;' + side + ':0;top:-12px;display:flex;flex-direction:column;align-items:center;gap:2px;color:#111;text-decoration:none;font-size:9px;line-height:1.1;font-weight:700';
      const img = document.createElement('img');
      img.alt = label; img.width = 54; img.height = 54;
      img.style.cssText = 'width:54px;height:54px;image-rendering:pixelated;display:block';
      if (fallback) img.src = new URL(fallback, base).href;
      const cap = document.createElement('span'); cap.textContent = caption;
      link.append(img, cap);
      if (getComputedStyle(head).position === 'static') head.style.position = 'relative';
      head.append(link);
      made.push([img, target, link]);
    }
    heads.forEach(head => {
      qr(head, 'bp-home-qr', HOME_URL, '홈페이지', 'left', '에코디교회 홈페이지 QR', '');
      qr(head, 'bp-checkin', checkin, '참여 체크', 'right', date + ' 주일예배 참여 QR — 휴대폰 카메라로 찍으면 로그인 후 참여 체크', 'checkin-qr.png');
    });
    const draw = () => made.forEach(([img, target, link]) => {
      try {
        const box = document.createElement('div');
        new window.QRCode(box, { text: target, width: 216, height: 216, correctLevel: window.QRCode.CorrectLevel.M });
        const canvas = box.querySelector('canvas');
        const data = canvas && canvas.toDataURL('image/png');
        if (data && data.startsWith('data:image/png')) { img.src = data; img.style.imageRendering = 'auto'; link.dataset.qr = 'dated'; }
      } catch { /* keep the generic QR */ }
    });
    if (window.QRCode) { draw(); return; }
    const lib = document.createElement('script');
    lib.src = new URL('vendor/qrcode.min.js', base).href;
    lib.onload = draw;
    document.head.append(lib);
  })();

  // Bulletin masthead weights (2026-12-19): address, phone·homepage, church name and 창립·발행 read clearly
  // in a balanced hierarchy — name strongest, phone·homepage next, address and dates medium.
  (function headWeights() {
    if (document.getElementById('bp-head-weights')) return;
    const style = document.createElement('style');
    style.id = 'bp-head-weights';
    style.textContent = '.bp-head .bp-addr{font-weight:600;color:#1f1f1f;letter-spacing:.01em}'
      + '.bp-head .bp-addr strong{font-weight:800;color:#111}'
      + '.bp-head .bp-name{font-weight:800;color:#1a1a1a}'
      + '.bp-head .bp-brand small{font-weight:700;color:#222;letter-spacing:.02em}';
    document.head.append(style);
  })();
  // 2026-12-26 소유자 지시: 하단 계좌 안내는 왼쪽 칸 중앙·오른쪽 칸 중앙에 하나씩 둔다. 사이트 공통 footer 규칙
  // (휴대폰에서 세로로 쌓기·안쪽 여백)이 주보 하단까지 바꾸지 않도록 여기서 고정한다.
  (function footLayout() {
    if (document.getElementById('bp-foot-layout')) return;
    const style = document.createElement('style');
    style.id = 'bp-foot-layout';
    style.textContent = '.bp-sheet footer.bp-foot{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;gap:0!important;align-items:center;padding:8px 0 0!important;text-align:center}'
      + '.bp-sheet footer.bp-foot>span{min-width:0;padding:0 8px;text-align:center}';
    document.head.append(style);
  })();
  // 2026-12-27 소유자 지시: 인쇄에도 매 장 머리글(QR·주소·교회명)과 바닥글(후원 계좌)이 나온다.
  // worship.css의 인쇄 규칙은 사이트 메뉴를 숨기려고 모든 header를 가려 주보 머리글까지 지웠고, 화면 축척용
  // 폭·여백과 사이트 하단이 남아 본문이 밀리고 빈 장이 붙었다. 화면과 같은 1123×794 배치를 그대로 A4 가로
  // 한 장에 맞춰 찍는다(0.95배 + 여백 5mm: 프린터가 못 찍는 가장자리에 QR이 걸리지 않는다).
  (function printLayout() {
    if ((script && script.dataset.manual) || document.getElementById('bp-print-layout')) return;
    const style = document.createElement('style');
    style.id = 'bp-print-layout';
    style.textContent = '@page{size:A4 landscape;margin:5mm}@media print{'
      + '.bp-sheet header.bp-head{display:grid!important;grid-template-columns:1fr 1fr!important}'
      + 'html,body,main,.bulletin{margin:0!important;padding:0!important;max-width:none!important;min-height:0!important;background:#fff!important}'
      + 'body>:not(main):not(#_#_),main>:not(.bulletin):not(#_#_),.bulletin>:not(.bp-pages):not(#_#_){display:none!important}'
      + '.bp-pages{display:block!important;margin:0!important;max-width:none!important}'
      + '.bp-frame{width:auto!important;height:auto!important;margin:0!important;overflow:visible!important;break-inside:avoid;break-after:page}'
      + '.bp-frame:last-child{break-after:auto}'
      + '.bp-frame>.bp-sheet{zoom:.95;width:1123px!important;height:790px!important;margin:0 auto!important;padding:22px 26px 14px!important;transform:none!important;border:0!important;box-shadow:none!important;break-after:auto!important;page-break-after:auto!important}'
      + '}';
    document.head.append(style);
  })();
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const block = name => pages.querySelector(`[data-b="${name}"]`);
  const rows = list => (Array.isArray(list) ? list : []).filter(r => Array.isArray(r) && r.some(c => String(c).trim()));

  function token() {
    try {
      const s = JSON.parse(localStorage.getItem('sb-renzehysxirjilvdxacv-auth-token') || 'null');
      const v = s && (s.currentSession || s.session || s);
      if (v && v.access_token && Number(v.expires_at || 0) > Date.now() / 1000 + 15) return v.access_token;
    } catch { /* storage blocked */ }
    return '';
  }

  function table(head, body, extra = '') {
    return `<table class="bp-grid ${extra}">${head.length ? '<tr>' + head.map(h => `<th>${esc(h)}</th>`).join('') + '</tr>' : ''}${body.map(r => '<tr>' + r.map(c => `<td>${esc(c)}</td>`).join('') + '</tr>').join('')}</table>`;
  }

  const ALLOWED_IMAGE = /^https:\/\/(renzehysxirjilvdxacv\.supabase\.co\/storage\/v1\/object\/public\/church-bulletin\/|drive\.google\.com\/thumbnail\?id=[\w-]+&sz=w\d+$)/;

  // Song titles, one line per order slot: "경배찬양: 곡1, 곡2" / "입례찬송: 곡"
  // ... — typed in My Page or the in-page editor, or synced from the Google
  // 주보 original. Titles only — scores stay in the Google PPT (copyright).
  const slot = label => String(label || '').replace(/[*\s]/g, '');
  function parseSongs(text) {
    const out = { 경배찬양: '', 헌신찬양: '', 결단찬양: '', 기타: [] };
    String(text || '').split('\n').map(l => l.trim()).filter(Boolean).forEach(line => {
      const m = line.match(/^([가-힣]{2,6}?)(찬양|찬송)?\s*[:：·\-]\s*(.+)$/);
      if (!m) { out.기타.push(line); return; }
      const key = m[2] ? m[1] + m[2] : (['경배', '헌신', '결단'].includes(m[1]) ? m[1] + '찬양' : '');
      if (key) out[key] = m[3].trim(); else out.기타.push(line);
    });
    return out;
  }

  // Weeks laid out like the Google original have a separate detail column
  // (td.bp-detail: song title, scripture, sermon title); older weeks keep it
  // inside the English cell.
  const detailOf = tr => tr.querySelector('.bp-detail') || tr.children[1];
  function addSong(cell, title) {
    const tag = document.createElement('small');
    tag.className = 'bp-song';
    if (cell.classList.contains('bp-detail')) { cell.textContent = ''; tag.textContent = title; }
    else tag.textContent = ' · ' + title;
    cell.appendChild(tag);
  }

  function renderSongs(text) {
    const songs = parseSongs(text);
    const order = document.querySelector('.bp-order table');
    const named = Object.keys(songs).filter(k => k !== '기타' && songs[k]);
    // Nothing typed or synced yet: keep the titles printed in the prepared page.
    if (!order || (!named.length && !songs.기타.length)) return;
    const rows = [...order.querySelectorAll('tr')];
    const label = tr => slot(tr.children[0] && tr.children[0].textContent);
    named.forEach(key => {
      const tr = rows.find(r => label(r) === slot(key)) || (/결단찬양$/.test(key) ? rows.find(r => label(r) === '결단찬송') : null);
      const cell = tr && detailOf(tr);
      if (!cell) return;
      cell.querySelectorAll('.bp-song').forEach(el => el.remove());
      addSong(cell, songs[key]);
    });
    if (songs.기타.length) {
      const first = rows.find(r => label(r) === '경배찬양');
      if (first && detailOf(first)) addSong(detailOf(first), songs.기타.join(', '));
    }
  }

  // Scripture reference and sermon title from the Google 주보 original.
  function renderOrder(info) {
    const order = document.querySelector('.bp-order table');
    if (!order || !info || typeof info !== 'object') return;
    [...order.querySelectorAll('tr')].forEach(tr => {
      const key = slot(tr.children[0] && tr.children[0].textContent);
      const value = typeof info[key] === 'string' ? info[key].trim() : '';
      const cell = detailOf(tr);
      if (!value || !cell) return;
      if (cell.classList.contains('bp-detail')) { cell.textContent = value; return; }
      const songs = [...cell.querySelectorAll('.bp-song')];
      const text = cell.textContent.replace(songs.map(s => s.textContent).join(''), '').trim();
      const m = text.match(/^(.*?)(\s*[:：]\s*|\s+-\s+)/);
      cell.textContent = m ? m[1] + m[2] + value : (text ? text + ': ' + value : value);
      songs.forEach(s => cell.appendChild(s));
    });
  }

  // Presentation slides (worship.js exposes them as EkodiWorshipSlides): the
  // same synced song titles, scripture and sermon title, so the PPT view
  // follows the Google 주보 original too. Titles only — scores stay in the PPT.
  function renderSlides(text, info) {
    const deck = window.EkodiWorshipSlides;
    if (!deck || !Array.isArray(deck.slides)) return;
    const songs = parseSongs(text);
    const order = info && typeof info === 'object' ? info : {};
    const scripture = typeof order.말씀봉독 === 'string' ? order.말씀봉독.trim() : '';
    let changed = false;
    deck.slides.forEach(s => {
      if (!s || !Array.isArray(s.lines)) return;
      const key = slot(s.kicker);
      if (/(찬양|찬송)$/.test(key)) {
        const title = songs[key] || songs[key.replace(/찬송$/, '찬양')] || '';
        // 원본 PPT 그림에 곡명이 없던 순서(빈칸·확인필요)는 그림 위에 곡명 자막을 얹는다(2026-12-26 소유자 지시).
        if (s.songBlank === undefined) s.songBlank = !s.lines[0] || /확인필요/.test(s.lines[0]);
        if (title && s.lines[0] !== title) { s.lines[0] = title; changed = true; }
        if (title && s.songBlank) s.songCap = title;
      } else if (key === '말씀봉독' && scripture && s.lines[0] !== scripture) {
        s.lines[0] = scripture; changed = true;
      } else if (s.sermonTitle && scripture) {
        const line = date.replace(/-/g, '.') + ' · ' + scripture;
        if (s.lines[0] !== line) { s.lines[0] = line; changed = true; }
      }
    });
    if (typeof order.말씀선포 === 'string' && order.말씀선포.trim() && typeof deck.setSermonTitle === 'function') deck.setSermonTitle(order.말씀선포.trim());
    else if (changed && typeof deck.refresh === 'function') deck.refresh();
  }
  // 곡명 자막: 슬라이드를 넘길 때마다(그림 src 변경) 현재 슬라이드의 songCap을 그림 아래쪽에 표시한다.
  let capWatch = false;
  function songCaption() {
    const deck = window.EkodiWorshipSlides;
    const pic = document.querySelector('.slide-picture');
    if (!deck || !pic || !pic.parentElement) return;
    const picker = document.getElementById('slide-picker');
    const idx = picker ? Number(picker.value) : -1;
    const cur = deck.slides[idx];
    let cap = pic.parentElement.querySelector('.slide-song-cap');
    const text = cur && cur.image && cur.songCap ? cur.songCap : '';
    if (!text) { if (cap) cap.remove(); return; }
    if (!cap) { cap = document.createElement('div'); cap.className = 'slide-song-cap'; pic.parentElement.append(cap); }
    cap.textContent = '♪ ' + text;
    if (!capWatch) {
      capWatch = true;
      new MutationObserver(songCaption).observe(pic.parentElement, { subtree: true, attributes: true, attributeFilter: ['src'] });
      if (!document.getElementById('slide-song-cap-style')) {
        const st = document.createElement('style'); st.id = 'slide-song-cap-style';
        st.textContent = '.slide-song-cap{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);max-width:90%;padding:.35em .9em;border-radius:.4em;background:rgba(0,0,0,.62);color:#fff;font-weight:800;font-size:clamp(16px,3.4vw,44px);text-align:center;line-height:1.3;z-index:3;pointer-events:none}[data-blackout="true"] .slide-song-cap{display:none}';
        document.head.append(st);
      }
    }
  }

  // Extra pictures and notices added before publishing appear on their own
  // sheet so the two original A4 pages keep their layout.
  function renderImages(list) {
    const items = (Array.isArray(list) ? list : []).filter(i => i && ALLOWED_IMAGE.test(String(i.url || '')));
    let frame = pages.querySelector('[data-b-sheet="images"]');
    if (!items.length) { if (frame) frame.remove(); return; }
    if (!frame) {
      frame = document.createElement('div');
      frame.className = 'bp-frame';
      frame.dataset.bSheet = 'images';
      const head = pages.querySelector('.bp-head');
      const foot = pages.querySelector('.bp-foot');
      frame.innerHTML = '<article class="bp-sheet" aria-label="주보 사진과 소식">' + (head ? head.outerHTML : '') + '<div class="bp-images" data-b="images"></div>' + (foot ? foot.outerHTML : '') + '</article>';
      pages.appendChild(frame);
    }
    const box = frame.querySelector('[data-b="images"]');
    box.innerHTML = items.map(i => `<figure><img src="${esc(i.url)}" alt="${esc(i.caption || '')}" loading="lazy">${i.caption ? `<figcaption>${esc(i.caption)}</figcaption>` : ''}</figure>`).join('');
    box.dataset.count = String(Math.min(items.length, 6));
    try { window.dispatchEvent(new Event('resize')); } catch { /* old browser */ }
  }

  function injectStyle() {
    if (document.getElementById('bp-extra-style')) return;
    const style = document.createElement('style');
    style.id = 'bp-extra-style';
    style.textContent = '.bp-song{font-weight:400;color:#7a4b00}'
      + '.bp-images{flex:1;min-height:0;display:grid;gap:12px;grid-template-columns:repeat(2,1fr);align-content:start;padding:4px 0}'
      + '.bp-images[data-count="1"]{grid-template-columns:1fr}'
      + '.bp-images figure{margin:0;display:flex;flex-direction:column;align-items:center;min-height:0}'
      + '.bp-images img{max-width:100%;max-height:300px;object-fit:contain;border-radius:10px}'
      + '.bp-images[data-count="1"] img{max-height:600px}'
      + '.bp-images figcaption{font-size:12px;color:#333;margin-top:4px;text-align:center}';
    document.head.appendChild(style);
  }

  // 2026-12-27 소유자 지시: 예배위원표는 항상 이번 주가 왼쪽에서 두 번째 칸(「구분」 바로 옆), 이어서 다음 4주.
  // 저장된 이름이 먼저이고, 빈 칸·확인필요는 사이트관리 예배위원 기본 배정(my/admin-roster.js DEFAULTS·PRAYER)과 같은 규칙으로 채운다.
  // 지난 주보(2026-12-27 이전)는 인쇄된 모양 그대로 둔다.
  function arrangeCommittee(table, day) {
    const list = Array.isArray(table) ? table.filter(r => Array.isArray(r) && r.some(c => String(c || '').trim())) : [];
    if (day < '2026-12-27' || list.length < 2) return list;
    const clean = v => { const t = String(v ?? '').trim(); return /확인\s*필요/.test(t) ? '' : t; };
    const md = v => { const m = String(v ?? '').trim().match(/^(\d{1,2})\/(\d{1,2})$/); return m ? m[1].padStart(2, '0') + '/' + m[2].padStart(2, '0') : ''; };
    const heads = list[0].map(md);
    const DEFAULTS = { 예배안내: '박은희', 식사준비: '박은희', 예배인도: '정찬균', 말씀선포: '정찬균' };
    const PRAYER = { start: '2027-01-03', order: ['정결', '정진', '정성'] };
    const days = [0, 1, 2, 3, 4].map(n => new Date(Date.parse(day + 'T00:00:00Z') + n * 7 * 864e5).toISOString().slice(0, 10));
    const label = d => d.slice(5).replace('-', '/');
    return [[list[0][0] || '구분', ...days.map(label)], ...list.slice(1).map(row => {
      const role = String(row[0] || '').replace(/\s/g, '');
      const saved = d => { const i = heads.indexOf(label(d)); return i > 0 ? clean(row[i]) : ''; };
      let last = row.slice(1).map(clean).filter(Boolean).pop() || '';
      return [row[0], ...days.map(d => {
        let name = saved(d);
        if (!name && role === '대표기도') name = d >= PRAYER.start ? PRAYER.order[Math.round((Date.parse(d) - Date.parse(PRAYER.start)) / (7 * 864e5)) % PRAYER.order.length] : '';
        else if (!name) name = DEFAULTS[role] || last;
        if (name) last = name;
        return name || '확인필요';
      })];
    })];
  }
  function renderCommittee(saved) {
    const box = block('committee');
    if (!box) return;
    const source = rows(saved).length > 1 ? rows(saved) : [...box.querySelectorAll('tr')].map(tr => [...tr.children].map(c => c.textContent.trim()));
    const committee = arrangeCommittee(source, date);
    if (committee.length < 2) return;
    // Keep this Sunday's column highlighted like the prepared bulletin.
    const now = date.slice(5).replace('-', '/');
    const col = committee[0].findIndex(h => String(h).trim() === now);
    const cell = (tag, v, i) => `<${tag}${i === col ? ' class="bp-now"' : ''}>${esc(v)}</${tag}>`;
    box.innerHTML = '<table class="bp-grid"><tr>' + committee[0].map((h, i) => cell('th', h, i)).join('') + '</tr>' + committee.slice(1).map(r => '<tr>' + r.map((c, i) => cell('td', c, i)).join('') + '</tr>').join('') + '</table>';
    // 예배순서 「대표기도」 맡은이 = 예배위원표의 이번 주 대표기도.
    const prayer = col > 0 ? String((committee.find(r => slot(r[0]) === '대표기도') || [])[col] || '').trim() : '';
    if (prayer && !/확인\s*필요/.test(prayer)) showPrayer(prayer);
    if (date >= '2026-12-27' && col > 0) showStaff(role => { const v = String((committee.find(r => slot(r[0]) === role) || [])[col] || '').trim(); return /확인\s*필요/.test(v) ? '' : v; });
  }
  // 예배순서의 인도자(예배부름·교회소식)와 설교자(말씀선포)도 그 주일 예배위원 이름으로 보인다(2026-12-28 소유자 지시).
  // 인도자는 빈 가운데 칸에 이름, 말씀선포는 가운데 칸이 설교 제목이라 오른쪽 칸에 이름.
  function showStaff(nameOf) {
    document.querySelectorAll('.bp-order table tr').forEach(tr => {
      const detail = tr.querySelector('.bp-detail');
      const last = tr.children[tr.children.length - 1];
      if (!detail || !last || last === detail) return;
      if (last.textContent.trim() === '인도자' && (!detail.textContent.trim() || detail.dataset.staff)) {
        const name = nameOf('예배인도');
        if (name) { detail.textContent = name; detail.dataset.staff = '1'; }
      } else if (last.dataset.staff || last.textContent.trim() === '설교자') {
        const name = nameOf('말씀선포');
        if (name) { last.textContent = name; last.dataset.staff = '1'; }
      }
    });
  }
  // 주보 표에서 사람이 고친 칸(before → after)만 사이트관리 예배위원 배정에도 저장한다. 저장된 칸 수를 돌려준다.
  const ROSTER_API = SUPABASE_URL + '/functions/v1/church-pastor-api?table=church_worship_committee';
  const ROSTER_ROLES = ['예배안내', '예배인도', '대표기도', '말씀선포', '식사준비', '경배찬양'];
  function committeeChanges(before, after) {
    const cells = t => { const m = new Map(); const h = (t && t[0]) || []; (t || []).slice(1).forEach(r => r.forEach((v, i) => { if (i && /^\d{1,2}\/\d{1,2}$/.test(String(h[i] || '').trim())) m.set(slot(r[0]) + '|' + String(h[i]).trim(), String(v || '').trim()); })); return m; };
    const old = cells(before), out = [];
    cells(after).forEach((name, k) => {
      const [role, md] = k.split('|');
      if (!ROSTER_ROLES.includes(role) || !name || /확인\s*필요/.test(name) || old.get(k) === name) return;
      const [m, d] = md.split('/').map(Number), month = Number(date.slice(5, 7));
      const year = Number(date.slice(0, 4)) + (m + 6 < month ? 1 : m > month + 6 ? -1 : 0);
      out.push({ service_date: year + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'), role, person_name: name, member_id: null, sort_order: ROSTER_ROLES.indexOf(role) });
    });
    return out;
  }
  async function pushRoster(before, after, bearer) {
    let saved = 0;
    for (const row of committeeChanges(before, after)) {
      const r = await fetch(ROSTER_API, { method: 'POST', cache: 'no-store', headers: { authorization: 'Bearer ' + bearer, 'content-type': 'application/json' }, body: JSON.stringify(row) });
      if (!r.ok) throw new Error('예배위원 배정 저장 실패 (' + r.status + ')');
      saved++;
    }
    return saved;
  }
  function showPrayer(name) {
    const tr = [...document.querySelectorAll('.bp-order table tr')].find(r => slot(r.children[0] && r.children[0].textContent) === '대표기도');
    if (!tr) return;
    // 이름은 가운데 칸(곡명·본문이 들어가는 자리)에, 오른쪽 칸은 「맡은이」로 둔다(2026-12-28 소유자 지시). 가운데 칸이 없는 옛 주보만 오른쪽 칸.
    const last = tr.children[tr.children.length - 1];
    const detail = tr.querySelector('.bp-detail');
    if (detail) { detail.textContent = name; last.textContent = '맡은이'; } else last.textContent = name;
  }
  // 저장 자료를 불러오기 전(또는 저장 자료가 없는 주)에도 준비된 표에서 바로 맞춘다.
  renderCommittee(null);

  function render(b, photoUrl, songs) {
    injectStyle();
    renderSongs(songs);
    renderImages(b && b.images);
    renderOrder(b && b.order);
    // 대표기도 맡은이: 따로 저장된 이름보다 예배위원표의 이번 주 이름이 우선한다(아래 renderCommittee).
    if (b && typeof b.prayer === 'string' && b.prayer.trim()) showPrayer(b.prayer.trim());
    renderCommittee(b && b.committee);
    renderSlides(songs, b && b.order);
    songCaption();
    if (b) {
      const week = rows(b.week);
      if (week.length && block('week')) block('week').innerHTML = `<table class="bp-week"><tr>${week.map(r => `<th>${esc(r[0])}</th>`).join('')}</tr><tr>${week.map(r => `<td>${esc(r[1] || '')}</td>`).join('')}</tr></table>`;
      if (Array.isArray(b.announce) && block('announce')) block('announce').innerHTML = '<ul class="bp-ann">' + b.announce.filter(Boolean).map(a => `<li>${esc(a)}</li>`).join('') + '</ul>';
      const serve = rows(b.serve);
      if (serve.length && block('serve')) {
        const pairs = [];
        for (let i = 0; i < serve.length; i += 2) pairs.push([...(serve[i] || ['', '']).slice(0, 2), ...((serve[i + 1] || ['', '']).slice(0, 2))]);
        block('serve').innerHTML = table(['구분', '이름', '구분', '이름'], pairs, 'bp-serve');
      }
      const stats = rows(b.stats);
      if (stats.length && block('stats')) {
        const pairs = [];
        for (let i = 0; i < stats.length; i += 2) pairs.push([...(stats[i] || []).concat(['', '', '', '']).slice(0, 4), ...((stats[i + 1] || []).concat(['', '', '', '']).slice(0, 4))]);
        block('stats').innerHTML = table(['구분', '장소', '시간', '인원', '구분', '장소', '시간', '인원'], pairs);
      }
      if (Array.isArray(b.sponsors) && block('sponsors')) block('sponsors').innerHTML = '<ul class="bp-sponsors">' + b.sponsors.filter(Boolean).map(a => `<li>${esc(a)}</li>`).join('') + '</ul>';
      if (Array.isArray(b.questions) && block('questions')) block('questions').innerHTML = '<ol class="bp-q">' + b.questions.filter(Boolean).map(a => `<li>${esc(a)}</li>`).join('') + '</ol>';
    }
    scheduleFit();
    const photo = block('photo');
    if (photo) {
      // Photo slot: an uploaded photo, a public Google Drive photo, a blank
      // space, or a short text — chosen in My Page.
      const mode = (b && b.photoMode) || (photoUrl ? 'photo' : '');
      const img = photo.querySelector('img');
      const cap = photo.querySelector('figcaption');
      const allowed = ALLOWED_IMAGE;
      photo.classList.remove('bp-photo-blank', 'bp-photo-text');
      let note = photo.querySelector('.bp-photo-note');
      if (mode === 'photo' && photoUrl && allowed.test(photoUrl)) {
        img.hidden = false; img.src = photoUrl; img.alt = (b && b.photoCaption) || '';
        cap.textContent = (b && b.photoCaption) || '';
        if (note) note.remove();
        photo.hidden = false;
      } else if (mode === 'blank' || mode === 'text') {
        img.hidden = true; img.removeAttribute('src'); cap.textContent = '';
        photo.classList.add(mode === 'blank' ? 'bp-photo-blank' : 'bp-photo-text');
        if (mode === 'text') {
          if (!note) { note = document.createElement('p'); note.className = 'bp-photo-note'; photo.prepend(note); }
          note.textContent = (b && b.photoText) || '';
        } else if (note) note.remove();
        photo.hidden = false;
      }
    }
  }

  // Each column keeps to its own height: when the text is longer than the
  // printed sheet allows, the column's type shrinks (down to 78%) so nothing
  // runs into the footer or the other column. Columns opt in with .bp-fit.
  function fitColumns() {
    pages.querySelectorAll('.bp-col').forEach(col => {
      const box = col.querySelector(':scope > .bp-fit');
      if (!box) return;
      box.style.zoom = '';
      let z = 1;
      const over = () => box.getBoundingClientRect().height > col.getBoundingClientRect().height + 0.5;
      while (over() && z > 0.78) { z = Math.round((z - 0.02) * 100) / 100; box.style.zoom = String(z); }
    });
  }
  let fitTimer = 0;
  const scheduleFit = () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitColumns, 60); };
  window.addEventListener('resize', scheduleFit);
  pages.addEventListener('input', scheduleFit);
  pages.addEventListener('load', scheduleFit, true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleFit);
  scheduleFit();

  async function load(override) {
    const key = override || token();
    const url = `${SUPABASE_URL}/rest/v1/church_worship_materials?select=bulletin,photo_url,songs&service_type=eq.sunday&service_date=eq.${date}&limit=1`;
    const response = await fetch(url, { headers: { apikey: KEY, authorization: 'Bearer ' + (key || KEY) }, cache: 'no-store' });
    if (!response.ok) return;
    const list = await response.json();
    const row = Array.isArray(list) ? list[0] : null;
    if (!row) return row;
    // No photo chosen for this week: show the most recent earlier week's photo
    // by default (unless this week asked for a blank space or a text).
    let photo = row.photo_url;
    let b = row.bulletin;
    if (!photo && (!b || !b.photoMode || b.photoMode === 'photo')) {
      try {
        const prevUrl = `${SUPABASE_URL}/rest/v1/church_worship_materials?select=photo_url,bulletin&service_type=eq.sunday&service_date=lt.${date}&photo_url=not.is.null&order=service_date.desc&limit=1`;
        const prev = await fetch(prevUrl, { headers: { apikey: KEY, authorization: 'Bearer ' + (key || KEY) }, cache: 'no-store' }).then(r => (r.ok ? r.json() : []));
        const p = Array.isArray(prev) ? prev[0] : null;
        if (p && ALLOWED_IMAGE.test(String(p.photo_url || ''))) {
          photo = p.photo_url;
          b = Object.assign({}, b || {}, { photoCaption: (b && b.photoCaption) || (p.bulletin && p.bulletin.photoCaption) || '' });
        }
      } catch { /* keep the page without a photo */ }
    }
    render(b, photo, row.songs);
    return row;
  }
  // The in-page editor (bulletin-editor.js, reviewers only) re-renders through this.
  window.EkodiBulletinData = { date, render, load, parseSongs, fitColumns, showPrayer, pushRoster, allowedImage: ALLOWED_IMAGE };
  // 예배준비실 (mypage/bulletin-sheet.js) loads it itself, after the sheets are in place.
  if (!(script && script.dataset.manual)) load().catch(() => { /* keep the prepared bulletin */ });
})();
