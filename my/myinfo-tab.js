// 「내정보」 탭(2026-12-25 소유자 지시): 로그인한 마이페이지의 첫 화면. 본인 계정(로그인 세션)과
// 교인정보 연결·활동이력(본인 출결 기록, church-member-attendance-api)을 한 화면에 보인다.
// 다른 사람 자료를 읽지 않으며, 서버가 로그인 토큰으로 본인 것만 돌려준다.
(() => {
  'use strict';
  const panel = document.getElementById('panel-myinfo');
  if (!panel) return;
  const KEY = 'sb-renzehysxirjilvdxacv-auth-token';
  const API = 'https://renzehysxirjilvdxacv.supabase.co/functions/v1/church-member-attendance-api';
  const STATE = { present: '출석', late: '지각', online: '온라인', absent: '결석', excused: '인정결석' };
  const account = document.getElementById('myinfoAccount');
  const activity = document.getElementById('myinfoActivity');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const day = v => { const d = v ? new Date(v) : null; return d && !isNaN(d) ? d.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' }) : ''; };
  const row = (label, value) => value ? '<div><dt>' + esc(label) + '</dt><dd>' + value + '</dd></div>' : '';
  function user() {
    try { const raw = JSON.parse(localStorage.getItem(KEY) || 'null'); const s = raw && (raw.currentSession || raw.session || raw); return s?.user || null; } catch { return null; }
  }
  let started = false;
  async function load() {
    if (started || panel.hidden) return;
    const u = user();
    if (!u) { account.innerHTML = row('계정', '로그인하면 내정보와 활동이력이 보입니다.'); activity.innerHTML = ''; return; }
    started = true;
    const meta = u.user_metadata || {};
    const name = String(meta.display_name || meta.full_name || meta.name || String(u.email || '').split('@')[0] || '').trim();
    const draw = member => {
      account.innerHTML = row('이름', esc(name)) + row('이메일', esc(u.email || '')) +
        row('교인정보', member === undefined ? '확인하고 있습니다.' : member ? esc(member) + ' (연결됨)' : '아직 연결되지 않았습니다. 교인명부의 이메일 확인이 필요합니다.') +
        row('가입일', esc(day(u.created_at))) + row('최근 로그인', esc(day(u.last_sign_in_at)));
    };
    draw(undefined);
    try {
      const token = typeof window.ekodiChurchToken === 'function' ? await window.ekodiChurchToken() : '';
      if (!token) throw new Error('login');
      const year = new Date().getFullYear();
      const get = y => fetch(API + '?year=' + y, { headers: { authorization: 'Bearer ' + token }, cache: 'no-store' }).then(r => (r.ok ? r.json() : null));
      const [now, before] = await Promise.all([get(year), get(year - 1)]);
      const data = now || before;
      draw(data?.linked ? (data.member?.name || '연결됨') : data ? '' : undefined);
      if (!data) throw new Error('load');
      if (!data.linked) { activity.innerHTML = '<p class="empty">교인정보가 연결되면 출결 활동이력이 보입니다.</p>'; return; }
      const items = [...(now?.attendance || []), ...(before?.attendance || [])]
        .filter(i => i && i.service_date).sort((a, b) => String(b.service_date).localeCompare(String(a.service_date))).slice(0, 10);
      activity.innerHTML = items.length
        ? '<ol class="myinfo-timeline">' + items.map(i => '<li><time>' + esc(i.service_date) + '</time><strong>' + esc(i.service_title || '예배·모임') + '</strong><span>' + esc(STATE[i.attendance_status || i.status] || i.attendance_status || i.status || '') + '</span></li>').join('') + '</ol>'
          + '<p class="myinfo-note">' + year + '년 출석 ' + Number(now?.attended_count || 0) + '회 · 기록이 없어도 결석은 아닙니다.</p>'
        : '<p class="empty">아직 저장된 활동 기록이 없습니다.</p>';
    } catch {
      started = false;
      activity.innerHTML = '<p class="empty">지금 활동이력을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p>';
    }
  }
  panel.querySelector('[data-open-member-tab]')?.addEventListener('click', e => document.getElementById('tab-' + e.currentTarget.dataset.openMemberTab)?.click());
  document.querySelectorAll('[data-member-tab]').forEach(t => t.addEventListener('click', () => setTimeout(load, 0)));
  window.addEventListener('storage', e => { if (e.key === KEY) { started = false; load(); } });
  setTimeout(load, 0);
})();
