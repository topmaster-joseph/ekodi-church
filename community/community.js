// 에코디교회 교인 게시판. 권한은 교회 게시판 서버가 판정한다.
//   방문자: 제목만 + 로그인 안내 · 홈페이지 회원: 읽기 · 교회 등록회원: 글·댓글 쓰기, 본인 글 수정·삭제
// 공지·일정·공동의회는 공식 화면에서 다루므로 이 게시판에는 일반 글만 보인다.
(() => {
  'use strict';
  const BOARD = '/ekodichurch/board/api';
  const KEY = 'sb-renzehysxirjilvdxacv-auth-token';
  const OFFICIAL = new Set(['notice', 'schedule', 'assembly']);
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = String(text); return n; };
  const original = node => { node.setAttribute('data-ekodi-user-content', ''); node.setAttribute('translate', 'no'); return node; };
  let tier = 'visitor', editing = null;

  function token() {
    try { const raw = JSON.parse(localStorage.getItem(KEY) || 'null'); return String((raw?.currentSession || raw?.session || raw)?.access_token || ''); } catch { return ''; }
  }
  function loginUrl() {
    const url = new URL('/auth/', 'https://ekodi.kr');
    url.searchParams.set('site', 'church');
    url.searchParams.set('return_to', location.origin + location.pathname);
    return url.href;
  }
  async function call(path, method = 'GET', body) {
    const t = token();
    const r = await fetch(BOARD + path, {method, cache: 'no-store', credentials: 'same-origin', headers: {...(t ? {authorization: 'Bearer ' + t} : {}), ...(body ? {'content-type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined});
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(data.error || String(r.status)); e.status = r.status; throw e; }
    return data;
  }
  const status = text => { $('communityStatus').textContent = text; };
  const canWrite = () => tier === 'member' || tier === 'minister';
  const day = v => String(v || '').slice(0, 10).replace(/-/g, '.');
  const errorText = err => err.status === 401 ? '로그인이 필요합니다.' : err.status === 403 ? '교회 등록회원만 쓸 수 있습니다.' : '처리하지 못했습니다. 다시 시도해 주세요.';

  function tierLine() {
    const box = $('communityTier');
    box.replaceChildren();
    if (tier === 'visitor') {
      box.append('글 제목만 보입니다. 내용은 로그인한 뒤 볼 수 있습니다. ');
      const a = el('a', '', '에코디 통합인증 로그인'); a.href = loginUrl(); box.append(a);
    } else if (tier === 'user') {
      box.append('홈페이지 회원 · 읽기만 할 수 있습니다. 글쓰기는 교회 등록회원이 되면 열립니다. ');
      const a = el('a', '', '교회 등록 신청'); a.href = '/ekodichurch/my/'; box.append(a);
    } else {
      box.textContent = (tier === 'minister' ? '사역자' : '교회 등록회원') + ' · 글과 댓글을 쓸 수 있습니다.';
    }
  }

  function writeForm() {
    const host = $('communityWrite');
    host.replaceChildren();
    if (!canWrite()) return;
    const form = el('form', 'community-form');
    form.innerHTML = '<label>제목<input name="title" maxlength="200" required></label><label>내용<textarea name="body" rows="5" maxlength="12000" required></textarea></label><div class="community-actions"><button type="submit" class="primary">글 올리기</button><button type="button" data-cancel hidden>수정 취소</button></div>';
    const submit = form.querySelector('[type=submit]'), cancel = form.querySelector('[data-cancel]');
    if (editing) { form.elements.title.value = editing.title; form.elements.body.value = editing.body; submit.textContent = '수정 저장'; cancel.hidden = false; }
    cancel.addEventListener('click', () => { editing = null; writeForm(); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const title = form.elements.title.value.trim(), body = form.elements.body.value.trim();
      if (!title || !body) return;
      submit.disabled = true;
      try {
        if (editing) await call('/posts/' + editing.id, 'PATCH', {title, body});
        else await call('/posts', 'POST', {title, body});
        status(editing ? '수정했습니다.' : '글을 올렸습니다.');
        editing = null; writeForm(); await list();
      } catch (err) { status(errorText(err)); } finally { submit.disabled = false; }
    });
    host.append(form);
  }

  async function openDetail(post, article, button) {
    const open = article.querySelector('.community-detail');
    if (open) { open.remove(); button.setAttribute('aria-expanded', 'false'); return; }
    button.setAttribute('aria-expanded', 'true');
    const box = el('div', 'community-detail');
    article.append(box);
    if (tier === 'visitor') {
      box.append('내용은 로그인한 뒤 볼 수 있습니다. ');
      const a = el('a', '', '에코디 통합인증 로그인'); a.href = loginUrl(); box.append(a);
      return;
    }
    box.textContent = '불러오는 중…';
    let full;
    try { full = await call('/posts/' + post.id); } catch (err) { box.textContent = errorText(err); return; }
    box.replaceChildren(original(el('p', 'community-text', full.body)));
    if (post.own) {
      const actions = el('div', 'community-actions');
      const edit = el('button', '', '수정'); edit.type = 'button';
      edit.addEventListener('click', () => { editing = {id: post.id, title: full.title, body: full.body}; writeForm(); $('communityWrite').scrollIntoView({behavior: 'smooth', block: 'start'}); });
      const del = el('button', '', '삭제'); del.type = 'button';
      del.addEventListener('click', async () => {
        if (!confirm('이 글을 삭제할까요?')) return;
        try { await call('/posts/' + post.id, 'DELETE'); status('삭제했습니다.'); await list(); } catch (err) { status(errorText(err)); }
      });
      actions.append(edit, del); box.append(actions);
    }
    const comments = el('ul', 'community-comments');
    for (const c of full.comments || []) {
      const li = el('li');
      li.append(original(el('span', '', c.body)), el('time', '', day(c.createdAt)));
      comments.append(li);
    }
    box.append(el('h3', '', '댓글 ' + (full.comments || []).length), comments);
    if (canWrite()) {
      const form = el('form', 'community-comment-form');
      form.innerHTML = '<label class="sr-only" for="c' + post.id + '">댓글</label><input id="c' + post.id + '" name="body" maxlength="5000" required placeholder="댓글을 남겨 주세요"><button type="submit">댓글</button>';
      form.addEventListener('submit', async e => {
        e.preventDefault();
        const body = form.elements.body.value.trim(); if (!body) return;
        try { await call('/posts/' + post.id + '/comments', 'POST', {body}); box.remove(); await openDetail(post, article, button); }
        catch (err) { status(errorText(err)); }
      });
      box.append(form);
    }
  }

  async function list() {
    const host = $('communityList');
    let data;
    try { data = await call('/posts'); } catch { host.replaceChildren(el('p', 'community-empty', '게시판을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.')); return; }
    const posts = (data.items || []).filter(p => !OFFICIAL.has(p.categoryId));
    host.replaceChildren();
    if (!posts.length) { host.append(el('p', 'community-empty', '아직 올라온 글이 없습니다.')); return; }
    for (const post of posts) {
      const article = el('article', 'community-post');
      const button = el('button', 'community-title');
      button.type = 'button';
      button.setAttribute('aria-expanded', 'false');
      button.append(original(el('strong', '', post.title)), el('time', '', day(post.createdAt)));
      if (post.own) button.append(el('span', 'community-own', '내 글'));
      button.addEventListener('click', () => openDetail(post, article, button));
      article.append(button);
      host.append(article);
    }
  }

  async function load() {
    try { const me = await call('/me'); tier = ['visitor', 'user', 'member', 'minister'].includes(me.tier) ? me.tier : (me.authenticated ? 'user' : 'visitor'); }
    catch { tier = token() ? 'user' : 'visitor'; }
    tierLine(); writeForm(); await list();
  }
  window.addEventListener('ekodi:auth-state', load);
  window.addEventListener('ekodi:auth-logout', load);
  load();
})();
