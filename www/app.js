'use strict';
/* حجز الدكتور — production web build (Capacitor WebView + hosted page) */
const FIREBASE_CONFIG = {"apiKey": "AIzaSyDStgvHJBTjh2vdNPNYytF414vws2CmAos", "authDomain": "hajz-el-doktor.firebaseapp.com", "projectId": "hajz-el-doktor", "storageBucket": "hajz-el-doktor.firebasestorage.app", "messagingSenderId": "692676094739", "appId": "1:692676094739:web:78c17c3764bd7e3f0e08e6"};
firebase.initializeApp(FIREBASE_CONFIG);
const auth = firebase.auth();
const db = firebase.firestore();
const L = window.HajzLogic;
const $ = (s, r) => (r || document).querySelector(s);
const app = $('#app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nowTs = () => firebase.firestore.FieldValue.serverTimestamp();

let state = {
  user: null, profile: null, isAdmin: false, role: localStorage.getItem('hajz-role') || '',
  view: 'home', searchQ: '', doctors: [], unsubs: [], notifCount: 0, selectedDoctor: null
};

function toast(msg) {
  if (!msg) return;
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => t.hidden = true, 3400);
}
function modal(html) { if (!html) return; $('#modalCard').innerHTML = html; $('#modal').hidden = false; }
function closeModal() { $('#modal').hidden = true; $('#modalCard').innerHTML = ''; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
function loading() { app.innerHTML = '<p style="text-align:center;padding:40px"><svg class="ecg" viewBox="0 0 220 44"><polyline points="0,22 60,22 78,22 90,6 104,38 114,22 220,22"/></svg></p>'; }
function errText(e) {
  const m = { 'auth/email-already-in-use': 'الرقم ده مسجل قبل كده، ادخل بحسابك.',
    'auth/wrong-password': 'الباسورد غلط.', 'auth/user-not-found': 'الرقم ده مش مسجل، اعمل حساب جديد.',
    'auth/invalid-credential': 'الرقم أو الباسورد غلط.', 'auth/weak-password': 'الباسورد قصير، خليه 6 حروف أو أكتر.',
    'auth/operation-not-allowed': 'الدخول كزائر مش مفعّل لسه، سجّل برقمك.',
    'permission-denied': 'مش مسموح، يمكن حسابك محظور أو القواعد لسه ما اتنشرتش.' };
  return m[e && e.code] || ('حصلت مشكلة، حاول تاني. ' + (e && e.message ? '' : ''));
}
function deviceAccounts() { try { return JSON.parse(localStorage.getItem('hajz-accounts') || '[]'); } catch (e) { return []; } }
function rememberAccount(a) {
  const list = deviceAccounts().filter(x => x.uid !== a.uid); list.unshift(a);
  localStorage.setItem('hajz-accounts', JSON.stringify(list.slice(0, 8)));
}
function setChrome(show) {
  $('#topbar').hidden = !show; $('#bottomNav').hidden = !show;
  if (!show) $('#searchBar').hidden = true;
}
function nav(view) {
  state.view = view; state.searchQ = ''; $('#searchInput').value = ''; $('#searchBar').hidden = true;
  document.querySelectorAll('#bottomNav button').forEach(b => b.classList.toggle('on', b.dataset.nav === view));
  render();
}
document.querySelectorAll('#bottomNav button').forEach(b => b.addEventListener('click', () => nav(b.dataset.nav)));
$('#searchBtn').addEventListener('click', () => {
  const bar = $('#searchBar'); bar.hidden = !bar.hidden;
  $('#searchInput').placeholder = state.role === 'doctor' ? 'ابحث باسم المريض أو رقمه' : 'ابحث باسم الدكتور أو رقمه أو تخصصه أو عيادته';
  if (!bar.hidden) $('#searchInput').focus();
});
$('#searchClose').addEventListener('click', () => { $('#searchBar').hidden = true; state.searchQ = ''; render(); });
$('#searchInput').addEventListener('input', e => { state.searchQ = e.target.value; render(true); });

/* ---------- auth / profile ---------- */
async function loadProfile() {
  state.profile = null; state.isAdmin = false;
  if (!state.user) return;
  const [p, a] = await Promise.all([
    db.collection('users').doc(state.user.uid).get().catch(() => null),
    db.collection('admins').doc(state.user.uid).get().catch(() => null)
  ]);
  if (p && p.exists) state.profile = Object.assign({ uid: state.user.uid }, p.data());
  state.isAdmin = !!(a && a.exists);
  if (state.profile) {
    state.role = state.profile.role; localStorage.setItem('hajz-role', state.role);
    rememberAccount({ uid: state.user.uid, name: state.profile.name, phone: state.profile.phone, role: state.profile.role });
  }
}
function banned() { return state.profile && state.profile.banned === true; }

auth.onAuthStateChanged(async user => {
  state.user = user;
  await loadProfile().catch(() => {});
  watchNotifications(); registerPush();
  setTimeout(() => $('#splash').classList.add('gone'), 900);
  if (!state.role) { setChrome(false); return renderRoleChoice(); }
  setChrome(true); render();
});

function renderRoleChoice() {
  setChrome(false); closeModal(); $('#toast').hidden = true;
  app.innerHTML = `<h2 style="text-align:center;margin-top:30px">أنت دكتور ولا مريض؟</h2>
    <div class="big-choice">
      <button id="choosePatient">🧑 أنا مريض</button>
      <button id="chooseDoctor">👨‍⚕️ أنا دكتور</button>
    </div>`;
  $('#choosePatient').onclick = () => { state.role = 'patient'; localStorage.setItem('hajz-role', 'patient'); setChrome(true); nav('home'); };
  $('#chooseDoctor').onclick = () => { state.role = 'doctor'; localStorage.setItem('hajz-role', 'doctor'); setChrome(true); nav('home'); };
}

/* ---------- shared bits ---------- */
function doctorCard(d) {
  const today = new Date();
  const working = L.isWorkingDay(d, today);
  const open = d.isOpen !== false && working && !d.banned;
  const days = (!d.workingDays || !d.workingDays.length) ? 'كل أيام الأسبوع'
    : d.workingDays.slice().sort().map(i => L.DAY_NAMES[i]).join('، ');
  return `<div class="card">
    <div class="flex">${d.photo ? `<img class="avatar" src="${esc(d.photo)}" alt="">` : '<div class="avatar" style="display:grid;place-items:center;font-size:30px">👨‍⚕️</div>'}
      <div><div class="name">د. ${esc(d.name)}</div><div class="muted">${esc(d.specialty || '')} ${d.ratingCount ? '· ⭐ ' + esc(d.ratingAvg) + ' (' + esc(d.ratingCount) + ')' : ''}</div></div>
      <span class="pill ${open ? 'open' : 'closed'}" style="margin-inline-start:auto">${open ? 'فاتح النهاردة' : 'قافل النهاردة'}</span></div>
    <p class="muted" style="margin:10px 0 2px">🏥 ${esc(d.clinic || '')} ${d.address ? '— ' + esc(d.address) : ''}</p>
    <p class="muted" style="margin:2px 0">📅 ${esc(days)} · <span class="spin-clock">🕐</span> العيادة بتفتح ${esc(L.fmtTime(L.parseTime(d.openTime) ?? 0))} والدكتور بيوصل ${esc(L.fmtTime(L.parseTime(d.arrivalTime) ?? 0))}</p>
    ${!open && d.closedReason ? `<p class="pill grey">${esc(d.closedReason)}</p>` : ''}
    ${d.preBookingNote ? `<p class="small">📌 ${esc(d.preBookingNote)}</p>` : ''}
    <button class="btn" data-book="${esc(d.uid)}">احجز دورك</button>
    <div class="row"><button class="btn ghost small" data-rate="${esc(d.uid)}">⭐ التقييمات</button>
    <button class="btn ghost small" data-report="${esc(d.uid)}" data-name="${esc(d.name)}">🚩 بلاغ</button></div>
  </div>`;
}
function bindDoctorCards() {
  app.querySelectorAll('[data-book]').forEach(b => b.onclick = () => openBooking(b.dataset.book));
  app.querySelectorAll('[data-rate]').forEach(b => b.onclick = () => openRatings(b.dataset.rate));
  app.querySelectorAll('[data-report]').forEach(b => b.onclick = () => openReport(b.dataset.report, b.dataset.name));
}
async function fetchDoctors() {
  const snap = await db.collection('doctors').get();
  state.doctors = snap.docs.map(d => Object.assign({ uid: d.id }, d.data())).filter(d => !d.banned);
  return state.doctors;
}

/* ---------- patient ---------- */
async function renderPatientHome(keepSearch) {
  if (!keepSearch) loading();
  let doctors = [];
  try { doctors = await fetchDoctors(); }
  catch (e) { app.innerHTML = `<h2>اختار الدكتور</h2><p class="error">${esc(errText(e))}</p>`; return; }
  const list = L.searchDoctors(doctors, state.searchQ);
  app.innerHTML = `<h2>اختار الدكتور</h2>` +
    (state.user && state.user.isAnonymous ? `<div class="card">إنت داخل كزائر. <button class="btn small black" id="convertGuest">خلي حسابي رسمي</button></div>` : '') +
    (!state.user ? `<button class="btn black" id="guestBtn">الدخول كزائر</button>
      <button class="btn ghost" id="loginBtn">عندي حساب / حساب جديد</button>` : '') +
    (list.length ? list.map(doctorCard).join('') : '<p class="muted">لسه مفيش دكاترة مسجلين، أو مفيش نتيجة للبحث.</p>');
  bindDoctorCards();
  const g = $('#guestBtn'); if (g) g.onclick = guestLogin;
  const lb = $('#loginBtn'); if (lb) lb.onclick = () => renderAuth('patient');
  const cg = $('#convertGuest'); if (cg) cg.onclick = () => renderAuth('patient', true);
}
async function guestLogin() {
  try { await auth.signInAnonymously(); toast('دخلت كزائر'); }
  catch (e) { toast(errText(e)); renderAuth('patient'); }
}
function renderAuth(role, convert) {
  setChrome(true);
  app.innerHTML = `<h2>${convert ? 'خلي حسابك رسمي' : (role === 'doctor' ? 'حساب الدكتور' : 'حساب المريض')}</h2>
    ${role === 'patient' && !convert ? '<button class="btn black" id="guestBtn2">الدخول كزائر</button>' : ''}
    <label>الاسم</label><input id="fName" autocomplete="name" placeholder="اسمك">
    <label>رقم الموبايل (11 رقم)</label><input id="fPhone" inputmode="numeric" maxlength="11" placeholder="01xxxxxxxxx">
    <label>الباسورد</label><input id="fPass" type="password" placeholder="6 حروف أو أكتر">
    ${role === 'doctor' ? doctorFieldsHtml({}) : ''}
    <button class="btn" id="registerBtn">${convert ? 'اعمل حسابي الرسمي' : 'اعمل حساب جديد'}</button>
    ${convert ? '' : '<button class="btn ghost" id="loginBtn2">عندي حساب، ادخل</button>'}
    <p class="error" id="authErr"></p>`;
  bindDayPicker();
  const g = $('#guestBtn2'); if (g) g.onclick = guestLogin;
  $('#registerBtn').onclick = () => doRegister(role, convert);
  const lb = $('#loginBtn2'); if (lb) lb.onclick = () => doLogin(role);
}
function readAuthFields() {
  const name = $('#fName').value.trim(), phone = $('#fPhone').value.trim(), pass = $('#fPass').value;
  if (!name) throw new Error('اكتب اسمك.');
  if (!L.validPhone(phone)) throw new Error('رقم الموبايل لازم يكون 11 رقم ويبدأ بـ01.');
  if (pass.length < 6) throw new Error('الباسورد لازم 6 حروف أو أكتر.');
  return { name, phone, pass };
}
async function doRegister(role, convert) {
  try {
    const f = readAuthFields();
    const cred = firebase.auth.EmailAuthProvider.credential(L.phoneToEmail(f.phone), f.pass);
    let uid;
    if (convert && state.user && state.user.isAnonymous) {
      uid = (await state.user.linkWithCredential(cred)).user.uid; // bookings keep same uid
    } else {
      uid = (await auth.createUserWithEmailAndPassword(L.phoneToEmail(f.phone), f.pass)).user.uid;
    }
    const profile = { role, name: f.name, phone: f.phone, photo: '', banned: false, createdAt: nowTs() };
    await db.collection('users').doc(uid).set(profile, { merge: true });
    if (role === 'doctor') await saveDoctorDoc(uid, f);
    state.role = role; localStorage.setItem('hajz-role', role);
    await loadProfile(); toast('أهلاً يا ' + f.name); nav('home');
  } catch (e) { $('#authErr').textContent = e.message && !e.code ? e.message : errText(e); }
}
async function doLogin(role) {
  try {
    const phone = $('#fPhone').value.trim(), pass = $('#fPass').value;
    if (!L.validPhone(phone)) throw new Error('رقم الموبايل لازم يكون 11 رقم ويبدأ بـ01.');
    await auth.signInWithEmailAndPassword(L.phoneToEmail(phone), pass);
    await loadProfile();
    if (banned()) { toast('حسابك محظور، كلم إدارة التطبيق.'); }
    nav('home');
  } catch (e) { $('#authErr').textContent = e.message && !e.code ? e.message : errText(e); }
}
function doctorFieldsHtml(d) {
  const days = d.workingDays || [];
  return `<label>التخصص</label><input id="fSpecialty" value="${esc(d.specialty || '')}" placeholder="باطنة، أطفال، أسنان…">
  <label>اسم العيادة</label><input id="fClinic" value="${esc(d.clinic || '')}">
  <label>عنوان العيادة</label><input id="fAddress" value="${esc(d.address || '')}">
  <label>أيام الشغل (سيبها فاضية = الأسبوع كله)</label>
  <div class="days" id="dayPicker">${L.DAY_NAMES.map((n, i) =>
    `<button type="button" data-day="${i}" class="${days.includes(i) ? 'on' : ''}">${n}</button>`).join('')}</div>
  <div class="row"><div><label>العيادة بتفتح الساعة</label><input id="fOpen" type="time" value="${esc(d.openTime || '17:00')}"></div>
  <div><label>بتوصل العيادة الساعة كام بالظبط؟</label><input id="fArrival" type="time" value="${esc(d.arrivalTime || '18:00')}"></div></div>
  <label>كل مريض بيقعد عندك كام دقيقة؟</label><input id="fMinutes" type="number" min="1" max="120" value="${esc(d.minutesPerPatient || 15)}">`;
}
function bindDayPicker() {
  const p = $('#dayPicker'); if (!p) return;
  p.querySelectorAll('button').forEach(b => b.onclick = () => b.classList.toggle('on'));
}
function readDoctorFields() {
  const days = [...document.querySelectorAll('#dayPicker button.on')].map(b => +b.dataset.day);
  return {
    specialty: $('#fSpecialty').value.trim(), clinic: $('#fClinic').value.trim(),
    address: $('#fAddress').value.trim(), workingDays: days,
    openTime: $('#fOpen').value || '17:00', arrivalTime: $('#fArrival').value || '18:00',
    minutesPerPatient: Math.max(1, +$('#fMinutes').value || 15)
  };
}
async function saveDoctorDoc(uid, f) {
  const extra = readDoctorFields();
  await db.collection('doctors').doc(uid).set(Object.assign({
    name: f.name, phone: f.phone, photo: (state.profile && state.profile.photo) || '',
    isOpen: true, closedReason: '', preBookingNote: '', banned: false, updatedAt: nowTs()
  }, extra), { merge: true });
}

async function openBooking(doctorUid) {
  if (!state.user) { toast('ادخل الأول، حتى لو كزائر.'); return renderAuth('patient'); }
  if (banned()) return toast('حسابك محظور.');
  const d = state.doctors.find(x => x.uid === doctorUid) ||
    Object.assign({ uid: doctorUid }, (await db.collection('doctors').doc(doctorUid).get()).data());
  state.selectedDoctor = d;
  const dates = L.bookableDates(d, new Date(), 14);
  modal(`<h2>احجز عند د. ${esc(d.name)}</h2>
    ${d.preBookingNote ? `<p class="pill grey">📌 ${esc(d.preBookingNote)}</p>` : ''}
    <label>اسم المريض</label><input id="bName" value="${esc(state.profile ? state.profile.name : '')}">
    <label>رقم الموبايل</label><input id="bPhone" inputmode="numeric" maxlength="11" value="${esc(state.profile ? state.profile.phone : '')}">
    <label>اليوم</label><select id="bDate">${dates.map(x => `<option value="${x.key}">${x.label}</option>`).join('')}</select>
    <p class="muted small">أول حجز بيكون في معاد وصول الدكتور ${esc(L.fmtTime(L.parseTime(d.arrivalTime) ?? 0))}، وهنبعتلك تنبيه قبل دورك بحوالي 10 دقايق.</p>
    <button class="btn" id="confirmBook">احجز دوري</button>
    <button class="btn ghost" onclick="closeModal()">إلغاء</button>
    <p class="error" id="bookErr"></p>`);
  $('#confirmBook').onclick = async () => {
    try {
      const name = $('#bName').value.trim(), phone = $('#bPhone').value.trim(), date = $('#bDate').value;
      if (!name) throw new Error('اكتب اسم المريض.');
      if (!L.validPhone(phone)) throw new Error('رقم الموبايل لازم يكون 11 رقم ويبدأ بـ01.');
      const booking = await createBooking(d, name, phone, date);
      showTicket(d, booking);
    } catch (e) { $('#bookErr').textContent = e.message && !e.code ? e.message : errText(e); }
  };
}
async function createBooking(d, name, phone, date) {
  const counterRef = db.collection('counters').doc(d.uid + '_' + date);
  const bookingRef = db.collection('bookings').doc();
  const code = L.makeCode();
  const ticket = await db.runTransaction(async tx => {
    const c = await tx.get(counterRef);
    const next = (c.exists ? c.data().count : 0) + 1;
    tx.set(counterRef, { doctorUid: d.uid, date, count: next }, { merge: true });
    tx.set(bookingRef, {
      doctorUid: d.uid, doctorName: d.name, patientUid: state.user.uid,
      patientName: name, patientPhone: phone, date, ticket: next, code,
      status: 'waiting', notified10: false, createdAt: nowTs()
    });
    return next;
  });
  return { id: bookingRef.id, ticket, code, date, patientName: name };
}
async function showTicket(d, b) {
  const snap = await db.collection('bookings').where('doctorUid', '==', d.uid).where('date', '==', b.date).get().catch(() => null);
  const all = snap ? snap.docs.map(x => x.data()) : [];
  const ahead = L.aheadCount(all, b.ticket);
  modal(`<div class="ticket"><div>تذكرة دورك عند د. ${esc(d.name)}</div>
    <div class="num">${b.ticket}</div>
    <div>${b.ticket === 1 ? 'إنت أول حجز، ومعادك هو معاد وصول الدكتور' : 'فاضل قدامك ' + ahead + '، ومعادك التقريبي'} ${esc(L.fmtTime(L.approxMinutes(d, b.ticket)))}</div>
    <p>يوم ${esc(b.date)}</p><p>كود الحجز</p><div class="code">${esc(b.code)}</div>
    <p class="muted small">هنبعتلك تنبيه قبل دورك بحوالي 10 دقايق.</p></div>
    <button class="btn" onclick="closeModal();nav('history')">تمام</button>`);
}
async function renderHistory() {
  if (!state.user) { app.innerHTML = '<h2>سجل الحجوزات</h2><p class="muted">ادخل الأول عشان تشوف حجوزاتك.</p>'; return; }
  loading();
  const field = state.role === 'doctor' ? 'doctorUid' : 'patientUid';
  const snap = await db.collection('bookings').where(field, '==', state.user.uid).get().catch(e => null);
  if (!snap) { app.innerHTML = '<h2>سجل الحجوزات</h2><p class="error">مش قادر أجيب الحجوزات دلوقتي.</p>'; return; }
  const rows = snap.docs.map(d => Object.assign({ id: d.id }, d.data()))
    .sort((a, b) => (b.date + b.ticket).localeCompare(a.date + a.ticket));
  const statusAr = { waiting: 'منتظر', called: 'دورك دلوقتي', done: 'تم الكشف', noshow: 'لم يحضر', cancelled: 'اتلغى' };
  app.innerHTML = '<h2>سجل الحجوزات</h2>' + (rows.length ? rows.map(b => `<div class="card">
    <div class="name">${state.role === 'doctor' ? esc(b.patientName) : 'د. ' + esc(b.doctorName)} — رقم ${b.ticket}</div>
    <p class="muted">${esc(b.date)} · ${esc(statusAr[b.status] || b.status)} · كود ${esc(b.code)}</p>
    ${b.status === 'waiting' ? `<button class="btn ghost small" data-cancel="${b.id}">إلغاء الحجز</button>` : ''}
  </div>`).join('') : '<p class="muted">مفيش حجوزات لسه.</p>') +
  `<div class="card"><h3>عندك كود حجز؟</h3><label>اكتب الكود</label><input id="codeInput" style="text-transform:uppercase">
   <button class="btn black small" id="codeBtn">شوف الحجز</button><div id="codeResult"></div></div>`;
  app.querySelectorAll('[data-cancel]').forEach(btn => btn.onclick = async () => {
    await db.collection('bookings').doc(btn.dataset.cancel).update({ status: 'cancelled' });
    toast('اتلغى الحجز'); renderHistory();
  });
  $('#codeBtn').onclick = async () => {
    const code = $('#codeInput').value.trim().toUpperCase();
    const q = await db.collection('bookings').where('code', '==', code).limit(1).get().catch(() => null);
    $('#codeResult').innerHTML = q && !q.empty
      ? (() => { const b = q.docs[0].data(); return `<p>د. ${esc(b.doctorName)} — رقم ${b.ticket} — ${esc(b.date)} — ${esc(statusAr[b.status] || b.status)}</p>`; })()
      : '<p class="error">الكود ده مش موجود أو مش بتاعك.</p>';
  };
}

/* ---------- doctor ---------- */
async function myDoctorDoc() {
  const s = await db.collection('doctors').doc(state.user.uid).get();
  return s.exists ? Object.assign({ uid: state.user.uid }, s.data()) : null;
}
async function renderDoctorHome(keepSearch) {
  if (!state.user || !state.profile || state.profile.role !== 'doctor') return renderAuth('doctor');
  if (!keepSearch) loading();
  const d = await myDoctorDoc().catch(() => null);
  if (!d) { app.innerHTML = '<h2>لوحة تحكم الدكتور</h2><p class="muted">كمّل بيانات عيادتك من حسابي.</p>'; return; }
  const today = L.dateKey(new Date());
  const snap = await db.collection('bookings').where('doctorUid', '==', d.uid).get().catch(() => null);
  const all = snap ? snap.docs.map(x => Object.assign({ id: x.id }, x.data())) : [];
  const todays = all.filter(b => b.date === today).sort((a, b) => a.ticket - b.ticket);
  const waiting = todays.filter(b => b.status === 'waiting');
  const upcoming = all.filter(b => b.date > today && b.status === 'waiting').sort((a, b) => a.date.localeCompare(b.date));
  const shown = L.searchPatients(todays, state.searchQ);
  app.innerHTML = `<h2 style="font-size:19px">لوحة تحكم الدكتور — د. ${esc(d.name)}</h2>
    ${upcoming.length ? `<div class="card">📅 عندك حجز جاي: ${upcoming.length} حجز، أولهم ${esc(upcoming[0].date)} باسم ${esc(upcoming[0].patientName)}</div>` : ''}
    <div class="stats">
      <div class="card"><b>${todays.filter(b => b.status !== 'cancelled').length}</b>حجوزات النهاردة</div>
      <div class="card"><b>${waiting.length}</b>المنتظرين بالترتيب</div>
      <div class="card"><b>${todays.filter(b => b.status === 'done').length}</b>جه وخلص</div>
      <div class="card"><b>${todays.filter(b => b.status === 'cancelled').length}</b>لغوا الحجز</div>
      <div class="card"><b>${todays.filter(b => b.status === 'noshow').length}</b>لم يحضروا</div>
      <div class="card"><b>${(todays.find(b => b.status === 'called') || {}).ticket || '—'}</b>الدور دلوقتي</div>
    </div>
    <button class="btn" id="callNext" ${waiting.length ? '' : 'disabled'}>ابدأ ونادي اللي بعده</button>
    <div class="row">
      <button class="btn black small" id="announceBtn">📣 أنا متاح النهاردة</button>
      <button class="btn ghost small" id="editSchedule">عدّل مواعيدك</button>
    </div>
    <div class="row">
      <button class="btn ghost small" id="walkinBtn">ضيف حجز من العيادة</button>
      <button class="btn ghost small" id="toggleOpen">${d.isOpen === false ? 'افتح الحجز' : 'اقفل الحجز'}</button>
    </div>
    <h3>المنتظرين بالترتيب (${waiting.length})</h3>
    ${shown.length ? shown.map(b => `<div class="card flex"><div style="flex:1">
      <div class="name">${b.ticket}. ${esc(b.patientName)}</div>
      <div class="muted">${esc(b.patientPhone)} · ${esc(b.status)} · حوالي ${esc(L.fmtTime(L.approxMinutes(d, b.ticket)))}</div></div>
      ${b.status === 'waiting' || b.status === 'called' ? `<div>
        <button class="btn small" data-done="${b.id}">خلص</button>
        <button class="btn ghost small" data-noshow="${b.id}">لم يحضر</button></div>` : ''}
    </div>`).join('') : '<p class="muted">مفيش حد منتظر.</p>'}`;
  $('#callNext').onclick = async () => {
    const next = waiting[0]; if (!next) return;
    await db.collection('bookings').doc(next.id).update({ status: 'called' });
    await notify(next.patientUid, 'دورك دلوقتي', 'د. ' + d.name + ' بينادي عليك، رقمك ' + next.ticket, next.id);
    toast('ناديت رقم ' + next.ticket); renderDoctorHome();
  };
  app.querySelectorAll('[data-done]').forEach(b => b.onclick = async () => { await db.collection('bookings').doc(b.dataset.done).update({ status: 'done' }); renderDoctorHome(); });
  app.querySelectorAll('[data-noshow]').forEach(b => b.onclick = async () => { await db.collection('bookings').doc(b.dataset.noshow).update({ status: 'noshow' }); renderDoctorHome(); });
  $('#announceBtn').onclick = () => sendAnnouncement(d, todays, 'دكتور ' + d.name + ' سيكون متاح اليوم');
  $('#editSchedule').onclick = () => renderDoctorSettings(d);
  $('#walkinBtn').onclick = () => walkin(d, today);
  $('#toggleOpen').onclick = () => toggleOpen(d);
}
async function notify(toUid, title, body, bookingId) {
  if (!toUid || toUid.startsWith('guest:')) return;
  await db.collection('notifications').add({ toUid, title, body, bookingId: bookingId || '', read: false, createdAt: nowTs() }).catch(() => {});
}
function sendAnnouncement(d, todays, preset) {
  modal(`<h2>ابعت إشعار للي حاجزين</h2>
    <label>نص الإشعار</label><textarea id="annText">${esc(preset || '')}</textarea>
    <label>هتكون موجود الساعة كام؟ (اختياري)</label><input id="annTime" type="time">
    <button class="btn" id="annSend">ابعت الإشعار</button>
    <button class="btn ghost" onclick="closeModal()">إلغاء</button>`);
  $('#annSend').onclick = async () => {
    let text = $('#annText').value.trim();
    const t = $('#annTime').value;
    if (t) text += ' — هكون موجود الساعة ' + L.fmtTime(L.parseTime(t));
    if (!text) return toast('اكتب نص الإشعار.');
    const targets = [...new Set(todays.filter(b => b.status === 'waiting' || b.status === 'called').map(b => b.patientUid))];
    await Promise.all(targets.map(uid => notify(uid, 'إشعار من د. ' + d.name, text)));
    closeModal(); toast('تم إرسال الإشعار، وصل لـ ' + targets.length + ' مريض');
  };
}
function walkin(d, today) {
  modal(`<h2>حجز من العيادة</h2><label>اسم المريض</label><input id="wName">
    <label>رقم الموبايل</label><input id="wPhone" inputmode="numeric" maxlength="11">
    <button class="btn" id="wSave">ضيف الحجز</button><button class="btn ghost" onclick="closeModal()">إلغاء</button>
    <p class="error" id="wErr"></p>`);
  $('#wSave').onclick = async () => {
    try {
      const name = $('#wName').value.trim(), phone = $('#wPhone').value.trim();
      if (!name || !L.validPhone(phone)) throw new Error('اكتب الاسم ورقم موبايل 11 رقم.');
      const counterRef = db.collection('counters').doc(d.uid + '_' + today);
      const ref = db.collection('bookings').doc();
      const ticket = await db.runTransaction(async tx => {
        const c = await tx.get(counterRef); const next = (c.exists ? c.data().count : 0) + 1;
        tx.set(counterRef, { doctorUid: d.uid, date: today, count: next }, { merge: true });
        tx.set(ref, { doctorUid: d.uid, doctorName: d.name, patientUid: 'walkin:' + phone, patientName: name,
          patientPhone: phone, date: today, ticket: next, code: L.makeCode(), status: 'waiting', walkin: true, createdAt: nowTs() });
        return next;
      });
      closeModal(); toast('اتضاف برقم ' + ticket); renderDoctorHome();
    } catch (e) { $('#wErr').textContent = e.message; }
  };
}
function toggleOpen(d) {
  if (d.isOpen === false) {
    db.collection('doctors').doc(d.uid).update({ isOpen: true, closedReason: '' }).then(() => { toast('الحجز اتفتح'); renderDoctorHome(); });
    return;
  }
  modal(`<h2>اقفل الحجز</h2><label>سبب القفل (هيظهر للمرضى)</label>
    <input id="closeReason" placeholder="مسافر النهاردة، هرجع بكره الساعة 5">
    <button class="btn" id="closeSave">اقفل الحجز</button><button class="btn ghost" onclick="closeModal()">إلغاء</button>`);
  $('#closeSave').onclick = async () => {
    await db.collection('doctors').doc(d.uid).update({ isOpen: false, closedReason: $('#closeReason').value.trim() });
    closeModal(); toast('الحجز اتقفل'); renderDoctorHome();
  };
}
function renderDoctorSettings(d) {
  app.innerHTML = `<h2>إعدادات العيادة والجدول</h2>
    <label>الاسم</label><input id="fName" value="${esc(d.name)}">
    <label>رقم الموبايل</label><input id="fPhone" value="${esc(d.phone)}" maxlength="11">
    ${doctorFieldsHtml(d)}
    <button class="btn" id="saveSettings">احفظ</button>
    <h3>ملاحظة قبل الحجز</h3>
    <textarea id="preNote" placeholder="مثال: هات التحاليل معاك">${esc(d.preBookingNote || '')}</textarea>
    <div class="row"><button class="btn black small" id="saveNote">احفظ الملاحظة</button>
    <button class="btn ghost small" id="removeNote">شيل الملاحظة</button></div>
    <h3>إشعار للي حاجزين النهاردة</h3>
    <button class="btn ghost" id="delayBtn">هتأخر النهاردة…</button>
    <h3>مسح حجوزات النهاردة</h3>
    <button class="btn ghost" id="clearDay">مسح حجوزات النهاردة</button>
    <p class="error" id="setErr"></p>`;
  bindDayPicker();
  $('#saveSettings').onclick = async () => {
    try {
      const name = $('#fName').value.trim(), phone = $('#fPhone').value.trim();
      if (!name || !L.validPhone(phone)) throw new Error('اكتب الاسم ورقم موبايل 11 رقم.');
      await saveDoctorDoc(d.uid, { name, phone });
      await db.collection('users').doc(d.uid).update({ name, phone });
      toast('اتحفظت المواعيد'); nav('home');
    } catch (e) { $('#setErr').textContent = e.message; }
  };
  $('#saveNote').onclick = async () => { await db.collection('doctors').doc(d.uid).update({ preBookingNote: $('#preNote').value.trim() }); toast('اتحفظت الملاحظة'); };
  $('#removeNote').onclick = async () => { await db.collection('doctors').doc(d.uid).update({ preBookingNote: '' }); $('#preNote').value = ''; toast('اتشالت الملاحظة'); };
  $('#delayBtn').onclick = async () => {
    const today = L.dateKey(new Date());
    const snap = await db.collection('bookings').where('doctorUid', '==', d.uid).where('date', '==', today).get();
    sendAnnouncement(d, snap.docs.map(x => x.data()), 'هتأخر النهاردة');
  };
  $('#clearDay').onclick = () => clearDay(d);
}
function clearDay(d) {
  modal(`<h2>مسح حجوزات النهاردة</h2>
    <label>ملاحظة تتبعت للمرضى بالسبب</label>
    <textarea id="clearNote" placeholder="مثال: لغيت حجوزات النهاردة لضيق الوقت، مش هكون موجود النهاردة"></textarea>
    <button class="btn" id="clearSave">امسح وابعت الملاحظة</button>
    <button class="btn ghost" onclick="closeModal()">إلغاء</button>`);
  $('#clearSave').onclick = async () => {
    const today = L.dateKey(new Date());
    const snap = await db.collection('bookings').where('doctorUid', '==', d.uid).where('date', '==', today).get();
    const note = $('#clearNote').value.trim();
    const batch = db.batch(); const targets = new Set();
    snap.docs.forEach(doc => {
      const b = doc.data();
      if (b.status === 'waiting' || b.status === 'called') { batch.update(doc.ref, { status: 'cancelled' }); targets.add(b.patientUid); }
    });
    await batch.commit();
    if (note) await Promise.all([...targets].map(uid => notify(uid, 'إلغاء حجوزات النهاردة — د. ' + d.name, note)));
    closeModal(); toast('اتمسحت حجوزات النهاردة'); nav('home');
  };
}

/* ---------- notifications / emergency ---------- */
function watchNotifications() {
  state.unsubs.forEach(u => u()); state.unsubs = [];
  if (!state.user) return;
  const un = db.collection('notifications').where('toUid', '==', state.user.uid)
    .onSnapshot(snap => {
      const unread = snap.docs.filter(d => !d.data().read).length;
      state.notifCount = unread;
      const b = $('#notifBadge'); b.hidden = !unread; b.textContent = unread;
      if (state.view === 'notifications') renderNotifications(snap);
    }, () => {});
  state.unsubs.push(un);
  checkTurnReminders();
}
async function renderNotifications(existingSnap) {
  if (!state.user) { app.innerHTML = '<h2>الإشعارات</h2><p class="muted">ادخل الأول.</p>'; return; }
  const snap = existingSnap || await db.collection('notifications').where('toUid', '==', state.user.uid).get().catch(() => null);
  const rows = snap ? snap.docs.map(d => Object.assign({ id: d.id }, d.data()))
    .sort((a, b) => ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0)) : [];
  app.innerHTML = '<h2>الإشعارات</h2>' + (rows.length ? rows.map(n => `<div class="card">
    <div class="name">${esc(n.title)}</div><p>${esc(n.body)}</p>
    ${n.read ? '' : '<span class="pill open">جديد</span>'}</div>`).join('')
    : '<p class="muted">لسه مفيش إشعارات.</p>');
  rows.filter(n => !n.read).forEach(n => db.collection('notifications').doc(n.id).update({ read: true }).catch(() => {}));
}
/* Local fallback reminder while the app is alive; true push needs a sender (see guide). */
async function checkTurnReminders() {
  if (!state.user || state.role !== 'patient') return;
  try {
    const today = L.dateKey(new Date());
    const snap = await db.collection('bookings').where('patientUid', '==', state.user.uid)
      .where('date', '==', today).where('status', '==', 'waiting').get();
    for (const doc of snap.docs) {
      const b = doc.data(); if (b.notified10) continue;
      const dSnap = await db.collection('doctors').doc(b.doctorUid).get();
      if (!dSnap.exists) continue;
      const mins = L.minutesUntilTurn(dSnap.data(), b.ticket, b.date, new Date());
      if (mins !== null && mins <= 10 && mins >= -30) {
        await doc.ref.update({ notified10: true });
        await notify(state.user.uid, 'معادك قرب', 'معادك عند د. ' + b.doctorName + ' كمان حوالي 10 دقايق، اتحرك دلوقتي.', doc.id);
        toast('معادك عند الدكتور كمان حوالي 10 دقايق');
        if (window.Notification && Notification.permission === 'granted') new Notification('حجز الدكتور', { body: 'معادك قرب، اتحرك دلوقتي.' });
      }
    }
  } catch (e) { /* offline / rules not deployed yet */ }
}
setInterval(checkTurnReminders, 60000);

