// Jolly Statistik – Schnittstelle (API) für die Jolly-App
//
// Einmalig: oben die Funktion "einrichten" auswählen und auf "Ausführen" klicken.
// Der Zugangscode steht danach im Ausführungsprotokoll.
// Code weitergegeben oder verloren? Funktion "neuerZugangscode" ausführen.
//
// Blätter in dieser Tabelle:
//   Spiele      – alle Spiele (Spalte A = ID, Spalte B = Daten)
//   Meta        – Zusatzdaten, z. B. Block-Spiele 2024
//   Papierkorb  – gelöschte Spiele, zum Wiederherstellen einfach zurückkopieren
//   Protokoll   – wann was gespeichert oder gelöscht wurde
//   Sicherung … – tägliche Kopie von "Spiele" (ausgeblendet), die letzten 60 Tage, ältere werden automatisch gelöscht
//   Sprüche     – Spalte A Spieler, B Gewinnen oder Verlieren, C Spruch. Einfach Zeilen ergänzen oder löschen.
//   Bilder      – Spielerbilder (ausgeblendet)
//
// Zusätzlich: jeden Sonntag (4–5 Uhr) eine Kopie der ganzen Tabelle im Drive-Ordner "Jolly Sicherung",
// Kopien älter als 4 Wochen landen im Papierkorb von Drive.

var MAX_JSON = 45000;
var MIN_APP = 28; // ältere App-Versionen dürfen nicht mehr speichern
var API_VER = 2;  // die App warnt, wenn diese Nummer kleiner ist als erwartet
var SICHERUNG = 'Jolly Sicherung'; // Drive-Ordner und Namensanfang der Wochenkopien

// Startbefüllung für das Blatt "Sprüche" (nur beim ersten Anlegen), Zeilen: [Spieler, Gewinnen|Verlieren, Spruch]
var SPRUECHE_START = [];


// ---------- Einrichtung (nur im Editor ausführen) ----------

function einrichten() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('key')) p.setProperty('key', neuerCode_());
  ['Spiele', 'Meta', 'Papierkorb', 'Protokoll'].forEach(blatt_);
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (['taeglicheSicherung', 'woechentlicheSicherung'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('taeglicheSicherung').timeBased().everyDays(1).atHour(4).create();
  ScriptApp.newTrigger('woechentlicheSicherung').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(4).inTimezone('Europe/Vienna').create();
  taeglicheSicherung();
  woechentlicheSicherung();
  console.log('Fertig eingerichtet. Zugangscode für die App: ' + p.getProperty('key'));
}

function neuerZugangscode() {
  var code = neuerCode_();
  PropertiesService.getScriptProperties().setProperty('key', code);
  console.log('Neuer Zugangscode: ' + code + '  (der alte gilt ab sofort nicht mehr)');
}

function taeglicheSicherung() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var name = 'Sicherung ' + Utilities.formatDate(new Date(), 'Europe/Vienna', 'yyyy-MM-dd');
  var alt = ss.getSheetByName(name);
  if (alt) ss.deleteSheet(alt);
  var kopie = blatt_('Spiele').copyTo(ss).setName(name);
  kopie.hideSheet();
  var sicherungen = ss.getSheets().filter(function (s) { return /^Sicherung \d{4}-\d\d-\d\d$/.test(s.getName()); })
    .sort(function (a, b) { return a.getName() < b.getName() ? 1 : -1; });
  sicherungen.slice(60).forEach(function (s) { ss.deleteSheet(s); });
}

function woechentlicheSicherung() {
  var tag = function (d) { return Utilities.formatDate(d, 'Europe/Vienna', 'yyyy-MM-dd'); };
  var heute = tag(new Date()), grenze = tag(new Date(Date.now() - 28 * 864e5));
  var ordner = sicherungsOrdner_();
  var neu = DriveApp.getFileById(SpreadsheetApp.getActiveSpreadsheet().getId()).makeCopy(SICHERUNG + ' ' + heute, ordner);
  // Erst nach der neuen Kopie aufräumen: alte Stände und eine frühere Kopie von heute
  var muster = new RegExp('^' + SICHERUNG + ' (\\d{4}-\\d\\d-\\d\\d)$');
  var dateien = ordner.getFiles();
  while (dateien.hasNext()) {
    var f = dateien.next(), m = muster.exec(f.getName());
    if (m && f.getId() !== neu.getId() && (m[1] < grenze || m[1] === heute)) f.setTrashed(true);
  }
}

