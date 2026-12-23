// 사이트관리 › 예배 › 「예배자료」(2026-12-24 소유자 지시): 주일모임·성탄예배 등 연동 자료의 확인·송출·수정 위치를 한곳에 모은다.
// 다가오는 주일의 화면과 Google 원본 주소는 worship/weekly.json · materials.json 정본에서 읽는다. 지난 행사는 숨긴다.
(() => {
  'use strict';
  const panel = document.getElementById('panel-chapel');
  const tab = document.getElementById('tab-chapel');
  if (!panel || !tab) return;
  const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  for (const card of panel.querySelectorAll('[data-until]')) card.hidden = card.dataset.until < today;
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
