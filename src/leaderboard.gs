// «Зіркові тести»: рейтинг класу, привітання між учнями і статистика використання.
// Таблиця «Рейтинг класу — Зіркові тести» у папці «Тести Інтелект».
// Аркуші: перший — рейтинг; «Використання» — запуски й хвилини по днях;
// «Привітання» — готові фрази, які діти надсилають одне одному; «Підсумок» — статистика для Сергія;
// «Резерв» — резервна копія прогресу кожної дитини (для відновлення на новому пристрої).
var SHEET_ID = '1PMbF4EEBXutPE3ometx1nO-wrO5aezpDyZx55FPPs48';
var COLS = ['id','first','last','cls','world','face','lvl','xp','stars','m','u','s','mp','up','sp','v','updated','bd','ws','wk'];
var NUMS = {lvl:1,xp:1,stars:1,m:1,u:1,s:1,mp:1,up:1,sp:1,ws:1};
var USE_COLS = ['key','day','id','first','last','cls','launches','minutes','v','updated'];
var MSG_COLS = ['time','day','cls','from','fromName','to','k'];
var GREET_COUNT = 8;
var BK_COLS = ['id','updated','data'];
var CHAT_COLS = ['time','msgId','cls','id','name','face','text','reports','hidden'];
// Чат: модерація — видаліть рядок на аркуші «Чат» або поставте 1 у стовпці hidden.
// Вимкнути весь чат: аркуш «Налаштування», клітинка B1 = НІ.
var BAD = /(^|[^а-яіїєґёa-z])(за|на|по|від|от|у|в|при|роз|рас|з|с|ви|вы|до|пере|не|под|під|об|о)?(ху[йяеюїё]|п[иі]зд|бля(?![шх])|[еєё]б(а|ат|ан|ну|л|у)|[йи]об|сук[аиуое](?![пн])|сучк|муда|мудил|п[иі]д[оа]р|г[ао]ндон|залуп|шлюх|д[еи]б[іи]л|[іи]д[іи]от|лох(?!ин)|урод(?!ж)|вирод|срак|сран|жоп|дурн|дурен|дурак|дура\b|туп(ий|а\b|ак|орил|иц)|кретин|придур|г[іо]вн)/i;
var CONTACT = /(\d[\d\s\-().]{6,}\d|https?:|www\.|\.(com|ua|ru|net|org|me)\b|t\.me|@\w|viber|telegram|телеграм|вайбер|інстаграм|instagram|tiktok|тікток)/i;

function ss_() { return SpreadsheetApp.openById(SHEET_ID); }
function sheet_() { return ss_().getSheets()[0]; }
function tab_(name, cols) {
  var ss = ss_(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.getRange(1, 1, 1, cols.length).setValues([cols]); sh.setFrozenRows(1); }
  return sh;
}

function txt_(v, max) {
  var s = String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function num_(v) { var n = Math.round(Number(v)); return isFinite(n) ? Math.max(0, Math.min(n, 10000000)) : 0; }
function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function kyivDay_(d) { return Utilities.formatDate(d || new Date(), 'Europe/Kiev', 'yyyy-MM-dd'); }

function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return out_({ok:false}); }
  var id = txt_(d.id || d.from, 64);
  if (!id) return out_({ok:false});
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (d.t === 'use') return out_(logUse_(d, id));
    if (d.t === 'msg') return out_(addMsg_(d, id));
    if (d.t === 'chat') return out_(addChat_(d, id));
    if (d.t === 'report') return out_(reportChat_(d));
    return out_(upsertPlayer_(d, id));
  } finally { lock.releaseLock(); }
}

