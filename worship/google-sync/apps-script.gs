// EKODI Church — Google 주보 원본 → 웹 주보 자동 반영 (Google Apps Script)
//
// Also syncs the 설교 원고 (sermon page) the same way.
//
// Runs in the pastor's own Google account (joseph@ekodi.kr), so the originals
// stay private: nothing is shared publicly and no Google password or token
// leaves Google. Every minute it checks the 주보 originals registered in My
// Page (church_worship_sources); when one was edited, it reads the Doc,
// converts it with EkodiBulletinParser (parse-bulletin.js, the same file in
// this project) and stores the result through church_worship_sync_bulletin.
// The public worship page applies it on its next load.
//
// The real key is written only into the copy inside Google Drive. This
// repository copy keeps the placeholder below.
var SUPABASE_URL = 'https://renzehysxirjilvdxacv.supabase.co';
var PUBLISHABLE_KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
var SYNC_KEY = '__EKODI_SYNC_KEY__';

// 처음 한 번 실행: 1분마다 자동 반영을 켜고 바로 한 번 반영합니다.
function setup() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('syncWorship').timeBased().everyMinutes(1).create();
  PropertiesService.getScriptProperties().deleteAllProperties();
  syncWorship();
}

function rpc(name, body) {
  var res = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/rpc/' + name, {
    method: 'post',
    contentType: 'application/json',
    headers: { apikey: PUBLISHABLE_KEY, authorization: 'Bearer ' + PUBLISHABLE_KEY },
    payload: JSON.stringify(body),
    muteHttpExceptions: true
  });
  if (res.getResponseCode() >= 300) throw new Error(name + ' ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 300));
  return JSON.parse(res.getContentText() || 'null');
}

function docId(url) {
  var m = String(url || '').match(/\/document\/d\/([\w-]{20,})/);
  return m ? m[1] : '';
}

var HEADINGS = { TITLE: 1, HEADING1: 1, HEADING2: 2, HEADING3: 3, HEADING4: 3, HEADING5: 3, HEADING6: 3 };

function docTree(container) {
  var out = [];
  for (var i = 0; i < container.getNumChildren(); i++) {
    var el = container.getChild(i);
    var type = el.getType();
    if (type === DocumentApp.ElementType.PARAGRAPH || type === DocumentApp.ElementType.LIST_ITEM) {
      var node = { p: el.asText().getText() };
      var level = HEADINGS[String(el.getHeading())];
      if (level) node.h = level;
      out.push(node);
    } else if (type === DocumentApp.ElementType.TABLE) {
      var table = el.asTable(), rows = [];
      for (var r = 0; r < table.getNumRows(); r++) {
        var row = table.getRow(r), cells = [];
        for (var c = 0; c < row.getNumCells(); c++) cells.push(docTree(row.getCell(c)));
        rows.push(cells);
      }
      out.push({ t: rows });
    }
  }
  return out;
}

function syncWorship() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  try {
    var props = PropertiesService.getScriptProperties();
    var targets = rpc('church_worship_sync_sources', { p_key: SYNC_KEY }) || [];
    targets.forEach(function (t) {
      var id = docId(t.bulletin_url);
      if (!id) return;
      try { syncOne(props, t, id); } catch (e) { console.warn(t.service_date + ' 주보 반영 실패: ' + e); }
    });
    targets.forEach(function (t) {
      var id = docId(t.sermon_url);
      if (!id) return;
      try { syncSermon(props, t, id); } catch (e) { console.warn(t.service_date + ' 설교 원고 반영 실패: ' + e); }
    });
  } finally {
    lock.releaseLock();
  }
}

// One week's 주보: skipped when the original has not changed since last time.
function syncOne(props, t, id) {
  var updated = DriveApp.getFileById(id).getLastUpdated().toISOString();
  var mark = 'bulletin:' + t.service_date;
  if (props.getProperty(mark) === id + '@' + updated) return;
  var parsed = EkodiBulletinParser.parseBulletin(docTree(DocumentApp.openById(id).getBody()));
  rpc('church_worship_sync_bulletin', {
    p_key: SYNC_KEY,
    p_date: t.service_date,
    p_bulletin: parsed.bulletin,
    p_songs: parsed.songs,
    p_source_updated: updated
  });
  props.setProperty(mark, id + '@' + updated);
}

// One week's 설교 원고 (말씀나눔): the sermon page shows it, minus the internal
// checklist and placeholders (EkodiSermonParser, parse-sermon.js).
function syncSermon(props, t, id) {
  var updated = DriveApp.getFileById(id).getLastUpdated().toISOString();
  var mark = 'sermon:' + t.service_date;
  if (props.getProperty(mark) === id + '@' + updated) return;
  var parsed = EkodiSermonParser.parseSermon(docTree(DocumentApp.openById(id).getBody()));
  rpc('church_worship_sync_sermon', {
    p_key: SYNC_KEY,
    p_date: t.service_date,
    p_sermon: parsed.sermon,
    p_source_updated: updated
  });
  props.setProperty(mark, id + '@' + updated);
}
