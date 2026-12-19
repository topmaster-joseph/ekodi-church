// 나의 헌금·나의 출결 tabs show the lists right in My Page instead of a card
// that opens another page. The same screens (my/giving/, my/attendance/) are
// loaded into the tab, their styles limited to the tab, and their script runs
// against that tab only (data-root). Each list stays visible only to its owner,
// exactly as on the standalone page.
(() => {
  'use strict';
  const PAGES = [
    { panel: 'panel-records', slot: 'inlineGiving', url: '/ekodichurch/my/giving/', v: '20261206' },
    { panel: 'panel-records', slot: 'inlineAttendance', url: '/ekodichurch/my/attendance/', v: '20261206' }
  ];

  function scope(rules, prefix) {
    for (const rule of [...rules]) {
      if (rule.cssRules && !rule.selectorText) { scope(rule.cssRules, prefix); continue; }
      if (!rule.selectorText) continue;
      rule.selectorText = rule.selectorText.split(',').map(sel => {
        sel = sel.trim();
        if (/^(html|body|:root)$/.test(sel)) return prefix;
        if (/^(body|html)\s/.test(sel)) return prefix + sel.replace(/^(body|html)/, '');
        if (/^\.wrap\b/.test(sel)) return prefix + sel.replace(/^\.wrap/, '');
        return prefix + ' ' + sel;
      }).join(', ');
    }
  }

  async function mount(page) {
    const slot = document.getElementById(page.slot);
    if (!slot || slot.dataset.loaded) return;
    slot.dataset.loaded = 'loading';
    try {
      const html = await fetch(page.url, { cache: 'no-store' }).then(r => r.text());
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const main = doc.querySelector('main');
      if (!main) throw new Error('no main');
      main.querySelectorAll('h1').forEach(h => h.remove());
      main.querySelectorAll('script').forEach(s => s.remove());
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = page.url + 'styles.css?v=' + page.v;
      css.addEventListener('load', () => { try { scope(css.sheet.cssRules, '#' + page.slot); } catch { /* keep unscoped */ } });
      document.head.appendChild(css);
      slot.replaceChildren(...[...main.childNodes].map(n => document.importNode(n, true)));
      const script = document.createElement('script');
      script.src = page.url + 'app.js?v=' + page.v;
      script.dataset.root = page.slot;
      document.body.appendChild(script);
      slot.dataset.loaded = 'yes';
    } catch {
      slot.dataset.loaded = '';
      slot.innerHTML = `<p class="inline-fallback"><a href="${page.url}">목록 화면 열기 →</a></p>`;
    }
  }

  function check() {
    PAGES.forEach(page => {
      const panel = document.getElementById(page.panel);
      const slot = document.getElementById(page.slot);
      // 교인정보가 연결되기 전(헌금/출결 본문이 숨겨진 동안)에는 불러오지 않는다(member-link.js가 연결 후 다시 확인).
      if (panel && !panel.hidden && slot && !slot.closest('[hidden]')) void mount(page);
    });
  }
  document.querySelectorAll('[data-member-tab]').forEach(tab => tab.addEventListener('click', () => setTimeout(check, 0)));
  document.querySelectorAll('[data-attendance-tab]').forEach(tab => tab.addEventListener('click', () => setTimeout(check, 0)));
  check();
  window.EkodiInlinePages = { check };
})();