function renderEmergency() {
  const nums = [['الإسعاف', '123'], ['النجدة', '122'], ['المطافي', '180']];
  app.innerHTML = '<h2>الطوارئ</h2>' + nums.map(([name, num]) => `<div class="card" style="text-align:center">
    <div class="name">${name}</div><div class="emergency-num">${num}</div>
    <button class="btn" data-call="${num}" data-name="${name}">اتصل بـ${name}</button></div>`).join('');
  app.querySelectorAll('[data-call]').forEach(b => b.onclick = () => {
    modal(`<h2 style="text-align:center">تتصل بـ${esc(b.dataset.name)}؟ ${esc(b.dataset.call)}</h2>
      <a class="btn tel" href="tel:${esc(b.dataset.call)}">أيوه، اتصل</a>
      <button class="btn ghost" onclick="closeModal()">لأ، إلغاء</button>`);
  });
}

/* ---------- ratings & reports ---------- */
async function openRatings(doctorUid) {
  const snap = await db.collection('ratings').where('doctorUid', '==', doctorUid).get().catch(() => null);
  const rows = snap ? snap.docs.map(d => d.data()) : [];
  const agg = L.ratingAvg(rows);
  let stars = 5;
  modal(`<h2>تقييمات الدكتور ${agg.count ? '⭐ ' + agg.avg + ' (' + agg.count + ')' : ''}</h2>
    ${rows.length ? rows.map(r => `<div class="card"><div class="flex">
      ${r.patientPhoto ? `<img class="avatar" src="${esc(r.patientPhoto)}">` : ''}
      <div><b>${esc(r.patientName)}</b> <span class="muted">${esc(r.patientPhone)}</span><br>${'⭐'.repeat(r.stars || 0)}</div></div>
      <p>${esc(r.comment || '')}</p></div>`).join('') : '<p class="muted">لسه مفيش تقييمات.</p>'}
    ${state.user && state.profile ? `<h3>قيّم الدكتور</h3>
      <div class="stars" id="starRow">${[1,2,3,4,5].map(i => `<span data-star="${i}" class="on">★</span>`).join('')}</div>
      <textarea id="rateComment" placeholder="اكتب ملاحظتك"></textarea>
      <p class="muted small">خلي بالك: اسمك ورقم تليفونك وصورتك هيظهروا مع التقييم زي الكومنت بالظبط.</p>
      <button class="btn" id="rateSave">انشر التقييم</button>` : '<p class="muted">ادخل بحسابك عشان تقيّم.</p>'}
    <button class="btn ghost" onclick="closeModal()">اقفل</button>`);
  const row = $('#starRow');
  if (row) row.querySelectorAll('span').forEach(s => s.onclick = () => {
    stars = +s.dataset.star;
    row.querySelectorAll('span').forEach(x => x.classList.toggle('on', +x.dataset.star <= stars));
  });
  const save = $('#rateSave');
  if (save) save.onclick = async () => {
    if (banned()) return toast('حسابك محظور.');
    await db.collection('ratings').add({
      doctorUid, patientUid: state.user.uid, patientName: state.profile.name,
      patientPhone: state.profile.phone, patientPhoto: state.profile.photo || '',
      stars, comment: $('#rateComment').value.trim(), createdAt: nowTs()
    });
    const all = rows.concat([{ stars }]); const a2 = L.ratingAvg(all);
    await db.collection('doctors').doc(doctorUid).update({ ratingAvg: a2.avg, ratingCount: a2.count }).catch(() => {});
    closeModal(); toast('اتنشر تقييمك'); render(true);
  };
}
function openReport(targetUid, targetName) {
  if (!state.user) return toast('ادخل الأول عشان تبلغ.');
  modal(`<h2>بلاغ عن ${esc(targetName)}</h2>
    <label>إيه اللي حصل؟</label><textarea id="reportText"></textarea>
    <button class="btn" id="reportSave">ابعت البلاغ</button>
    <button class="btn ghost" onclick="closeModal()">إلغاء</button>`);
  $('#reportSave').onclick = async () => {
    const reason = $('#reportText').value.trim(); if (!reason) return toast('اكتب سبب البلاغ.');
    await db.collection('reports').add({
      reporterUid: state.user.uid, reporterRole: state.role, targetUid, targetName,
      reason, status: 'new', createdAt: nowTs()
    });
    closeModal(); toast('وصل البلاغ لإدارة التطبيق');
  };
}