// Ordner über die gemerkte ID, damit er auch verschoben werden darf
function sicherungsOrdner_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('ordner');
  if (id) {
    try {
      var o = DriveApp.getFolderById(id);
      if (!o.isTrashed()) return o;
    } catch (e) {}
  }
  var liste = DriveApp.getRootFolder().getFoldersByName(SICHERUNG), ordner = null;
  while (!ordner && liste.hasNext()) { var x = liste.next(); if (!x.isTrashed()) ordner = x; }
  if (!ordner) ordner = DriveApp.createFolder(SICHERUNG);
  p.setProperty('ordner', ordner.getId());
  return ordner;
}

function neuerCode_() {
  var z = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var teile = [];
  for (var t = 0; t < 4; t++) {
    var s = '';
    for (var i = 0; i < 4; i++) {
      var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Math.random() + Date.now());
      s += z.charAt((b[0] & 255) % z.length);
    }
    teile.push(s);
  }
  return teile.join('-');
}

// ---------- Schnittstelle ----------

function doGet() {
  return antwort_({ ok: false, error: 'Diese Adresse ist nur für die Jolly-App.' });
}

function doPost(e) {
  var req;
  try {
    req = JSON.parse(e && e.postData && e.postData.contents || '');
  } catch (err) {
    return antwort_({ ok: false, error: 'format' });
  }
  if (!codeOk_(req && req.key)) {
    Utilities.sleep(1500);
    return antwort_({ ok: false, error: 'auth' });
  }
  try {
    switch (req.action) {
      case 'ping': return antwort_({ ok: true, rev: rev_() });
      case 'rev': return antwort_({ ok: true, rev: rev_() });
      case 'all': return antwort_({ ok: true, rev: rev_(), api: API_VER, games: zeilen_('Spiele'), meta: zeilen_('Meta'), quotes: sprueche_() });
      case 'save':
        // Alte App-Versionen kennen nicht alle Felder (z. B. Zudrehen) und würden sie beim Speichern löschen
        if (!(Number(req.v) >= MIN_APP)) return antwort_({ ok: false, error: 'version' });
        return antwort_({ ok: true, rev: speichern_(req.id, req.game) });
      case 'delete': return antwort_({ ok: true, rev: loeschen_(req.id) });
      case 'bilder': return antwort_({ ok: true, bilder: bilder_() });
      case 'trash': return antwort_({ ok: true, items: papierkorb_() });
      case 'restore': return antwort_({ ok: true, rev: wiederherstellen_(req.id) });
    }
    return antwort_({ ok: false, error: 'action' });
  } catch (err) {
    return antwort_({ ok: false, error: 'fehler', msg: String(err && err.message || err).slice(0, 120) });
  }
}

function antwort_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function codeOk_(k) {
  var soll = PropertiesService.getScriptProperties().getProperty('key');
  if (!soll || typeof k !== 'string' || k.length !== soll.length) return false;
  var d = 0;
  for (var i = 0; i < soll.length; i++) d |= soll.charCodeAt(i) ^ k.charCodeAt(i);
  return d === 0;
}

// ---------- Sprüche ----------

function sprueche_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName('Sprüche');
  if (!s) {
    s = ss.insertSheet('Sprüche');
    s.getRange('A:C').setNumberFormat('@');
    s.appendRow(['Spieler', 'Gewinnen oder Verlieren', 'Spruch']);
    if (SPRUECHE_START.length) s.getRange(2, 1, SPRUECHE_START.length, 3).setValues(SPRUECHE_START);
    s.setFrozenRows(1);
    s.setColumnWidth(3, 420);
  }
  var werte = s.getDataRange().getValues(), out = [];
  for (var i = 1; i < werte.length && out.length < 500; i++) {
    var p = String(werte[i][0] || '').trim(), art = String(werte[i][1] || '').trim().toLowerCase(), t = String(werte[i][2] || '').trim();
    if (!p || !t || p.length > 12) continue;
    var k = /^(gew|sieg|win)/.test(art) ? 'win' : /^(verl|niederl|lose)/.test(art) ? 'lose' : '';
    if (k) out.push({ p: p, k: k, t: t.slice(0, 140) });
  }
  return out;
}

// ---------- Spielerbilder ----------

// Blatt "Bilder": Spalte A Name (sitz1 bis sitz4), Spalte B WebP als Base64
function bilder_() {
  var s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Bilder'), out = {};
  if (!s) return out;
  var w = s.getDataRange().getValues();
  for (var i = 1; i < w.length; i++) if (/^sitz[1-4]$/.test(w[i][0])) out[w[i][0]] = String(w[i][1]);
  return out;
}

