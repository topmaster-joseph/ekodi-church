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
  const tabs = [pair('tab-prep', 'panel-prep'), pair('tab-broadcast', 'panel-studio'), pair('tab-chapel', 'panel-chapel'), pair('tab-presence', 'panel-presence'),
    pair('tab-roster', 'panel-roster'), pair('tab-assembly-edit', 'panel-assembly-edit')].filter(([b, p]) => b && p);
  let hubBar = null, hubFrame = null, praiseOnly = false;
  let catBar = null, catFrame = null, currentCat = '';
  // 2026-12-28 소유자 신고: 진행화면도 다른 교회 화면과 서로 닫아 준다(방송설정과 동시에 열리거나 두 버튼이 함께 선택되지 않게).
  let presenterOn = false;
  function setPresenter(on) {
    presenterOn = on;
    hubBar?.querySelector('[data-church-presenter]')?.setAttribute('aria-selected', String(on));
    const box = document.getElementById('church-presenter-inline');
    if (box && !on) box.hidden = true;
  }
  function select(btn) {
    if (btn) setPresenter(false);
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
  // 「예배자료」 안의 「주보 편집」·「방송 열기」는 같은 줄의 탭을 바로 연다.
  document.getElementById('panel-chapel')?.addEventListener('click', e => {
    const target = document.getElementById(e.target.closest('[data-hub-open]')?.dataset.hubOpen || '');
    if (target && !target.hidden) { target.click(); target.scrollIntoView({ block: 'center', inline: 'center' }); }
  });
  // 권한이 확인된 화면만 버튼이 보인다(권한은 각 화면·API가 서버에서 다시 확인한다).
  const presenceLink = document.getElementById('presenceAdminLink');
  const membership = document.getElementById('adminMembership');
  const roster = document.getElementById('adminRoster');
  function syncButtons() {
    const show = (id, on) => { const b = document.getElementById(id); if (b && b.hidden === on) { b.hidden = !on; if (!on && b.getAttribute('aria-selected') === 'true') select(null); } };
    show('tab-presence', Boolean(presenceLink && !presenceLink.hidden));
    show('tab-roster', Boolean(roster && !roster.hidden));
    // 권한 확인으로 버튼이 늦게 보이면 묶음 탭을 다시 맞춘다.
    if (catBar && hubBar) { const host = hubBar.closest('[data-ekodi-site-admin-hub]'); if (host) categorize(host, hubBar); }
  }
  const watchButtons = new MutationObserver(syncButtons);
  [presenceLink, roster, document.getElementById('tab-assembly-edit')].forEach(n => n && watchButtons.observe(n, { attributes: true, attributeFilter: ['hidden'] }));
  if (membership) watchButtons.observe(membership, { childList: true });
  syncButtons();
  function syncSelected() {
    if (!hubBar || !hubFrame) return;
    for (const [b, p] of tabs) b.setAttribute('aria-selected', String(!p.hidden));
    for (const b of hubBar.querySelectorAll('[data-hub-item]')) b.setAttribute('aria-selected', String(!hubFrame.hidden && b.dataset.hubItem === hubFrame.dataset.hubItem));
    hubBar.querySelector('[data-church-presenter]')?.setAttribute('aria-selected', String(presenterOn));
  }
  // 공통 사이트관리 버튼 줄이 그려지면 교회 버튼을 그 줄 맨 앞에, 교회 화면을 그 줄 바로 아래에 둔다.
  function merge() {
    const host = document.querySelector('[data-ekodi-site-admin-hub]');
    const bar = host && host.querySelector('.ekodi-admin-hub__groups');
    if (!bar || bar.hidden || !nav) return false;
    hubBar = bar; hubFrame = host.querySelector('.ekodi-admin-hub__frame');
    // 2026-12-20 18:45 소유자 지시: 버튼 디자인 동일하게 — 교회 버튼도 공통 버튼과 같은 클래스를 쓴다.
    tabs.forEach(([b]) => b.classList.add('ekodi-admin-hub__group'));
    // 공통 사이트관리가 「분류 → 세부 탭」 두 단으로 바뀐 뒤(2026-12-23)에도 교회 묶음 탭이 세부 메뉴를 직접 연다(2026-12-24):
    // 세부 메뉴마다 버튼을 하나씩 두고, 공통 분류 버튼·세부 줄은 숨긴다(같은 메뉴가 두 줄로 겹치지 않게).
    const items = host.__ekodiHubItems;
    // 찬양 담당자처럼 「찬양설정」만 허용된 계정에는 방송설정 버튼도 두지 않고, 그 화면을 바로 연다(2026-12-27 소유자 지시).
    praiseOnly = Array.isArray(items) && items.length > 0 && items.every(i => i.key === 'praise');
    const broadcast = document.getElementById('tab-broadcast');
    if (broadcast && praiseOnly) broadcast.hidden = true;
    if (Array.isArray(items) && items.length && !bar.dataset.churchItems) {
      bar.dataset.churchItems = '1';
      host.dataset.churchFlat = '1';
      for (const b of bar.querySelectorAll('[data-hub-group]')) b.hidden = true;
      for (const i of items) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'ekodi-admin-hub__group'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false');
        b.dataset.hubItem = i.id; b.textContent = i.label;
        b.addEventListener('click', () => host.__ekodiHubOpenKey(i.key));
        bar.append(b);
      }
      // 공통 모듈은 화면이 열릴 때마다 분류 기준으로 선택 표시를 다시 매기므로, 실제로 열린 화면에 맞춰 바로잡는다.
      new MutationObserver(syncSelected).observe(hubFrame, { attributes: true, attributeFilter: ['data-hub-item', 'hidden'] });
    }
    // 「교회 현황」 공통 버튼은 교회 사이트관리에서 뺀다(2026-12-20 18:51 소유자 지시).
    for (const b of bar.querySelectorAll('[data-hub-item]')) if (b.textContent.trim() === '교회 현황') b.hidden = true;
    if (!bar.contains(tabs[0][0])) bar.prepend(...tabs.map(([b]) => b));
    // 2026-12-27 소유자 지시: 「예배」 세부 메뉴에 이번 주일모임 진행화면(진행자 3단 화면) 바로가기.
    if (!praiseOnly && !bar.querySelector('[data-church-presenter]')) {
      const go = document.createElement('button');
      go.type = 'button'; go.className = 'ekodi-admin-hub__group'; go.dataset.churchPresenter = '1'; go.textContent = '진행화면';
      // 2026-12-27 소유자 지시: 새 창 대신 마이페이지 디자인을 유지한 채 메뉴 아래에 3단 진행화면(원고 · PPT · 방송화면)을 연다.
      // 다가오는 주일 자료가 아직 없으면 가장 최근 주일 화면을 연다(2026-12-28 소유자 지시).
      const findSunday = async () => {
        const d = new Date(Date.now() + 9 * 3600e3); d.setUTCDate(d.getUTCDate() + ((7 - d.getUTCDay()) % 7)); // 이번 주일(오늘이 주일이면 오늘)
        const first = d.toISOString().slice(0, 10);
        for (let i = 0; i < 8; i += 1) {
          const day = d.toISOString().slice(0, 10);
          try { if ((await fetch('/ekodichurch/worship/' + day + '/', { method: 'HEAD', cache: 'no-store', credentials: 'omit' })).ok) return { day, next: day === first }; } catch { return { day: first, next: true }; }
          d.setUTCDate(d.getUTCDate() - 7);
        }
        return { day: first, next: true };
      };
      let turn = 0;
      go.addEventListener('click', async () => {
        const mine = ++turn;
        select(null); // 열려 있던 방송설정·주보설정 등을 먼저 접는다.
        if (hubFrame) hubFrame.hidden = true;
        setPresenter(true); syncSelected();
        const opened = document.querySelector('#church-presenter-inline iframe');
        let busy = false; // 방송 설정이 열려 있으면 화면을 바꾸지 않는다(방송이 끊기지 않게).
        try { busy = Boolean(opened && opened.contentDocument.querySelector('.pz-studio iframe')); } catch { /* 아직 읽는 중 */ }
        const found = busy ? null : await findSunday();
        if (mine !== turn) return; // 그 사이 다른 메뉴를 눌렀다
        let box = document.getElementById('church-presenter-inline');
        if (!box) {
          box = document.createElement('section');
          box.id = 'church-presenter-inline'; box.className = 'church-presenter-inline';
          box.innerHTML = '<div class="cpi-bar"><strong></strong><a target="_blank" rel="noopener">새 창으로 열기</a></div><iframe title="주일모임 진행화면" allow="camera; microphone; display-capture; autoplay; fullscreen"></iframe>';
          (hubFrame || bar).after(box);
          const st = document.createElement('style');
          st.textContent = '.church-presenter-inline{margin:14px 0;border:1px solid #d9e1d9;border-radius:14px;background:#fff;overflow:hidden}'
            + '.cpi-bar{display:flex;justify-content:space-between;align-items:center;padding:8px 14px;border-bottom:1px solid #d9e1d9;font-size:14px}.cpi-bar a{color:#1d4836;font-weight:700}'
            + '.church-presenter-inline iframe{display:block;width:100%;height:calc(100dvh - 120px);min-height:620px;border:0}';
          document.head.append(st);
        }
        if (hubFrame) hubFrame.hidden = true;
        box.hidden = false;
        if (found) {
          const src = '/ekodichurch/worship/' + found.day + '/?view=operator&embed=mypage';
          box.querySelector('strong').textContent = found.day.slice(5).replace('-', '/') + ' 주일모임 진행화면' + (found.next ? '' : ' (다음 주일 자료 준비 전)');
          box.querySelector('a').href = src.replace('&embed=mypage', '');
          const f = box.querySelector('iframe'); if (f.getAttribute('src') !== src) f.src = src;
        }
        syncSelected();
        box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      // 다른 메뉴를 누르면 진행화면을 접는다.
      bar.addEventListener('click', e => { const t = e.target.closest('.ekodi-admin-hub__group'); if (t && t !== go) { turn += 1; setPresenter(false); } });
      bar.append(go);
    }
    categorize(host, bar);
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
  // 2026-12-20 22:24 소유자 지시: 사이트관리 메뉴를 비슷한 것끼리 묶어 「묶음 탭」(1줄) → 「세부 탭」(2줄)로 보인다.
  // 교인명부(구글시트 원장)와 교적·가정(교적 상세)은 같은 「교인」 묶음에 두고 이름으로 구분한다.
  // 2026-12-24 18:21 소유자 지시: 「기타」에 몰려 있던 메뉴를 성격별로 다시 분류(지급·수령→재정, 메일→소통, 문서·업무→행정, 사이트 설정→설정).
  // 「기타」는 이 표에 아직 없는 새 메뉴가 생겼을 때만 나타난다.
  const CATS = [
    ['예배', ['예배자료', '주보설정', '찬양설정', '방송설정', '채널 관리', '검색·홍보', '예배위원', '진행화면']],
    ['출결', ['현장 출결', '개인별 출결']],
    ['교인', ['교인명부', '교세통계', '교적 · 가정', '돌봄 · 후속']],
    ['사역', ['일정', '사역 · 팀', '사역보고', '공동의회 수정']],
    ['재정', ['헌금관리', '수입지출 원장', '회계관리', '통장 · 이체', '지급 · 수령 확인', '기부금영수증']],
    ['소통', ['소식', '소식지 관리', '메일', '마케팅 AI']],
    ['행정', ['업무', '전자문서 · 서명', '문서보관', '회의록', '연혁관리']],
    ['설정', ['사용자 · 권한', '서비스설정', '헤더 · 푸터', '사이트 디자인', '다국어']]
  ];
  // 2026-12-24 소유자 지시: 채널 설정은 「채널관리」 한 곳으로 모으고 방송설정 옆에 둔다.
  // 2026-12-27 소유자 지시: 송출은 방송설정에만, 「검색·홍보」는 채널관리와 나란한 별도 메뉴로 둔다.
  const RENAME = { '채널 관리': '채널관리', '교적 · 가정': '교적 상세' };
  const norm = t => String(t || '').replace(/\s+/g, ' ').trim();
  function catOf(b) {
    const label = b.dataset.churchLabel || norm(b.textContent);
    const hit = CATS.find(([, names]) => names.includes(label));
    return hit ? hit[0] : '기타';
  }
  function showCat(name, openFirst) {
    currentCat = name;
    if (!catBar || !hubBar) return;
    for (const c of catBar.children) c.setAttribute('aria-selected', String(c.dataset.cat === name));
    const visible = [];
    for (const b of hubBar.querySelectorAll('button')) {
      const on = !b.hidden && b.dataset.churchCat === name;
      b.classList.toggle('church-cat-off', !on);
      if (on) visible.push(b);
    }
    if (openFirst && visible.length && !visible.some(b => b.getAttribute('aria-selected') === 'true')) visible[0].click();
  }
  function categorize(host, bar) {
    for (const b of bar.querySelectorAll('button')) {
      const label = norm(b.textContent);
      if (!b.dataset.churchLabel) {
        b.dataset.churchLabel = label;
        if (RENAME[label]) b.textContent = RENAME[label];
      }
      b.dataset.churchCat = catOf(b);
    }
    // 묶음 안 순서도 위 표의 순서대로(교인명부가 교적 상세보다 앞).
    const order = b => { const label = b.dataset.churchLabel; const ci = CATS.findIndex(([n]) => n === b.dataset.churchCat); const ni = ci < 0 ? 99 : CATS[ci][1].indexOf(label); return (ci < 0 ? 99 : ci) * 100 + (ni < 0 ? 99 : ni); };
    const sorted = [...bar.querySelectorAll(':scope > button')].sort((a, b) => order(a) - order(b));
    if (sorted.some((b, i) => bar.children[i] !== b)) bar.append(...sorted);
    const used = CATS.map(([n]) => n).concat('기타').filter(n => [...bar.querySelectorAll('button')].some(b => !b.hidden && b.dataset.churchCat === n));
    if (!catBar) {
      catBar = document.createElement('div');
      catBar.className = 'church-admin-cats';
      catBar.setAttribute('role', 'tablist');
      catBar.setAttribute('aria-label', '사이트관리 묶음');
    }
    // 공통 사이트관리가 다시 그려져도(로그인 상태 변화 등) 묶음 탭을 새 버튼 줄 바로 위에 둔다.
    if (catBar.nextElementSibling !== bar) bar.before(catBar);
    if (catFrame !== hubFrame) {
      catFrame = hubFrame;
      // 처음에는 「교회 현황」처럼 숨긴 화면이 열려 있지 않게, 고른 화면이 있을 때만 아래 화면을 보인다.
      const wanted = praiseOnly ? 'praise' : new URLSearchParams(location.search).get('admin');
      const pre = wanted && [...bar.querySelectorAll('[data-hub-item]')].find(b => !b.hidden && b.dataset.hubItem.endsWith(':' + wanted));
      if (!pre && hubFrame && !tabs.some(([b]) => b.getAttribute('aria-selected') === 'true')) {
        hubFrame.hidden = true;
        for (const b of bar.querySelectorAll('[data-hub-item]')) b.setAttribute('aria-selected', 'false');
      }
      currentCat = pre ? pre.dataset.churchCat : (used[0] || '');
    }
    // 창이 초점을 얻을 때마다 권한을 다시 확인하며 이 함수가 불린다. 묶음이 그대로면 버튼을 새로 만들지 않는다
    // (누르는 도중 버튼이 바뀌어 첫 터치가 사라지던 문제, 2026-12-27).
    const sameCats = catBar.children.length === used.length && used.every((n, i) => catBar.children[i].dataset.cat === n);
    if (!sameCats) catBar.replaceChildren(...used.map(n => {
      const c = document.createElement('button');
      c.type = 'button'; c.setAttribute('role', 'tab'); c.dataset.cat = n; c.textContent = n;
      c.addEventListener('click', () => showCat(n, true));
      return c;
    }));
    if (!used.includes(currentCat)) currentCat = used[0] || '';
    showCat(currentCat, false);
    // 주소(?admin=praise 등)로 바로 열린 화면도 그 탭이 선택된 것으로 보인다(2026-12-27 소유자 지시).
    syncSelected();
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
    // 권한 확인이 끝나 「사이트관리」가 보인 뒤에 연다. 먼저 펼치면 방송실이 숨은 채 카메라만 켜지고 화면은 공지사항에 머문다(2026-12-24 신고).
    const once = () => {
      const site = document.getElementById('ekodi-mypage-tab-site');
      if (!site || site.hidden || !sitePanel()?.contains(extras)) return false;
      openSite(); select(live); return true;
    };
    if (!once()) { const w = new MutationObserver(() => { if (once()) w.disconnect(); }); w.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); setTimeout(() => w.disconnect(), 20000); }
  }
  // 예전 주소(?tab=prep): 관리자임이 확인되어 버튼이 보이면 바로 펼친다.
  if (wantPrep && prepBtn) {
    const shown = new MutationObserver(() => { if (!prepBtn.hidden) { shown.disconnect(); openSite(); setPrep(true); } });
    shown.observe(prepBtn, { attributes: true, attributeFilter: ['hidden'] });
    setTimeout(() => shown.disconnect(), 20000);
  }
})();
