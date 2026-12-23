// 사이트관리 › 공동의회 수정(2026-12-23 소유자 지시): 교인 화면에는 수정 기능을 두지 않고, 사이트관리 안에서만 고친다.
// 화면은 /ekodichurch/assembly/2026/ 하나를 같은 사이트 프레임(?embed=my&edit=1)으로 연다.
// 버튼 표시는 교회 게시판 서버가 확인한 관리 권한을 따르며, 저장할 때 서버가 권한을 다시 확인한다.
(() => {
  'use strict';
  const KEY = 'sb-renzehysxirjilvdxacv-auth-token';
  const tab = document.getElementById('tab-assembly-edit');
  const slot = document.getElementById('panel-assembly-edit');
  if (!tab || !slot) return;
  let frame = null;
  async function token() {
    if (typeof window.ekodiChurchToken === 'function') { try { return String(await window.ekodiChurchToken() || ''); } catch { return ''; } }
    try { const raw = JSON.parse(localStorage.getItem(KEY) || 'null'); return String((raw?.currentSession || raw?.session || raw)?.access_token || ''); } catch { return ''; }
  }
  async function check() {
    const t = await token();
    let ok = false;
    if (t) {
      try {
        const r = await fetch('/ekodichurch/board/api/me', { headers: { authorization: 'Bearer ' + t }, cache: 'no-store', credentials: 'same-origin' });
        const me = r.ok ? await r.json() : null;
        ok = me?.authenticated === true && me.manage === true && ['owner', 'admin', 'moderator'].includes(me.role);
      } catch { ok = false; }
    }
    if (tab.hidden === ok) tab.hidden = !ok;
    if (!ok) { slot.hidden = true; frame?.remove(); frame = null; }
  }
  function mount() {
    if (frame || tab.hidden || slot.hidden) return;
    frame = document.createElement('iframe');
    frame.className = 'assembly-edit-frame';
    frame.title = '공동의회 자료 수정';
    frame.src = slot.dataset.assemblySrc;
    slot.replaceChildren(frame);
  }
  document.addEventListener('ekodi:church-admin-tab', event => { if (event.detail?.tab === 'tab-assembly-edit') mount(); });
  window.addEventListener('ekodi:auth-state', () => { void check(); });
  window.addEventListener('ekodi:auth-logout', () => { void check(); });
  // 로그인 세션 도우미(session.js)까지 준비된 뒤 확인한다.
  if (document.readyState === 'complete') void check(); else window.addEventListener('load', () => { void check(); }, { once: true });
})();
