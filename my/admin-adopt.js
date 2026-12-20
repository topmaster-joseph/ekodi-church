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

  // 2026-12-20 소유자 지시: 사이트관리의 관리자 메뉴는 모두 한 줄의 탭 버튼. 누르면 그 내용이 버튼 줄 바로 아래 열린다.
  // 교회 전용 화면(주보설정·방송설정·현장 출결·교회 등록 관리·교인명부·예배위원)도 공통 사이트관리 버튼 줄
  // (/shell/site-admin-hub.js)에 함께 넣어, 버튼 줄이 두 개로 갈리거나 내용이 한꺼번에 펼쳐지지 않게 한다.
  const nav = extras.querySelector('.church-admin-quick');
  const pair = (b, p) => [document.getElementById(b), document.getElementById(p)];
  // 2026-12-20 18:51 소유자 지시: 「교회 등록 관리」 버튼 삭제, 「교인명부·예배위원」 → 「예배위원」.
  const tabs = [pair('tab-prep', 'panel-prep'), pair('tab-broadcast', 'panel-studio'), pair('tab-presence', 'panel-presence'),
    pair('tab-roster', 'panel-roster')].filter(([b, p]) => b && p);
  let hubBar = null, hubFrame = null;
  function select(btn) {
    tabs.forEach(([b, p]) => {
      const on = b === btn;
      p.hidden = !on;
      b.setAttribute('aria-selected', String(on));
      b.setAttribute('aria-expanded', String(on));
      b.classList.toggle('active', on);
    });
    if (hubFrame) {
      hubFrame.hidden = Boolean(btn);
      if (btn && hubBar) for (const b of hubBar.querySelectorAll('[data-hub-item]')) b.setAttribute('aria-selected', 'false');
    }
    document.dispatchEvent(new CustomEvent('ekodi:church-admin-tab', { detail: { tab: btn ? btn.id : null } }));
  }
  // 현장 출결: 누르면 「현장 출결 관리」 화면(/ekodichurch/presence/)이 버튼 바로 아래에 열린다(2026-12-20 18:51).
  const presenceSlot = document.getElementById('presenceEmbed');
  let presenceFrame = null;
  function mountPresence() {
    if (!presenceSlot || presenceFrame) return;
    presenceFrame = document.createElement('iframe');
    presenceFrame.className = 'presence-frame';
    presenceFrame.title = '현장 출결 관리';
    presenceFrame.src = presenceSlot.dataset.presenceSrc;
    const fit = () => { try { const d = presenceFrame.contentDocument; const h = Math.max(d.documentElement.scrollHeight, d.body.scrollHeight); if (h > 0) presenceFrame.style.height = h + 'px'; } catch { /* 기본 높이 유지 */ } };
    presenceFrame.addEventListener('load', () => {
      let ok = false; try { ok = presenceFrame.contentWindow.location.pathname.startsWith('/ekodichurch/presence'); } catch { ok = false; }
      if (!ok) { presenceSlot.innerHTML = '<p class="presence-fallback"><a href="/ekodichurch/presence/" target="_blank" rel="noopener">현장 출결 관리 새 창으로 열기 →</a></p>'; presenceFrame = null; return; }
      fit(); try { const ro = new ResizeObserver(fit); ro.observe(presenceFrame.contentDocument.body); } catch { /* 기본 높이 유지 */ }
    });
    presenceSlot.replaceChildren(presenceFrame);
  }
  document.addEventListener('ekodi:church-admin-tab', e => { if (e.detail?.tab === 'tab-presence') mountPresence(); });
  function setPrep(open) { select(open ? prepBtn : null); }
  tabs.forEach(([b, p]) => b.addEventListener('click', () => select(p.hidden ? b : null)));
  // 권한이 확인된 화면만 버튼이 보인다(권한은 각 화면·API가 서버에서 다시 확인한다).
  const presenceLink = document.getElementById('presenceAdminLink');
  const membership = document.getElementById('adminMembership');
  const roster = document.getElementById('adminRoster');
  function syncButtons() {
    const show = (id, on) => { const b = document.getElementById(id); if (b && b.hidden === on) { b.hidden = !on; if (!on && b.getAttribute('aria-selected') === 'true') select(null); } };
    show('tab-presence', Boolean(presenceLink && !presenceLink.hidden));
    show('tab-roster', Boolean(roster && !roster.hidden));
  }
  const watchButtons = new MutationObserver(syncButtons);
  [presenceLink, roster].forEach(n => n && watchButtons.observe(n, { attributes: true, attributeFilter: ['hidden'] }));
  if (membership) watchButtons.observe(membership, { childList: true });
  syncButtons();
  // 공통 사이트관리 버튼 줄이 그려지면 교회 버튼을 그 줄 맨 앞에, 교회 화면을 그 줄 바로 아래에 둔다.
  function merge() {
    const host = document.querySelector('[data-ekodi-site-admin-hub]');
    const bar = host && host.querySelector('.ekodi-admin-hub__groups');
    if (!bar || bar.hidden || !nav) return false;
    hubBar = bar; hubFrame = host.querySelector('.ekodi-admin-hub__frame');
    // 2026-12-20 18:45 소유자 지시: 버튼 디자인 동일하게 — 교회 버튼도 공통 버튼과 같은 클래스를 쓴다.
    tabs.forEach(([b]) => b.classList.add('ekodi-admin-hub__group'));
    // 「교회 현황」 공통 버튼은 교회 사이트관리에서 뺀다(2026-12-20 18:51 소유자 지시).
    for (const b of bar.querySelectorAll('[data-hub-item]')) if (b.textContent.trim() === '교회 현황') b.hidden = true;
    if (!bar.contains(tabs[0][0])) bar.prepend(...tabs.map(([b]) => b));
    const after = bar.nextSibling;
    for (const [, p] of tabs) if (p.parentElement !== host) host.insertBefore(p, after);
    nav.hidden = true;
    if (!bar.dataset.churchMerged) {
      bar.dataset.churchMerged = '1';
      // 공통 메뉴 버튼을 누르면 교회 화면을 닫고 공통 화면을 다시 보인다.
      bar.addEventListener('click', e => { if (e.target.closest('[data-hub-item]')) { select(null); if (hubFrame) hubFrame.hidden = false; } }, true);
    }
    if (tabs.some(([b]) => b.getAttribute('aria-selected') === 'true') && hubFrame) hubFrame.hidden = true;
    return true;
  }
  window.addEventListener('ekodi:site-admin-hub', () => setTimeout(merge, 0));
  if (!merge()) { const mo = new MutationObserver(() => { if (merge()) mo.disconnect(); }); mo.observe(document.body, { childList: true, subtree: true }); setTimeout(() => mo.disconnect(), 30000); }
  const wantLive = new URLSearchParams(location.search).get('tab') === 'live';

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
  } else if (wantPrep || wantLive) { openSite(); }
  // 예전 주소(?tab=live): 사이트관리 탭을 열고 방송설정을 바로 펼친다.
  if (wantLive) {
    const live = document.getElementById('tab-broadcast');
    const once = () => { if (sitePanel()?.contains(extras)) { openSite(); select(live); return true; } return false; };
    if (!once()) { const w = new MutationObserver(() => { if (once()) w.disconnect(); }); w.observe(document.body, { childList: true, subtree: true }); setTimeout(() => w.disconnect(), 20000); }
  }
  // 예전 주소(?tab=prep): 관리자임이 확인되어 버튼이 보이면 바로 펼친다.
  if (wantPrep && prepBtn) {
    const shown = new MutationObserver(() => { if (!prepBtn.hidden) { shown.disconnect(); openSite(); setPrep(true); } });
    shown.observe(prepBtn, { attributes: true, attributeFilter: ['hidden'] });
    setTimeout(() => shown.disconnect(), 20000);
  }
})();