function upsertPlayer_(d, id) {
  if (!txt_(d.first, 24) || !txt_(d.last, 24)) return {ok:false};
  var bd = /^\d{2}-\d{2}$/.test(String(d.bd || '')) ? "'" + d.bd : '';
  var row = COLS.map(function (c) {
    if (c === 'updated') return new Date();
    if (c === 'bd') return bd;
    if (c === 'wk') return /^\d{4}-\d{2}-\d{2}$/.test(String(d.wk || '')) ? "'" + d.wk : '';
    if (c === 'v') return "'" + txt_(d.v, 10).replace(/^'/, '');
    return NUMS[c] ? num_(d[c]) : txt_(d[c], c === 'face' ? 16 : 40);
  });
  var sh = sheet_();
  if (sh.getRange(1, COLS.length).getValue() !== COLS[COLS.length - 1]) sh.getRange(1, 1, 1, COLS.length).setValues([COLS]);
  var n = sh.getLastRow();
  var ids = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues() : [];
  var at = -1;
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) { at = i + 2; break; }
  if (at < 0) at = n + 1;
  sh.getRange(at, 1, 1, COLS.length).setValues([row]);
  if (typeof d.bk === 'string' && d.bk.length > 2 && d.bk.length < 45000 && d.bk.charAt(0) === '{') saveBackup_(id, d.bk);
  return {ok:true};
}
function saveBackup_(id, data) {
  var sh = tab_('Резерв', BK_COLS), n = sh.getLastRow();
  var ids = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues() : [];
  var at = -1;
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) { at = i + 2; break; }
  if (at < 0) at = n + 1;
  sh.getRange(at, 1, 1, 3).setValues([[id, new Date(), data]]);
}
// Віддає резервну копію лише тому, хто знає id і точне ім'я та прізвище з рейтингу.
function restore_(p) {
  var id = txt_(p.id, 64), low = function (x) { return String(x || '').trim().toLowerCase(); };
  if (!id) return {ok:false};
  var sh = sheet_(), n = sh.getLastRow();
  var rows = n > 1 ? sh.getRange(2, 1, n - 1, COLS.length).getValues() : [];
  var me = rows.filter(function (r) { return String(r[0]) === id; })[0];
  if (!me || low(me[1]) !== low(p.first) || low(me[2]) !== low(p.last)) return {ok:false, why:'nomatch'};
  var bs = ss_().getSheetByName('Резерв'), m = bs ? bs.getLastRow() : 0;
  var b = m > 1 ? bs.getRange(2, 1, m - 1, 3).getValues().filter(function (r) { return String(r[0]) === id; })[0] : null;
  return {ok:true, bk: b ? String(b[2]) : ''};
}