/* ---------- account / admin ---------- */
function compressPhoto(file) {
  return new Promise((resolve, reject) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 160 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = reject; img.src = url;
  });
}
async function renderAccount() {
  const accounts = deviceAccounts();
  if (!state.user) {
    app.innerHTML = `<h2>حسابي</h2>
      ${state.role === 'patient' ? '<button class="btn black" id="guestBtn3">الدخول كزائر</button>' : ''}
      <button class="btn" id="authBtn">${state.role === 'doctor' ? 'دخول / تسجيل دكتور' : 'دخول / تسجيل مريض'}</button>
      ${accounts.length ? `<h3>حسابات على الجهاز ده (${accounts.length})</h3>` + accounts.map(a =>
        `<div class="card">${esc(a.name)} — ${esc(a.phone)} — ${a.role === 'doctor' ? 'دكتور' : 'مريض'}</div>`).join('') : ''}`;
    const g = $('#guestBtn3'); if (g) g.onclick = guestLogin;
    $('#authBtn').onclick = () => renderAuth(state.role);
    return;
  }
  const p = state.profile;
  app.innerHTML = `<h2>حسابي</h2>
    <div class="card"><div class="flex">
      ${p && p.photo ? `<img class="avatar" src="${esc(p.photo)}">` : '<div class="avatar" style="display:grid;place-items:center;font-size:30px">👤</div>'}
      <div><div class="name">${esc(p ? p.name : (state.user.isAnonymous ? 'زائر' : ''))}</div>
      <div class="muted">${esc(p ? p.phone : '')} · ${state.role === 'doctor' ? 'دكتور' : 'مريض'}${state.isAdmin ? ' · إدارة التطبيق' : ''}</div></div></div>
      ${state.user.isAnonymous ? '<button class="btn black small" id="convert2">خلي حسابي رسمي</button>' : ''}
      ${p ? '<label>صورتك</label><input type="file" id="photoInput" accept="image/*">' : ''}
    </div>
    ${state.role === 'doctor' && p ? '<button class="btn ghost" id="clinicSettings">إعدادات العيادة والجدول</button>' : ''}
    <h3>الإعدادات</h3>
    <div class="card"><b>كل الحسابات على الجهاز ده (${accounts.length})</b>
      ${accounts.map(a => `<p>${esc(a.name)} — ${esc(a.phone)} — ${a.role === 'doctor' ? 'دكتور' : 'مريض'}</p>`).join('') || '<p class="muted">مفيش حسابات محفوظة.</p>'}
      <p class="muted small">رقم حسابك: ${esc(state.user.uid)}</p></div>
    <button class="btn ghost" id="switchRole">أنا ${state.role === 'doctor' ? 'مريض مش دكتور' : 'دكتور مش مريض'}</button>
    <button class="btn ghost" id="logoutBtn">تسجيل الخروج</button>
    ${state.isAdmin ? '<div id="adminPanel"></div>' : ''}`;
  const cv = $('#convert2'); if (cv) cv.onclick = () => renderAuth('patient', true);
  const ph = $('#photoInput');
  if (ph) ph.onchange = async () => {
    if (!ph.files[0]) return;
    const data = await compressPhoto(ph.files[0]);
    await db.collection('users').doc(state.user.uid).update({ photo: data });
    if (state.role === 'doctor') await db.collection('doctors').doc(state.user.uid).update({ photo: data }).catch(() => {});
    await loadProfile(); toast('اتحفظت صورتك'); renderAccount();
  };
  const cs = $('#clinicSettings'); if (cs) cs.onclick = async () => renderDoctorSettings(await myDoctorDoc());
  $('#switchRole').onclick = () => { localStorage.removeItem('hajz-role'); state.role = ''; renderRoleChoice(); };
  $('#logoutBtn').onclick = async () => { await auth.signOut(); toast('خرجت من الحساب'); };
  if (state.isAdmin) renderAdmin();
}
async function renderAdmin() {
  const el = $('#adminPanel'); if (!el) return;
  el.innerHTML = '<h3>لوحة تحكم إدارة التطبيق</h3><p class="muted">بجيب البيانات…</p>';
  const [users, reports] = await Promise.all([
    db.collection('users').get().catch(() => null),
    db.collection('reports').get().catch(() => null)
  ]);
  const us = users ? users.docs.map(d => Object.assign({ uid: d.id }, d.data())) : [];
  const rs = reports ? reports.docs.map(d => Object.assign({ id: d.id }, d.data())) : [];
  el.innerHTML = `<h3>لوحة تحكم إدارة التطبيق</h3>
    <p>الدكاترة: ${us.filter(u => u.role === 'doctor').length} · المرضى: ${us.filter(u => u.role === 'patient').length} · البلاغات: ${rs.length}</p>
    <h3>البلاغات</h3>
    ${rs.length ? rs.map(r => `<div class="card"><b>${esc(r.targetName)}</b><p>${esc(r.reason)}</p>
      <span class="pill grey">${esc(r.status)}</span></div>`).join('') : '<p class="muted">مفيش بلاغات.</p>'}
    <h3>كل الحسابات</h3>
    ${us.map(u => `<div class="card flex"><div style="flex:1"><b>${esc(u.name)}</b>
      <div class="muted">${esc(u.phone)} · ${u.role === 'doctor' ? 'دكتور' : 'مريض'}${u.banned ? ' · محظور' : ''}</div></div>
      <button class="btn ${u.banned ? 'black' : 'ghost'} small" style="width:auto" data-ban="${u.uid}" data-banned="${u.banned ? 1 : 0}">${u.banned ? 'فك الحظر' : 'احظر'}</button></div>`).join('')}`;
  el.querySelectorAll('[data-ban]').forEach(b => b.onclick = async () => {
    const ban = b.dataset.banned !== '1';
    await db.collection('users').doc(b.dataset.ban).update({ banned: ban });
    await db.collection('doctors').doc(b.dataset.ban).update({ banned: ban }).catch(() => {});
    toast(ban ? 'اتحظر الحساب' : 'اتفك الحظر'); renderAdmin();
  });
}

