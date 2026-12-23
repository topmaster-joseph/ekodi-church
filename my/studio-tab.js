// 방송설정 (2026-12-20): inside 사이트관리, the 방송설정 tab button shows the EKODI Live 방송 준비실 right below it.
// The studio stays a single source at /live/church/ (EKODI Live module); it is framed same-origin
// with embed=church-mypage, which the platform allows only for a same-origin iframe navigation.
// Host permission is still checked by the studio itself; nothing here widens it.
// 2026-12-24: 「채널설정」(tab-channel → panel-channel)도 같은 방송 준비실을 송출(채널) 탭으로 바로 연다.
'use strict';
[['tab-broadcast', 'panel-studio', ''], ['tab-channel', 'panel-channel', 'delivery']].forEach(([tabId, slotId, studioTab]) => {
  const tab = document.getElementById(tabId);
  const slot = document.getElementById(slotId);
  if (!tab || !slot) return;
  // 다른 화면의 「방송 준비」 링크는 단독 방송 화면이 아니라 이 탭(?tab=live)으로 온다(2026-12-20 소유자 지시).
  // 그 링크가 실어 온 방송 종류(activity)·제목(title)·날짜(date)만 검사해 방송 준비실에 넘긴다.
  const page = new URLSearchParams(location.search);
  const ACTIVITIES = ['sunday', 'prayer', 'fellowship', 'event', 'mission'];
  const activity = ACTIVITIES.includes(page.get('activity')) ? page.get('activity') : 'sunday';
  const title = String(page.get('title') || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 150);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(page.get('date') || '') ? page.get('date') : '';
  function studioUrl(embed) {
    const q = new URLSearchParams({ mode: 'studio', activity });
    if (date) q.set('date', date);
    if (title) q.set('title', title);
    if (embed) q.set('embed', 'church-mypage');
    if (studioTab) q.set('studioTab', studioTab);
    return '/live/church/?' + q.toString();
  }
  const NEW_WINDOW = studioUrl(false);
  let frame = null;

  function fallback() {
    slot.dataset.studioState = 'blocked';
    slot.innerHTML = '<p class="studio-loading">방송 준비실을 이 자리에 열지 못했습니다. <a href="' + NEW_WINDOW + '" target="_blank" rel="noopener">방송 준비실 새 창으로 열기 →</a></p>';
  }

  // Narrow screens stack the studio, so the frame grows with its content.
  // Wide screens size the studio to the viewport, so the frame keeps the viewport height.
  function fit() {
    if (!frame) return;
    let doc = null;
    try { doc = frame.contentDocument; } catch { doc = null; }
    if (!doc || !doc.body) return;
    if (frame.clientWidth <= 900) {
      const height = Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight);
      if (height > 0) frame.style.height = height + 'px';
    } else {
      frame.style.height = '';
    }
  }

  function mount() {
    if (frame) return;
    slot.dataset.studioState = 'loading';
    slot.innerHTML = '<p class="studio-loading">방송 준비실을 불러오는 중입니다…</p>';
    frame = document.createElement('iframe');
    frame.className = 'studio-frame';
    frame.title = 'EKODI Live 방송 준비실';
    frame.src = (activity !== 'sunday' || title || date || studioTab) ? studioUrl(true) : slot.dataset.studioSrc;
    frame.allow = 'camera; microphone; display-capture; fullscreen; autoplay; clipboard-write';
    frame.setAttribute('allowfullscreen', '');
    frame.addEventListener('load', () => {
      let ok = false;
      try { ok = frame.contentWindow.location.pathname === '/live/church/'; } catch { ok = false; }
      if (!ok) { frame.remove(); frame = null; fallback(); return; }
      slot.dataset.studioState = 'ready';
      slot.querySelector('.studio-loading')?.remove();
      fit();
      try {
        const observer = new ResizeObserver(fit);
        observer.observe(frame.contentDocument.body);
        observer.observe(frame);
      } catch { /* sizing stays at the stylesheet default */ }
    });
    slot.append(frame);
  }

  const open = () => tab.getAttribute('aria-selected') === 'true' && !slot.hidden;
  function refresh() { if (open()) mount(); }
  document.addEventListener('ekodi:church-admin-tab', refresh);
  tab.addEventListener('click', () => setTimeout(refresh, 0));
  refresh();
});