// The app sends running totals for the last few days, so repeating a request is harmless.
function logUse_(d, id) {
  var sh = tab_('Використання', USE_COLS);
  var n = sh.getLastRow();
  var keys = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(function (r) { return String(r[0]); }) : [];
  (Array.isArray(d.days) ? d.days.slice(-3) : []).forEach(function (x) {
    var day = String(x && x.d || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
    var key = day + '|' + id;
    var row = [key, day, id, txt_(d.first, 24), txt_(d.last, 24), txt_(d.cls, 10), Math.min(num_(x.n), 500), Math.min(num_(x.m), 1440), txt_(d.v, 10), new Date()];
    var at = keys.indexOf(key);
    if (at < 0) { keys.push(key); at = keys.length - 1; }
    sh.getRange(at + 2, 1, 1, row.length).setValues([row]);
  });
  var cache = CacheService.getScriptCache();
  if (!cache.get('sum')) { cache.put('sum', '1', 120); try { summary_(); } catch (err) {} }
  return {ok:true};
}

function addMsg_(d, from) {
  var to = txt_(d.to, 64), k = Math.round(Number(d.k));
  if (!to || to === from || !(k >= 0 && k < GREET_COUNT)) return {ok:false};
  var sh = tab_('Привітання', MSG_COLS);
  var day = kyivDay_(), n = sh.getLastRow();
  var rows = n > 1 ? sh.getRange(Math.max(2, n - 500), 1, Math.min(n - 1, 501), MSG_COLS.length).getValues() : [];
  var mine = rows.filter(function (r) { return r[1] === day && String(r[3]) === from; });
  if (mine.length >= 30) return {ok:false, limit:true};
  if (mine.some(function (r) { return String(r[5]) === to && Number(r[6]) === k; })) return {ok:true, dup:true};
  sh.appendRow([new Date(), day, txt_(d.cls, 10), from, txt_(d.fromName, 50), to, k]);
  return {ok:true};
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.t === 'restore') return out_(restore_(p));
  if (p.t === 'stats') return out_(stats_(p));
  if (p.t === 'chat' || p.t === 'report') {
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try { return out_(p.t === 'chat' ? addChat_(p, txt_(p.id, 64)) : reportChat_(p)); }
    finally { lock.releaseLock(); }
  }
  var cls = txt_(p.cls || '', 10);
  var sh = sheet_();
  var n = sh.getLastRow();
  var rows = n > 1 ? sh.getRange(2, 1, n - 1, COLS.length).getValues() : [];
  var players = [];
  rows.forEach(function (r) {
    var o = {};
    COLS.forEach(function (c, i) { o[c] = r[i] instanceof Date ? r[i].toISOString() : r[i]; });
    o.bd = String(o.bd || '').replace(/^'/, '');
    o.wk = o.wk instanceof Date || /T/.test(String(o.wk)) ? '' : String(o.wk || '').replace(/^'/, '');
    o.v = ver_(r[15]);
    if (!cls || String(o.cls) === cls) players.push(o);
  });
  var res = {ok:true, players:players};
  var inbox = txt_(p.inbox || '', 64);
  if (inbox) {
    var ms = ss_().getSheetByName('Привітання'), m = ms ? ms.getLastRow() : 0;
    var since = Date.now() - 60 * 864e5;
    res.msgs = m > 1 ? ms.getRange(2, 1, m - 1, MSG_COLS.length).getValues()
      .filter(function (r) { return String(r[5]) === inbox && new Date(r[0]).getTime() > since; })
      .map(function (r) { return {t:new Date(r[0]).toISOString(), from:String(r[3]), name:String(r[4]), k:Number(r[6])}; }) : [];
  }
  if (p.chat) {
    var rooms = [txt_(p.chat, 10)];
    if (p.test === '1') rooms.push('TEST');
    res.chat = chatFor_(rooms);
    res.chatOn = chatOn_();
    res.chatHour = chatHour_();
  }
  return out_(res);
}

function norm_(t) { return String(t).toLowerCase().replace(/[aа@]/g,'а').replace(/[eе]/g,'е').replace(/[oо0]/g,'о').replace(/[pр]/g,'р').replace(/[cс]/g,'с').replace(/[xх]/g,'х').replace(/[yу]/g,'у').replace(/[iі1]/g,'і').replace(/[kк]/g,'к').replace(/[\s.*_\-]+/g,''); }
function chatOn_() {
  var sh = tab_('Налаштування', ['Чат увімкнено', 'ТАК']);
  return !/^(ні|no|false|0)$/i.test(String(sh.getRange(1, 2).getValue()).trim());
}
function chatHour_() { var h = Number(Utilities.formatDate(new Date(), 'Europe/Kiev', 'H')); return h >= 7 && h < 21; }

function addChat_(d, id) {
  if (!chatOn_()) return {ok:false, why:'off'};
  if (!chatHour_()) return {ok:false, why:'night'};
  var text = String(d.text || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!text) return {ok:false};
  if (!id) return {ok:false};
  if (BAD.test(text) || BAD.test(norm_(text))) return {ok:false, why:'bad'};
  if (CONTACT.test(text)) return {ok:false, why:'contact'};
  var sh = tab_('Чат', CHAT_COLS), n = sh.getLastRow();
  var recent = n > 1 ? sh.getRange(Math.max(2, n - 300), 1, Math.min(n - 1, 301), CHAT_COLS.length).getValues() : [];
  var now = Date.now(), day = kyivDay_();
  var mine = recent.filter(function (r) { return String(r[3]) === id; });
  if (mine.some(function (r) { return now - new Date(r[0]).getTime() < 5000; })) return {ok:false, why:'fast'};
  if (mine.filter(function (r) { return kyivDay_(new Date(r[0])) === day; }).length >= 80) return {ok:false, why:'limit'};
  var msgId = Utilities.getUuid().slice(0, 8);
  sh.appendRow([new Date(), msgId, txt_(d.cls, 10), id, txt_(d.name, 50), txt_(d.face, 16), /^[=+\-@]/.test(text) ? "'" + text : text, 0, 0]);
  return {ok:true, msgId:msgId};
}
function reportChat_(d) {
  var sh = tab_('Чат', CHAT_COLS), n = sh.getLastRow(), mid = txt_(d.msgId, 12);
  if (n < 2 || !mid) return {ok:false};
  var ids = sh.getRange(2, 2, n - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === mid) {
    var c = sh.getRange(i + 2, 8), v = (Number(c.getValue()) || 0) + 1; c.setValue(v);
    if (v >= 2) sh.getRange(i + 2, 9).setValue(1);
    sh.getRange(i + 2, 1, 1, CHAT_COLS.length).setBackground('#FCE1EA');
    return {ok:true};
  }
  return {ok:false};
}
function chatFor_(rooms) {
  var sh = ss_().getSheetByName('Чат'), n = sh ? sh.getLastRow() : 0;
  if (n < 2) return [];
  return sh.getRange(Math.max(2, n - 1500), 1, Math.min(n - 1, 1501), CHAT_COLS.length).getValues()
    .filter(function (r) { return rooms.indexOf(String(r[2])) >= 0 && !Number(r[8]) && r[1]; })
    .slice(-120)
    .map(function (r) { return {t:new Date(r[0]).toISOString(), mid:String(r[1]), cls:String(r[2]), id:String(r[3]), name:String(r[4]), face:String(r[5]), text:String(r[6]).replace(/^'/, '')}; });
}

// «Підсумок»: скільки учнів встановили додаток, як часто й скільки хвилин ним користуються.
// Тестовий акаунт (клас TEST) не враховується.
// Таблиця могла перетворити версію «1.5» на дату 1 травня — повертаємо як було.
function ver_(v) { return v instanceof Date ? v.getDate() + '.' + (v.getMonth() + 1) : String(v || '').replace(/^'/, ''); }
function statsData_() {
  var ss = ss_();
  var pr = sheet_().getDataRange().getValues().slice(1).filter(function (r) { return r[0] && String(r[3]) !== 'TEST'; });
  var us = ss.getSheetByName('Використання');
  var ur = us ? us.getDataRange().getValues().slice(1).filter(function (r) { return r[0] && String(r[5]) !== 'TEST'; }) : [];
  var today = kyivDay_(), week = kyivDay_(new Date(Date.now() - 6 * 864e5));
  var per = {}, byDay = {};
  pr.forEach(function (r) { per[r[0]] = {name: r[1] + ' ' + r[2], cls: r[3], v: ver_(r[15]), lvl: r[6], xp: r[7], days: 0, n: 0, m: 0, first: '', last: '', tn: 0, tm: 0}; });
  ur.forEach(function (r) {
    var day = r[1] instanceof Date ? kyivDay_(r[1]) : String(r[1]), id = r[2], p = per[id] || (per[id] = {name: r[3] + ' ' + r[4], cls: r[5], v: ver_(r[8]), lvl: '', xp: '', days: 0, n: 0, m: 0, first: '', last: '', tn: 0, tm: 0});
    p.days++; p.n += Number(r[6]) || 0; p.m += Number(r[7]) || 0;
    if (!p.first || day < p.first) p.first = day;
    if (!p.last || day > p.last) p.last = day;
    if (day === today) { p.tn = Number(r[6]) || 0; p.tm = Number(r[7]) || 0; }
    var b = byDay[day] || (byDay[day] = {kids: 0, n: 0, m: 0});
    b.kids++; b.n += Number(r[6]) || 0; b.m += Number(r[7]) || 0;
  });
  var list = Object.keys(per).map(function (k) { return per[k]; });
  var kidDays = ur.length, totN = 0, totM = 0;
  list.forEach(function (p) { totN += p.n; totM += p.m; });
  return {today: today, week: week, list: list, byDay: byDay, kidDays: kidDays, totN: totN, totM: totM};
}
var r1 = function (x) { return Math.round(x * 10) / 10; };
function summary_() {
  var ss = ss_(), S = statsData_(), today = S.today, week = S.week, list = S.list, byDay = S.byDay, kidDays = S.kidDays, totN = S.totN, totM = S.totM;
  var sh = ss.getSheetByName('Підсумок') || ss.insertSheet('Підсумок');
  sh.clear();
  var top = [
    ['📊 Статистика «Зіркових тестів»', ''],
    ['Оновлено', new Date()],
    ['Учнів встановили додаток', list.length],
    ['Заходили сьогодні', list.filter(function (p) { return p.last === today; }).length],
    ['Заходили за останні 7 днів', list.filter(function (p) { return p.last >= week; }).length],
    ['Запусків на день (у середньому на учня)', kidDays ? r1(totN / kidDays) : 0],
    ['Хвилин на день (у середньому на учня)', kidDays ? r1(totM / kidDays) : 0],
    ['Хвилин усього, всі учні', totM]
  ];
  sh.getRange(1, 1, top.length, 2).setValues(top);
  sh.getRange(1, 1).setFontWeight('bold').setFontSize(14);
  var head = ['Учень', 'Клас', 'Версія', 'Перший день', 'Останній день', 'Днів заходив', 'Запусків усього', 'Хвилин усього', 'Запусків на день', 'Хвилин на день', 'Сьогодні запусків', 'Сьогодні хвилин', 'Рівень', 'Досвід'];
  list.sort(function (a, b) { return b.m - a.m; });
  var body = list.map(function (p) {
    return [p.name, p.cls, "'" + p.v, p.first, p.last, p.days, p.n, p.m, p.days ? r1(p.n / p.days) : 0, p.days ? r1(p.m / p.days) : 0, p.tn, p.tm, p.lvl, p.xp];
  });
  var at = top.length + 2;
  sh.getRange(at, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#FFE7A8');
  if (body.length) sh.getRange(at + 1, 1, body.length, head.length).setValues(body);
  at += body.length + 3;
  var days = Object.keys(byDay).sort().reverse().slice(0, 60);
  sh.getRange(at, 1, 1, 4).setValues([['Дата', 'Учнів заходило', 'Запусків', 'Хвилин']]).setFontWeight('bold').setBackground('#D9ECFF');
  if (days.length) sh.getRange(at + 1, 1, days.length, 4).setValues(days.map(function (k) { return [k, byDay[k].kids, byDay[k].n, byDay[k].m]; }));
  sh.autoResizeColumns(1, head.length);
}

// Статистика для тестового режиму додатку: лише з кодом доступу (аркуш «Налаштування», клітинка B2).
function statsKey_() {
  var sh = tab_('Налаштування', ['Чат увімкнено', 'ТАК']);
  if (String(sh.getRange(2, 1).getValue()) !== 'Код статистики') sh.getRange(2, 1).setValue('Код статистики');
  var k = String(sh.getRange(2, 2).getValue()).replace(/^'/, '').trim();
  if (!/^\d{6}$/.test(k)) { k = String(100000 + Math.floor(Math.random() * 900000)); sh.getRange(2, 2).setValue("'" + k); }
  return k;
}
function stats_(p) {
  if (String(p.key || '') !== statsKey_()) return {ok:false, why:'key'};
  var S = statsData_();
  var kids = S.list.map(function (x) {
    return {name: x.name, cls: String(x.cls), v: String(x.v), first: x.first, last: x.last, days: x.days, n: x.n, m: x.m, tn: x.tn, tm: x.tm, lvl: x.lvl, xp: x.xp};
  }).sort(function (a, b) { return b.m - a.m; });
  var days = Object.keys(S.byDay).sort().reverse().slice(0, 30).map(function (k) { var b = S.byDay[k]; return {d: k, kids: b.kids, n: b.n, m: b.m}; });
  return {ok:true, at: new Date().toISOString(), today: S.today,
    total: kids.length,
    todayKids: kids.filter(function (x) { return x.last === S.today; }).length,
    weekKids: kids.filter(function (x) { return x.last >= S.week; }).length,
    avgN: S.kidDays ? r1(S.totN / S.kidDays) : 0, avgM: S.kidDays ? r1(S.totM / S.kidDays) : 0, totM: S.totM,
    kids: kids, days: days};
}
