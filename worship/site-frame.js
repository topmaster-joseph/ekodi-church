// 예배자료(주보·말씀나눔) 화면에 교회 사이트와 같은 머리글·바닥글(2026-12-26 소유자 지시, A안).
// 메뉴와 바닥글 내용은 교회 홈페이지에서 그대로 가져오고(홈페이지를 고치면 같이 바뀜), 예배자료 메뉴는 그 아래 세부 메뉴로 둔다.
// 발표(16:9·9:16)·진행자·스크린 화면과 인쇄에는 붙이지 않는다.
(() => {
  'use strict';
  if (window.EkodiWorshipSiteFrame) return;
  window.EkodiWorshipSiteFrame = true;
  const HOME = '/ekodichurch/';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const FALLBACK = [['공지', '/ekodichurch/notices/'], ['묵상', '/ekodichurch/devotion/'], ['예배', '/ekodichurch/#worship'], ['일정', '/ekodichurch/schedule/'], ['동행', '/ekodichurch/#together']];
  function mount() {
    if (document.querySelector('.wsh-header')) return;
    const links = FALLBACK.map(([t, h]) => `<a href="${h}">${esc(t)}</a>`).join('');
    const head = document.createElement('header');
    head.className = 'wsh-header';
    head.innerHTML = `<a class="wsh-brand" href="${HOME}"><span class="wsh-mark" aria-hidden="true">E</span><span><strong>에코디교회</strong><small>EKODI CHURCH</small></span></a>`
      + '<button type="button" class="wsh-menu" aria-expanded="false" aria-controls="wsh-nav" aria-label="메뉴 열기"><span></span><span></span></button>'
      + `<nav id="wsh-nav" class="wsh-nav" aria-label="주요 메뉴">${links}<a href="/ekodichurch/my/">마이페이지</a></nav>`;
    document.body.prepend(head);
    const btn = head.querySelector('.wsh-menu');
    btn.addEventListener('click', () => { const on = btn.getAttribute('aria-expanded') !== 'true'; btn.setAttribute('aria-expanded', String(on)); head.classList.toggle('is-open', on); });
    document.addEventListener('click', e => { if (!head.contains(e.target)) { btn.setAttribute('aria-expanded', 'false'); head.classList.remove('is-open'); } });
    const foot = document.createElement('footer');
    foot.className = 'site-footer church-footer wsh-footer';
    document.body.append(foot);
    if (!document.querySelector('link[href*="church-footer.css"]')) {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/ekodichurch/church-footer.css'; document.head.append(l);
    }
    document.documentElement.classList.add('wsh-on');
    fetch(HOME, { credentials: 'same-origin' }).then(r => (r.ok ? r.text() : '')).then(html => {
      if (!html) return;
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const nav = doc.querySelector('header.site-header #main-nav');
      if (nav) {
        const items = [...nav.querySelectorAll('a[href]')].map(a => [a.textContent.trim(), a.getAttribute('href')]).filter(([t, h]) => t && /^\/ekodichurch\//.test(h));
        if (items.length) head.querySelector('.wsh-nav').innerHTML = items.map(([t, h]) => `<a href="${esc(h)}">${esc(t)}</a>`).join('') + '<a href="/ekodichurch/my/">마이페이지</a>';
      }
      const f = doc.querySelector('footer[data-ekodi-service-footer]');
      if (f) { foot.innerHTML = f.innerHTML; foot.querySelectorAll('script').forEach(s => s.remove()); foot.querySelectorAll('a[href^="#"]').forEach(a => a.setAttribute('href', HOME + a.getAttribute('href'))); }
    }).catch(() => {});
  }
  const css = document.createElement('style');
  css.textContent = '.wsh-header{position:sticky;top:0;z-index:60;display:flex;align-items:center;gap:16px;padding:12px max(16px,calc((100vw - 1180px)/2));background:rgba(250,249,245,.97);border-bottom:1px solid #e1e6df;backdrop-filter:blur(8px)}'
    + '.wsh-brand{display:flex;align-items:center;gap:10px;color:#173b2d;text-decoration:none}.wsh-brand strong{display:block;font-size:17px;font-weight:800;letter-spacing:.02em}.wsh-brand small{display:block;font-size:10px;letter-spacing:.2em;color:#61746a}'
    + '.wsh-mark{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#1f4d3a;color:#fff;font:700 19px Georgia,serif}'
    + '.wsh-nav{margin-left:auto;display:flex;gap:4px;flex-wrap:wrap}.wsh-nav a{padding:8px 12px;border-radius:999px;color:#1d3b30;font-weight:700;font-size:14.5px;text-decoration:none}.wsh-nav a:hover{background:#eaf1ec}'
    + '.wsh-menu{display:none;margin-left:auto;width:44px;height:40px;border:1px solid #d3dcd5;border-radius:10px;background:#fff;cursor:pointer;flex-direction:column;justify-content:center;align-items:center;gap:5px}.wsh-menu span{display:block;width:20px;height:2px;background:#173b2d}'
    + 'html.wsh-on .topbar .identity{display:none!important}html.wsh-on .topbar{position:static!important;top:auto!important;border-bottom:1px solid #e1e6df}'
    // church-footer.css의 좌우 여백이 너비에 더해져 원고 화면이 옆으로 밀리던 문제(2027-01-01)
    + '.wsh-footer{box-sizing:border-box;max-width:100%}'
    + '@media(max-width:760px){.wsh-menu{display:flex}.wsh-nav{display:none;position:absolute;left:0;right:0;top:100%;flex-direction:column;padding:8px 14px 14px;background:#faf9f5;border-bottom:1px solid #e1e6df}.wsh-header.is-open .wsh-nav{display:flex}}'
    + '@media print{.wsh-header,.wsh-footer{display:none!important}}';
  document.head.appendChild(css);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true }); else mount();
})();
