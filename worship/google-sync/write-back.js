// EKODI Church: write web edits of the bulletin (예배준비실 → 주보 앞·뒤 편집)
// back into the Google 주보 original, so the printed 주보 and the web stay the
// same whichever side was edited (pastor's choice, 2026-12-06).
//
// Runs in Google Apps Script beside apps-script.gs (as the pastor's account);
// the plan helpers at the top are plain JavaScript and are tested in Node.
//
// Rules:
// - Only cells and lines whose text actually changed are rewritten, so the
//   original's fonts, bold text and line breaks stay where nothing changed.
// - Lines the web never shows (personal health/recovery prayer lines and
//   "확인필요" placeholders) stay in the original, in their place.
var EkodiWriteBack = (function () {
  'use strict';

  var HIDDEN = /(회복|치유|투병|수술|입원|퇴원|병상|병원|질병|투석|항암|암\s*진단|건강을\s*위해|쾌유|확인\s*필요)/;
  var BULLET = /^\s*([-–•·*]\s*)/;
  var DAY = /^[일월화수목금토]\s*\d{1,2}\/\d{1,2}/;

  function norm(s) {
    return String(s == null ? '' : s).replace(/[  -​]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function bare(line) { return norm(String(line || '').replace(BULLET, '')); }

  // Rewrite plan for a list of lines in the original. Hidden lines keep their
  // place; visible lines are matched to the web lines in order.
  // Returns { set: [[index, text]], remove: [index], insertAfter: index, insert: [text] }.
  function planList(oldLines, newLines) {
    var visible = [];
    oldLines.forEach(function (line, i) { if (!HIDDEN.test(line)) visible.push(i); });
    var plan = { set: [], remove: [], insertAfter: -1, insert: [] };
    var n = Math.min(visible.length, newLines.length);
    for (var i = 0; i < n; i++) {
      if (bare(oldLines[visible[i]]) !== bare(newLines[i])) plan.set.push([visible[i], norm(newLines[i])]);
    }
    for (var j = n; j < visible.length; j++) plan.remove.push(visible[j]);
    if (newLines.length > n) {
      plan.insertAfter = visible.length ? visible[visible.length - 1] : oldLines.length - 1;
      plan.insert = newLines.slice(n).map(norm);
    }
    return plan;
  }

  // "경배찬양: 곡" lines → { 경배찬양: '곡' } (labels without '*' or spaces).
  function songMap(text) {
    var out = {};
    String(text || '').split('\n').forEach(function (line) {
      var m = line.match(/^\s*([가-힣]{2,6})\s*[:：]\s*(.+)$/);
      if (m && !HIDDEN.test(m[2])) out[m[1].replace(/[*\s]/g, '')] = norm(m[2]);
    });
    return out;
  }

  // Lines under 적용질문 → [{ first: index, rest: [indexes], text }].
  function groupQuestions(lines) {
    var items = [];
    lines.forEach(function (line, i) {
      var m = norm(line).match(/^(\d+)\s*[.)]\s*(.*)$/);
      if (m) items.push({ first: i, rest: [], text: m[2] });
      else if (items.length && norm(line)) { items[items.length - 1].rest.push(i); items[items.length - 1].text += ' ' + norm(line); }
    });
    items.forEach(function (it) { it.text = norm(it.text); });
    return items;
  }

  // ---------------- Google Docs (Apps Script only) ----------------
  function isPara(el) {
    var t = el.getType();
    return t === DocumentApp.ElementType.PARAGRAPH || t === DocumentApp.ElementType.LIST_ITEM;
  }
  function isHeadingText(text) {
    return /^(community\s+announce|community\s+confession|those who serve|recent statistics|예배위원|협력기관|적용질문|this week|\[community sunday|application question|sponsors)/i.test(norm(text));
  }
  function cellText(cell) { return norm(cell.getText()); }

  function allTables(container, out) {
    out = out || [];
    for (var i = 0; i < container.getNumChildren(); i++) {
      var el = container.getChild(i);
      if (el.getType() === DocumentApp.ElementType.TABLE) {
        var table = el.asTable();
        out.push(table);
        for (var r = 0; r < table.getNumRows(); r++) {
          var row = table.getRow(r);
          for (var c = 0; c < row.getNumCells(); c++) allTables(row.getCell(c), out);
        }
      }
    }
    return out;
  }
  function headerOf(table) {
    var row = table.getRow(0), out = [];
    for (var c = 0; c < row.getNumCells(); c++) out.push(cellText(row.getCell(c)));
    return out;
  }
  function findTable(body, test) {
    var tables = allTables(body);
    for (var i = 0; i < tables.length; i++) if (test(headerOf(tables[i]), tables[i])) return tables[i];
    return null;
  }

  // All paragraphs of the document in reading order, tables included.
  function allParas(container, out) {
    out = out || [];
    for (var i = 0; i < container.getNumChildren(); i++) {
      var el = container.getChild(i);
      if (isPara(el)) out.push(el);
      else if (el.getType() === DocumentApp.ElementType.TABLE) {
        var table = el.asTable();
        out.push(table);
        for (var r = 0; r < table.getNumRows(); r++) {
          var row = table.getRow(r);
          for (var c = 0; c < row.getNumCells(); c++) allParas(row.getCell(c), out);
        }
      }
    }
    return out;
  }
  // Non-empty paragraphs after a heading, up to the next heading or table.
  function linesAfter(body, re) {
    var nodes = allParas(body), start = -1;
    for (var i = 0; i < nodes.length; i++) if (isPara(nodes[i]) && re.test(norm(nodes[i].getText()))) { start = i; break; }
    if (start < 0) return null;
    var out = [];
    for (var j = start + 1; j < nodes.length; j++) {
      var n = nodes[j];
      if (!isPara(n)) break;
      var text = norm(n.getText());
      if (isHeadingText(text)) break;
      if (text) out.push(n);
    }
    return { heading: nodes[start], paras: out, nodes: nodes, index: start };
  }

  function setPara(para, text) {
    if (norm(para.getText()) === norm(text)) return false;
    para.setText(text);
    return true;
  }
  function setCell(cell, text) {
    if (cellText(cell) === norm(text)) return false;
    for (var i = cell.getNumChildren() - 1; i > 0; i--) {
      var child = cell.getChild(i);
      if (isPara(child) && child.asParagraph().findElement(DocumentApp.ElementType.INLINE_IMAGE) === null) cell.removeChild(child);
    }
    var first = cell.getChild(0);
    if (isPara(first)) first.asParagraph().setText(norm(text));
    return true;
  }
  function ensureRows(table, count) {
    while (table.getNumRows() < count) table.appendTableRow(table.getRow(table.getNumRows() - 1).copy());
  }
  function insertParaAfter(anchor, text) {
    var parent = anchor.getParent();
    var copy = anchor.copy();
    copy.setText(text);
    if (copy.getType() === DocumentApp.ElementType.LIST_ITEM) parent.insertListItem(parent.getChildIndex(anchor) + 1, copy.asListItem());
    else parent.insertParagraph(parent.getChildIndex(anchor) + 1, copy.asParagraph());
    return parent.getChild(parent.getChildIndex(anchor) + 1);
  }

  function writeList(found, newLines, prefixFor) {
    if (!found || !Array.isArray(newLines)) return 0;
    var oldLines = found.paras.map(function (p) { return p.getText(); });
    var plan = planList(oldLines, newLines);
    var changed = 0;
    plan.set.forEach(function (s) { changed += setPara(found.paras[s[0]], prefixFor(oldLines[s[0]]) + s[1]) ? 1 : 0; });
    if (plan.insert.length) {
      var anchor = plan.insertAfter >= 0 ? found.paras[plan.insertAfter] : found.heading;
      var model = plan.insertAfter >= 0 ? oldLines[plan.insertAfter] : '';
      plan.insert.forEach(function (text) { anchor = insertParaAfter(anchor, prefixFor(model) + text); changed++; });
    }
    plan.remove.slice().sort(function (a, b) { return b - a; }).forEach(function (i) { found.paras[i].removeFromParent(); changed++; });
    return changed;
  }

  function apply(doc, data, options) {
    var body = doc.getBody();
    var b = data.bulletin || {};
    var changed = 0;

    // Scripture for the week
    var week = findTable(body, function (h) { return h.length >= 5 && DAY.test(h[0]); });
    if (week && Array.isArray(b.week) && week.getNumRows() >= 2) {
      b.week.forEach(function (pair, i) {
        if (i >= week.getRow(0).getNumCells()) return;
        changed += setCell(week.getRow(0).getCell(i), pair[0]) ? 1 : 0;
        changed += setCell(week.getRow(1).getCell(i), pair[1]) ? 1 : 0;
      });
    }

    // Community Announce (hidden prayer lines stay in place)
    changed += writeList(linesAfter(body, /^community\s+announce|^교회\s*소식$/i), b.announce, function (old) {
      var m = String(old || '').match(BULLET); return m ? m[1] : '- ';
    });

    // Those who serve: pairs left then right on each row
    var serve = findTable(body, function (h) { return h[0] === '구분' && h[1] === '이름'; });
    if (serve && Array.isArray(b.serve)) {
      ensureRows(serve, 1 + Math.ceil(b.serve.length / 2));
      for (var r = 1; r < serve.getNumRows(); r++) {
        var left = b.serve[(r - 1) * 2] || ['', ''], right = b.serve[(r - 1) * 2 + 1] || ['', ''];
        var row = serve.getRow(r);
        changed += setCell(row.getCell(0), left[0]) + setCell(row.getCell(1), left[1]);
        if (row.getNumCells() > 4) changed += setCell(row.getCell(3), right[0]) + setCell(row.getCell(4), right[1]);
      }
    }

    // Recent statistics: two groups of four on each row
    var stats = findTable(body, function (h) { return h[0] === '구분' && h[1] === '장소' && h[3] === '인원'; });
    if (stats && Array.isArray(b.stats)) {
      ensureRows(stats, 1 + Math.ceil(b.stats.length / 2));
      for (var s = 1; s < stats.getNumRows(); s++) {
        var a = b.stats[(s - 1) * 2] || [], c2 = b.stats[(s - 1) * 2 + 1] || [];
        var srow = stats.getRow(s);
        for (var k = 0; k < 4; k++) {
          if (k < srow.getNumCells()) changed += setCell(srow.getCell(k), a[k] || '') ? 1 : 0;
          if (5 + k < srow.getNumCells()) changed += setCell(srow.getCell(5 + k), c2[k] || '') ? 1 : 0;
        }
      }
    }

    // Worship committee (header row included)
    var committee = findTable(body, function (h) { return h[0] === '구분' && /^\d{1,2}\/\d{1,2}$/.test(h[1] || ''); });
    if (committee && Array.isArray(b.committee) && b.committee.length) {
      ensureRows(committee, b.committee.length);
      b.committee.forEach(function (cells, ri) {
        var crow = committee.getRow(ri);
        cells.forEach(function (v, ci) { if (ci < crow.getNumCells()) changed += setCell(crow.getCell(ci), v) ? 1 : 0; });
      });
    }

    // Sponsors: filled row by row
    var sp = linesAfter(body, /sponsors|협력기관/i);
    var sponsors = null;
    if (sp) {
      // Apps Script returns a fresh wrapper object for every element lookup, so the
      // heading must be located by its position in the same walk, never by indexOf
      // (indexOf gave -1 and the sponsors were written into the weekly scripture table).
      for (var x = sp.index + 1; x < sp.nodes.length; x++) {
        if (isPara(sp.nodes[x])) continue;
        var cand = sp.nodes[x].asTable();
        var head = cand.getNumRows() ? norm(cand.getRow(0).getCell(0).getText()) : '';
        if (!DAY.test(head)) sponsors = cand;
        break;
      }
    }
    if (sponsors && Array.isArray(b.sponsors) && b.sponsors.length) {
      var cols = sponsors.getRow(0).getNumCells();
      ensureRows(sponsors, Math.ceil(b.sponsors.length / cols));
      for (var pr = 0; pr < sponsors.getNumRows(); pr++) {
        for (var pc = 0; pc < sponsors.getRow(pr).getNumCells(); pc++) {
          changed += setCell(sponsors.getRow(pr).getCell(pc), b.sponsors[pr * cols + pc] || '') ? 1 : 0;
        }
      }
    }

    // Application questions
    var qs = linesAfter(body, /application question|적용질문/i);
    if (qs && Array.isArray(b.questions) && b.questions.length) {
      var items = groupQuestions(qs.paras.map(function (p) { return p.getText(); }));
      var last = qs.paras.length ? qs.paras[qs.paras.length - 1] : qs.heading;
      b.questions.forEach(function (q, qi) {
        var it = items[qi];
        if (it) {
          if (it.text !== norm(q)) {
            setPara(qs.paras[it.first], (qi + 1) + '. ' + norm(q));
            it.rest.slice().reverse().forEach(function (ri) { qs.paras[ri].removeFromParent(); });
            changed++;
          }
        } else { last = insertParaAfter(last, (qi + 1) + '. ' + norm(q)); changed++; }
      });
      items.slice(b.questions.length).reverse().forEach(function (it) {
        it.rest.concat([it.first]).sort(function (m, n) { return n - m; }).forEach(function (i) { qs.paras[i].removeFromParent(); });
        changed++;
      });
    }

    // Worship order: song titles, scripture, sermon title
    var songs = songMap(data.songs);
    var order = b.order || {};
    var orderTable = findTable(body, function (h, t) {
      for (var i = 0; i < t.getNumRows(); i++) if (/^말씀선포/.test(cellText(t.getRow(i).getCell(0)))) return true;
      return false;
    });
    if (orderTable) {
      for (var oi = 0; oi < orderTable.getNumRows(); oi++) {
        var orow = orderTable.getRow(oi);
        if (orow.getNumCells() < 3) continue;
        var label = cellText(orow.getCell(0)).replace(/[*\s]/g, '');
        var value = songs[label] || (/(찬양|찬송)$/.test(label) ? songs[label.replace(/찬송$/, '찬양')] || songs[label.replace(/찬양$/, '찬송')] : '') || (label === '말씀봉독' || label === '말씀선포' ? norm(order[label]) : '');
        if (!value) continue;
        var c1 = orow.getCell(1), c2cell = orow.getCell(2);
        if (!cellText(c2cell) && c1.getNumChildren() > 1 && isPara(c1.getChild(1))) changed += setPara(c1.getChild(1).asParagraph(), value) ? 1 : 0;
        else changed += setCell(c2cell, value) ? 1 : 0;
      }
    }

    // Photo caption "(…)" and a photo uploaded on the web
    var image = body.findElement(DocumentApp.ElementType.INLINE_IMAGE);
    if (image) {
      var img = image.getElement().asInlineImage();
      var para = img.getParent();
      if (typeof b.photoCaption === 'string' && b.photoCaption.trim()) {
        var holder = para.getParent(), start = holder.getChildIndex(para);
        for (var ci2 = start; ci2 < Math.min(holder.getNumChildren(), start + 4); ci2++) {
          var el = holder.getChild(ci2);
          if (isPara(el) && /\([^()]{4,120}\)/.test(el.getText())) {
            var t = el.asText(), old = t.getText(), m2 = old.match(/\(([^()]{4,120})\)/);
            if (norm(m2[1]) !== norm(b.photoCaption)) { t.replaceText('\\(' + m2[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\)', '(' + norm(b.photoCaption) + ')'); changed++; }
            break;
          }
        }
      }
      if (options && options.newPhotoBlob) {
        var width = img.getWidth(), height = img.getHeight();
        var parent = img.getParent(), index = parent.getChildIndex(img);
        var fresh = parent.insertInlineImage(index, options.newPhotoBlob);
        var ratio = fresh.getHeight() / fresh.getWidth();
        fresh.setWidth(width).setHeight(Math.round(width * ratio) || height);
        img.removeFromParent();
        changed++;
      }
    }
    return changed;
  }

  return { planList: planList, songMap: songMap, groupQuestions: groupQuestions, norm: norm, HIDDEN: HIDDEN, apply: apply };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = EkodiWriteBack;
