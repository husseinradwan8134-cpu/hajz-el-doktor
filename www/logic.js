// Pure logic for «حجز الدكتور» — shared by the app and node tests.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HajzLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  function validPhone(p) { return /^01[0-9]{9}$/.test(String(p || '').trim()); }
  // Triple name: at least three name parts, each at least two letters.
  function validTripleName(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    return parts.length >= 3 && parts.every(function (p) { return p.replace(/[^\p{L}]/gu, '').length >= 2; });
  }
  // Guests and signed-out users browse only; booking needs a patient account.
  function canBook(user, profile) {
    if (!user) return { ok: false, reason: 'login' };
    if (user.isAnonymous) return { ok: false, reason: 'guest' };
    if (!profile) return { ok: false, reason: 'login' };
    if (profile.role !== 'patient') return { ok: false, reason: 'doctor' };
    return { ok: true, reason: '' };
  }
  function phoneToEmail(p) { return String(p).trim() + '@hajzeldoktor.app'; }

  function parseTime(t) { // "HH:MM" -> minutes
    var m = /^([0-9]{1,2}):([0-9]{2})$/.exec(String(t || ''));
    if (!m) return null;
    var h = +m[1], min = +m[2];
    if (h > 23 || min > 59) return null;
    return h * 60 + min;
  }
  function fmtTime(mins) {
    mins = ((mins % 1440) + 1440) % 1440;
    var h = Math.floor(mins / 60), m = mins % 60;
    var suffix = h < 12 ? 'صباحاً' : 'مساءً';
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + (m < 10 ? '0' : '') + m + ' ' + suffix;
  }
  function dateKey(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function isWorkingDay(doctor, dateObj) {
    var days = doctor.workingDays;
    if (!days || !days.length) return true; // all week default
    return days.indexOf(dateObj.getDay()) !== -1;
  }
  // Next N bookable dates (today included if working day), as {key, date, label}
  function bookableDates(doctor, fromDate, count) {
    var out = [], d = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    for (var i = 0; i < 60 && out.length < (count || 14); i++) {
      if (isWorkingDay(doctor, d)) {
        out.push({ key: dateKey(d), day: d.getDay(), label: DAY_NAMES[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1) });
      }
      d.setDate(d.getDate() + 1);
    }
    return out;
  }
  // First booking is at doctor arrival time; each next adds minutesPerPatient.
  function approxMinutes(doctor, ticket) {
    var arrival = parseTime(doctor.arrivalTime);
    if (arrival === null) arrival = parseTime(doctor.openTime) || 17 * 60;
    var per = Math.max(1, doctor.minutesPerPatient || 15);
    return arrival + Math.max(0, (ticket || 1) - 1) * per;
  }
  function aheadCount(bookings, myTicket) {
    return bookings.filter(function (b) {
      return b.ticket < myTicket && (b.status === 'waiting' || b.status === 'called');
    }).length;
  }
  function makeCode(rand) {
    var chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', s = '';
    var r = rand || Math.random;
    for (var i = 0; i < 6; i++) s += chars[Math.floor(r() * chars.length)];
    return s;
  }
  function searchDoctors(doctors, q) {
    q = String(q || '').trim().toLowerCase();
    if (!q) return doctors.slice();
    return doctors.filter(function (d) {
      return [d.name, d.phone, d.specialty, d.clinic, d.address].join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }
  function searchPatients(bookings, q) {
    q = String(q || '').trim().toLowerCase();
    if (!q) return bookings.slice();
    return bookings.filter(function (b) {
      return [b.patientName, b.patientPhone, b.patientAltPhone].join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }
  function ratingAvg(ratings) {
    if (!ratings.length) return { avg: 0, count: 0 };
    var sum = ratings.reduce(function (a, r) { return a + (r.stars || 0); }, 0);
    return { avg: Math.round((sum / ratings.length) * 10) / 10, count: ratings.length };
  }
  // Minutes from now until approx turn time today; null if not today.
  function minutesUntilTurn(doctor, ticket, bookingDateKey, now) {
    if (bookingDateKey !== dateKey(now)) return null;
    var turn = approxMinutes(doctor, ticket);
    var nowMins = now.getHours() * 60 + now.getMinutes();
    return turn - nowMins;
  }

  // True when remote version (semver and/or versionCode) is newer than current.
  function isNewerVersion(curVer, curCode, remote) {
    if (!remote) return false;
    if (remote.versionCode && curCode && +remote.versionCode > +curCode) return true;
    var a = String(curVer || '0').split('.').map(Number);
    var b = String(remote.latestVersion || remote.version || '0').split('.').map(Number);
    for (var i = 0; i < 3; i++) {
      if ((b[i] || 0) > (a[i] || 0)) return true;
      if ((b[i] || 0) < (a[i] || 0)) return false;
    }
    return false;
  }

  // Update postponement: mandatory once 5 days passed since first seen.
  function updateMandatory(firstSeenMs, nowMs) {
    if (!firstSeenMs) return false;
    return (nowMs - firstSeenMs) >= 5 * 24 * 60 * 60 * 1000;
  }

  function fmtPrice(n) {
    var v = Number(n);
    if (!isFinite(v)) return '';
    return (Math.round(v * 100) / 100).toString().replace(/\.0+$/, '') + ' ج.م';
  }
  var VISIT_TYPES = [
    { key: 'exam', label: 'كشف', field: 'priceExam' },
    { key: 'consult', label: 'استشارة', field: 'priceConsult' },
    { key: 'followup', label: 'إعادة', field: 'priceFollowup' }
  ];
  function visitPrice(doctor, typeKey) {
    var t = VISIT_TYPES.filter(function (x) { return x.key === typeKey; })[0] || VISIT_TYPES[0];
    var v = doctor ? Number(doctor[t.field]) : NaN;
    return isFinite(v) ? v : null;
  }
  function visitLabel(typeKey) {
    var t = VISIT_TYPES.filter(function (x) { return x.key === typeKey; })[0];
    return t ? t.label : 'كشف';
  }
  return {
    DAY_NAMES: DAY_NAMES, validPhone: validPhone, validTripleName: validTripleName,
    canBook: canBook, phoneToEmail: phoneToEmail,
    parseTime: parseTime, fmtTime: fmtTime, dateKey: dateKey, isWorkingDay: isWorkingDay,
    bookableDates: bookableDates, approxMinutes: approxMinutes, aheadCount: aheadCount,
    makeCode: makeCode, searchDoctors: searchDoctors, searchPatients: searchPatients,
    ratingAvg: ratingAvg, minutesUntilTurn: minutesUntilTurn, isNewerVersion: isNewerVersion, updateMandatory: updateMandatory, fmtPrice: fmtPrice, VISIT_TYPES: VISIT_TYPES, visitPrice: visitPrice, visitLabel: visitLabel
  };
});
