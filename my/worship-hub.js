// 사이트관리 › 예배 › 「예배자료」(2026-12-24 소유자 지시): 주일모임·성탄예배 등 연동 자료의 확인·송출·수정 위치를 한곳에 모은다.
// 다가오는 주일의 화면과 Google 원본 주소는 worship/weekly.json · materials.json 정본에서 읽는다. 지난 행사는 숨긴다.
(() => {
  'use strict';
  const panel = document.getElementById('panel-chapel');
  const tab = document.getElementById('tab-chapel');
  if (!panel || !tab) return;
  const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  for (const card of panel.querySelectorAll('[data-until]')) card.hidden = card.dataset.until < today;
  // 일자별 목록형(2026-12-25): 매주 모임은 오늘 이후 가장 가까운 그 요일로 날짜를 잡고, 날짜·시간 순으로 묶는다.
  const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  const dayOf = iso => new Date(iso + 'T00:00:00Z').getUTCDay();
  const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  for (const card of panel.querySelectorAll('[data-weekday]')) {
    if (!card.dataset.date) card.dataset.date = addDays(today, (Number(card.dataset.weekday) - dayOf(today) + 7) % 7);
  }
  function arrange() {
    const cards = [...panel.querySelectorAll('.worship-hub-card')]
      .sort((a, b) => (a.dataset.date + a.dataset.time).localeCompare(b.dataset.date + b.dataset.time));
    panel.querySelectorAll('.worship-hub-day').forEach(n => n.remove());
    let last = '';
    for (const card of cards) {
      const d = card.dataset.date;
      if (!card.hidden && d !== last) {
        last = d;
        const [, m, day] = d.split('-').map(Number);
        const head = document.createElement('div');
        head.className = 'worship-hub-day';
        head.setAttribute('role', 'heading');
        head.setAttribute('aria-level', '3');
        head.textContent = m + '월 ' + day + '일(' + WEEK[dayOf(d)] + ')' + (d === today ? ' · 오늘' : d === addDays(today, 1) ? ' · 내일' : '');
        panel.append(head);
      }
      panel.append(card);
    }
  }
  // 한 줄 목록(2026-12-25 소유자 지시): 각 행사는 「시간 · 이름 ›」 한 줄로 접혀 있고, 누르면 보기·송출·수정이 펼쳐진다.
  for (const card of panel.querySelectorAll('.worship-hub-card')) {
    const h = card.querySelector('h3');
    if (!h || h.querySelector('.worship-hub-toggle')) continue;
    const id = 'wh-' + Math.random().toString(36).slice(2, 8);
    const body = document.createElement('div');
    body.className = 'worship-hub-body'; body.id = id; body.hidden = true;
    [...card.children].filter(n => n !== h).forEach(n => body.append(n));
    card.append(body);
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'worship-hub-toggle';
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', id);
    const time = document.createElement('span'); time.className = 'worship-hub-time'; time.textContent = card.dataset.time || '';
    const title = document.createElement('span'); title.className = 'worship-hub-title';
    title.append(...[...h.childNodes].filter(n => !(n.nodeType === 1 && n.tagName === 'SMALL')));
    const sub = h.querySelector('small'); if (sub) { sub.className = 'worship-hub-sub'; }
    btn.append(time, title); if (sub) btn.append(sub);
    h.replaceChildren(btn);
    btn.addEventListener('click', () => { const open = btn.getAttribute('aria-expanded') !== 'true'; btn.setAttribute('aria-expanded', String(open)); body.hidden = !open; card.classList.toggle('is-open', open); });
  }
  arrange();
  const GOOGLE = /^https:\/\/docs\.google\.com\/(document|presentation)\/d\/[\w-]+\/edit$/;
  const json = url => fetch(url, { cache: 'no-store', credentials: 'omit' }).then(r => (r.ok ? r.json() : null));
  let started = false;
  async function sunday() {
    const list = ((await json('/ekodichurch/worship/weekly.json'))?.services || [])
      .filter(s => /^\d{4}-\d{2}-\d{2}$/.test(s?.date) && s.page === '/ekodichurch/worship/' + s.date + '/')
      .sort((a, b) => a.date.localeCompare(b.date));
    const next = list.find(s => s.date >= today) || list[list.length - 1];
    if (!next) return;
    const set = (key, href) => { const a = panel.querySelector('[data-sunday="' + key + '"]'); if (a) { a.hidden = !href; if (href) a.href = href; } };
    set('page', next.page); set('stage', next.page + '?view=stage'); set('operator', next.page + '?view=operator'); set('sermonPage', next.page + 'sermon/');
    const [, month, day] = next.date.split('-').map(Number);
    const card = panel.querySelector('[data-sunday-card]');
    if (card) { card.dataset.date = next.date; arrange(); }
    const data = await json(next.page + 'materials.json').catch(() => null);
    panel.querySelector('[data-sunday-when]').textContent = month + '월 ' + day + '일(일) 11:00' + (data?.title ? ' · ' + data.title : '');
    for (const key of ['bulletin', 'slides', 'sermon']) { const url = data?.sources?.[key]?.url || ''; set(key, GOOGLE.test(url) ? url : ''); }
  }
  function open() {
    if (started || tab.getAttribute('aria-selected') !== 'true') return;
    started = true;
    sunday().catch(() => { started = false; });
  }
  document.addEventListener('ekodi:church-admin-tab', open);
  open();
})();
