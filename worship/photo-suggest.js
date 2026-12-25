// Recommends the bulletin photo: group photos of 에코디교회·에코디선교회
// events shared in the month before a Sunday (events/index.json, built by
// scripts/build-photo-index.mjs). Used by the in-page bulletin editor
// (bulletin-editor.js) and the 예배준비실 bulletin form (mypage/app.js).
// A picked photo is re-encoded and uploaded like any other bulletin photo
// (church-bulletin storage), so the Google 주보 original receives it too.
(() => {
  'use strict';
  if (window.EkodiPhotoSuggest) return;
  const INDEX = '/ekodichurch/events/index.json';
  const DAYS = 31;
  // 교회 행사 사진 + 홈페이지(선교회 성탄 등)에 올라간 사진·영상 대표 화면(2026-12-25).
  const SAFE_SRC = /^\/(?:ekodichurch\/events\/[\w-]+|mission\/assets)\/[\w-]+\.(webp|jpe?g|png)$/;
  const day = s => Date.parse(s + 'T00:00:00Z');
  let cache = null;

  async function all() {
    if (!cache) cache = fetch(INDEX, { cache: 'no-store' }).then(r => (r.ok ? r.json() : { photos: [] })).catch(() => ({ photos: [] }));
    const data = await cache;
    return (Array.isArray(data && data.photos) ? data.photos : []).filter(p => p && SAFE_SRC.test(String(p.src || '')) && /^\d{4}-\d{2}-\d{2}$/.test(p.date || ''));
  }

  // Group photos taken within the 31 days up to the Sunday, newest first.
  async function list(serviceDate) {
    const end = day(serviceDate);
    if (!Number.isFinite(end)) return [];
    const start = end - DAYS * 86400000;
    // 같은 날 같은 행사(같은 기관·제목)의 사진은 거의 같은 장면이라 한 장만 추천한다(2026-12-25 소유자 지시).
    const seen = new Set();
    return (await all()).filter(p => day(p.date) > start && day(p.date) <= end)
      .sort((a, b) => b.date.localeCompare(a.date) || a.src.localeCompare(b.src))
      .filter(p => { const key = [p.org || '', p.kind || '', p.date, String(p.title || '').replace(/\s+/g, '')].join('|'); if (seen.has(key)) return false; seen.add(key); return true; });
  }

  function caption(p) {
    if (p.caption) return p.caption;
    const [y, m, d] = p.date.split('-');
    return `${y}년 ${m}월 ${d}일, ${p.title || (p.org === 'mission' ? '에코디선교회' : '에코디교회')}`;
  }

  // The original file, for the caller's own resize/edit and upload.
  async function blob(src) {
    if (!SAFE_SRC.test(String(src || ''))) throw new Error('추천 사진 주소가 올바르지 않습니다');
    const r = await fetch(src, { cache: 'force-cache' });
    if (!r.ok) throw new Error('사진을 불러오지 못했습니다 (' + r.status + ')');
    return r.blob();
  }

  function style() {
    if (document.getElementById('ps-style')) return;
    const s = document.createElement('style');
    s.id = 'ps-style';
    s.textContent = '.ps-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin:6px 0}'
      + '.ps-grid button{display:grid;gap:3px;padding:4px;border:2px solid #d5ded8;border-radius:10px;background:#fff;cursor:pointer;text-align:left;font:12px/1.3 "Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif;color:#183c33}'
      + '.ps-grid button:hover,.ps-grid button:focus-visible{border-color:#183c33}.ps-grid button[aria-pressed=true]{border-color:#e0a800;background:#fffbe8}'
      + '.ps-grid img{width:100%;height:72px;object-fit:cover;border-radius:7px;display:block}.ps-grid span{font-weight:700}.ps-grid small{color:#5a6b63}'
      + '.ps-empty{font-size:12px;color:#5a6b63;margin:4px 0}';
    document.head.appendChild(s);
  }

  // Draws the recommendations into `el`; onPick(item) runs when one is chosen.
  async function mount(el, serviceDate, onPick) {
    if (!el) return [];
    style();
    el.innerHTML = '<p class="ps-empty">최근 한 달 단체사진을 찾는 중…</p>';
    const items = await list(serviceDate);
    if (!items.length) {
      el.innerHTML = '<p class="ps-empty">최근 한 달(' + DAYS + '일) 안에 공유된 에코디교회·에코디선교회 단체사진이 없습니다. 아래에서 사진을 직접 올려 주세요.</p>';
      return items;
    }
    el.innerHTML = '<div class="ps-grid" role="list"></div>';
    const grid = el.firstChild;
    items.forEach(item => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'listitem');
      b.setAttribute('aria-pressed', 'false');
      const img = document.createElement('img');
      img.src = item.src; img.alt = ''; img.loading = 'lazy';
      const who = document.createElement('span');
      who.textContent = (item.kind === 'video' ? '영상 · ' : '') + (item.org === 'mission' ? '선교회 · ' : '교회 · ') + item.date.slice(5).replace('-', '/');
      const what = document.createElement('small');
      what.textContent = item.title;
      b.append(img, who, what);
      b.title = caption(item);
      b.addEventListener('click', () => {
        grid.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        onPick(item);
      });
      grid.appendChild(b);
    });
    return items;
  }

  window.EkodiPhotoSuggest = { list, mount, caption, blob, DAYS };
})();
