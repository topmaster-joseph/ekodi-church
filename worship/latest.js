// /ekodichurch/worship/ → 가장 최근 주일 주보로 이동한다(2026-12-07, 사이트 AI 개발 요청: 메뉴에 '주보' 탭).
// weekly.json에서 오늘(한국시간) 이전·당일 중 가장 늦은 주일을 고르고, 없으면 등록된 마지막 주보로 간다.
// 공개 여부는 각 주보 페이지의 review-gate.js가 그대로 판정한다.
(() => {
  'use strict';
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const status = document.querySelector('[data-bulletin-status]');
  const link = document.querySelector('[data-bulletin-latest]');
  const todayKst = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  const pick = services => {
    const list = services
      .filter(item => item && ISO.test(item.date) && item.page === '/ekodichurch/worship/' + item.date + '/')
      .sort((a, b) => a.date.localeCompare(b.date));
    const past = list.filter(item => item.date <= todayKst);
    return (past[past.length - 1] || list[list.length - 1] || null);
  };
  fetch('./weekly.json', { cache: 'no-store', credentials: 'omit' })
    .then(response => (response.ok ? response.json() : null))
    .then(data => {
      const latest = pick(Array.isArray(data?.services) ? data.services : []);
      if (!latest) { if (status) status.textContent = '등록된 주보가 아직 없습니다.'; return; }
      if (link) link.href = latest.page;
      if (status) status.textContent = latest.date.replace(/-/g, '.') + ' 주일 주보로 이동합니다.';
      location.replace(latest.page);
    })
    .catch(() => { if (status) status.textContent = '주보 목록을 불러오지 못했습니다. 아래 버튼으로 이동해 주세요.'; });
})();
