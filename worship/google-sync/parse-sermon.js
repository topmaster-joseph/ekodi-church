// EKODI Church: turn the Google Docs 설교 원고 (말씀나눔) original into the
// sermon page content (worship/sermon-data.js renders it).
//
// Runs in Google Apps Script (beside parse-bulletin.js) and in Node tests.
// Input: [{ p: 'text', h: headingLevel? } | { t: rows }]; tables are ignored.
//
// Kept off the public page: the internal "예배 전 확인" checklist, the
// 매일묵상/봉사 예정 notes (they live in the 주보), "확인필요" placeholders,
// draft markers and personal health/recovery prayer lines.
var EkodiSermonParser = (function () {
  'use strict';

  var HEALTH = /(회복|치유|투병|수술|입원|퇴원|병상|병원|질병|투석|항암|암\s*진단|건강을\s*위해|쾌유)/;
  var PENDING = /확인\s*필요/;
  var PRIVATE_SECTION = /^(예배\s*전\s*확인|이번\s*주\s*매일묵상|봉사\s*예정)/;

  function clean(s) {
    return String(s == null ? '' : s)
      .replace(/\s*·?\s*초안\s*\([^)]*\)/g, '')
      .replace(/\(초안\)/g, '')
      .replace(/[  -​]/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }

  function keep(text) {
    return text && !PENDING.test(text) && !/^[□■☐☑✓✔]/.test(text);
  }

  function parseSermon(tree) {
    var meta = [], sections = [], current = null, dropped = 0, privateSection = false;
    (tree || []).forEach(function (n) {
      if (!n || typeof n.p !== 'string') return;
      var raw = n.p;
      if (n.h) {
        var title = clean(raw);
        if (!title) return;
        privateSection = PRIVATE_SECTION.test(title);
        current = privateSection ? null : { title: title, paras: [] };
        if (current) sections.push(current);
        return;
      }
      if (privateSection) return;
      // Header lines use tabs to set two items side by side.
      raw.split(/\t+/).forEach(function (piece) {
        var text = clean(piece);
        if (!text) return;
        if (!keep(text)) return;
        if (HEALTH.test(text) && /기도/.test(text) && text.length < 120) { dropped++; return; }
        if (current) current.paras.push(text); else meta.push(text);
      });
    });
    var sub = meta.length && /^\d{4}년\s*\d{1,2}월/.test(meta[0]) ? meta.shift() : '';
    sections = sections.filter(function (s) { return s.paras.length; });
    return { sermon: { sub: sub, meta: meta, sections: sections }, dropped: dropped };
  }

  return { parseSermon: parseSermon };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = EkodiSermonParser;