/* ---------- push registration (Capacitor) ---------- */
async function registerPush() {
  try {
    const Cap = window.Capacitor;
    if (!Cap || !Cap.Plugins || !Cap.Plugins.PushNotifications || !state.user) return;
    const Push = Cap.Plugins.PushNotifications;
    const perm = await Push.requestPermissions();
    if (perm.receive !== 'granted') return;
    await Push.register();
    Push.addListener('registration', async token => {
      await db.collection('users').doc(state.user.uid).set(
        { fcmTokens: firebase.firestore.FieldValue.arrayUnion(token.value) }, { merge: true }).catch(() => {});
    });
    Push.addListener('pushNotificationReceived', n => toast(n.title || 'إشعار جديد'));
  } catch (e) { /* web build: in-app notifications only */ }
}

/* ---------- router ---------- */
function render(keepSearch) {
  if (!state.role) return renderRoleChoice();
  $('#topTitle').textContent = state.role === 'doctor' ? 'لوحة تحكم الدكتور' : 'حجز الدكتور';
  if (state.view === 'notifications') return renderNotifications();
  if (state.view === 'history') return renderHistory();
  if (state.view === 'emergency') return renderEmergency();
  if (state.view === 'account') return renderAccount();
  return state.role === 'doctor' ? renderDoctorHome(keepSearch) : renderPatientHome(keepSearch);
}
