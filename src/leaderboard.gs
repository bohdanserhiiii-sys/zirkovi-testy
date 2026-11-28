// Рейтинг класу для «Зіркових тестів».
// Таблиця: «Рейтинг класу — Зіркові тести» у папці «Тести Інтелект».
var SHEET_ID = '1PMbF4EEBXutPE3ometx1nO-wrO5aezpDyZx55FPPs48';
var COLS = ['id','first','last','cls','world','face','lvl','xp','stars','m','u','s','mp','up','sp','v','updated'];
var NUMS = {lvl:1,xp:1,stars:1,m:1,u:1,s:1,mp:1,up:1,sp:1};

function sheet_() { return SpreadsheetApp.openById(SHEET_ID).getSheets()[0]; }

function txt_(v, max) {
  var s = String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function num_(v) { var n = Math.round(Number(v)); return isFinite(n) ? Math.max(0, Math.min(n, 10000000)) : 0; }

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return out_({ok:false}); }
  var id = txt_(d.id, 64);
  if (!id || !txt_(d.first, 24) || !txt_(d.last, 24)) return out_({ok:false});
  var row = COLS.map(function (c) {
    if (c === 'updated') return new Date();
    return NUMS[c] ? num_(d[c]) : txt_(d[c], c === 'face' ? 16 : 40);
  });
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = sheet_();
    var n = sh.getLastRow();
    var ids = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues() : [];
    var at = -1;
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) { at = i + 2; break; }
    if (at < 0) at = n + 1;
    sh.getRange(at, 1, 1, COLS.length).setValues([row]);
  } finally { lock.releaseLock(); }
  return out_({ok:true});
}

function doGet(e) {
  var cls = txt_((e && e.parameter && e.parameter.cls) || '', 10);
  var sh = sheet_();
  var n = sh.getLastRow();
  var rows = n > 1 ? sh.getRange(2, 1, n - 1, COLS.length).getValues() : [];
  var players = [];
  rows.forEach(function (r) {
    var p = {};
    COLS.forEach(function (c, i) { p[c] = r[i] instanceof Date ? r[i].toISOString() : r[i]; });
    if (!cls || String(p.cls) === cls) players.push(p);
  });
  return out_({ok:true, players:players});
}
