// 교회 마이페이지: 관리 메뉴는 교인 화면이 아니라 「사이트관리」 탭에만 둔다(소유자 2026-12-20).
// 공통 마이페이지 탭(/shell/site-mypage.js)이 [마이페이지][사이트관리][플랫폼관리]를 그리면,
// 교회 관리 묶음(예배준비실·방송 준비실·현장 출결·교회 등록회원·교인명부·예배위원 명부)을 그 「사이트관리」 탭 맨 위로 옮긴다.
// 화면 배치일 뿐 권한이 아니다: 각 화면과 API가 서버에서 권한을 다시 확인한다.
(() => {
  'use strict';
  const extras = document.getElementById('churchAdminExtras');
  const prepBtn = document.getElementById('tab-prep');
  const prepPanel = document.getElementById('panel-prep');
  if (!extras) return;
  const wantPrep = new URLSearchParams(location.search).get('tab') === 'prep';

  // 예배준비실은 펼치고 접는 버튼(다시 누르면 접힘). 내용은 prep-tab.js가 처음 펼칠 때 불러온다.
  function setPrep(open) {
    if (!prepBtn || !prepPanel) return;
    prepPanel.hidden = !open;
    prepBtn.setAttribute('aria-expanded', String(open));
    prepBtn.classList.toggle('active', open);
  }
  prepBtn?.addEventListener('click', () => setPrep(prepPanel.hidden));

  function sitePanel() { return document.querySelector('[data-ekodi-mypage-panel="site"]'); }
  function adopt() {
    const panel = sitePanel();
    if (!panel || panel.contains(extras)) return Boolean(panel);
    panel.prepend(extras);
    window.EkodiChurchAdminStart?.();
    return true;
  }
  function openSite() {
    const tab = document.getElementById('ekodi-mypage-tab-site');
    if (tab && !tab.hidden && tab.getAttribute('aria-selected') !== 'true') tab.click();
  }
  window.addEventListener('ekodi:site-mypage-tab', event => {
    if (event.detail?.tab === 'site') { adopt(); window.EkodiChurchAdminStart?.(); }
  });
  if (!adopt()) {
    const watch = new MutationObserver(() => {
      if (!adopt()) return;
      watch.disconnect();
      if (wantPrep) { openSite(); prepBtn?.hidden || setPrep(true); }
    });
    watch.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => watch.disconnect(), 20000);
  } else if (wantPrep) { openSite(); }
  // 예전 주소(?tab=prep): 관리자임이 확인되어 버튼이 보이면 바로 펼친다.
  if (wantPrep && prepBtn) {
    const shown = new MutationObserver(() => { if (!prepBtn.hidden) { shown.disconnect(); openSite(); setPrep(true); } });
    shown.observe(prepBtn, { attributes: true, attributeFilter: ['hidden'] });
    setTimeout(() => shown.disconnect(), 20000);
  }
})();
