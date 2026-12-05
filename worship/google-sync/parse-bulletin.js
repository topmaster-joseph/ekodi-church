// EKODI Church: turn the Google Docs 주보 original into the bulletin fields the
// public worship page overlays (worship/bulletin-data.js).
//
// The same file runs in two places:
//   - Google Apps Script (the pastor's own account reads the private Doc,
//     converts it with docTree() into a plain tree and calls parseBulletin);
//   - Node tests (test/church-worship-google-sync.test.mjs).
// Input tree: [{ p: 'paragraph text' } | { t: [[cellTree, ...], ...] }].
//
// Privacy: personal health/recovery prayer lines stay in the Google 주보 only.
// They are dropped here, and again by the database function that stores the
// result, so they never reach the public web page.
var EkodiBulletinParser = (function () {
  'use strict';

  var HEALTH = /(회복|치유|투병|수술|입원|퇴원|병상|병원|질병|투석|항암|암\s*진단|건강을\s*위해|쾌유)/;
  var DAY = /^[일월화수목금토]\s*\d{1,2}\/\d{1,2}/;

  function clean(s) {
    return String(s == null ? '' : s).replace(/[  -​]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function cellText(cell) {
    var out = [];
    (cell || []).forEach(function (n) {
      if (n && typeof n.p === 'string') { if (clean(n.p)) out.push(clean(n.p)); }
      else if (n && n.t) out.push(tableTexts(n.t).join(' '));
    });
    return out;
  }

  function tableTexts(rows) {
    var out = [];
    rows.forEach(function (r) { r.forEach(function (c) { out = out.concat(cellText(c)); }); });
    return out;
  }

  function grid(table) {
    return table.t.map(function (r) { return r.map(function (c) { return cellText(c).join(' '); }); });
  }

  // Walk every node (tables inside table cells included) in reading order.
  function flatten(tree, out) {
    out = out || [];
    (tree || []).forEach(function (n) {
      if (!n) return;
      if (typeof n.p === 'string') { var x = { p: clean(n.p) }; if (n.img !== undefined) x.img = n.img; out.push(x); }
      else if (n.t) {
        out.push(n);
        n.t.forEach(function (r) { r.forEach(function (c) { flatten(c, out); }); });
      }
    });
    return out;
  }

  function isHeading(text) {
    return /^(community\s+announce|community\s+confession|those who serve|recent statistics|예배위원|협력기관|적용질문|this week|\[community sunday)/i.test(text);
  }

  function paragraphsAfter(nodes, re) {
    var start = -1;
    for (var i = 0; i < nodes.length; i++) if (typeof nodes[i].p === 'string' && re.test(nodes[i].p)) { start = i; break; }
    if (start < 0) return null;
    var out = [];
    for (var j = start + 1; j < nodes.length; j++) {
      var n = nodes[j];
      if (n.t) break;
      if (isHeading(n.p)) break;
      if (n.p) out.push(n.p);
    }
    return out;
  }

  function tableAfter(nodes, re) {
    var seen = false;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!seen) { if (typeof n.p === 'string' && re.test(n.p)) seen = true; continue; }
      if (n.t) return n;
      if (n.p && isHeading(n.p)) return null;
    }
    return null;
  }

  function findTable(nodes, test) {
    for (var i = 0; i < nodes.length; i++) if (nodes[i].t && test(grid(nodes[i]))) return nodes[i];
    return null;
  }

  function parseBulletin(tree) {
    var nodes = flatten(tree);
    var bulletin = {};
    var dropped = 0;

    var week = findTable(nodes, function (g) { return g.length >= 2 && g[0].length >= 5 && DAY.test(g[0][0]); });
    if (week) {
      var wg = grid(week);
      bulletin.week = wg[0].map(function (label, i) { return [clean(label), clean(wg[1][i] || '')]; }).filter(function (r) { return r[0]; });
    }

    var ann = paragraphsAfter(nodes, /^community\s+announce|^교회\s*소식$/i);
    if (ann) {
      bulletin.announce = ann.map(function (a) { return clean(a.replace(/^[-–•·*]\s*/, '')); }).filter(function (a) {
        if (!a) return false;
        if (HEALTH.test(a)) { dropped++; return false; }
        return true;
      });
    }

    var serve = findTable(nodes, function (g) { return g[0] && g[0][0] === '구분' && g[0][1] === '이름'; });
    if (serve) {
      var sg = grid(serve), sv = [];
      sg.slice(1).forEach(function (r) {
        if (r[0] || r[1]) sv.push([r[0] || '', r[1] || '']);
        if (r[3] || r[4]) sv.push([r[3] || '', r[4] || '']);
      });
      bulletin.serve = sv;
    }

    var stats = findTable(nodes, function (g) { return g[0] && g[0][0] === '구분' && g[0][1] === '장소' && g[0][3] === '인원'; });
    if (stats) {
      var tg = grid(stats), st = [];
      tg.slice(1).forEach(function (r) {
        if (r.slice(0, 4).some(Boolean)) st.push(r.slice(0, 4));
        if (r.slice(5, 9).some(Boolean)) st.push(r.slice(5, 9));
      });
      bulletin.stats = st;
    }

    var committee = findTable(nodes, function (g) { return g[0] && g[0][0] === '구분' && /^\d{1,2}\/\d{1,2}$/.test(g[0][1] || ''); });
    if (committee) bulletin.committee = grid(committee).filter(function (r) { return r.some(Boolean); });

    var sponsors = tableAfter(nodes, /sponsors|협력기관/i);
    if (sponsors) bulletin.sponsors = tableTexts(sponsors.t).map(clean).filter(Boolean);

    var q = paragraphsAfter(nodes, /application question|적용질문/i);
    if (q) {
      var items = [];
      q.forEach(function (line) {
        var m = line.match(/^\d+\s*[.)]\s*(.*)$/);
        if (m) items.push(m[1]);
        else if (items.length) items[items.length - 1] += ' ' + line;
        else items.push(line);
      });
      bulletin.questions = items.map(clean).filter(Boolean);
    }

    // Worship order: song titles (titles only — scores stay in the Google PPT)
    // plus the scripture reference and the sermon title.
    var order = findTable(nodes, function (g) { return g.some(function (r) { return /^말씀선포/.test(r[0] || ''); }); });
    var songs = [];
    if (order) {
      var info = {};
      order.t.forEach(function (row) {
        var label = clean(cellText(row[0]).join(' ')).replace(/\*/g, '').trim();
        if (!label) return;
        var c1 = cellText(row[1]);
        var value = clean(cellText(row[2]).join(' ')) || clean(c1.slice(1).join(' · '));
        if (!value) return;
        if (/(찬양|찬송)$/.test(label)) songs.push(label + ': ' + value);
        else if (label === '말씀봉독' || label === '말씀선포') info[label] = value;
      });
      if (Object.keys(info).length) bulletin.order = info;
    }

    // Bulletin photo: the first picture in the 주보, with the caption written
    // next to it — "(2026년 10월 31일, 영암 국화축제장에서)".
    var photo = null;
    for (var pi = 0; pi < nodes.length; pi++) {
      if (nodes[pi].img === undefined) continue;
      var caption = '';
      for (var pj = pi; pj < Math.min(nodes.length, pi + 4); pj++) {
        var txt = typeof nodes[pj].p === 'string' ? nodes[pj].p : '';
        var m2 = txt.match(/\(([^()]{4,120})\)/);
        if (m2) { caption = clean(m2[1]); break; }
        if (pj > pi && nodes[pj].t) break;
      }
      photo = { img: nodes[pi].img, caption: caption };
      break;
    }

    return { bulletin: bulletin, songs: songs.join('\n'), dropped: dropped, photo: photo };
  }

  return { parseBulletin: parseBulletin, HEALTH: HEALTH };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = EkodiBulletinParser;