// ---------- Daten ----------

function blatt_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName(name);
  if (!s) {
    s = ss.insertSheet(name);
    s.getRange('A:D').setNumberFormat('@');
    if (name === 'Protokoll') s.appendRow(['Zeit', 'Aktion', 'ID']);
    else if (name === 'Papierkorb') s.appendRow(['id', 'daten', 'gelöscht am']);
    else s.appendRow(['id', 'daten']);
  }
  return s;
}

function zeilen_(name) {
  var werte = blatt_(name).getDataRange().getValues();
  var out = [];
  for (var i = 1; i < werte.length; i++) {
    var id = String(werte[i][0] || '').trim();
    if (!/^[A-Za-z0-9_-]{1,60}$/.test(id)) continue;
    try {
      var d = JSON.parse(werte[i][1]);
      if (d && typeof d === 'object') { d.id = id; out.push(d); }
    } catch (e) {}
  }
  return out;
}

function rev_() {
  return Number(PropertiesService.getScriptProperties().getProperty('rev') || 0);
}

function bump_() {
  var r = rev_() + 1;
  PropertiesService.getScriptProperties().setProperty('rev', String(r));
  return r;
}

function pruefeId_(id) {
  id = String(id || '');
  if (!/^[A-Za-z0-9_-]{1,60}$/.test(id)) throw new Error('Ungültige ID');
  return id;
}

function zeileVon_(s, id) {
  var n = s.getLastRow();
  if (n < 2) return -1;
  var ids = s.getRange(2, 1, n - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]).trim() === id) return i + 2;
  return -1;
}

function protokoll_(aktion, id) {
  var s = blatt_('Protokoll');
  s.appendRow([Utilities.formatDate(new Date(), 'Europe/Vienna', 'yyyy-MM-dd HH:mm:ss'), aktion, id]);
  var n = s.getLastRow();
  if (n > 3000) s.deleteRows(2, n - 3000);
}

// Nur bekannte Felder mit gültigen Werten werden gespeichert
function bereinigen_(g) {
  if (!g || typeof g !== 'object') throw new Error('Ungültige Daten');
  var int = function (v, lo, hi) { v = Math.round(Number(v) || 0); return Math.max(lo, Math.min(hi, v)); };
  var players = Array.isArray(g.players) ? g.players.map(function (x) { return String(x).trim(); }) : [];
  if (players.length < 2 || players.length > 8) throw new Error('Spieleranzahl');
  players.forEach(function (p) { if (!/^[0-9A-Za-zÄÖÜäöüß .-]{1,12}$/.test(p)) throw new Error('Spielername'); });
  var n = players.length;
  var reihe = function (r, lo, hi) { return players.map(function (_, i) { return int(r[i], lo, hi); }); };
  var rounds = (Array.isArray(g.rounds) ? g.rounds : []).filter(Array.isArray).slice(0, 80).map(function (r) { return reihe(r, -10000, 10000); });
  var proRunde = function (arr, lo, hi) {
    return rounds.map(function (_, k) { var a = Array.isArray(arr) ? arr[k] : null; return Array.isArray(a) ? reihe(a, lo, hi) : null; });
  };
  var d = {
    players: players,
    rounds: rounds,
    aces: proRunde(g.aces, 0, 20),
    jolly: proRunde(g.jolly, -8, 8),
    jm: proRunde(g.jm, 0, 20),
    pech: proRunde(g.pech, 0, 1),
    zu: rounds.map(function (_, k) { var v = Array.isArray(g.zu) ? Number(g.zu[k]) : -1; return Number.isInteger(v) && v >= 0 && v < n ? v : -1; }),
    hg: rounds.map(function (_, k) { var v = Array.isArray(g.hg) ? Number(g.hg[k]) : -1; return Number.isInteger(v) && v >= 0 && v < n ? v : -1; }),
    ts: (Array.isArray(g.ts) ? g.ts : []).slice(0, 80).map(Number).filter(function (x) { return x > 0 && x < 1e13; }),
    kor: (Array.isArray(g.kor) ? g.kor : []).slice(0, 80).map(Number).filter(function (x) { return Number.isInteger(x) && x >= 0 && x < 80; }),
    nodate: !!g.nodate,
    dealer: Number.isInteger(g.dealer) && g.dealer >= 0 && g.dealer < n ? g.dealer : -1,
    target: int(g.target || 1000, 100, 100000),
    status: g.status === 'done' ? 'done' : 'active',
    date: /^\d{4}-\d\d-\d\d$/.test(g.date) ? g.date : Utilities.formatDate(new Date(), 'Europe/Vienna', 'yyyy-MM-dd'),
    created: Math.max(0, Number(g.created) || 0),
    ended: Math.max(0, Number(g.ended) || 0)
  };
  if (g.sammel && Number.isInteger(g.sammel.k) && g.sammel.k >= 0 && g.sammel.k < rounds.length && Number(g.sammel.n) > 1)
    d.sammel = { k: g.sammel.k, n: int(g.sammel.n, 2, 20) };
  if (typeof g.tbw === 'string' && players.indexOf(g.tbw) >= 0) d.tbw = g.tbw;
  if (typeof g.tbl === 'string' && players.indexOf(g.tbl) >= 0) d.tbl = g.tbl;
  var json = JSON.stringify(d);
  if (json.length > MAX_JSON) throw new Error('Daten zu groß');
  return json;
}

