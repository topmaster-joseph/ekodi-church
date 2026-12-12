// EKODI Church: show (and emphasize) the "큐티인 신청" header menu only while
// the monthly QTIN application window is open; it is hidden otherwise.
// Loaded synchronously in <head> so the calendar state applies before first
// paint (no flash of the menu outside the window).
// Source of truth: the QTIN order service (/qtin/api/health → campaign.state),
// which also respects the admin's manual force open/close. If the service
// cannot be reached, fall back to the default window (15th–25th, KST).
// The flag lives on <html> so it survives the shell re-copying the header nav.
(() => {
  'use strict';
  const root = document.documentElement;
  const KEY = 'ekodi:qtin-period:v1';
  const TTL = 10 * 60 * 1000;

  const apply = (open) => {
    if (open) root.dataset.qtinOpen = 'true';
    else delete root.dataset.qtinOpen;
  };
  const byCalendar = (now = new Date()) => {
    const day = new Date(now.getTime() + 9 * 3600 * 1000).getUTCDate(); // KST
    return day >= 15 && day <= 25;
  };
  const read = () => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (saved && typeof saved.open === 'boolean' && Date.now() - saved.at < TTL) return saved.open;
    } catch { /* storage may be unavailable */ }
    return null;
  };
  const write = (open) => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ open, at: Date.now() })); } catch { /* ignore */ }
  };

  const cached = read();
  apply(cached ?? byCalendar());
  if (cached !== null) return;

  const controller = 'AbortController' in window ? new AbortController() : null;
  const timer = controller && setTimeout(() => controller.abort(), 5000);
  fetch('/qtin/api/health', { cache: 'no-store', credentials: 'omit', signal: controller?.signal })
    .then((response) => response.json())
    .then((data) => {
      const state = data?.campaign?.state;
      if (!['open', 'scheduled', 'closed'].includes(state)) return;
      const open = state === 'open';
      apply(open);
      write(open);
    })
    .catch(() => { /* keep the calendar fallback */ })
    .finally(() => timer && clearTimeout(timer));
})();
