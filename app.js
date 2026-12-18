(function (root) {
  'use strict';

  var MS_PER_DAY = 86400000;
  var MAX_PEOPLE = 50;
  var MAX_NAME = 40;

  function isLeap(y) {
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  }

  // m = 1..12
  function daysInMonth(y, m) {
    return [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  }

  function isValid(y, m, d) {
    return Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d) &&
      y >= 1000 && y <= 9999 && m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
  }

  // Tage seit 01.01.1970, immer in UTC gerechnet -> keine Sommerzeit-Fehler
  function toDayNumber(y, m, d) {
    var t = new Date(0);
    t.setUTCFullYear(y, m - 1, d);
    return Math.round(t.getTime() / MS_PER_DAY);
  }

  // Text "TT.MM.JJJJ" -> {ok, y, m, d} oder {ok:false, error}
  function parseDate(text) {
    var match = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(String(text).trim());
    if (!match) {
      return { ok: false, error: 'Bitte das Datum so eingeben: TT.MM.JJJJ' };
    }
    var d = parseInt(match[1], 10);
    var m = parseInt(match[2], 10);
    var y = parseInt(match[3], 10);
    if (!isValid(y, m, d)) {
      return { ok: false, error: 'Dieses Datum gibt es nicht.' };
    }
    return { ok: true, y: y, m: m, d: d };
  }

  // Tippen: nur Ziffern -> automatisch Punkte einfügen
  function formatTyping(raw) {
    // Wer die Punkte selbst tippt (oder einfügt), den lassen wir in Ruhe
    if (/^\d{1,2}\.\d{1,2}\.\d{0,4}$/.test(raw)) {
      return raw;
    }
    var digits = String(raw).replace(/\D/g, '').slice(0, 8);
    var out = digits.slice(0, 2);
    if (digits.length > 2) out += '.' + digits.slice(2, 4);
    if (digits.length > 4) out += '.' + digits.slice(4, 8);
    return out;
  }

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function formatDate(p) {
    return pad2(p.d) + '.' + pad2(p.m) + '.' + p.y;
  }

  function addMonthsClamped(p, n) {
    var total = p.y * 12 + (p.m - 1) + n;
    var ny = Math.floor(total / 12);
    var nm = (total % 12) + 1;
    return { y: ny, m: nm, d: Math.min(p.d, daysInMonth(ny, nm)) };
  }

  // Jahre, Monate, Tage zwischen zwei Daten (start <= end)
  function breakdown(start, end) {
    var months = (end.y - start.y) * 12 + (end.m - start.m);
    var cand = addMonthsClamped(start, months);
    if (toDayNumber(cand.y, cand.m, cand.d) > toDayNumber(end.y, end.m, end.d)) {
      months -= 1;
      cand = addMonthsClamped(start, months);
    }
    return {
      years: Math.floor(months / 12),
      months: months % 12,
      days: toDayNumber(end.y, end.m, end.d) - toDayNumber(cand.y, cand.m, cand.d)
    };
  }

  // Der Starttag wird NICHT mitgezählt: 01.01. bis 02.01. = 1 Tag
  function compute(start, end) {
    var s = toDayNumber(start.y, start.m, start.d);
    var e = toDayNumber(end.y, end.m, end.d);
    var future = s > e;
    var a = future ? end : start;
    var b = future ? start : end;
    return {
      days: Math.abs(e - s),
      future: future,
      ymd: breakdown(a, b)
    };
  }

  // ---- Personenliste ----

  function newId() {
    return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // Macht aus beliebigen gespeicherten Daten einen sauberen Zustand (höchstens 50 Personen)
  function sanitizeState(raw) {
    var out = { people: [], selectedId: null };
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.people)) return out;
    var seen = {};
    for (var i = 0; i < raw.people.length && out.people.length < MAX_PEOPLE; i++) {
      var p = raw.people[i];
      if (!p || typeof p !== 'object') continue;
      var id = (typeof p.id === 'string' && p.id && !seen[p.id]) ? p.id : newId();
      while (seen[id]) id = newId();
      seen[id] = true;
      out.people.push({
        id: id,
        name: (typeof p.name === 'string' ? p.name : '').slice(0, MAX_NAME),
        birth: (typeof p.birth === 'string' ? p.birth : '').slice(0, 10)
      });
    }
    if (typeof raw.selectedId === 'string' && seen[raw.selectedId]) {
      out.selectedId = raw.selectedId;
    }
    return out;
  }

  var api = {
    MAX_PEOPLE: MAX_PEOPLE,
    MAX_NAME: MAX_NAME,
    isLeap: isLeap,
    daysInMonth: daysInMonth,
    isValid: isValid,
    toDayNumber: toDayNumber,
    parseDate: parseDate,
    formatTyping: formatTyping,
    formatDate: formatDate,
    breakdown: breakdown,
    compute: compute,
    newId: newId,
    sanitizeState: sanitizeState
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.TageLogik = api;
  }
})(typeof window !== 'undefined' ? window : this);
