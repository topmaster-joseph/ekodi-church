// 예배·방송 > 주보 / PPT: 선택하면 바로 아래에 이번 주 예배자료를 보여 준다.
// 날짜는 주일모임 예배자료 카드(church-weekly-worship.js)가 정한 주보 주소를 따른다.
(() => {
  'use strict';
  const embeds = [...document.querySelectorAll('[data-church-worship-embed]')];
  if (!embeds.length) return;
  const FALLBACK = '/ekodichurch/worship/';
  function base() {
    const link = document.querySelector('[data-weekly-bulletin]');
    try {
      const url = new URL(link?.getAttribute('href') || FALLBACK, location.origin);
      if (url.origin !== location.origin || !url.pathname.startsWith('/ekodichurch/worship/')) return new URL(FALLBACK, location.origin);
      url.search = ''; url.hash = '';
      return url;
    } catch { return new URL(FALLBACK, location.origin); }
  }
  function dateLabel(url) {
    const m = url.pathname.match(/(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[1]}.${m[2]}.${m[3]} 주일모임` : '최근 주일모임';
  }
  function tidy(frame, view) {
    // 같은 사이트 화면이므로 예배자료 화면의 자체 머리글만 감춘다.
    try {
      const doc = frame.contentDocument;
      if (!doc || doc.querySelector('style[data-church-embed]')) return;
      const style = doc.createElement('style');
      style.dataset.churchEmbed = '';
      style.textContent = view === 'stage'
        ? '#topbar,.operator{display:none!important}body{margin:0!important;background:#13382f}'
        : '#topbar{display:none!important}main{padding-top:8px!important}';
      doc.head.append(style);
      if (view === 'bulletin') {
        const fit = () => { frame.style.height = Math.max(640, doc.documentElement.scrollHeight + 8) + 'px'; };
        fit(); setTimeout(fit, 600); setTimeout(fit, 2000);
      }
    } catch { /* 다른 출처로 바뀌었으면 그대로 둔다. */ }
  }
  function load(section) {
    const view = section.dataset.churchWorshipEmbed;
    const frame = section.querySelector('[data-embed-frame]');
    const url = base();
    url.searchParams.set('view', view);
    const src = url.pathname + url.search;
    const open = section.querySelector('[data-embed-open]');
    if (open) open.href = src;
    const label = section.querySelector('[data-embed-date]');
    if (label) label.textContent = dateLabel(url);
    if (frame.getAttribute('src') !== src) {
      frame.addEventListener('load', () => tidy(frame, view), { once: true });
      frame.setAttribute('src', src);
    }
  }
  function sync() {
    const key = (location.hash || '').slice(1);
    for (const section of embeds) if (section.id === key) load(section);
  }
  window.addEventListener('hashchange', sync);
  // 주일모임 날짜를 바꾸면 열려 있는 주보·PPT도 그 날짜로 바꾼다.
  document.addEventListener('change', event => {
    if (event.target.closest?.('[data-church-weekly]')) setTimeout(sync, 300);
  });
  if (document.readyState === 'complete') sync(); else window.addEventListener('load', sync, { once: true });
})();
