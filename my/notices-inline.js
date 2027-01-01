// 마이페이지 첫 화면 「공지사항」 탭(2026-12-23 소유자 지시): 사용자 페이지의 교회 공지를 이 자리에서 바로 읽는다.
// 읽기 전용이다. 등록·수정은 「사이트관리」와 /ekodichurch/notices/ 에만 있다. 본문 공개 범위(로그인 여부)는 게시판 서버가 정한다.
(() => {
  'use strict';
  const root = document.getElementById('inlineNotices');
  if (!root) return;
  const API = '/ekodichurch/board/api/posts';
  const LIMIT = 5;
  let run = 0;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = String(text); return n; };
  // 「12월 20일 교회소식」처럼 제목에 발행일이 있으면 등록 시각보다 우선한다(church-public-updates.js와 같은 규칙).
  function publishedDay(post) {
    const at = new Date(post.createdAt || '');
    const created = Number.isNaN(at.getTime()) ? '' : new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(at);
    const issue = String(post.title || '').match(/^(?:(\d{4})년\s*)?(\d{1,2})월\s*(\d{1,2})일\s+교회소식(?:\s|$)/);
    if (!issue) return created;
    const day = [issue[1] || created.slice(0, 4), issue[2].padStart(2, '0'), issue[3].padStart(2, '0')].join('-');
    const check = new Date(day + 'T00:00:00Z');
    return !Number.isNaN(check.getTime()) && check.toISOString().slice(0, 10) === day ? day : created;
  }
  async function token() {
    try { return String(await window.ekodiChurchToken?.() || ''); } catch { return ''; }
  }
  function message(text, action) {
    const p = el('p', 'my-notice-empty', text);
    if (action) p.append(' ', action);
    root.replaceChildren(p);
  }
  function loginLink() {
    const a = el('a', '', '로그인하기');
    a.href = 'https://ekodi.kr/auth/?site=church&return_to=' + encodeURIComponent('https://ekodi.kr/ekodichurch/my/');
    return a;
  }
  function item(post, open) {
    const box = el('details', 'my-notice');
    box.open = open;
    const head = el('summary');
    // 작성자가 쓴 글은 원문 그대로 둔다.
    const title = el('strong', '', post.title); title.lang = 'ko'; title.translate = false;
    const time = el('time', '', post.day.replaceAll('-', '.')); time.dateTime = post.day;
    head.append(title, time);
    const body = el('div', 'my-notice-body');
    if (post.locked) body.append(el('p', '', '공지 내용은 로그인한 뒤 볼 수 있습니다.'), loginLink());
    else {
      const text = el('p', 'my-notice-text', String(post.body || '').trim() || '내용이 없습니다.'); text.lang = 'ko'; text.translate = false;
      body.append(text);
      // 사진과 공유(BOARD-POST-SHARE-001): 버튼은 이미 공유된 글이나 공유 권한이 있는 관리자에게만 나온다. 화면 모듈은 플랫폼 공용이다.
      for (const extra of [window.EKODIPostShare?.photos(post.photos), window.EKODIPostShare?.control(post, token, '/ekodichurch/board')]) {
        if (extra) { extra.translate = false; body.append(extra); }
      }
      // 마이페이지에서는 고치지 않는다. 관리자에게만 수정·삭제 버튼이 있는 공지 화면으로 가는 링크를 보인다.
      if (post.canShare) {
        const edit = el('a', 'my-notice-edit', '수정 · 삭제');
        edit.href = '/ekodichurch/notices/?post=' + encodeURIComponent(post.id);
        body.append(edit);
      }
    }
    box.append(head, body);
    return box;
  }
  async function load() {
    const mine = ++run;
    try {
      const bearer = await token();
      const response = await fetch(API, { cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.timeout(10000), headers: bearer ? { authorization: 'Bearer ' + bearer } : {} });
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      if (mine !== run) return;
      if (!Array.isArray(data?.items)) throw new Error('invalid_feed');
      const posts = data.items.filter(p => p?.categoryId === 'notice').map(p => ({ ...p, day: publishedDay(p) }))
        .sort((a, b) => b.day.localeCompare(a.day) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      if (!posts.length) return message('등록된 공지가 없습니다.');
      root.replaceChildren(...posts.slice(0, LIMIT).map((post, index) => item(post, index === 0)));
    } catch {
      if (mine !== run) return;
      const retry = el('button', 'my-notice-retry', '다시 불러오기');
      retry.type = 'button';
      retry.addEventListener('click', () => { message('공지를 불러오는 중입니다.'); void load(); });
      message('공지를 불러오지 못했습니다.', retry);
    }
  }
  window.addEventListener('ekodi:auth-state', () => void load());
  window.addEventListener('ekodi:auth-logout', () => void load());
  void load();
})();