function speichern_(id, game) {
  id = pruefeId_(id);
  bereinigen_(game);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var s = blatt_('Spiele');
    var z = zeileVon_(s, id);
    // Fehlt ein Feld ganz, bleibt der bisher gespeicherte Wert erhalten
    if (z > 0 && game && typeof game === 'object') {
      try {
        var alt = JSON.parse(s.getRange(z, 2, 1, 1).getValues()[0][0]);
        ['zu', 'hg', 'jm', 'aces', 'jolly', 'pech'].forEach(function (f) { if (!Array.isArray(game[f]) && Array.isArray(alt[f])) game[f] = alt[f]; });
      } catch (err) {}
    }
    var json = bereinigen_(game);
    if (z > 0) s.getRange(z, 1, 1, 2).setValues([[id, json]]);
    else s.appendRow([id, json]);
    protokoll_(z > 0 ? 'geändert' : 'neu', id);
    return bump_();
  } finally {
    lock.releaseLock();
  }
}

function loeschen_(id) {
  id = pruefeId_(id);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var s = blatt_('Spiele');
    var z = zeileVon_(s, id);
    if (z > 0) {
      var w = s.getRange(z, 1, 1, 2).getValues()[0];
      blatt_('Papierkorb').appendRow([w[0], w[1], Utilities.formatDate(new Date(), 'Europe/Vienna', 'yyyy-MM-dd HH:mm')]);
      s.deleteRow(z);
      protokoll_('gelöscht', id);
    }
    return bump_();
  } finally {
    lock.releaseLock();
  }
}

// Gelöschte Spiele der letzten 30 Tage, neueste zuerst
function papierkorb_() {
  var w = blatt_('Papierkorb').getDataRange().getValues(), out = [];
  var grenze = Utilities.formatDate(new Date(Date.now() - 30 * 864e5), 'Europe/Vienna', 'yyyy-MM-dd');
  for (var i = w.length - 1; i >= 1 && out.length < 50; i--) {
    var id = String(w[i][0] || '').trim();
    var am = w[i][2] instanceof Date ? Utilities.formatDate(w[i][2], 'Europe/Vienna', 'yyyy-MM-dd HH:mm') : String(w[i][2] || '');
    if (!/^[A-Za-z0-9_-]{1,60}$/.test(id) || am.slice(0, 10) < grenze) continue;
    try {
      var d = JSON.parse(w[i][1]);
      out.push({ id: id, players: Array.isArray(d.players) ? d.players : [], date: String(d.date || ''), n: Array.isArray(d.rounds) ? d.rounds.length : 0, am: am });
    } catch (e) {}
  }
  return out;
}

function wiederherstellen_(id) {
  id = pruefeId_(id);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var s = blatt_('Spiele'), p = blatt_('Papierkorb');
    if (zeileVon_(s, id) > 0) throw new Error('Spiel ist schon vorhanden');
    var n = p.getLastRow(), z = -1;
    if (n >= 2) {
      var ids = p.getRange(2, 1, n - 1, 1).getValues();
      for (var i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]).trim() === id) { z = i + 2; break; }
    }
    if (z < 0) throw new Error('Nicht im Papierkorb');
    var w = p.getRange(z, 1, 1, 2).getValues()[0];
    s.appendRow([w[0], w[1]]);
    p.deleteRow(z);
    protokoll_('wiederhergestellt', id);
    return bump_();
  } finally {
    lock.releaseLock();
  }
}
