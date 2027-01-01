// EKODI Church worship review gate.
// Every dated worship page is merged and deployed as soon as it is prepared,
// but it is shown to the public only after a worship manager confirms the
// final review (church_worship_materials.is_published = true). Managers see
// the page with a review bar and can publish it from here or from My Page.
// Note: this is a presentation gate on a static site; it never handles
// stream keys or private member data.
(() => {
  'use strict';
  const SUPABASE_URL = 'https://renzehysxirjilvdxacv.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const API = SUPABASE_URL + '/rest/v1/church_worship_materials';
  const PERMISSION = SUPABASE_URL + '/functions/v1/church-pastor-api?scope=worship-access';
  const ACCESS_RPC = SUPABASE_URL + '/rest/v1/rpc/current_site_access';
  const script = document.currentScript;
  const match = location.pathname.match(/\/worship\/(\d{4}-\d{2}-\d{2})\//);
  const date = (script && script.dataset.date) || (match && match[1]) || '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  const root = document.documentElement;
  const view = new URLSearchParams(location.search).get('view') || 'bulletin';
  const style = document.createElement('style');
  style.textContent = 'html.ekodi-review-pending body{visibility:hidden}'
    + '.ekodi-review-bar{position:sticky;top:0;z-index:50;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;padding:10px 14px;background:#7a4b00;color:#fff;font:600 14px/1.5 "Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif}'
    + '.ekodi-review-bar button,.ekodi-review-bar a{border:0;border-radius:9px;padding:8px 13px;font:inherit;font-weight:800;cursor:pointer;text-decoration:none}'
    + '.ekodi-review-bar button{background:#fff;color:#5a3700}.ekodi-review-bar a{background:#ffffff26;color:#fff}'
    + '.ekodi-review-bar[data-state=done]{background:#183c33}'
    + '.ekodi-review-hold{max-width:640px;margin:12vh auto;padding:28px;text-align:center;font-family:"Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif;color:#183c33}'
    + '.ekodi-review-hold h1{font-size:26px;margin:0 0 12px}.ekodi-review-hold p{line-height:1.7;color:#4c6158}'
    + '.ekodi-review-hold a{display:inline-block;margin:6px;padding:11px 16px;border-radius:10px;border:1px solid #c9d6cd;color:#183c33;text-decoration:none;font-weight:700}';
  document.head.appendChild(style);
  root.classList.add('ekodi-review-pending');

  const reveal = () => root.classList.remove('ekodi-review-pending');
  const headers = token => ({ apikey: PUBLISHABLE_KEY, authorization: 'Bearer ' + (token || PUBLISHABLE_KEY), accept: 'application/json' });
  const timeout = ms => (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);

  function token() {
    const now = Math.floor(Date.now() / 1000) + 15;
    try {
      const pastor = JSON.parse(sessionStorage.getItem('ekodi-church-pastor-session') || 'null');
      if (pastor && pastor.accessToken && Number(pastor.expiresAt) > now) return pastor.accessToken;
    } catch { /* blocked storage */ }
    try {
      const shared = sessionStorage.getItem('ekodi-auth-token');
      if (shared) return shared;
    } catch { /* blocked storage */ }
    try {
      {
        const stored = JSON.parse(localStorage.getItem('sb-renzehysxirjilvdxacv-auth-token') || 'null');
        const session = stored && (stored.currentSession || stored.session || stored);
        if (session && session.access_token && Number(session.expires_at || 0) > now) return session.access_token;
      }
    } catch { /* blocked storage */ }
    return '';
  }

  async function published() {
    const url = API + '?select=service_date&service_type=eq.sunday&service_date=eq.' + date + '&is_published=eq.true&limit=1';
    const response = await fetch(url, { headers: headers(), cache: 'no-store', signal: timeout(8000) });
    if (!response.ok) throw new Error('status_' + response.status);
    const rows = await response.json();
    return Array.isArray(rows) && rows.length > 0;
  }

  async function canReview(key) {
    if (!key) return false;
    try {
      const response = await fetch(PERMISSION, { headers: headers(key), cache: 'no-store', signal: timeout(8000) });
      const body = response.ok ? await response.json().catch(() => null) : null;
      if (body && body.permissions && body.permissions.worship === true) return true;
    } catch { /* fall through to site role */ }
    try {
      const response = await fetch(ACCESS_RPC, { method: 'POST', headers: { ...headers(key), 'content-type': 'application/json' }, body: JSON.stringify({ p_site_key: 'church' }), cache: 'no-store', signal: timeout(8000) });
      const access = response.ok ? await response.json().catch(() => null) : null;
      return !!access && access.status === 'active' && access.role === 'tenant_admin';
    } catch { return false; }
  }

  async function publish(key) {
    const stamp = new Date().toISOString();
    const filter = '?service_type=eq.sunday&service_date=eq.' + date;
    const patched = await fetch(API + filter, { method: 'PATCH', headers: { ...headers(key), 'content-type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ is_published: true, updated_at: stamp }), cache: 'no-store' });
    if (!patched.ok) throw new Error('공개 처리가 거부되었습니다 (' + patched.status + ').');
    const rows = await patched.json().catch(() => []);
    if (Array.isArray(rows) && rows.length) return;
    const packet = await fetch(new URL('materials.json', location.href.replace(/(sermon|prayer)\/.*$/, '')), { cache: 'no-store' }).then(r => r.json());
    const row = { service_type: 'sunday', service_date: date, service_name: '에코디 주일모임', service_time: packet.time || '11:00', scripture: packet.scripture || '', title: packet.title || '', preacher: packet.preacher || '', is_published: true, updated_at: stamp };
    const created = await fetch(API + '?on_conflict=service_type,service_date', { method: 'POST', headers: { ...headers(key), 'content-type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(row), cache: 'no-store' });
    if (!created.ok) throw new Error('공개 처리가 거부되었습니다 (' + created.status + ').');
  }

  function reviewBar(key) {
    if (view === 'stage' || view === 'vertical') return;
    const bar = document.createElement('div');
    bar.className = 'ekodi-review-bar';
    bar.setAttribute('role', 'status');
    const label = document.createElement('span');
    label.textContent = date + ' 예배자료 · 검토 모드 (당일 1시간 전 자동 공개)';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = '최종 검토 완료 · 공개하기';
    const back = document.createElement('a');
    back.href = '/ekodichurch/mypage/';
    back.textContent = '마이페이지';
    button.addEventListener('click', async () => {
      if (!window.confirm(date + ' 예배자료(주보·PPT·말씀나눔)를 최종 검토했고 일반에 공개합니다.')) return;
      button.disabled = true;
      label.textContent = '공개 처리 중…';
      try {
        await publish(key);
        bar.dataset.state = 'done';
        label.textContent = date + ' 예배자료가 공개되었습니다.';
        button.remove();
      } catch (error) {
        button.disabled = false;
        label.textContent = error.message || '공개 처리에 실패했습니다.';
      }
    });
    bar.append(label, button, back);
    document.body.prepend(bar);
    openEditor(key);
  }

  // Reviewers can fix the bulletin right on this page before publishing:
  // song titles, text blocks and extra images (bulletin-editor.js).
  function openEditor(key) {
    if (view !== 'bulletin' || !document.querySelector('[data-bulletin-date]')) return;
    window.EkodiReview = { date, key };
    // Group-photo recommendations first, then the editor that shows them.
    const photos = document.createElement('script');
    photos.src = '/ekodichurch/worship/photo-suggest.js?v=2026122502';
    const editor = document.createElement('script');
    editor.src = '/ekodichurch/worship/bulletin-editor.js?v=2027010101';
    photos.onload = photos.onerror = () => document.body.appendChild(editor);
    document.body.appendChild(photos);
  }

  async function latestPublished() {
    const response = await fetch('/ekodichurch/worship/weekly.json', { cache: 'no-store', signal: timeout(8000) });
    if (!response.ok) return null;
    const list = ((await response.json()).services || []).filter(v => v.date < date).sort((a, b) => b.date.localeCompare(a.date));
    for (const item of list) {
      const url = API + '?select=service_date&service_type=eq.sunday&service_date=eq.' + item.date + '&is_published=eq.true&limit=1';
      const rows = await fetch(url, { headers: headers(), cache: 'no-store', signal: timeout(8000) }).then(r => r.ok ? r.json() : []);
      if (Array.isArray(rows) && rows.length) return item;
    }
    return null;
  }

  function hold() {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex,nofollow';
    document.head.appendChild(meta);
    const main = document.createElement('main');
    main.className = 'ekodi-review-hold';
    main.innerHTML = '<h1>예배자료를 준비하고 있습니다</h1>'
      + '<p>' + date + ' 주일모임 주보·PPT·말씀나눔은 최종 검토 후 이 주소에서 공개됩니다.</p>'
      + '<p><a href="/ekodichurch/">에코디교회 홈</a><a href="/ekodichurch/mypage/">운영자 로그인 후 검토</a></p>';
    document.body.replaceChildren(main);
  }

  async function run() {
    let isPublic;
    try { isPublic = await published(); } catch { reveal(); return; }  // fail open: never hide Sunday materials on an outage
    if (isPublic) { reveal(); return; }
    const key = token();
    if (await canReview(key)) { reviewBar(key); reveal(); return; }
    try {
      const latest = await latestPublished();
      if (latest && latest.page) {
        const rest = location.pathname.split('/worship/' + date + '/')[1] || '';
        location.replace(latest.page + rest + location.search + location.hash);
        return;
      }
    } catch { /* fall back to the notice */ }
    hold();
    reveal();
  }

  const start = () => { run().catch(reveal); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

// 발표 화면 조작판(2026-12-26 소유자 지시): 첫 줄 [← 이전] [n / N] [다음 →] — 가운데 숫자 때문에 「다음」이 아래로 밀리지 않게,
// 둘째 줄 [암전 B] [전체화면 F]. 슬라이드 아래쪽의 공통본문 표기(「EKODI CHURCH · 성경 본문」)는 슬라이드에서 빼고 주보에만 둔다.
(() => {
  'use strict';
  function place() {
    const bar = document.getElementById('stage-controls');
    const next = document.getElementById('next');
    if (bar && next && !bar.querySelector('.sc-break')) {
      const br = document.createElement('span');
      br.className = 'sc-break'; br.setAttribute('aria-hidden', 'true');
      next.after(br);
      const blackout = document.getElementById('blackout'), full = document.getElementById('fullscreen');
      if (blackout && full) { br.after(blackout); blackout.after(full); }
    }
    if (!document.getElementById('stage-controls-style')) {
      const css = document.createElement('style');
      css.id = 'stage-controls-style';
      // 2026-12-26: 이전·다음을 넓게(가운데 숫자가 길어도 「다음」이 아래로 내려가지 않게) — 3칸 격자, 둘째 줄 [암전][전체화면].
      css.textContent = '#stage-controls{display:grid!important;grid-template-columns:minmax(104px,1fr) auto minmax(104px,1fr);gap:8px!important;width:min(94vw,440px);white-space:nowrap;align-items:center}'
        + '#stage-controls .sc-break{display:none}#stage-controls>button{width:100%;min-height:48px}'
        + '#stage-controls #previous{grid-column:1}#stage-controls #progress{grid-column:2;text-align:center;padding:0 4px}#stage-controls #next{grid-column:3}'
        + '#stage-controls #blackout{grid-column:1}#stage-controls #fullscreen{grid-column:2/4}';
      document.head.appendChild(css);
    }
    const foot = document.querySelector('.slide-footer > span:first-child');
    const strip = () => { if (foot && /\s·\s/.test(foot.textContent)) foot.textContent = foot.textContent.split(/\s·\s/)[0]; };
    strip();
    if (foot) new MutationObserver(strip).observe(foot, { childList: true, characterData: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', place, { once: true });
  else place();
})();

// 「매일묵상」 탭(2026-12-25 소유자 지시): 예배자료 화면 메뉴(주보 · 말씀나눔 · …)에 매일묵상 일정을 별도 탭으로.
// 일정은 말씀나눔 원고(Google 원본 동기화 포함)의 「매일묵상 …」 단락을 그대로 쓰고, 그 단락만 보여 준다.
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const inSermon = /\/worship\/\d{4}-\d{2}-\d{2}\/sermon\/$/.test(location.pathname);
  const isDevotion = h => /^매일\s*묵상/.test((h.textContent || '').trim());
  function addTab() {
    const nav = document.querySelector('.mode-nav-main');
    if (!nav || nav.querySelector('[data-devotion-tab]')) return;
    const a = document.createElement('a');
    a.href = './sermon/?part=devotion'; a.dataset.devotionTab = '1'; a.textContent = '매일묵상';
    const sermon = nav.querySelector('a[href="./sermon/"]');
    if (sermon) sermon.after(a); else nav.append(a);
  }
  function sermonTabs() {
    const main = document.querySelector('main.doc');
    const docNav = document.querySelector('.doc-nav');
    if (!main) return;
    if (docNav && !docNav.querySelector('[data-part-tab]')) {
      const make = (label, part) => { const a = document.createElement('a'); a.href = part ? '?part=' + part : './'; a.dataset.partTab = part || 'sermon'; a.textContent = label; if ((params.get('part') || '') === part) a.setAttribute('aria-current', 'page'); return a; };
      docNav.firstElementChild ? docNav.firstElementChild.after(make('말씀나눔', ''), make('매일묵상', 'devotion')) : docNav.append(make('말씀나눔', ''), make('매일묵상', 'devotion'));
    }
    if (params.get('part') !== 'devotion') return;
    const apply = () => {
      const kids = [...main.children];
      const start = kids.findIndex(n => n.tagName === 'H2' && isDevotion(n));
      if (start < 0) return false;
      let inside = false;
      kids.forEach((n, i) => {
        if (n.tagName === 'H2') inside = i === start;
        n.hidden = !(inside || n.tagName === 'H1');
      });
      return true;
    };
    if (!apply()) { [...main.children].forEach(n => { n.hidden = n.tagName !== 'H1'; }); const note = document.createElement('p'); note.dataset.devotionEmpty = '1'; note.textContent = '이번 주 매일묵상 일정이 아직 원고에 없습니다.'; main.append(note); }
    // 원고 동기화(sermon-data.js)가 본문을 다시 그리면 한 번 더 맞춘다.
    new MutationObserver(() => { if (apply()) main.querySelector('[data-devotion-empty]')?.remove(); }).observe(main, { childList: true });
  }
  const run = () => (inSermon ? sermonTabs() : addTab());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
})();

// 진행자 화면(?view=operator)을 3단(예배순서 · 지금/다음 화면 · 원고/방송실)으로(2026-12-25). 모든 주간 화면 공통.
(() => {
  if (new URLSearchParams(location.search).get('view') !== 'operator' || !/\/worship\/\d{4}-\d{2}-\d{2}\/$/.test(location.pathname)) return;
  const s = document.createElement('script');
  s.src = '/ekodichurch/worship/presenter.js?v=2026122805';
  s.defer = true;
  document.head.appendChild(s);
  // 「라이브방송 열기」: 슬라이드 아래 방송 설정.
  const dock = document.createElement('script');
  dock.src = '/ekodichurch/worship/broadcast-dock.js?v=2026122801';
  dock.defer = true;
  document.head.appendChild(dock);
})();

// 발표 화면 위 카메라 영상(2026-12-27 소유자 지시): 진행화면에서 켜면 스크린·9:16 창에도 같은 자리에 나온다.
(() => {
  if (!/^(operator|stage|vertical)$/.test(new URLSearchParams(location.search).get('view') || '') || !/\/worship\/\d{4}-\d{2}-\d{2}\/$/.test(location.pathname)) return;
  const s = document.createElement('script');
  s.src = '/ekodichurch/worship/camera-overlay.js?v=2026122802';
  s.defer = true;
  document.head.appendChild(s);
})();

// 「예배 준비」 접기 메뉴 없애기(2026-12-26 소유자 지시): 진행자 · 현장·방송 16:9 · 인스타 9:16 을 같은 줄 탭으로 바로 보인다.
(() => {
  'use strict';
  function flatten() {
    const main = document.querySelector('.mode-nav-main');
    const prep = document.querySelector('details.mode-nav-prep');
    if (!main || !prep) return;
    prep.querySelectorAll('.mode-nav-prep-links a').forEach(a => main.append(a));
    prep.remove();
    const view = new URLSearchParams(location.search).get('view') || 'bulletin';
    main.querySelectorAll('[data-mode-link]').forEach(a => a.toggleAttribute('aria-current', a.dataset.modeLink === view));
    if (!document.getElementById('mode-nav-flat-style')) {
      const css = document.createElement('style'); css.id = 'mode-nav-flat-style';
      css.textContent = '.mode-nav-main{display:flex;flex-wrap:wrap;gap:6px}.mode-nav-main .nav-edit{border:1px solid #c9a227;background:#fff7d6;color:#5a4300;border-radius:999px;padding:6px 14px;font:inherit;font-weight:800;cursor:pointer}';
      document.head.appendChild(css);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', flatten, { once: true });
  else flatten();
})();

// 주보·말씀나눔 화면에는 교회 사이트 머리글·바닥글(2026-12-26, A안). 발표·진행자·스크린 화면에는 붙이지 않는다.
(() => {
  const view = new URLSearchParams(location.search).get('view') || 'bulletin';
  const p = location.pathname;
  const weekly = /\/worship\/\d{4}-\d{2}-\d{2}\/$/.test(p), sermon = /\/worship\/\d{4}-\d{2}-\d{2}\/sermon\/$/.test(p);
  if (!((weekly && view === 'bulletin') || sermon) || new URLSearchParams(location.search).get('screen')) return;
  if (window.top !== window) return; // 마이페이지 안 보기 창에서는 마이페이지 머리글이 이미 있다.
  const s = document.createElement('script');
  s.src = '/ekodichurch/worship/site-frame.js?v=2027010101';
  s.defer = true;
  document.head.appendChild(s);
})();
