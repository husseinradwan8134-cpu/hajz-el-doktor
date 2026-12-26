'use strict';
/* حجز الدكتور — production web build (Capacitor WebView + hosted page) */
const FIREBASE_CONFIG = {"apiKey": "AIzaSyDStgvHJBTjh2vdNPNYytF414vws2CmAos", "authDomain": "hajz-el-doktor.firebaseapp.com", "projectId": "hajz-el-doktor", "storageBucket": "hajz-el-doktor.firebasestorage.app", "messagingSenderId": "692676094739", "appId": "1:692676094739:web:78c17c3764bd7e3f0e08e6"};
firebase.initializeApp(FIREBASE_CONFIG);
const auth = firebase.auth();
const db = firebase.firestore();
const APP_VERSION = '1.0.10';
const APP_VERSION_CODE = 11;
const UPDATE_URL = 'https://husseinradwan8134-cpu.github.io/hajz-el-doktor/version.json';
/* حفظ جلسة الدخول على الجهاز صراحةً حتى لا يخرج المستخدم عند إغلاق التطبيق */
auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(() => {});
const L = window.HajzLogic;
const $ = (s, r) => (r || document).querySelector(s);
const app = $('#app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nowTs = () => firebase.firestore.FieldValue.serverTimestamp();

/* أيقونات SVG نظيفة بدلاً من الرموز التعبيرية */
const svgIcon = paths => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const ICONS = {
  stethoscope: svgIcon('<path d="M5 3v6a5 5 0 0 0 10 0V3"/><path d="M3 3h4M13 3h4"/><path d="M10 14v1.5a5 5 0 0 0 10 0V13"/><circle cx="20" cy="10.5" r="2.3"/>'),
  patient: svgIcon('<circle cx="12" cy="8" r="3.8"/><path d="M4.8 20.5c.8-3.6 3.6-5.5 7.2-5.5s6.4 1.9 7.2 5.5"/>'),
  user: svgIcon('<circle cx="12" cy="8" r="3.8"/><path d="M4.8 20.5c.8-3.6 3.6-5.5 7.2-5.5s6.4 1.9 7.2 5.5"/>'),
  building: svgIcon('<path d="M5 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16"/><path d="M16 10h2.5A1.5 1.5 0 0 1 20 11.5V21"/><path d="M3 21h18"/><path d="M10.5 7v6M7.5 10h6"/>'),
  calendar: svgIcon('<rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  clock: svgIcon('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  info: svgIcon('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>'),
  flag: svgIcon('<path d="M5.5 21.5v-17"/><path d="M5.5 4.8c3.8-1.9 6.7 1.9 12 0v7.6c-5.3 1.9-8.2-1.9-12 0"/>'),
  bell: svgIcon('<path d="M18 16.5H6c1.2-1.6 2-3.4 2-6a4 4 0 0 1 8 0c0 2.6.8 4.4 2 6z"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/>'),
  plus: svgIcon('<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>'),
  edit: svgIcon('<path d="M4 20h4.5L19.5 9a2.1 2.1 0 0 0-3-3L5.5 16.5z"/><path d="m14.5 7 3 3"/>'),
  note: svgIcon('<path d="M6 3.5h9L19 7.5v13H6z"/><path d="M14.5 3.5v4.5H19M9 12h6M9 16h6"/>'),
  lock: svgIcon('<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
  trash: svgIcon('<path d="M4.5 6.5h15M9.5 6V4h5v2M6.5 6.5l1 13h9l1-13M10 10.5v6M14 10.5v6"/>'),
  search: svgIcon('<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5 16.7 16.7"/>'),
  ticket: svgIcon('<path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.5a2.5 2.5 0 0 0 0 5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.5a2.5 2.5 0 0 0 0-5z"/><path d="M14 6v2M14 11v2M14 16v2"/>'),
  support: svgIcon('<path d="M4 13a8 8 0 0 1 16 0"/><rect x="2.8" y="13" width="4" height="6.5" rx="2"/><rect x="17.2" y="13" width="4" height="6.5" rx="2"/><path d="M19.5 19.5c0 1.4-1.6 2.5-4 2.5h-2.5"/>'),
  star: svgIcon('<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/>'),
  camera: svgIcon('<path d="M4 8h3l2-2.5h6L17 8h3a1.5 1.5 0 0 1 1.5 1.5V19a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 19V9.5A1.5 1.5 0 0 1 4 8z"/><circle cx="12" cy="13.5" r="3.6"/>'),
  copy: svgIcon('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" transform="translate(2 2)"/>'),
  doctors: svgIcon('<circle cx="9" cy="8" r="3.4"/><path d="M2.8 20c.7-3.2 3.1-4.9 6.2-4.9s5.5 1.7 6.2 4.9"/><path d="M16 5.2a3.4 3.4 0 0 1 0 6M18.6 15.4c1.5.8 2.5 2.3 2.9 4.6"/>'),
  megaphone: svgIcon('<path d="M4 10.5v3.5h3L18 19V5L7 10.5H4z"/><path d="M7 14v4.5a1.8 1.8 0 0 0 3.6 0V15.4"/><path d="M20.5 9a4.5 4.5 0 0 1 0 6"/>')
};

let state = {
  user: null, profile: null, isAdmin: false, role: localStorage.getItem('hajz-role') || '',
  view: 'home', searchQ: '', doctors: [], unsubs: [], notifCount: 0, selectedDoctor: null, authReady: false
};

/* الوضع الليلي */
function applyTheme(){document.documentElement.dataset.theme=localStorage.getItem('hajz-theme')==='dark'?'dark':'light';}
applyTheme();
function toast(msg) {
  if (!msg) return;
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => t.hidden = true, 3400);
}

/* اهتزاز الهاتف عند وصول إشعار جديد (قابل للإيقاف من الإعدادات) */
function vibrateOnNotification() {
  try {
    if (localStorage.getItem('hajz-vibrate') === '0') return;
    const H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
    if (H && H.vibrate) { H.vibrate({ duration: 350 }); setTimeout(() => H.vibrate({ duration: 350 }), 500); return; }
    if (navigator.vibrate) navigator.vibrate([220, 110, 220, 110, 320]);
  } catch (e) {}
}

/* إشعار يظهر فوق أي تطبيق (Heads-up) عند وصول إشعار والتطبيق في الخلفية */
let appInForeground = !document.hidden;
document.addEventListener('visibilitychange', () => { appInForeground = !document.hidden; });
window.addEventListener('blur', () => { appInForeground = false; });
window.addEventListener('focus', () => { appInForeground = !document.hidden; });
let localNotifReady = false;
async function setupLocalNotifications() {
  try {
    const LN = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
    if (!LN || localNotifReady) return;
    localNotifReady = true;
    await LN.requestPermissions().catch(() => {});
    if (LN.createChannel) await LN.createChannel({
      id: 'hajz_alerts', name: 'إشعارات حجز الدكتور',
      description: 'تنبيهات الحجز واستدعاء الطبيب',
      importance: 5, visibility: 1, vibration: true
    }).catch(() => {});
    LN.addListener('localNotificationActionPerformed', () => { if (state.role) nav('notifications'); });
  } catch (e) {}
}
async function showHeadsUp(title, body) {
  try {
    const LN = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
    if (LN) {
      await setupLocalNotifications();
      await LN.schedule({ notifications: [{
        id: Math.floor(Date.now() % 2000000000),
        title: title || 'حجز الدكتور', body: body || 'لديك إشعار جديد',
        channelId: 'hajz_alerts',
        schedule: { at: new Date(Date.now() + 150) }
      }] });
      return;
    }
    if (window.Notification && Notification.permission === 'granted') new Notification(title || 'حجز الدكتور', { body: body || '' });
  } catch (e) {}
}

/* فحص التحديثات: عند وجود إصدار أحدث يظهر تنبيه بزر تحديث مباشر */
async function checkForUpdates(manual) {
  try {
    const res = await fetch(UPDATE_URL + '?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error('bad');
    const v = await res.json();
    if (L.isNewerVersion(APP_VERSION, APP_VERSION_CODE, v)) {
      const key = 'hajz-update-firstseen-' + (v.versionCode || v.latestVersion || '');
      let firstSeen = +localStorage.getItem(key) || 0;
      if (!firstSeen) { firstSeen = Date.now(); localStorage.setItem(key, String(firstSeen)); }
      const mandatory = L.updateMandatory(firstSeen, Date.now());
      blockingUpdate = mandatory;
      modal(`<h2>يوجد تحديث جديد</h2>
        <p>الإصدار الجديد <b>${esc(v.latestVersion || '')}</b> متاح الآن، وإصدارك الحالي ${APP_VERSION}.</p>
        ${v.notes ? `<p class="muted">${esc(v.notes)}</p>` : ''}
        ${mandatory ? '<p><b>أصبح هذا التحديث إلزامياً، ويجب تثبيته الآن لمتابعة استخدام التطبيق.</b></p>' : ''}
        <p class="muted small">عند الضغط على «تحديث الآن» سيُنزَّل التحديث، ثم سيطلب منك الهاتف تأكيد التثبيت، اضغط «تثبيت» لإكمال التحديث دون حذف بياناتك.</p>
        <a class="btn tel" href="${esc(v.apkUrl || '')}" target="_blank" rel="noopener">تحديث الآن</a>
        ${mandatory ? '' : '<button class="btn ghost" onclick="closeModal()">التحديث لاحقاً</button>'}`);
      vibrateOnNotification();
    } else if (manual) toast('أنت تستخدم أحدث إصدار (' + APP_VERSION + ')');
  } catch (e) { if (manual) toast('تعذر التحقق من التحديثات، تحقق من الإنترنت.'); }
}
setTimeout(() => checkForUpdates(false), 3500);
setInterval(() => checkForUpdates(false), 30 * 60 * 1000);
function modal(html) { if (!html) return; $('#modalCard').innerHTML = html; $('#modal').hidden = false; }
let blockingUpdate = false;
function closeModal() { if (blockingUpdate) return; $('#modal').hidden = true; $('#modalCard').innerHTML = ''; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
function loading() { app.innerHTML = '<p style="text-align:center;padding:40px"><svg class="ecg" viewBox="0 0 220 44"><polyline points="0,22 60,22 78,22 90,6 104,38 114,22 220,22"/></svg></p>'; }
function errText(e) {
  const m = { 'auth/email-already-in-use': 'هذا الرقم مسجل من قبل، سجّل الدخول إلى حسابك.',
    'auth/wrong-password': 'كلمة المرور غير صحيحة.', 'auth/user-not-found': 'هذا الرقم غير مسجل، أنشئ حساباً جديداً.',
    'auth/invalid-credential': 'الرقم أو كلمة المرور غير صحيحة.', 'auth/weak-password': 'كلمة المرور قصيرة، اجعلها 6 أحرف أو أكثر.',
    'auth/operation-not-allowed': 'الدخول كزائر غير مفعّل بعد، سجّل برقم هاتفك.',
    'permission-denied': 'غير مسموح، ربما يكون حسابك محظوراً أو لم تُنشر القواعد بعد.' };
  return m[e && e.code] || ('حدثت مشكلة، حاول مرة أخرى. ' + (e && e.message ? '' : ''));
}
function deviceAccounts() { try { return JSON.parse(localStorage.getItem('hajz-accounts') || '[]'); } catch (e) { return []; } }
function rememberAccount(a) {
  const list = deviceAccounts().filter(x => x.uid !== a.uid); list.unshift(a);
  localStorage.setItem('hajz-accounts', JSON.stringify(list.slice(0, 8)));
}
function setChrome(show) {
  $('#topbar').hidden = !show;
  $('#bottomNav').hidden = false; /* القائمة السفلية ظاهرة دائماً، حتى في شاشة اختيار الدور */
  if (!show) $('#searchBar').hidden = true;
}
function nav(view) {
  if (!state.role) { /* قبل اختيار الدور: العودة إلى شاشة الاختيار */
    state.view = 'home'; state.searchQ = ''; $('#searchInput').value = ''; $('#searchBar').hidden = true;
    document.querySelectorAll('#bottomNav button').forEach(b => b.classList.toggle('on', b.dataset.nav === 'home'));
    return renderRoleChoice();
  }
  state.view = view; state.searchQ = ''; $('#searchInput').value = ''; $('#searchBar').hidden = true;
  document.querySelectorAll('#bottomNav button').forEach(b => b.classList.toggle('on', b.dataset.nav === view));
  render();
}
document.querySelectorAll('#bottomNav button').forEach(b => b.addEventListener('click', () => nav(b.dataset.nav)));
function searchPlaceholder() {
  return (state.role === 'doctor' && state.view !== 'doctors')
    ? 'ابحث باسم المريض أو رقم هاتفه'
    : 'ابحث باسم الطبيب أو رقم هاتفه أو تخصصه أو عيادته';
}
$('#searchBtn').addEventListener('click', () => {
  const bar = $('#searchBar'); bar.hidden = !bar.hidden;
  $('#searchInput').placeholder = searchPlaceholder();
  if (!bar.hidden) $('#searchInput').focus();
});
function openSearch() {
  const bar = $('#searchBar'); bar.hidden = false;
  $('#searchInput').placeholder = searchPlaceholder();
  $('#searchInput').focus();
}
async function copyText(text, doneMsg) {
  try { await navigator.clipboard.writeText(text); }
  catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e2) {}
    ta.remove();
  }
  toast(doneMsg || 'نُسخ بنجاح');
}
function bindCopyButtons(root) {
  (root || document).querySelectorAll('[data-copy-code]').forEach(b =>
    b.onclick = () => copyText(b.dataset.copyCode, 'نُسخ رمز الحجز'));
}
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
    rememberAccount({ uid: state.user.uid, name: state.profile.name, phone: state.profile.phone, role: state.profile.role, photo: state.profile.photo || '' });
  }
}
function banned() { return state.profile && state.profile.banned === true; }

auth.onAuthStateChanged(async user => {
  state.user = user; state.authReady = true;
  await loadProfile().catch(() => {});
  watchNotifications(); registerPush(); setupLocalNotifications();
  setTimeout(() => $('#splash').classList.add('gone'), 1500);
  if (!state.role) { setChrome(false); return renderRoleChoice(); }
  setChrome(true); render();
});
/* إن تأخرت حالة الدخول، لا نترك المستخدم أمام شاشة تحميل إلى الأبد */
setTimeout(() => { if (!state.authReady) { state.authReady = true; if (state.role) render(); } }, 6000);

function renderRoleChoice() {
  setChrome(false); closeModal(); $('#toast').hidden = true;
  app.innerHTML = `<div class="role-wrap">
    <div class="logo-heart role-logo" aria-hidden="true">
      <svg viewBox="0 0 100 100"><path d="M50 84C20 62 8 44 8 29 8 15 19 6 31 6c8 0 15 4 19 11 4-7 11-11 19-11 12 0 23 9 23 23 0 15-12 33-42 55z" fill="#e11d48"/><polyline class="heart-ecg" points="18,48 38,48 45,34 55,62 61,48 82,48" fill="none" stroke="#111111" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>
    </div>
    <div class="role-app-name">حجز الدكتور</div>
    <p class="role-wish">أتمنى لك السلامة</p>
    <h2 class="role-question">هل أنت طبيب أم مريض؟</h2>
    <div class="big-choice">
      <button id="chooseDoctor"><span class="role-icon doctor">${ICONS.stethoscope}</span><span class="role-text"><span class="role-label">أنا طبيب</span><span class="role-sub">إدارة العيادة ومتابعة الحجوزات</span></span></button>
      <button id="choosePatient"><span class="role-icon patient">${ICONS.patient}</span><span class="role-text"><span class="role-label">أنا مريض</span><span class="role-sub">حجز موعد ومتابعة دورك</span></span></button>
    </div>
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
    <div class="flex">${d.photo ? `<img class="avatar" src="${esc(d.photo)}" alt="">` : `<div class="avatar avatar-fallback">${ICONS.stethoscope}</div>`}
      <div><div class="name">د. ${esc(d.name)}</div><div class="muted">${esc(d.specialty || '')}${d.ratingCount ? ' · <span class="star-glyph">★</span> ' + esc(d.ratingAvg) + ' (' + esc(d.ratingCount) + ')' : ''}</div></div>
      <span class="pill ${open ? 'open' : 'closed'}" style="margin-inline-start:auto"><span class="online-dot ${open ? 'on' : 'off'}" aria-hidden="true"></span>${open ? 'متاح اليوم' : 'مغلق اليوم'}</span></div>
    <p class="meta">${ICONS.building}<span>${esc(d.clinic || '')}${d.address ? ' — ' + esc(d.address) : ''}</span></p>
    <p class="meta">${ICONS.calendar}<span>${esc(days)}</span></p>
    <p class="meta">${ICONS.clock}<span>تفتح العيادة في ${esc(L.fmtTime(L.parseTime(d.openTime) ?? 0))}، ويصل الطبيب في ${esc(L.fmtTime(L.parseTime(d.arrivalTime) ?? 0))}</span></p>
    ${d.priceExam != null ? `<p class="meta">${ICONS.ticket}<span>الكشف ${esc(L.fmtPrice(d.priceExam))} · الاستشارة ${esc(L.fmtPrice(d.priceConsult))} · الإعادة ${esc(L.fmtPrice(d.priceFollowup))}</span></p>` : ''}
    ${!open && d.closedReason ? `<p class="pill grey" style="margin-top:10px">${esc(d.closedReason)}</p>` : ''}
    ${d.preBookingNote ? `<p class="note-line small">${ICONS.info}<span>${esc(d.preBookingNote)}</span></p>` : ''}
    <a class="btn ghost small tel" target="_blank" rel="noopener" href="${esc(d.locationLink && /^https?:\/\//.test(d.locationLink) ? d.locationLink : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent((d.clinic || '') + ' ' + (d.address || '')))}">الاتجاهات إلى العيادة</a>
    <button class="btn" data-book="${esc(d.uid)}">احجز موعدك</button>
    <div class="row"><button class="btn ghost small" data-rate="${esc(d.uid)}"><span class="star-glyph">★</span> التقييمات</button>
    <button class="btn ghost small" data-report="${esc(d.uid)}" data-name="${esc(d.name)}">${ICONS.flag} إبلاغ</button></div>
  </div>`;
}
function doctorCardCompact(d) {
  const today = new Date();
  const open = d.isOpen !== false && L.isWorkingDay(d, today) && !d.banned;
  return `<div class="card doctor-mini" data-doctor-details="${esc(d.uid)}" role="button" tabindex="0">
    ${d.photo ? `<img class="avatar" src="${esc(d.photo)}" alt="">` : `<div class="avatar avatar-fallback">${ICONS.stethoscope}</div>`}
    <div class="mini-body">
      <div class="mini-top"><span class="name">د. ${esc(d.name)}</span>
      <span class="pill ${open ? 'open' : 'closed'}"><span class="online-dot ${open ? 'on' : 'off'}" aria-hidden="true"></span>${open ? 'متاح اليوم' : 'مغلق اليوم'}</span></div>
      <div class="muted mini-spec">${esc(d.specialty || '')}${d.ratingCount ? ' · <span class="star-glyph">★</span> ' + esc(d.ratingAvg) : ''}${d.clinic ? ' · ' + esc(d.clinic) : ''}${d.priceExam != null ? ' · الكشف ' + esc(L.fmtPrice(d.priceExam)) : ''}</div>
    </div>
    <button class="btn small mini-book" data-book="${esc(d.uid)}">احجز</button>
  </div>`;
}
function openDoctorDetails(doctorUid) {
  const d = state.doctors.find(x => x.uid === doctorUid);
  if (!d) return;
  modal(doctorCard(d) + '<button class="btn ghost" onclick="closeModal()">إغلاق</button>');
  bindDoctorCards($('#modalCard'));
}
function bindDoctorCards(root) {
  const scope = root || app;
  scope.querySelectorAll('[data-book]').forEach(b => b.onclick = e => { e.stopPropagation(); closeModal(); openBooking(b.dataset.book); });
  scope.querySelectorAll('[data-rate]').forEach(b => b.onclick = () => openRatings(b.dataset.rate));
  scope.querySelectorAll('[data-report]').forEach(b => b.onclick = () => openReport(b.dataset.report, b.dataset.name));
  scope.querySelectorAll('[data-doctor-details]').forEach(c => {
    c.onclick = () => openDoctorDetails(c.dataset.doctorDetails);
    c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDoctorDetails(c.dataset.doctorDetails); } };
  });
}
async function fetchDoctors() {
  const snap = await db.collection('doctors').get();
  state.doctors = snap.docs.map(d => Object.assign({ uid: d.id }, d.data())).filter(d => !d.banned);
  return state.doctors;
}

/* ---------- patient ---------- */

/* عدد المنتظرين أمام المريض مباشرة، وتنبيه عند بقاء 3 أمامه */
function aheadFromCurrent(doctor, myTicket) {
  const cur = doctor && doctor.currentTicketDate === L.dateKey(new Date()) ? (doctor.currentTicket || 0) : 0;
  return Math.max(0, myTicket - cur - (cur ? 1 : 0));
}
function watchMyTurn() {
  (state.turnUnsubs || []).forEach(u => u()); state.turnUnsubs = [];
  const el = $('#liveTurn');
  if (!el || !state.user || !state.profile || state.role === 'doctor') return;
  const today = L.dateKey(new Date());
  const un = db.collection('bookings').where('patientUid', '==', state.user.uid)
    .where('date', '==', today).where('status', 'in', ['waiting', 'called'])
    .onSnapshot(snap => {
      const mine = snap.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((x, y) => x.ticket - y.ticket)[0];
      const box = $('#liveTurn'); if (!box) return;
      if (!mine) { box.innerHTML = ''; return; }
      const render = doctor => {
        const ahead = mine.status === 'called' ? 0 : aheadFromCurrent(doctor, mine.ticket);
        box.innerHTML = `<div class="card live-turn"><div class="name">حجزك اليوم لدى د. ${esc(mine.doctorName)} — رقم ${mine.ticket}</div>
          <p>${mine.status === 'called' ? '<b>حان دورك الآن، تفضل بالحضور إلى العيادة.</b>' : 'أمامك <b>' + ahead + '</b> ' + (ahead === 1 ? 'مريض' : 'من المرضى') + '، ويُحدَّث العدد مباشرة.'}
          ${mine.isFamily ? ' الحجز لـ' + esc(mine.patientName) + (mine.relation ? ' (' + esc(mine.relation) + ')' : '') + '.' : ''}</p></div>`;
      };
      render(null);
      const un2 = db.collection('doctors').doc(mine.doctorUid).onSnapshot(ds => render(ds.exists ? ds.data() : null), () => {});
      state.turnUnsubs.push(un2);
    }, () => {});
  state.turnUnsubs.push(un);
}
function aheadText(i) {
  if (i === 0) return 'حان دورك الآن، تفضل بالحضور إلى العيادة.';
  if (i === 1) return 'أمامك شخص واحد فقط، استعد للحضور إلى العيادة.';
  if (i === 2) return 'أمامك شخصان فقط، استعد للحضور إلى العيادة.';
  return 'أمامك ' + i + ' أشخاص، استعد للحضور إلى العيادة.';
}
async function notifyNearTurn(doctorUid) {
  try {
    const today = L.dateKey(new Date());
    const snap = await db.collection('bookings').where('doctorUid', '==', doctorUid)
      .where('date', '==', today).where('status', '==', 'waiting').get();
    const rows = snap.docs.map(d => Object.assign({ id: d.id, ref: d.ref }, d.data())).sort((x, y) => x.ticket - y.ticket);
    for (let i = 0; i < rows.length && i <= 3; i++) {
      const b = rows[i];
      const flag = 'notifiedStep' + i;
      if (b[flag] || (i === 3 && b.notified3)) continue;
      const upd = { notified3: true }; upd[flag] = true;
      await b.ref.update(upd).catch(() => {});
      await notify(b.patientUid, i === 0 ? 'حان دورك' : 'اقترب دورك',
        aheadText(i) + ' (د. ' + b.doctorName + '، رقمك ' + b.ticket + ')', b.id);
    }
  } catch (e) {}
}
async function renderPatientHome(keepSearch) {
  if (!keepSearch) loading();
  let doctors = [];
  try { doctors = await fetchDoctors(); }
  catch (e) { app.innerHTML = `<h2>اختر الطبيب</h2><p class="error">${esc(errText(e))}</p>`; return; }
  const specs = [...new Set(doctors.map(d => (d.specialty || '').trim()).filter(Boolean))];
  const list = L.searchDoctors(doctors, state.searchQ)
    .filter(d => !state.specialtyFilter || (d.specialty || '').trim() === state.specialtyFilter);
  app.innerHTML = `<h2>اختر الطبيب</h2>
    <div class="row">
      <button class="btn black small" id="patientSearchBtn">${ICONS.search} البحث عن طبيب</button>
      <button class="btn ghost small" id="codeLookupBtn">${ICONS.ticket} الاستعلام برمز الحجز</button>
    </div>` +
    (state.role === 'doctor' ? '<p class="muted small">يمكنك تصفح الأطباء والبحث عن طبيب آخر، والحجز يكون بحساب مريض.</p>' : '') +
    (state.role !== 'doctor' && state.user && state.user.isAnonymous ? `<div class="card">أنت تتصفح كزائر، ويمكنك مشاهدة الأطباء، وللحجز أنشئ حسابك أولاً. <button class="btn small black" id="convertGuest">إنشاء حسابي</button></div>` : '') +
    (state.role !== 'doctor' && !state.user ? `<button class="btn black" id="guestBtn">الدخول كزائر</button>
      <button class="btn ghost" id="loginBtn">تسجيل الدخول إلى حسابك</button>
      <button class="btn ghost" id="newAccountBtn2">إنشاء حساب جديد</button>` : '') +
    (state.role !== 'doctor' && state.user && state.profile ? '<div id="liveTurn"></div>' : '') +
    (specs.length ? '<div class="chips">' + [''].concat(specs).map(s =>
      `<button class="chip ${state.specialtyFilter === s || (!s && !state.specialtyFilter) ? 'on' : ''}" data-spec="${esc(s)}">${s ? esc(s) : 'كل التخصصات'}</button>`).join('') + '</div>' : '') +
    (list.length ? '<div class="doctors-grid">' + list.map(doctorCardCompact).join('') + '</div>' : '<p class="muted">لا يوجد أطباء مسجلون بعد، أو لا توجد نتيجة للبحث.</p>');
  bindDoctorCards();
  app.querySelectorAll('[data-spec]').forEach(c => c.onclick = () => { state.specialtyFilter = c.dataset.spec; renderPatientHome(true); });
  watchMyTurn();
  $('#patientSearchBtn').onclick = openSearch;
  $('#codeLookupBtn').onclick = openCodeLookup;
  const g = $('#guestBtn'); if (g) g.onclick = guestLogin;
  const lb = $('#loginBtn'); if (lb) lb.onclick = renderLoginChoice;
  const na = $('#newAccountBtn2'); if (na) na.onclick = renderNewAccountChoice;
  const cg = $('#convertGuest'); if (cg) cg.onclick = renderNewAccountChoice;
}
async function guestLogin() {
  try { await auth.signInAnonymously(); toast('تم تسجيل الدخول كزائر'); }
  catch (e) { toast(errText(e)); renderAuth('patient'); }
}
function renderAuth(role, convert, prefill, mode) {
  setChrome(true);
  const known = prefill || deviceAccounts().find(a => a.role === role);
  if (!convert && mode !== 'register' && known) {
    /* حساب محفوظ على الجهاز: الدخول بكلمة المرور فقط، دون نموذج تسجيل مزدحم */
    app.innerHTML = `<h2>تسجيل الدخول</h2>
      <div class="card"><div class="flex"><div class="avatar avatar-fallback">${ICONS.user}</div>
        <div><div class="name">${esc(known.name)}</div>
        <div class="muted" dir="ltr">${esc(known.phone)}</div></div></div></div>
      <label>كلمة المرور</label><input id="fPass" type="password" placeholder="كلمة مرور حسابك" autocomplete="current-password">
      <input id="fPhone" type="hidden" value="${esc(known.phone)}">
      <button class="btn" id="loginBtn2">تسجيل الدخول</button>
      <button class="btn ghost" id="toRegister">إنشاء حساب جديد</button>
      <button class="btn ghost" id="otherAccount">الدخول بحساب آخر</button>
      <p class="error" id="authErr"></p>`;
    $('#loginBtn2').onclick = () => doLogin(known.role || role);
    $('#toRegister').onclick = renderNewAccountChoice;
    $('#otherAccount').onclick = renderLoginChoice;
    setTimeout(() => { const f = $('#fPass'); if (f) f.focus(); }, 50);
    return;
  }
  app.innerHTML = `<h2>${convert ? 'اجعل حسابك رسمياً' : (role === 'doctor' ? 'حساب الطبيب' : 'حساب المريض')}</h2>
    ${role === 'patient' && !convert ? '<button class="btn black" id="guestBtn2">الدخول كزائر</button>' : ''}
    <label>الاسم</label><input id="fName" autocomplete="name" placeholder="الاسم الكامل">
    <label>رقم الهاتف المحمول (11 رقماً)</label><input id="fPhone" inputmode="numeric" maxlength="11" placeholder="01xxxxxxxxx">
    <label>كلمة المرور</label><input id="fPass" type="password" placeholder="6 أحرف أو أكثر">
    ${role === 'doctor' ? doctorFieldsHtml({}) : ''}
    <button class="btn" id="registerBtn">${convert ? 'إنشاء حسابي الرسمي' : 'إنشاء حساب جديد'}</button>
    ${convert ? '' : '<button class="btn ghost" id="loginBtn2">لديّ حساب، تسجيل الدخول</button>'}
    <p class="error" id="authErr"></p>`;
  bindDayPicker();
  const g = $('#guestBtn2'); if (g) g.onclick = guestLogin;
  $('#registerBtn').onclick = () => doRegister(role, convert);
  const lb = $('#loginBtn2'); if (lb) lb.onclick = renderLoginChoice;
}
function readAuthFields() {
  const name = $('#fName').value.trim(), phone = $('#fPhone').value.trim(), pass = $('#fPass').value;
  if (!name) throw new Error('اكتب اسمك.');
  if (!L.validPhone(phone)) throw new Error('يجب أن يكون رقم الهاتف المحمول 11 رقماً ويبدأ بـ01.');
  if (pass.length < 6) throw new Error('يجب أن تكون كلمة المرور 6 أحرف أو أكثر.');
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
    await loadProfile(); toast('مرحباً بك، ' + f.name); nav('home');
  } catch (e) { $('#authErr').textContent = e.message && !e.code ? e.message : errText(e); }
}
async function doLogin(role) {
  try {
    const phone = $('#fPhone').value.trim(), pass = $('#fPass').value;
    if (!L.validPhone(phone)) throw new Error('يجب أن يكون رقم الهاتف المحمول 11 رقماً ويبدأ بـ01.');
    await auth.signInWithEmailAndPassword(L.phoneToEmail(phone), pass);
    await loadProfile();
    if (state.profile) { state.role = state.profile.role; localStorage.setItem('hajz-role', state.role); }
    else if (role) { state.role = role; localStorage.setItem('hajz-role', role); }
    setChrome(true);
    if (banned()) { toast('حسابك محظور، تواصل مع إدارة التطبيق.'); }
    nav('home');
  } catch (e) { $('#authErr').textContent = e.message && !e.code ? e.message : errText(e); }
}
function doctorFieldsHtml(d) {
  const days = d.workingDays || [];
  return `<label>التخصص</label><input id="fSpecialty" value="${esc(d.specialty || '')}" placeholder="أمراض باطنية، طب أطفال، طب أسنان…">
  <label>اسم العيادة</label><input id="fClinic" value="${esc(d.clinic || '')}">
  <label>عنوان العيادة</label><input id="fAddress" value="${esc(d.address || '')}">
  <div class="row"><div><label>خط العرض (اختياري)</label><input id="fLat" dir="ltr" inputmode="decimal" value="${esc(d.lat ?? '')}" placeholder="30.0444"></div>
  <div><label>خط الطول (اختياري)</label><input id="fLng" dir="ltr" inputmode="decimal" value="${esc(d.lng ?? '')}" placeholder="31.2357"></div></div>
  <label>رابط موقع العيادة على الخرائط (اختياري)</label><input id="fLocationLink" dir="ltr" value="${esc(d.locationLink || '')}" placeholder="https://maps.google.com/…">
  <label>أيام العمل (اتركها فارغة للأسبوع كله)</label>
  <div class="days" id="dayPicker">${L.DAY_NAMES.map((n, i) =>
    `<button type="button" data-day="${i}" class="${days.includes(i) ? 'on' : ''}">${n}</button>`).join('')}</div>
  <div class="row"><div><label>وقت فتح العيادة</label><input id="fOpen" type="time" value="${esc(d.openTime || '17:00')}"></div>
  <div><label>وقت وصولك إلى العيادة</label><input id="fArrival" type="time" value="${esc(d.arrivalTime || '18:00')}"></div></div>
  <label>مدة الكشف لكل مريض (بالدقائق)</label><input id="fMinutes" type="number" min="1" max="120" value="${esc(d.minutesPerPatient || 15)}">
  <h3>أسعار العيادة</h3>
  <div class="row"><div><label>سعر الكشف (ج.م)</label><input id="fPriceExam" type="number" inputmode="numeric" min="0" step="any" value="${esc(d.priceExam ?? '')}" placeholder="200"></div>
  <div><label>سعر الاستشارة (ج.م)</label><input id="fPriceConsult" type="number" inputmode="numeric" min="0" step="any" value="${esc(d.priceConsult ?? '')}" placeholder="100"></div>
  <div><label>سعر الإعادة (ج.م)</label><input id="fPriceFollowup" type="number" inputmode="numeric" min="0" step="any" value="${esc(d.priceFollowup ?? '')}" placeholder="50"></div></div>`;
}
function bindDayPicker() {
  const p = $('#dayPicker'); if (!p) return;
  p.querySelectorAll('button').forEach(b => b.onclick = () => b.classList.toggle('on'));
}
function readDoctorFields() {
  const days = [...document.querySelectorAll('#dayPicker button.on')].map(b => +b.dataset.day);
  const prices = { priceExam: $('#fPriceExam').value, priceConsult: $('#fPriceConsult').value, priceFollowup: $('#fPriceFollowup').value };
  for (const k in prices) {
    if (prices[k] === '' || !isFinite(+prices[k]) || +prices[k] < 0)
      throw new Error('اكتب أسعار العيادة كلها: سعر الكشف وسعر الاستشارة وسعر الإعادة بالجنيه.');
    prices[k] = +prices[k];
  }
  return Object.assign(prices, {
    specialty: $('#fSpecialty').value.trim(), clinic: $('#fClinic').value.trim(),
    address: $('#fAddress').value.trim(), lat: parseFloat($('#fLat').value) || null, lng: parseFloat($('#fLng').value) || null, locationLink: $('#fLocationLink').value.trim(), workingDays: days,
    openTime: $('#fOpen').value || '17:00', arrivalTime: $('#fArrival').value || '18:00',
    minutesPerPatient: Math.max(1, +$('#fMinutes').value || 15)
  });
}
async function saveDoctorDoc(uid, f) {
  const extra = readDoctorFields();
  await db.collection('doctors').doc(uid).set(Object.assign({
    name: f.name, phone: f.phone, photo: (state.profile && state.profile.photo) || '',
    isOpen: true, closedReason: '', preBookingNote: '', banned: false, updatedAt: nowTs()
  }, extra), { merge: true });
}

function promptCreateAccountToBook() {
  modal(`<h2>أنشئ حسابك أولاً للحجز</h2>
    <p class="muted">يمكنك تصفح الأطباء ومشاهدة كل شيء كزائر، لكن تأكيد الحجز يحتاج إلى حساب مريض حتى يصلك دورك وإشعاراتك.</p>
    <button class="btn" id="bookNewAccount">إنشاء حساب جديد</button>
    <button class="btn ghost" id="bookLogin">تسجيل الدخول إلى حسابك</button>
    <button class="btn ghost" onclick="closeModal()">متابعة التصفح</button>`);
  $('#bookNewAccount').onclick = () => { closeModal(); renderNewAccountChoice(); };
  $('#bookLogin').onclick = () => { closeModal(); renderLoginChoice(); };
}
async function openBooking(doctorUid) {
  const gate = L.canBook(state.user, state.profile);
  if (!gate.ok) return promptCreateAccountToBook();
  if (banned()) return toast('حسابك محظور.');
  const d = state.doctors.find(x => x.uid === doctorUid) ||
    Object.assign({ uid: doctorUid }, (await db.collection('doctors').doc(doctorUid).get()).data());
  state.selectedDoctor = d;
  const dates = L.bookableDates(d, new Date(), 14);
  modal(`<h2>الحجز لدى د. ${esc(d.name)}</h2>
    ${d.preBookingNote ? `<p class="note-line small">${ICONS.info}<span>${esc(d.preBookingNote)}</span></p>` : ''}
    <label>اسم المريض ثلاثياً (إجباري)</label><input id="bName" placeholder="الاسم الأول واسم الأب واسم العائلة" value="${esc(state.profile ? state.profile.name : '')}">
    <label>رقم الهاتف المحمول</label><input id="bPhone" inputmode="numeric" maxlength="11" value="${esc(state.profile ? state.profile.phone : '')}">
    <div class="toggle-row" style="margin-top:14px"><span class="toggle-label">الحجز لأحد أفراد الأسرة</span>
      <input type="checkbox" id="bFamily" aria-label="الحجز لأحد أفراد الأسرة"></div>
    <div id="bRelationWrap" hidden><label>صلة القرابة (اختياري)</label><input id="bRelation" placeholder="ابني، زوجتي، والدي…"></div>
    <label>رقم هاتف بديل</label><input id="bAltPhone" inputmode="numeric" maxlength="11" placeholder="رقم آخر للتواصل عند الحاجة">
    <label>نوع الزيارة</label><select id="bVisitType">${L.VISIT_TYPES.map(t => `<option value="${t.key}">${t.label}${L.visitPrice(d, t.key) != null ? ' — ' + esc(L.fmtPrice(L.visitPrice(d, t.key))) : ''}</option>`).join('')}</select>
    <p class="muted" id="bPriceLine"></p>
    <label>اليوم</label><select id="bDate">${dates.map(x => `<option value="${x.key}">${x.label}</option>`).join('')}</select>
    <p class="muted small">يكون أول حجز في موعد وصول الطبيب ${esc(L.fmtTime(L.parseTime(d.arrivalTime) ?? 0))}، وسنرسل إليك تنبيهاً قبل دورك بنحو 10 دقائق.</p>
    <button class="btn" id="confirmBook">تأكيد الحجز</button>
    <button class="btn ghost" onclick="closeModal()">إلغاء</button>
    <p class="error" id="bookErr"></p>`);
  const updPrice = () => { const pr = L.visitPrice(d, $('#bVisitType').value);
    $('#bPriceLine').textContent = pr != null ? 'سعر ' + L.visitLabel($('#bVisitType').value) + ': ' + L.fmtPrice(pr) : ''; };
  $('#bVisitType').onchange = updPrice; updPrice();
  $('#bFamily').onchange = e => { $('#bRelationWrap').hidden = !e.target.checked;
    if (e.target.checked) $('#bName').value = ''; $('#bName').focus(); };
  $('#confirmBook').onclick = async () => {
    try {
      const name = $('#bName').value.trim(), phone = $('#bPhone').value.trim(),
        altPhone = $('#bAltPhone').value.trim(), date = $('#bDate').value;
      if (!L.validTripleName(name)) throw new Error('اكتب اسم المريض ثلاثياً: الاسم الأول واسم الأب واسم العائلة.');
      if (!L.validPhone(phone)) throw new Error('يجب أن يكون رقم الهاتف المحمول 11 رقماً ويبدأ بـ01.');
      if (!L.validPhone(altPhone)) throw new Error('اكتب رقم هاتف بديل صحيحاً من 11 رقماً يبدأ بـ01.');
      const booking = await createBooking(d, name, phone, date, altPhone, $('#bVisitType').value, $('#bFamily').checked, $('#bRelation').value.trim());
      showTicket(d, booking);
    } catch (e) { $('#bookErr').textContent = e.message && !e.code ? e.message : errText(e); }
  };
}
async function createBooking(d, name, phone, date, altPhone, visitType, isFamily, relation) {
  const counterRef = db.collection('counters').doc(d.uid + '_' + date);
  const bookingRef = db.collection('bookings').doc();
  const code = L.makeCode();
  const ticket = await db.runTransaction(async tx => {
    const c = await tx.get(counterRef);
    const next = (c.exists ? c.data().count : 0) + 1;
    tx.set(counterRef, { doctorUid: d.uid, date, count: next }, { merge: true });
    tx.set(bookingRef, {
      doctorUid: d.uid, doctorName: d.name, patientUid: state.user.uid,
      patientName: name, patientPhone: phone, patientAltPhone: altPhone || '', date, ticket: next, code,
      visitType: visitType || 'exam', visitPrice: L.visitPrice(d, visitType || 'exam'), isFamily: !!isFamily, relation: relation || '',
      status: 'waiting', notified10: false, createdAt: nowTs()
    });
    return next;
  });
  return { id: bookingRef.id, ticket, code, date, patientName: name, visitType: visitType || 'exam', visitPrice: L.visitPrice(d, visitType || 'exam') };
}
async function showTicket(d, b) {
  const snap = await db.collection('bookings').where('doctorUid', '==', d.uid).where('date', '==', b.date).get().catch(() => null);
  const all = snap ? snap.docs.map(x => x.data()) : [];
  const ahead = L.aheadCount(all, b.ticket);
  modal(`<div class="ticket"><div class="ticket-title">تذكرة دورك لدى د. ${esc(d.name)}</div>
    <div class="num">${b.ticket}</div>
    <div>${b.ticket === 1 ? 'أنت أول حجز، وموعدك هو موعد وصول الطبيب' : 'عدد من يسبقونك: ' + ahead + '، وموعدك التقريبي'} ${esc(L.fmtTime(L.approxMinutes(d, b.ticket)))}</div>
    <p>التاريخ: ${esc(b.date)}${b.visitType ? ' · ' + esc(L.visitLabel(b.visitType)) + (b.visitPrice != null ? ' — ' + esc(L.fmtPrice(b.visitPrice)) : '') : ''}</p><p>رمز الحجز</p><div class="code">${esc(b.code)}</div>
    <p class="muted small">سنرسل إليك تنبيهاً قبل دورك بنحو 10 دقائق.</p></div>
    <button class="btn black" data-copy-code="${esc(b.code)}">${ICONS.copy} نسخ الكود</button>
    <button class="btn" onclick="closeModal();nav('history')">حسناً</button>`);
  bindCopyButtons($('#modalCard'));
}
function openCodeLookup() {
  if (!state.user) { toast('سجّل الدخول أولاً، ولو كزائر.'); return renderAuth('patient'); }
  const statusAr = { waiting: 'في الانتظار', called: 'دورك الآن', done: 'تم الكشف', noshow: 'لم يحضر', cancelled: 'أُلغي' };
  modal(`<h2>الاستعلام برمز الحجز</h2>
    <label>اكتب رمز الحجز</label><input id="lookupCode" style="text-transform:uppercase">
    <button class="btn" id="lookupBtn">عرض الحجز</button>
    <button class="btn ghost" onclick="closeModal()">إلغاء</button>
    <div id="lookupResult"></div>`);
  $('#lookupBtn').onclick = async () => {
    const code = $('#lookupCode').value.trim().toUpperCase();
    if (!code) return toast('اكتب رمز الحجز.');
    const q = await db.collection('bookings').where('code', '==', code).limit(1).get().catch(() => null);
    $('#lookupResult').innerHTML = q && !q.empty
      ? (() => { const b = q.docs[0].data(); return `<div class="ticket"><div class="ticket-title">د. ${esc(b.doctorName)}</div><div class="num">${b.ticket}</div><p>${esc(b.date)} · ${esc(statusAr[b.status] || b.status)}</p><p>رمز الحجز</p><div class="code">${esc(b.code)}</div><button class="btn black small" data-copy-code="${esc(b.code)}">نسخ الكود</button></div>`; })()
      : '<p class="error">هذا الرمز غير موجود أو لا يخصك.</p>';
    bindCopyButtons($('#lookupResult'));
  };
}
async function renderHistory() {
  if (!state.user) { app.innerHTML = '<h2>سجل الحجوزات</h2><p class="muted">سجّل الدخول أولاً لعرض حجوزاتك.</p>'; return; }
  app.innerHTML = '<h2>سجل الحجوزات</h2><p class="muted">جارٍ جلب حجوزاتك…</p>';
  const field = state.role === 'doctor' ? 'doctorUid' : 'patientUid';
  const snap = await db.collection('bookings').where(field, '==', state.user.uid).get().catch(e => null);
  if (!snap) { app.innerHTML = '<h2>سجل الحجوزات</h2><p class="error">تعذر جلب الحجوزات الآن.</p>'; return; }
  const rows = snap.docs.map(d => Object.assign({ id: d.id }, d.data()))
    .sort((a, b) => (b.date + b.ticket).localeCompare(a.date + a.ticket));
  let rxByBooking = {};
  if (state.role !== 'doctor') {
    const rxSnap = await db.collection('prescriptions').where('patientUid', '==', state.user.uid).get().catch(() => null);
    if (rxSnap) rxSnap.docs.forEach(d => { const r = d.data(); (rxByBooking[r.bookingId] = rxByBooking[r.bookingId] || []).push(r); });
  }
  const statusAr = { waiting: 'في الانتظار', called: 'دورك الآن', done: 'تم الكشف', noshow: 'لم يحضر', cancelled: 'أُلغي' };
  app.innerHTML = '<h2>سجل الحجوزات</h2>' + (rows.length ? rows.map(b => `<div class="card">
    <div class="name">${state.role === 'doctor' ? esc(b.patientName) : 'د. ' + esc(b.doctorName)} — رقم ${b.ticket}</div>
    <p class="muted">${esc(b.date)} · ${esc(statusAr[b.status] || b.status)} · رمز ${esc(b.code)}${b.visitType ? ' · ' + esc(L.visitLabel(b.visitType)) + (b.visitPrice != null ? ' ' + esc(L.fmtPrice(b.visitPrice)) : '') : ''}${b.isFamily ? ' · حجز عائلي لـ' + esc(b.patientName) + (b.relation ? ' (' + esc(b.relation) + ')' : '') : ''}</p>
    ${(rxByBooking[b.id] || []).map(r => `<div class="card rx-card"><b>روشتة إلكترونية — د. ${esc(r.doctorName)}</b><p style="white-space:pre-wrap">${esc(r.text)}</p></div>`).join('')}
    ${state.role === 'doctor' ? `<p class="muted small">الهاتف: <span dir="ltr">${esc(b.patientPhone)}</span>${b.patientAltPhone ? ' · البديل: <span dir="ltr">' + esc(b.patientAltPhone) + '</span>' : ''}</p>` : ''}
    <button class="btn ghost small" data-copy-code="${esc(b.code)}">نسخ الكود</button>
    ${b.status === 'waiting' ? `<button class="btn ghost small" data-cancel="${b.id}">إلغاء الحجز</button>` : ''}
  </div>`).join('') : '<p class="muted">لا توجد حجوزات بعد.</p>') +
  `<div class="card"><h3>هل لديك رمز حجز؟</h3><label>اكتب الرمز</label><input id="codeInput" style="text-transform:uppercase">
   <button class="btn black small" id="codeBtn">عرض الحجز</button><div id="codeResult"></div></div>`;
  bindCopyButtons(app);
  app.querySelectorAll('[data-cancel]').forEach(btn => btn.onclick = () => {
    const b = rows.find(x => x.id === btn.dataset.cancel);
    modal(`<h2>إلغاء الحجز</h2>
      <p class="muted">سيُلغى حجزك لدى د. ${esc(b ? b.doctorName : '')} ويتحرر موعدك لغيرك، وسيصل إشعار إلى الطبيب فوراً.</p>
      <label>سبب الإلغاء (اختياري)</label><input id="cancelReason" placeholder="ظرف طارئ، سأحجز في يوم آخر…">
      <button class="btn" id="cancelConfirm">تأكيد الإلغاء</button>
      <button class="btn ghost" onclick="closeModal()">تراجع</button>`);
    $('#cancelConfirm').onclick = async () => {
      const reason = $('#cancelReason').value.trim();
      await db.collection('bookings').doc(btn.dataset.cancel).update({ status: 'cancelled', cancelReason: reason });
      if (b) await notify(b.doctorUid, 'أُلغي حجز', 'ألغى ' + b.patientName + ' حجزه رقم ' + b.ticket + ' بتاريخ ' + b.date + (reason ? '، والسبب: ' + reason : '') + '.', b.id);
      closeModal(); toast('أُلغي الحجز ووصل إشعار إلى الطبيب'); renderHistory();
    };
  });
  $('#codeBtn').onclick = async () => {
    const code = $('#codeInput').value.trim().toUpperCase();
    const q = await db.collection('bookings').where('code', '==', code).limit(1).get().catch(() => null);
    $('#codeResult').innerHTML = q && !q.empty
      ? (() => { const b = q.docs[0].data(); return `<p>د. ${esc(b.doctorName)} — رقم ${b.ticket} — ${esc(b.date)} — ${esc(statusAr[b.status] || b.status)}</p>`; })()
      : '<p class="error">هذا الرمز غير موجود أو لا يخصك.</p>';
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
  if (!d) {
    app.innerHTML = `<h2>لوحة تحكم الطبيب</h2>
      <div class="card"><div class="name">بيانات عيادتك غير مكتملة</div>
      <p class="muted">أكمل اسم العيادة والتخصص والعنوان وأيام العمل ومواعيد الفتح والوصول حتى تظهر للمرضى ويستطيعوا الحجز لديك.</p>
      <button class="btn" id="completeClinic">أكمل بيانات عيادتك</button></div>`;
    $('#completeClinic').onclick = () => renderDoctorSettings(doctorStub());
    return;
  }
  const incomplete = !d.specialty || !d.clinic || !d.address || !d.openTime || !d.arrivalTime || !d.minutesPerPatient || d.priceExam == null || d.priceConsult == null || d.priceFollowup == null;
  const today = L.dateKey(new Date());
  const snap = await db.collection('bookings').where('doctorUid', '==', d.uid).get().catch(() => null);
  const all = snap ? snap.docs.map(x => Object.assign({ id: x.id }, x.data())) : [];
  const todays = all.filter(b => b.date === today).sort((a, b) => a.ticket - b.ticket);
  const waiting = todays.filter(b => b.status === 'waiting');
  const upcoming = all.filter(b => b.date > today && b.status === 'waiting').sort((a, b) => a.date.localeCompare(b.date));
  const rxSnap = await db.collection('prescriptions').where('doctorUid', '==', d.uid).get().catch(() => null);
  const rxLatest = {};
  if (rxSnap) rxSnap.docs.forEach(x => { const r = x.data(); const dt = r.sentDate || '';
    if (!rxLatest[r.patientUid] || dt > rxLatest[r.patientUid]) rxLatest[r.patientUid] = dt; });
  const shown = L.searchPatients(todays, state.searchQ).slice().sort((x, y) => {
    const rank = s => (s === 'waiting' || s === 'called') ? 0 : 1;
    return rank(x.status) - rank(y.status) || x.ticket - y.ticket;
  });
  app.innerHTML = `<h2>لوحة تحكم الطبيب — د. ${esc(d.name)}</h2>
    ${incomplete ? `<div class="card"><div class="name">بيانات عيادتك غير مكتملة</div>
      <p class="muted">أكمل التخصص واسم العيادة والعنوان والمواعيد وأسعار الكشف والاستشارة والإعادة حتى تظهر للمرضى بصورة صحيحة.</p>
      <button class="btn" id="completeClinic">أكمل بيانات عيادتك</button></div>` : ''}
    <h3>إجراءات سريعة</h3>
    <div class="actions-grid">
      <button class="action-btn primary" id="sendNotifBtn">${ICONS.bell}<span>إرسال إشعار إلى الحاجزين</span></button>
      <button class="action-btn" id="announceBtn">${ICONS.megaphone}<span>أنا متاح اليوم</span></button>
      <button class="action-btn" id="toggleOpen">${ICONS.lock}<span>${d.isOpen === false ? 'فتح الحجز' : 'إغلاق الحجز'}</span></button>
      <button class="action-btn" id="doctorSearchBtn">${ICONS.search}<span>البحث عن مريض</span></button>
    </div>
    ${upcoming.length ? `<div class="card meta-card">${ICONS.calendar}<span>لديك حجوزات قادمة: ${upcoming.length}، أولها بتاريخ ${esc(upcoming[0].date)} باسم ${esc(upcoming[0].patientName)}</span></div>` : ''}
    <div class="stats">
      <div class="card"><b>${todays.filter(b => b.status !== 'cancelled').length}</b>حجوزات اليوم</div>
      <div class="card"><b>${waiting.length}</b>المنتظرون بالترتيب</div>
      <div class="card"><b>${todays.filter(b => b.status === 'done').length}</b>اكتمل الكشف</div>
      <div class="card"><b>${todays.filter(b => b.status === 'cancelled').length}</b>ألغوا الحجز</div>
      <div class="card"><b>${todays.filter(b => b.status === 'noshow').length}</b>لم يحضروا</div>
      <div class="card"><b>${(todays.find(b => b.status === 'called') || {}).ticket || '—'}</b>الدور الحالي</div>
    </div>
    <button class="btn" id="callNext" ${waiting.length ? '' : 'disabled'}>ابدأ واستدعِ التالي</button>
    <h3>حجوزات اليوم بالترتيب (${todays.length}) — المنتظرون ${waiting.length}</h3>
    ${shown.length ? shown.map(b => `<div class="card flex"><div style="flex:1">
      <div class="name">${b.status === 'waiting' || b.status === 'called' ? `<button class="check-btn" data-done="${b.id}" aria-label="انتهى المريض وغادر" title="انتهى وغادر">✓</button> ` : ''}${b.ticket}. ${esc(b.patientName)}${b.isFamily ? ' <span class="pill grey">حجز عائلي' + (b.relation ? ' · ' + esc(b.relation) : '') + '</span>' : ''}</div>
      <div class="muted"><span dir="ltr">${esc(b.patientPhone)}</span> <button class="call-btn" data-call-patient="${esc(b.patientPhone)}" data-call-name="${esc(b.patientName)}" aria-label="اتصال بالمريض">☎</button>${b.patientAltPhone ? ' · بديل <span dir="ltr">' + esc(b.patientAltPhone) + '</span> <button class="call-btn" data-call-patient="' + esc(b.patientAltPhone) + '" data-call-name="' + esc(b.patientName) + '" aria-label="اتصال بالرقم البديل">☎</button>' : ''} · ${esc({ waiting: 'في الانتظار', called: 'دوره الآن', done: 'تم الكشف', noshow: 'لم يحضر', cancelled: 'أُلغي' }[b.status] || b.status)} · نحو ${esc(L.fmtTime(L.approxMinutes(d, b.ticket)))}${b.visitType ? ' · ' + esc(L.visitLabel(b.visitType)) + (b.visitPrice != null ? ' ' + esc(L.fmtPrice(b.visitPrice)) : '') : ''}</div>${rxLatest[b.patientUid] ? '<div class="rx-sent">تم إرسال روشتة إلكترونية بتاريخ ' + esc(rxLatest[b.patientUid]) + '</div>' : ''}</div>
      ${b.status === 'waiting' || b.status === 'called' ? `<div class="patient-actions">
        <button class="btn small" data-summon="${b.id}">${ICONS.bell} استدعاء${b.summonCount ? ' (' + b.summonCount + ')' : ''}</button>
        <button class="btn small black" data-done="${b.id}">انتهى</button>
        <button class="btn ghost small" data-noshow="${b.id}">لم يحضر</button>
        <button class="btn ghost small" data-rx="${b.id}">روشتة إلكترونية</button></div>` : `<div class="patient-actions">
        ${b.status === 'done' || b.status === 'noshow' ? `<button class="btn small black" data-restore="${b.id}">استرجاع</button>` : ''}
        <button class="btn ghost small" data-rx="${b.id}">روشتة إلكترونية</button></div>`}
    </div>`).join('') : '<p class="muted">لا يوجد أحد في الانتظار.</p>'}`;
  $('#callNext').onclick = async () => {
    const next = waiting[0]; if (!next) return;
    await db.collection('bookings').doc(next.id).update({ status: 'called' });
    await db.collection('doctors').doc(d.uid).update({ currentTicket: next.ticket, currentTicketDate: today }).catch(() => {});
    notifyNearTurn(d.uid);
    await notify(next.patientUid, 'دورك الآن', 'يستدعيك د. ' + d.name + '، ورقمك ' + next.ticket, next.id);
    toast('تم استدعاء الرقم ' + next.ticket); renderDoctorHome();
  };
  app.querySelectorAll('[data-summon]').forEach(btn => btn.onclick = async () => {
    const b = todays.find(x => x.id === btn.dataset.summon); if (!b) return;
    btn.disabled = true;
    const count = (b.summonCount || 0) + 1;
    await db.collection('bookings').doc(b.id).update({ status: 'called', summonCount: count });
    await notify(b.patientUid, 'حان دورك', 'حان دورك، تفضل بالحضور إلى عيادة د. ' + d.name + '، ورقمك ' + b.ticket, b.id);
    toast('أُرسل الاستدعاء إلى ' + b.patientName + ' (' + count + ')');
    renderDoctorHome(true);
  });
  const finishOne = async (id, status) => {
    const b = todays.find(x => x.id === id);
    await db.collection('bookings').doc(id).update({ status });
    if (b) await db.collection('doctors').doc(d.uid).update({ currentTicket: b.ticket, currentTicketDate: today }).catch(() => {});
    notifyNearTurn(d.uid); renderDoctorHome();
  };
  app.querySelectorAll('[data-done]').forEach(b => b.onclick = () => finishOne(b.dataset.done, 'done'));
  app.querySelectorAll('[data-noshow]').forEach(b => b.onclick = () => finishOne(b.dataset.noshow, 'noshow'));
  app.querySelectorAll('[data-rx]').forEach(b => b.onclick = () => openPrescription(todays.find(x => x.id === b.dataset.rx)));
  app.querySelectorAll('[data-restore]').forEach(btn => btn.onclick = async () => {
    await db.collection('bookings').doc(btn.dataset.restore).update({ status: 'waiting' });
    toast('أُعيد المريض إلى قائمة الانتظار في دوره الأصلي'); renderDoctorHome();
  });
  app.querySelectorAll('[data-call-patient]').forEach(btn => btn.onclick = () => {
    modal(`<h2 style="text-align:center">هل تريد الاتصال بـ${esc(btn.dataset.callName)}؟<br><span dir="ltr">${esc(btn.dataset.callPatient)}</span></h2>
      <a class="btn tel" href="tel:${esc(btn.dataset.callPatient)}">نعم، اتصل</a>
      <button class="btn ghost" onclick="closeModal()">لا، إلغاء</button>`);
  });
  const cc = $('#completeClinic'); if (cc) cc.onclick = () => renderDoctorSettings(d);
  $('#sendNotifBtn').onclick = () => sendAnnouncement(d, todays, '');
  $('#announceBtn').onclick = () => sendAnnouncement(d, todays, 'الطبيب ' + d.name + ' سيكون متاحاً اليوم');
  $('#toggleOpen').onclick = () => toggleOpen(d);
  $('#doctorSearchBtn').onclick = openSearch;
}

/* الروشتة الإلكترونية: الطبيب يكتبها وتصل إلى المريض في سجل حجوزاته */
function openPrescription(b) {
  if (!b) return;
  modal(`<h2>روشتة إلكترونية</h2>
    <p class="muted">المريض: ${esc(b.patientName)} · رقم ${b.ticket} · ${esc(b.date)}</p>
    <label>نص الروشتة</label><textarea id="rxText" placeholder="اكتب الأدوية والجرعات والتعليمات…"></textarea>
    <button class="btn" id="rxSave">إرسال الروشتة إلى المريض</button>
    <button class="btn ghost" onclick="closeModal()">إلغاء</button>
    <p class="error" id="rxErr"></p>`);
  $('#rxSave').onclick = async () => {
    try {
      const text = $('#rxText').value.trim();
      if (!text) throw new Error('اكتب نص الروشتة أولاً.');
      await db.collection('prescriptions').add({
        bookingId: b.id, patientUid: b.patientUid, doctorUid: state.user.uid,
        doctorName: state.profile ? state.profile.name : b.doctorName,
        patientName: b.patientName, patientPhone: b.patientPhone || '', text, sentDate: L.dateKey(new Date()), createdAt: nowTs()
      });
      await notify(b.patientUid, 'روشتة إلكترونية جديدة', 'أرسل إليك د. ' + b.doctorName + ' روشتة إلكترونية، تجدها في خانة الروشتة الإلكترونية.', b.id);
      closeModal(); toast('أُرسلت الروشتة إلى المريض'); if (b._onSent) b._onSent(); else if (state.view==='home') renderDoctorHome(true);
    } catch (e) { $('#rxErr').textContent = e.message && !e.code ? e.message : errText(e); }
  };
}
async function notify(toUid, title, body, bookingId) {
  if (!toUid || toUid.startsWith('guest:') || toUid.startsWith('walkin:')) return;
  await db.collection('notifications').add({ toUid, title, body, bookingId: bookingId || '', read: false, createdAt: nowTs() }).catch(() => {});
}
function sendAnnouncement(d, todays, preset) {
  modal(`<h2>إرسال إشعار إلى الحاجزين</h2>
    <label>نص الإشعار</label><textarea id="annText">${esc(preset || '')}</textarea>
    <label>وقت حضورك (اختياري)</label><input id="annTime" type="time">
    <button class="btn" id="annSend">إرسال الإشعار</button>
    <button class="btn ghost" onclick="closeModal()">إلغاء</button>`);
  $('#annSend').onclick = async () => {
    let text = $('#annText').value.trim();
    const t = $('#annTime').value;
    if (t) text += ' — سأكون موجوداً في الساعة ' + L.fmtTime(L.parseTime(t));
    if (!text) return toast('اكتب نص الإشعار.');
    const targets = [...new Set(todays.filter(b => b.status === 'waiting' || b.status === 'called')
      .map(b => b.patientUid).filter(uid => uid && !uid.startsWith('walkin:')))];
    if (!targets.length) { closeModal(); return toast('لا يوجد حاجزون اليوم لتصلهم الإشعارات.'); }
    await Promise.all(targets.map(uid => notify(uid, 'إشعار من د. ' + d.name, text)));
    closeModal(); toast('تم إرسال الإشعار إلى ' + targets.length + ' من المرضى');
  };
}
function walkin(d, today) {
  modal(`<h2>حجز من العيادة</h2><label>اسم المريض ثلاثياً (إجباري)</label><input id="wName" placeholder="الاسم الأول واسم الأب واسم العائلة">
    <label>رقم الهاتف المحمول</label><input id="wPhone" inputmode="numeric" maxlength="11">
    <label>رقم هاتف بديل</label><input id="wAltPhone" inputmode="numeric" maxlength="11">
    <label>نوع الزيارة</label><select id="wVisitType">${L.VISIT_TYPES.map(t => `<option value="${t.key}">${t.label}${L.visitPrice(d, t.key) != null ? ' — ' + esc(L.fmtPrice(L.visitPrice(d, t.key))) : ''}</option>`).join('')}</select>
    <button class="btn" id="wSave">إضافة الحجز</button><button class="btn ghost" onclick="closeModal()">إلغاء</button>
    <p class="error" id="wErr"></p>`);
  $('#wSave').onclick = async () => {
    try {
      const name = $('#wName').value.trim(), phone = $('#wPhone').value.trim(), altPhone = $('#wAltPhone').value.trim();
      if (!L.validTripleName(name)) throw new Error('اكتب اسم المريض ثلاثياً: الاسم الأول واسم الأب واسم العائلة.');
      if (!L.validPhone(phone) || !L.validPhone(altPhone)) throw new Error('اكتب رقم الهاتف والرقم البديل، كل منهما 11 رقماً يبدأ بـ01.');
      const counterRef = db.collection('counters').doc(d.uid + '_' + today);
      const ref = db.collection('bookings').doc();
      const ticket = await db.runTransaction(async tx => {
        const c = await tx.get(counterRef); const next = (c.exists ? c.data().count : 0) + 1;
        tx.set(counterRef, { doctorUid: d.uid, date: today, count: next }, { merge: true });
        tx.set(ref, { doctorUid: d.uid, doctorName: d.name, patientUid: 'walkin:' + phone, patientName: name,
          patientPhone: phone, patientAltPhone: altPhone, date: today, ticket: next, code: L.makeCode(), status: 'waiting', walkin: true,
          visitType: $('#wVisitType').value, visitPrice: L.visitPrice(d, $('#wVisitType').value), createdAt: nowTs() });
        return next;
      });
      closeModal(); toast('أُضيف الحجز برقم ' + ticket); renderDoctorHome();
    } catch (e) { $('#wErr').textContent = e.message; }
  };
}
function toggleOpen(d) {
  if (d.isOpen === false) {
    db.collection('doctors').doc(d.uid).update({ isOpen: true, closedReason: '' }).then(() => { toast('فُتح الحجز'); renderDoctorHome(); });
    return;
  }
  modal(`<h2>إغلاق الحجز</h2><label>سبب الإغلاق (سيظهر للمرضى)</label>
    <input id="closeReason" placeholder="مسافر اليوم، وسأعود غداً في الساعة 5">
    <button class="btn" id="closeSave">إغلاق الحجز</button><button class="btn ghost" onclick="closeModal()">إلغاء</button>`);
  $('#closeSave').onclick = async () => {
    await db.collection('doctors').doc(d.uid).update({ isOpen: false, closedReason: $('#closeReason').value.trim() });
    closeModal(); toast('أُغلق الحجز'); renderDoctorHome();
  };
}
function doctorStub() {
  const p = state.profile || {};
  return { uid: state.user.uid, name: p.name || '', phone: p.phone || '', specialty: '', clinic: '',
    address: '', workingDays: [], openTime: '17:00', arrivalTime: '18:00', minutesPerPatient: 15, preBookingNote: '' };
}
function editPreBookingNote(d) {
  modal(`<h2>ملاحظة قبل الحجز</h2>
    <p class="muted small">تظهر هذه الملاحظة للمرضى في بطاقة الطبيب وقبل تأكيد الحجز.</p>
    <label>نص الملاحظة</label><textarea id="preNoteText" placeholder="مثال: أحضر التحاليل معك">${esc(d.preBookingNote || '')}</textarea>
    <button class="btn" id="preNoteSave">حفظ الملاحظة</button>
    <button class="btn ghost" id="preNoteRemove">حذف الملاحظة</button>
    <button class="btn ghost" onclick="closeModal()">إلغاء</button>`);
  $('#preNoteSave').onclick = async () => {
    await db.collection('doctors').doc(d.uid).set({ preBookingNote: $('#preNoteText').value.trim() }, { merge: true });
    closeModal(); toast('حُفظت ملاحظة قبل الحجز'); renderDoctorHome();
  };
  $('#preNoteRemove').onclick = async () => {
    await db.collection('doctors').doc(d.uid).set({ preBookingNote: '' }, { merge: true });
    closeModal(); toast('حُذفت ملاحظة قبل الحجز'); renderDoctorHome();
  };
}
function renderDoctorSettings(d) {
  app.innerHTML = `<h2>إعدادات العيادة والجدول</h2>
    <label>الاسم</label><input id="fName" value="${esc(d.name)}">
    <label>رقم الهاتف المحمول</label><input id="fPhone" value="${esc(d.phone)}" maxlength="11">
    ${doctorFieldsHtml(d)}
    <button class="btn" id="saveSettings">حفظ</button>
    <h3>ملاحظة قبل الحجز</h3>
    <textarea id="preNote" placeholder="مثال: أحضر التحاليل معك">${esc(d.preBookingNote || '')}</textarea>
    <div class="row"><button class="btn black small" id="saveNote">حفظ الملاحظة</button>
    <button class="btn ghost small" id="removeNote">حذف الملاحظة</button></div>
    <h3>إشعار للحاجزين اليوم</h3>
    <button class="btn ghost" id="delayBtn">سأتأخر اليوم…</button>
    <h3>حذف حجوزات اليوم</h3>
    <button class="btn ghost" id="clearDay">حذف حجوزات اليوم</button>
    <p class="error" id="setErr"></p>`;
  bindDayPicker();
  $('#saveSettings').onclick = async () => {
    try {
      const name = $('#fName').value.trim(), phone = $('#fPhone').value.trim();
      if (!name || !L.validPhone(phone)) throw new Error('اكتب الاسم ورقم هاتف محمول من 11 رقماً.');
      await saveDoctorDoc(d.uid, { name, phone });
      await db.collection('users').doc(d.uid).update({ name, phone });
      toast('حُفظت المواعيد'); nav('home');
    } catch (e) { $('#setErr').textContent = e.message; }
  };
  $('#saveNote').onclick = async () => { await db.collection('doctors').doc(d.uid).update({ preBookingNote: $('#preNote').value.trim() }); toast('حُفظت الملاحظة'); };
  $('#removeNote').onclick = async () => { await db.collection('doctors').doc(d.uid).update({ preBookingNote: '' }); $('#preNote').value = ''; toast('حُذفت الملاحظة'); };
  $('#delayBtn').onclick = async () => {
    const today = L.dateKey(new Date());
    const snap = await db.collection('bookings').where('doctorUid', '==', d.uid).where('date', '==', today).get();
    sendAnnouncement(d, snap.docs.map(x => x.data()), 'سأتأخر اليوم');
  };
  $('#clearDay').onclick = () => clearDay(d);
}
function clearDay(d) {
  modal(`<h2>حذف حجوزات اليوم</h2>
    <label>ملاحظة تُرسل إلى المرضى توضح السبب</label>
    <textarea id="clearNote" placeholder="مثال: ألغيت حجوزات اليوم لضيق الوقت، ولن أكون موجوداً اليوم"></textarea>
    <button class="btn" id="clearSave">حذف وإرسال الملاحظة</button>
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
    if (note) await Promise.all([...targets].map(uid => notify(uid, 'إلغاء حجوزات اليوم — د. ' + d.name, note)));
    closeModal(); toast('حُذفت حجوزات اليوم'); nav('home');
  };
}

/* ---------- notifications / emergency ---------- */
function watchNotifications() {
  state.unsubs.forEach(u => u()); state.unsubs = [];
  if (!state.user) return;
  let firstSnap = true;
  const un = db.collection('notifications').where('toUid', '==', state.user.uid)
    .onSnapshot(snap => {
      if (!firstSnap) {
        const fresh = snap.docChanges().filter(c => c.type === 'added' && !c.doc.data().read);
        if (fresh.length) {
          vibrateOnNotification();
          const n = fresh[0].doc.data();
          if (document.hidden || !appInForeground) showHeadsUp(n.title, n.body);
          else toast(n.title || 'إشعار جديد');
        }
      }
      firstSnap = false;
      const unread = snap.docs.filter(d => !d.data().read).length;
      state.notifCount = unread;
      const b = $('#notifBadge'); b.hidden = !unread; b.textContent = unread;
      if (state.view === 'notifications') renderNotifications(snap);
    }, () => {});
  state.unsubs.push(un);
  checkTurnReminders();
}
async function renderNotifications(existingSnap) {
  if (!state.user) { app.innerHTML = '<h2>الإشعارات</h2><p class="muted">سجّل الدخول أولاً.</p>'; return; }
  const snap = existingSnap || await db.collection('notifications').where('toUid', '==', state.user.uid).get().catch(() => null);
  const rows = snap ? snap.docs.map(d => Object.assign({ id: d.id }, d.data()))
    .sort((a, b) => ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0)) : [];
  app.innerHTML = '<h2>الإشعارات</h2>' + (rows.length ? rows.map(n => `<div class="card">
    <div class="name">${esc(n.title)}</div><p>${esc(n.body)}</p>
    ${n.read ? '' : '<span class="pill open">جديد</span>'}</div>`).join('')
    : '<p class="muted">لا توجد إشعارات بعد.</p>');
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
      const b = doc.data();
      const dSnap0 = await db.collection('doctors').doc(b.doctorUid).get().catch(() => null);
      if (dSnap0 && dSnap0.exists) {
        const aheadNow = aheadFromCurrent(dSnap0.data(), b.ticket);
        if (aheadNow <= 3 && !b['notifiedStep' + aheadNow] && !(aheadNow === 3 && b.notified3)) {
          const upd = { notified3: true }; upd['notifiedStep' + aheadNow] = true;
          await doc.ref.update(upd).catch(() => {});
          await notify(state.user.uid, aheadNow === 0 ? 'حان دورك' : 'اقترب دورك',
            aheadText(aheadNow) + ' (د. ' + b.doctorName + '، رقمك ' + b.ticket + ')', doc.id);
        }
      }
      if (b.notified10) continue;
      const dSnap = await db.collection('doctors').doc(b.doctorUid).get();
      if (!dSnap.exists) continue;
      const mins = L.minutesUntilTurn(dSnap.data(), b.ticket, b.date, new Date());
      if (mins !== null && mins <= 10 && mins >= -30) {
        await doc.ref.update({ notified10: true });
        await notify(state.user.uid, 'اقترب موعدك', 'موعدك لدى د. ' + b.doctorName + ' بعد نحو 10 دقائق، تحرك الآن.', doc.id);
        toast('موعدك لدى الطبيب بعد نحو 10 دقائق');
        if (window.Notification && Notification.permission === 'granted') new Notification('حجز الدكتور', { body: 'اقترب موعدك، تحرك الآن.' });
      }
    }
  } catch (e) { /* offline / rules not deployed yet */ }
}
setInterval(checkTurnReminders, 60000);

function renderEmergency() {
  const nums = [['الإسعاف', '123'], ['النجدة', '122'], ['الإطفاء', '180']];
  app.innerHTML = '<h2>الطوارئ</h2>' + nums.map(([name, num]) => `<div class="card emergency-card">
    <div class="name">${name}</div><div class="emergency-num">${num}</div>
    <button class="btn" data-call="${num}" data-name="${name}">اتصل بـ${name}</button></div>`).join('');
  app.querySelectorAll('[data-call]').forEach(b => b.onclick = () => {
    modal(`<h2 style="text-align:center">هل تريد الاتصال بـ${esc(b.dataset.name)}؟ ${esc(b.dataset.call)}</h2>
      <a class="btn tel" href="tel:${esc(b.dataset.call)}">نعم، اتصل</a>
      <button class="btn ghost" onclick="closeModal()">لا، إلغاء</button>`);
  });
}

/* ---------- ratings & reports ---------- */
async function openRatings(doctorUid) {
  const snap = await db.collection('ratings').where('doctorUid', '==', doctorUid).get().catch(() => null);
  const rows = snap ? snap.docs.map(d => d.data()) : [];
  const agg = L.ratingAvg(rows);
  let stars = 5;
  modal(`<h2>تقييمات الطبيب ${agg.count ? '<span class="star-glyph">★</span> ' + agg.avg + ' (' + agg.count + ')' : ''}</h2>
    ${rows.length ? rows.map(r => `<div class="card"><div class="flex">
      ${r.patientPhoto ? `<img class="avatar" src="${esc(r.patientPhoto)}">` : ''}
      <div><b>${esc(r.patientName)}</b> <span class="muted">${esc(r.patientPhone)}</span><br>${'<span class="star-glyph">' + '★'.repeat(r.stars || 0) + '</span>'}</div></div>
      <p>${esc(r.comment || '')}</p></div>`).join('') : '<p class="muted">لا توجد تقييمات بعد.</p>'}
    ${state.user && state.profile ? `<h3>قيّم الطبيب</h3>
      <div class="stars" id="starRow">${[1,2,3,4,5].map(i => `<span data-star="${i}" class="on">★</span>`).join('')}</div>
      <textarea id="rateComment" placeholder="اكتب ملاحظتك"></textarea>
      <p class="muted small">تنبيه: سيظهر اسمك ورقم هاتفك وصورتك مع التقييم كما في التعليقات تماماً.</p>
      <button class="btn" id="rateSave">نشر التقييم</button>` : '<p class="muted">سجّل الدخول بحسابك لتقييم الطبيب.</p>'}
    <button class="btn ghost" onclick="closeModal()">إغلاق</button>`);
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
    closeModal(); toast('نُشر تقييمك'); render(true);
  };
}
function openReport(targetUid, targetName) {
  if (!state.user) return toast('سجّل الدخول أولاً للإبلاغ.');
  modal(`<h2>بلاغ عن ${esc(targetName)}</h2>
    <label>ما الذي حدث؟</label><textarea id="reportText"></textarea>
    <button class="btn" id="reportSave">إرسال البلاغ</button>
    <button class="btn ghost" onclick="closeModal()">إلغاء</button>`);
  $('#reportSave').onclick = async () => {
    const reason = $('#reportText').value.trim(); if (!reason) return toast('اكتب سبب البلاغ.');
    await db.collection('reports').add({
      reporterUid: state.user.uid, reporterRole: state.role, targetUid, targetName,
      reason, status: 'new', createdAt: nowTs()
    });
    closeModal(); toast('وصل البلاغ إلى إدارة التطبيق');
  };
}

/* ---------- الدعم الفني وتقييم التطبيق ---------- */
function supportIdentity() {
  const known = deviceAccounts()[0] || {};
  return {
    name: (state.profile && state.profile.name) || known.name || '',
    phone: (state.profile && state.profile.phone) || known.phone || '',
    role: state.role || known.role || 'patient'
  };
}
function requireSignedInForSupport() {
  if (state.user) return true;
  toast('سجّل الدخول أولاً، ولو كزائر، حتى يصلنا طلبك.');
  if (state.role === 'patient') guestLogin().then(() => { if (state.user) openSupport(); });
  else renderAuth(state.role || 'doctor');
  return false;
}
function openSupport() {
  if (!requireSignedInForSupport()) return;
  if (banned()) return toast('حسابك محظور.');
  const idn = supportIdentity();
  modal(`<h2>الدعم الفني</h2>
    <p class="muted small">اكتب مشكلتك وستصل إلى فريق دعم التطبيق، وسنتواصل معك على رقم هاتفك.</p>
    <label>الاسم</label><input id="supName" value="${esc(idn.name)}">
    <label>رقم الهاتف المحمول</label><input id="supPhone" inputmode="numeric" maxlength="11" value="${esc(idn.phone)}">
    <label>موضوع المشكلة</label><input id="supSubject" placeholder="مثال: لا أستطيع تسجيل الدخول">
    <label>تفاصيل المشكلة</label><textarea id="supMsg" placeholder="اشرح ما حدث بالتفصيل"></textarea>
    <button class="btn" id="supSend">إرسال إلى فريق الدعم</button>
    <button class="btn ghost" onclick="closeModal()">إلغاء</button>
    <p class="error" id="supErr"></p>`);
  $('#supSend').onclick = async () => {
    try {
      const name = $('#supName').value.trim(), phone = $('#supPhone').value.trim();
      const subject = $('#supSubject').value.trim(), message = $('#supMsg').value.trim();
      if (!name) throw new Error('اكتب اسمك.');
      if (!L.validPhone(phone)) throw new Error('يجب أن يكون رقم الهاتف المحمول 11 رقماً ويبدأ بـ01.');
      if (!subject || !message) throw new Error('اكتب موضوع المشكلة وتفاصيلها.');
      await db.collection('support').add({
        uid: state.user.uid, name, phone, role: idn.role, subject, message,
        appVersion: APP_VERSION, status: 'new', createdAt: nowTs()
      });
      closeModal(); toast('وصل طلبك إلى فريق الدعم، شكراً لك');
    } catch (e) { $('#supErr').textContent = e.message && !e.code ? e.message : errText(e); }
  };
}
function openAppRating() {
  if (!requireSignedInForSupport()) return;
  if (banned()) return toast('حسابك محظور.');
  const idn = supportIdentity();
  let stars = 5;
  modal(`<h2>قيّم التطبيق</h2>
    <p class="muted small">رأيك يساعدنا على تحسين «حجز الدكتور».</p>
    <div class="stars" id="appStarRow">${[1,2,3,4,5].map(i => `<span data-star="${i}" class="on">★</span>`).join('')}</div>
    <label>تعليقك (اختياري)</label><textarea id="appRateComment" placeholder="ما الذي أعجبك؟ وما الذي نطوّره؟"></textarea>
    <button class="btn" id="appRateSave">إرسال التقييم</button>
    <button class="btn ghost" onclick="closeModal()">إلغاء</button>`);
  const row = $('#appStarRow');
  row.querySelectorAll('span').forEach(sp => sp.onclick = () => {
    stars = +sp.dataset.star;
    row.querySelectorAll('span').forEach(x => x.classList.toggle('on', +x.dataset.star <= stars));
  });
  $('#appRateSave').onclick = async () => {
    try {
      await db.collection('appRatings').add({
        uid: state.user.uid, name: idn.name, phone: idn.phone, role: idn.role,
        stars, comment: $('#appRateComment').value.trim(),
        appVersion: APP_VERSION, createdAt: nowTs()
      });
      closeModal(); toast('شكراً لتقييمك التطبيق');
    } catch (e) { toast(errText(e)); }
  };
}
function supportButtonsHtml() {
  return `<h3>الدعم والتقييم</h3>
    <div class="actions-grid">
      <button class="action-btn" id="supportBtn">${ICONS.support}<span>الدعم الفني</span></button>
    </div>`;
}
function bindSupportButtons() {
  const sb = $('#supportBtn'); if (sb) sb.onclick = openSupport;
  const rb = $('#appRateBtn'); if (rb) rb.onclick = openAppRating;
}

/* ---------- account / admin ---------- */
function compressPhoto(file) {
  return new Promise((resolve, reject) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2, sy = (img.height - side) / 2;
      const c = document.createElement('canvas');
      c.width = 240; c.height = 240;
      c.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, 240, 240);
      URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = reject; img.src = url;
  });
}
function renderNewAccountChoice() {
  setChrome(true);
  app.innerHTML = `<h2>إنشاء حساب جديد</h2>
    <p class="role-question" style="text-align:center">هل الحساب حساب مريض أم طبيب؟</p>
    <div class="big-choice">
      <button id="newPatient"><span class="role-icon patient">${ICONS.patient}</span><span class="role-text"><span class="role-label">حساب مريض</span><span class="role-sub">حجز موعد ومتابعة دورك</span></span></button>
      <button id="newDoctor"><span class="role-icon doctor">${ICONS.stethoscope}</span><span class="role-text"><span class="role-label">حساب طبيب</span><span class="role-sub">إدارة العيادة ومتابعة الحجوزات</span></span></button>
    </div>
    <button class="btn ghost" id="backToAccount">رجوع</button>`;
  $('#newPatient').onclick = () => { state.role = 'patient'; localStorage.setItem('hajz-role', 'patient'); renderAuth('patient', false, null, 'register'); };
  $('#newDoctor').onclick = () => { state.role = 'doctor'; localStorage.setItem('hajz-role', 'doctor'); renderAuth('doctor', false, null, 'register'); };
  $('#backToAccount').onclick = () => { state.view = 'account'; renderAccount(); };
}
function renderLoginChoice() {
  setChrome(true);
  const accounts = deviceAccounts();
  app.innerHTML = `<h2>تسجيل الدخول إلى حسابك</h2>
    ${accounts.length ? '<p class="muted">اختر حسابك المحفوظ على هذا الجهاز، أو اكتب رقم هاتفك وكلمة المرور.</p>' +
      accounts.map((a, i) => `<button class="card account-card" data-account="${i}"><div class="flex">
        <div class="avatar avatar-fallback">${ICONS.user}</div>
        <div style="text-align:start"><div class="name">${esc(a.name)}</div>
        <div class="muted"><span dir="ltr">${esc(a.phone)}</span> · ${a.role === 'doctor' ? 'طبيب' : 'مريض'}</div></div>
      </div></button>`).join('') : ''}
    <label>رقم الهاتف المحمول (11 رقماً)</label><input id="fPhone" inputmode="numeric" maxlength="11" placeholder="01xxxxxxxxx">
    <label>كلمة المرور</label><input id="fPass" type="password" placeholder="كلمة مرور حسابك" autocomplete="current-password">
    <button class="btn" id="loginBtn2">تسجيل الدخول</button>
    <button class="btn ghost" id="toNewAccount">ليس لديّ حساب، إنشاء حساب جديد</button>
    <p class="error" id="authErr"></p>`;
  app.querySelectorAll('[data-account]').forEach(b => b.onclick = () => {
    const a = accounts[+b.dataset.account];
    state.role = a.role; localStorage.setItem('hajz-role', a.role);
    renderAuth(a.role, false, a);
  });
  $('#loginBtn2').onclick = () => doLogin(state.role || 'patient');
  $('#toNewAccount').onclick = renderNewAccountChoice;
}
function openDeleteAccount() {
  const isGuest = state.user && state.user.isAnonymous;
  modal(`<h2>حذف الحساب</h2>
    <p>سيُحذف حسابك نهائياً${state.role === 'doctor' ? '، وستُحذف بيانات عيادتك من قائمة الأطباء' : ''}، ولن تستطيع الدخول بهذا الرقم مرة أخرى إلا بإنشاء حساب جديد. لا يمكن التراجع عن هذا الإجراء.</p>
    ${isGuest ? '' : '<label>اكتب كلمة المرور للتأكيد</label><input id="delPass" type="password" placeholder="كلمة مرور حسابك" autocomplete="current-password">'}
    <button class="btn" id="delConfirm">نعم، احذف حسابي نهائياً</button>
    <button class="btn ghost" onclick="closeModal()">إلغاء</button>
    <p class="error" id="delErr"></p>`);
  $('#delConfirm').onclick = async () => {
    try {
      const user = state.user, uid = user.uid;
      if (!isGuest) {
        const pass = $('#delPass').value;
        if (!pass) throw new Error('اكتب كلمة المرور للتأكيد.');
        const phone = (state.profile && state.profile.phone) || (user.email || '').split('@')[0];
        const cred = firebase.auth.EmailAuthProvider.credential(L.phoneToEmail(phone), pass);
        await user.reauthenticateWithCredential(cred);
      }
      if (state.role === 'doctor') await db.collection('doctors').doc(uid).delete().catch(() => {});
      await db.collection('users').doc(uid).delete().catch(() => {});
      await user.delete();
      localStorage.setItem('hajz-accounts', JSON.stringify(deviceAccounts().filter(a => a.uid !== uid)));
      state.profile = null; state.isAdmin = false; state.view = 'account';
      closeModal(); toast('حُذف حسابك نهائياً');
      renderAccount();
    } catch (e) {
      $('#delErr').textContent = e.code === 'auth/requires-recent-login'
        ? 'اكتب كلمة المرور مرة أخرى للتأكيد ثم اضغط حذف.'
        : (e.message && !e.code ? e.message : errText(e));
    }
  };
}
async function renderAccount() {
  const accounts = deviceAccounts();
  if (!state.authReady) { loading(); return; }
  if (!state.user) {
    app.innerHTML = `<h2>حسابي</h2>
      <button class="btn" id="newAccountBtn">إنشاء حساب جديد</button>
      <button class="btn black" id="loginAccountBtn">تسجيل الدخول إلى حسابك</button>
      <button class="btn ghost" id="guestBtn3">الدخول كزائر</button>
      ${accounts.length ? `<h3>حسابات على هذا الجهاز (${accounts.length})</h3>
        <p class="muted">اضغط على حسابك للدخول بكلمة المرور فقط.</p>` + accounts.map((a, i) =>
        `<button class="card account-card" data-account="${i}"><div class="flex">
          <div class="avatar avatar-fallback">${ICONS.user}</div>
          <div style="text-align:start"><div class="name">${esc(a.name)}</div>
          <div class="muted"><span dir="ltr">${esc(a.phone)}</span> · ${a.role === 'doctor' ? 'طبيب' : 'مريض'}</div></div>
        </div></button>`).join('') : ''}
      ${supportButtonsHtml()}`;
    $('#newAccountBtn').onclick = renderNewAccountChoice;
    $('#loginAccountBtn').onclick = renderLoginChoice;
    $('#guestBtn3').onclick = () => { if (!state.role) { state.role = 'patient'; localStorage.setItem('hajz-role', 'patient'); } setChrome(true); guestLogin(); };
    app.querySelectorAll('[data-account]').forEach(b => b.onclick = () => {
      const a = accounts[+b.dataset.account];
      state.role = a.role; localStorage.setItem('hajz-role', a.role); setChrome(true);
      renderAuth(a.role, false, a);
    });
    bindSupportButtons();
    return;
  }
  const p = state.profile;
  app.innerHTML = `<h2>حسابي</h2>
    <div class="card"><div class="flex">
      <button class="avatar-btn" id="avatarBtn" aria-label="تغيير الصورة الشخصية">
        ${p && p.photo ? `<img class="avatar" src="${esc(p.photo)}" alt="">` : '<span class="avatar avatar-fallback">' + ICONS.user + '</span>'}
        <span class="avatar-badge">${ICONS.camera}</span>
      </button>
      <div style="flex:1;min-width:0"><div class="name">${esc(p ? p.name : (state.user.isAnonymous ? 'زائر' : ''))}</div>
      <div class="muted">${esc(p ? p.phone : '')} · ${state.role === 'doctor' ? 'طبيب' : 'مريض'}${state.isAdmin ? ' · إدارة التطبيق' : ''}</div></div>
      <button class="role-switch-small" id="switchRole">تبديل الحساب</button>
    </div>
      ${state.user.isAnonymous ? '<button class="btn black small" id="convert2">إنشاء حسابي</button>' : ''}
      <input type="file" id="photoCamera" accept="image/*" capture="environment" hidden>
      <input type="file" id="photoGallery" accept="image/*" hidden>
    </div>
    ${state.role === 'doctor' && p ? '<button class="btn ghost" id="clinicSettings">تعديل مواعيد العيادة</button><button class="btn ghost" id="rxInboxBtn">روشتات المرضى</button>' : ''}
    ${supportButtonsHtml()}
    <h3>الإعدادات</h3>
    <div class="card"><button class="collapse-head" id="settingsToggle" aria-expanded="false"><span>تفاصيل الإعدادات</span><span class="chev">⌄</span></button>
    <div id="settingsDetails" hidden><b>كل الحسابات على هذا الجهاز (${accounts.length})</b>
      ${accounts.map(a => `<p>${esc(a.name)} — <span dir="ltr">${esc(a.phone)}</span> — ${a.role === 'doctor' ? 'طبيب' : 'مريض'}${a.uid === state.user.uid ? ' · الحساب الحالي' : ''}</p>`).join('') || '<p class="muted">لا توجد حسابات محفوظة.</p>'}
      <p class="muted small">رقم حسابك: ${esc(state.user.uid)}</p>
      <p class="muted small">إصدار التطبيق: ${APP_VERSION}</p>
      <button class="btn ghost small" id="checkUpdateBtn">التحقق من التحديثات (الإصدار الحالي ${APP_VERSION})</button>
      <div class="toggle-row"><span class="toggle-label">اهتزاز عند وصول إشعار</span>
      <input type="checkbox" id="vibrateToggle" ${localStorage.getItem('hajz-vibrate') === '0' ? '' : 'checked'} aria-label="اهتزاز عند وصول إشعار"></div></div></div>
    <button class="btn ghost" id="logoutBtn">تسجيل الخروج</button>
    <button class="btn ghost" id="deleteAccountBtn" style="color:var(--red-dark)">حذف الحساب</button>
    ${state.isAdmin ? '<div id="adminPanel"></div>' : ''}`;
  bindSupportButtons();
  const cv = $('#convert2'); if (cv) cv.onclick = renderNewAccountChoice;
  const savePhotoFile = async file => {
    if (!file) return;
    if (!p) { toast('أنشئ حسابك أولاً حتى تحفظ صورتك.'); return; }
    const data = await compressPhoto(file);
    await db.collection('users').doc(state.user.uid).update({ photo: data });
    if (state.role === 'doctor') await db.collection('doctors').doc(state.user.uid).update({ photo: data }).catch(() => {});
    await loadProfile(); toast('حُفظت صورتك'); renderAccount();
  };
  ['photoCamera', 'photoGallery'].forEach(id => {
    const input = $('#' + id);
    if (input) input.onchange = () => savePhotoFile(input.files[0]);
  });
  const av = $('#avatarBtn');
  if (av) av.onclick = () => {
    if (!p) { toast('أنشئ حسابك أولاً حتى تضيف صورتك.'); return; }
    modal(`<h2>الصورة الشخصية</h2>
      <button class="btn" id="photoTake">${ICONS.camera} التقاط صورة</button>
      <button class="btn ghost" id="photoPick">اختيار من المعرض</button>
      ${p.photo ? '<button class="btn ghost" id="photoRemove" style="color:var(--red-dark)">حذف الصورة</button>' : ''}
      <button class="btn ghost" onclick="closeModal()">إلغاء</button>`);
    $('#photoTake').onclick = () => { closeModal(); $('#photoCamera').click(); };
    $('#photoPick').onclick = () => { closeModal(); $('#photoGallery').click(); };
    const rm = $('#photoRemove');
    if (rm) rm.onclick = async () => {
      await db.collection('users').doc(state.user.uid).update({ photo: '' });
      if (state.role === 'doctor') await db.collection('doctors').doc(state.user.uid).update({ photo: '' }).catch(() => {});
      closeModal(); await loadProfile(); toast('حُذفت صورتك'); renderAccount();
    };
  };
  const st = $('#settingsToggle');
  if (st) st.onclick = () => { const det = $('#settingsDetails'); det.hidden = !det.hidden;
    st.classList.toggle('open', !det.hidden); st.setAttribute('aria-expanded', String(!det.hidden)); };
  const rxb = $('#rxInboxBtn'); if (rxb) rxb.onclick = () => { state.view = 'rxInbox'; render(); };
  const cs = $('#clinicSettings'); if (cs) cs.onclick = async () => renderDoctorSettings((await myDoctorDoc()) || doctorStub());
  $('#switchRole').onclick = openAccountSwitcher;
  const cu = $('#checkUpdateBtn'); if (cu) cu.onclick = () => checkForUpdates(true);
  const vt = $('#vibrateToggle');
  if (vt) vt.onchange = () => { localStorage.setItem('hajz-vibrate', vt.checked ? '1' : '0'); if (vt.checked) vibrateOnNotification(); toast(vt.checked ? 'تم تشغيل الاهتزاز عند وصول إشعار' : 'تم إيقاف الاهتزاز'); };
  $('#logoutBtn').onclick = async () => { state.view = 'account'; await auth.signOut(); toast('تم تسجيل الخروج'); renderAccount(); };
  $('#deleteAccountBtn').onclick = openDeleteAccount;
  if (state.isAdmin) renderAdmin();
}

/* مبدّل حسابات على طريقة فيسبوك: حسابات هذا الجهاز + إضافة حساب */
function openAccountSwitcher() {
  const accounts = deviceAccounts();
  modal(`<h2>تبديل الحساب</h2>
    ${accounts.length ? accounts.map((a, i) => `
      <button class="card account-card switch-row" data-switch="${i}">
        ${a.photo ? `<img class="avatar" src="${esc(a.photo)}" alt="">` : `<span class="avatar avatar-fallback">${ICONS.user}</span>`}
        <span class="switch-body"><span class="name">${esc(a.name)}</span>
        <span class="muted"><span dir="ltr">${esc(a.phone)}</span> · ${a.role === 'doctor' ? 'طبيب' : 'مريض'}</span></span>
        ${state.user && a.uid === state.user.uid ? '<span class="pill open">الحساب الحالي</span>' : ''}
      </button>`).join('') : '<p class="muted">لا توجد حسابات محفوظة على هذا الجهاز بعد.</p>'}
    <button class="btn" id="addAccountBtn">${ICONS.plus} إضافة حساب</button>
    <button class="btn ghost" onclick="closeModal()">إلغاء</button>`);
  $('#modalCard').querySelectorAll('[data-switch]').forEach(b => b.onclick = () => {
    const a = accounts[+b.dataset.switch];
    closeModal();
    if (state.user && a.uid === state.user.uid) return toast('هذا هو حسابك الحالي.');
    state.role = a.role; localStorage.setItem('hajz-role', a.role); setChrome(true);
    renderAuth(a.role, false, a); /* يطلب كلمة المرور فقط */
  });
  $('#addAccountBtn').onclick = () => {
    modal(`<h2>إضافة حساب</h2>
      <button class="btn" id="addNew">إنشاء حساب جديد</button>
      <button class="btn black" id="addLogin">تسجيل الدخول إلى حسابك</button>
      <button class="btn ghost" onclick="closeModal()">إلغاء</button>`);
    $('#addNew').onclick = () => { closeModal(); renderNewAccountChoice(); };
    $('#addLogin').onclick = () => { closeModal(); renderLoginChoice(); };
  };
}
async function renderAdmin() {
  const el = $('#adminPanel'); if (!el) return;
  el.innerHTML = '<h3>لوحة تحكم إدارة التطبيق</h3><p class="muted">جارٍ جلب البيانات…</p>';
  const [users, reports, support, appRatings] = await Promise.all([
    db.collection('users').get().catch(() => null),
    db.collection('reports').get().catch(() => null),
    db.collection('support').get().catch(() => null),
    db.collection('appRatings').get().catch(() => null)
  ]);
  const us = users ? users.docs.map(d => Object.assign({ uid: d.id }, d.data())) : [];
  const rs = reports ? reports.docs.map(d => Object.assign({ id: d.id }, d.data())) : [];
  const sup = (support ? support.docs.map(d => Object.assign({ id: d.id }, d.data())) : [])
    .sort((a, b) => ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0));
  const ars = appRatings ? appRatings.docs.map(d => Object.assign({ id: d.id }, d.data())) : [];
  const arAgg = L.ratingAvg(ars);
  el.innerHTML = `<h3>لوحة تحكم إدارة التطبيق</h3>
    <p>الأطباء: ${us.filter(u => u.role === 'doctor').length} · المرضى: ${us.filter(u => u.role === 'patient').length} · البلاغات: ${rs.length} · طلبات الدعم الجديدة: ${sup.filter(x => x.status === 'new').length}</p>
    <h3>رسائل الدعم الفني</h3>
    ${sup.length ? sup.map(x => `<div class="card"><b>${esc(x.subject)}</b>
      <p>${esc(x.message)}</p>
      <p class="muted">${esc(x.name)} · <span dir="ltr">${esc(x.phone)}</span> · ${x.role === 'doctor' ? 'طبيب' : 'مريض'} · إصدار ${esc(x.appVersion || '')}</p>
      <span class="pill ${x.status === 'new' ? 'open' : 'grey'}">${x.status === 'new' ? 'جديد' : 'تمت قراءته'}</span>
      ${x.status === 'new' ? `<button class="btn ghost small" data-supread="${x.id}">تمت القراءة</button>` : ''}
    </div>`).join('') : '<p class="muted">لا توجد رسائل دعم بعد.</p>'}
    <h3>تقييم التطبيق</h3>
    <p>${ars.length ? '<span class="star-glyph">★</span> ' + arAgg.avg + ' من 5 · ' + arAgg.count + ' تقييم' : 'لا توجد تقييمات للتطبيق بعد.'}</p>
    ${ars.map(x => `<div class="card"><span class="star-glyph">${'★'.repeat(x.stars || 0)}</span>
      <p>${esc(x.comment || '')}</p>
      <p class="muted">${esc(x.name)} · <span dir="ltr">${esc(x.phone)}</span> · ${x.role === 'doctor' ? 'طبيب' : 'مريض'} · إصدار ${esc(x.appVersion || '')}</p></div>`).join('')}
    <h3>البلاغات</h3>
    ${rs.length ? rs.map(r => `<div class="card"><b>${esc(r.targetName)}</b><p>${esc(r.reason)}</p>
      <span class="pill grey">${esc({ new: 'جديد' }[r.status] || r.status)}</span></div>`).join('') : '<p class="muted">لا توجد بلاغات.</p>'}
    <h3>كل الحسابات</h3>
    ${us.map(u => `<div class="card flex"><div style="flex:1"><b>${esc(u.name)}</b>
      <div class="muted">${esc(u.phone)} · ${u.role === 'doctor' ? 'طبيب' : 'مريض'}${u.banned ? ' · محظور' : ''}</div></div>
      <button class="btn ${u.banned ? 'black' : 'ghost'} small" style="width:auto" data-ban="${u.uid}" data-banned="${u.banned ? 1 : 0}">${u.banned ? 'إلغاء الحظر' : 'حظر'}</button></div>`).join('')}`;
  el.querySelectorAll('[data-supread]').forEach(b => b.onclick = async () => {
    await db.collection('support').doc(b.dataset.supread).update({ status: 'read' });
    toast('عُلّمت الرسالة كمقروءة'); renderAdmin();
  });
  el.querySelectorAll('[data-ban]').forEach(b => b.onclick = async () => {
    const ban = b.dataset.banned !== '1';
    await db.collection('users').doc(b.dataset.ban).update({ banned: ban });
    await db.collection('doctors').doc(b.dataset.ban).update({ banned: ban }).catch(() => {});
    toast(ban ? 'حُظر الحساب' : 'أُلغي الحظر'); renderAdmin();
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
    // High-importance channel so closed-app FCM push shows heads-up + vibrates.
    if (Push.createChannel) await Push.createChannel({
      id: 'hajz_notifications', name: 'إشعارات حجز الدكتور',
      importance: 5, visibility: 1, vibration: true, sound: 'default',
    }).catch(() => {});
    await Push.register();
    Push.addListener('registration', async token => {
      await db.collection('users').doc(state.user.uid).set(
        { fcmTokens: firebase.firestore.FieldValue.arrayUnion(token.value) }, { merge: true }).catch(() => {});
    });
    Push.addListener('pushNotificationReceived', n => { vibrateOnNotification(); if (document.hidden || !appInForeground) showHeadsUp(n.title, n.body); else toast(n.title || 'إشعار جديد'); });
  } catch (e) { /* web build: in-app notifications only */ }
}

/* ---------- router ---------- */
function render(keepSearch) {
  if (!state.role) return renderRoleChoice();
  const rxBtn = $('#rxNavBtn'); if (rxBtn) rxBtn.hidden = state.role === 'doctor';
  $('#topTitle').textContent = state.view === 'doctors' ? 'الأطباء'
    : state.view === 'prescriptions' ? 'الروشتة الإلكترونية'
    : state.view === 'assistant' ? 'المساعد الذكي'
    : state.view === 'rxInbox' ? 'روشتات المرضى'
    : state.role === 'doctor' ? 'لوحة تحكم الطبيب' : 'حجز الدكتور';
  if (state.view === 'notifications') return renderNotifications();
  if (state.view === 'history') return renderHistory();
  if (state.view === 'emergency') return renderEmergency();
  if (state.view === 'account') return renderAccount();
  if (state.view === 'prescriptions') return renderPatientPrescriptions();
  if (state.view === 'rxInbox') return renderDoctorRxInbox();
  if (state.view === 'assistant') return renderAssistant();
  if (state.view === 'doctors') return renderPatientHome(keepSearch);
  return state.role === 'doctor' ? renderDoctorHome(keepSearch) : renderPatientHome(keepSearch);
}

/* ---------- v1.0.9: القائمة الجانبية ---------- */
function closeDrawer(){ $('#drawer').hidden = true; $('#drawerOverlay').hidden = true; }
async function openDrawer(){
  const isDoctor = state.role === 'doctor' && state.profile && state.profile.role === 'doctor';
  const dark = localStorage.getItem('hajz-theme') === 'dark';
  const lang = window.HajzI18n ? window.HajzI18n.lang : 'ar';
  $('#drawer').innerHTML = `
    <div class="drawer-head">
      <svg class="brand-logo" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 84C20 62 8 44 8 29 8 15 19 6 31 6c8 0 15 4 19 11 4-7 11-11 19-11 12 0 23 9 23 23 0 15-12 33-42 55z" fill="#e11d48"/><polyline class="heart-ecg" points="18,48 38,48 45,34 55,62 61,48 82,48" fill="none" stroke="#111111" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/></svg>
      <span class="name">حجز الدكتور</span>
      <button class="icon-btn" id="drawerClose" style="margin-inline-start:auto" aria-label="إغلاق">✕</button>
    </div>
    <button class="drawer-item" data-drawer="assistant">${ICONS.megaphone}<span>المساعد الذكي</span></button>
    ${isDoctor ? `
    <button class="drawer-item" data-drawer="walkin">${ICONS.plus}<span>إضافة حجز من العيادة</span></button>
    <button class="drawer-item" data-drawer="browse">${ICONS.doctors}<span>تصفح الأطباء</span></button>
    <button class="drawer-item" data-drawer="prenote">${ICONS.note}<span>ملاحظة قبل الحجز</span></button>
    <button class="drawer-item" data-drawer="rxinbox">${ICONS.note}<span>روشتات المرضى</span></button>
    <button class="drawer-item danger" data-drawer="clearday">${ICONS.trash}<span>مسح حجوزات اليوم</span></button>` : `
    <button class="drawer-item" data-drawer="browse">${ICONS.doctors}<span>تصفح الأطباء</span></button>
    <button class="drawer-item" data-drawer="rx">${ICONS.note}<span>الروشتة الإلكترونية</span></button>`}
    <div class="drawer-sep"></div>
    <button class="drawer-item" data-drawer="rate">${ICONS.star}<span>قيّم التطبيق</span></button>
    <button class="drawer-item" data-drawer="support">${ICONS.support}<span>الدعم الفني</span></button>
    <div class="drawer-sep"></div>
    <div class="drawer-row"><span>اللغة</span>
      <select id="langSelect" aria-label="اللغة">
        <option value="ar" ${lang==='ar'?'selected':''}>العربية</option>
        <option value="en" ${lang==='en'?'selected':''}>English</option>
        <option value="ru" ${lang==='ru'?'selected':''}>Русский</option>
        <option value="es" ${lang==='es'?'selected':''}>Español</option>
      </select></div>
    <div class="drawer-row"><span>الوضع الليلي</span>
      <input type="checkbox" id="themeToggle" ${dark?'checked':''} aria-label="الوضع الليلي"></div>`;
  $('#drawer').hidden = false; $('#drawerOverlay').hidden = false;
  if (window.HajzI18n) window.HajzI18n.apply($('#drawer'));
  $('#drawerClose').onclick = closeDrawer;
  $('#themeToggle').onchange = e => {
    localStorage.setItem('hajz-theme', e.target.checked ? 'dark' : 'light'); applyTheme();
  };
  $('#langSelect').onchange = e => {
    if (window.HajzI18n) window.HajzI18n.set(e.target.value);
    closeDrawer(); render(true);
    // إعادة ترجمة القائمة السفلية والهيدر بعد تغيير اللغة
    setTimeout(() => { if (window.HajzI18n && e.target.value !== 'ar') window.HajzI18n.apply(document.body); }, 60);
    if (e.target.value === 'ar') setTimeout(() => render(true), 60);
  };
  $('#drawer').querySelectorAll('[data-drawer]').forEach(b => b.onclick = async () => {
    const act = b.dataset.drawer; closeDrawer();
    if (act === 'assistant') { state.view = 'assistant'; return render(); }
    if (act === 'rate') return openAppRating();
    if (act === 'support') return openSupport();
    if (act === 'rx') return nav('prescriptions');
    if (act === 'rxinbox') { state.view = 'rxInbox'; return render(); }
    if (act === 'browse') { state.view = 'doctors'; state.searchQ = ''; $('#searchInput').value = ''; return render(); }
    // إجراءات الطبيب تحتاج بيانات العيادة
    const d = await myDoctorDoc().catch(() => null);
    if (!d) { toast('أكمل بيانات عيادتك أولاً'); return nav('home'); }
    if (act === 'walkin') return walkin(d, L.dateKey(new Date()));
    if (act === 'prenote') return editPreBookingNote(d);
    if (act === 'clearday') return clearDay(d);
  });
}
$('#menuBtn').addEventListener('click', openDrawer);
$('#drawerOverlay').addEventListener('click', closeDrawer);

/* ---------- خانة الروشتة الإلكترونية للمريض ---------- */
function rxDate(r){
  if (r.sentDate) return r.sentDate;
  if (r.createdAt && r.createdAt.seconds) return L.dateKey(new Date(r.createdAt.seconds * 1000));
  return '';
}
async function renderPatientPrescriptions(){
  if (!state.user) { app.innerHTML = '<h2>الروشتة الإلكترونية</h2><p class="muted">سجّل الدخول أولاً لعرض روشتاتك.</p>'; return; }
  app.innerHTML = '<h2>الروشتة الإلكترونية</h2><p class="muted">جارٍ جلب روشتاتك…</p>';
  const snap = await db.collection('prescriptions').where('patientUid', '==', state.user.uid).get().catch(() => null);
  const rows = snap ? snap.docs.map(d => Object.assign({ id: d.id }, d.data()))
    .sort((a, b) => rxDate(b).localeCompare(rxDate(a))) : [];
  app.innerHTML = '<h2>الروشتة الإلكترونية</h2>' + (rows.length ? rows.map(r => `
    <div class="card rx-card"><div class="name">د. ${esc(r.doctorName)}</div>
    <p class="muted small">تم إرسال روشتة إلكترونية بتاريخ ${esc(rxDate(r))}</p>
    <p style="white-space:pre-wrap">${esc(r.text)}</p></div>`).join('')
    : '<p class="muted">لا توجد روشتات بعد. عندما يرسل إليك الطبيب روشتة إلكترونية ستظهر هنا.</p>');
}

/* ---------- صندوق روشتات الطبيب (على طريقة محادثات واتساب) ---------- */
async function renderDoctorRxInbox(){
  if (!state.user || !state.profile || state.profile.role !== 'doctor') return renderAuth('doctor');
  app.innerHTML = '<h2>روشتات المرضى</h2><p class="muted">جارٍ جلب الروشتات…</p>';
  const [rxSnap, bkSnap] = await Promise.all([
    db.collection('prescriptions').where('doctorUid', '==', state.user.uid).get().catch(() => null),
    db.collection('bookings').where('doctorUid', '==', state.user.uid).get().catch(() => null)
  ]);
  const rx = rxSnap ? rxSnap.docs.map(d => Object.assign({ id: d.id }, d.data())) : [];
  const bookings = bkSnap ? bkSnap.docs.map(d => Object.assign({ id: d.id }, d.data())) : [];
  const byPatient = {};
  bookings.forEach(b => {
    if (!byPatient[b.patientUid]) byPatient[b.patientUid] = { uid: b.patientUid, name: b.patientName, phone: b.patientPhone, booking: b, rx: [] };
    if (b.date >= byPatient[b.patientUid].booking.date) byPatient[b.patientUid].booking = b;
  });
  rx.forEach(r => {
    if (!byPatient[r.patientUid]) byPatient[r.patientUid] = { uid: r.patientUid, name: r.patientName, phone: r.patientPhone || '', booking: null, rx: [] };
    byPatient[r.patientUid].rx.push(r);
  });
  const patients = Object.values(byPatient).sort((a, b) => {
    const la = a.rx.length ? rxDate(a.rx[a.rx.length - 1]) : '', lb = b.rx.length ? rxDate(b.rx[b.rx.length - 1]) : '';
    return lb.localeCompare(la);
  });
  state.rxPatients = patients;
  app.innerHTML = '<h2>روشتات المرضى</h2>' + (patients.length ? patients.map((pt, i) => {
    const last = pt.rx.slice().sort((a, b) => rxDate(a).localeCompare(rxDate(b))).pop();
    return `<button class="card chat-row" data-rx-patient="${i}">
      <span class="avatar avatar-fallback">${ICONS.user}</span>
      <span style="flex:1;min-width:0"><span class="name">${esc(pt.name)}</span>
      <span class="muted" style="display:block"><span dir="ltr">${esc(pt.phone || '')}</span>${last ? ' · تم إرسال روشتة إلكترونية بتاريخ ' + esc(rxDate(last)) : ''}</span></span>
      <span class="chev" style="color:var(--muted);font-size:22px">‹</span></button>`;
  }).join('') : '<p class="muted">لا توجد روشتات بعد.</p>');
  app.querySelectorAll('[data-rx-patient]').forEach(b => b.onclick = () => openRxChat(patients[+b.dataset.rxPatient]));
}
function openRxChat(pt){
  if (!pt) return;
  const msgs = pt.rx.slice().sort((a, b) => rxDate(a).localeCompare(rxDate(b)));
  app.innerHTML = `<h2>${esc(pt.name)}</h2>
    <p class="muted"><span dir="ltr">${esc(pt.phone || '')}</span></p>
    ${msgs.length ? msgs.map(r => `<div class="chat-bubble me" data-no-i18n>${esc(r.text)}<div class="chat-date">روشتة إلكترونية · ${esc(rxDate(r))}</div></div>`).join('')
      : '<p class="muted">لا توجد روشتات مرسلة إلى هذا المريض بعد.</p>'}
    <button class="btn" id="rxSendNew">إرسال روشتة جديدة</button>
    <button class="btn ghost" id="rxBack">رجوع</button>`;
  $('#rxBack').onclick = () => renderDoctorRxInbox();
  $('#rxSendNew').onclick = () => {
    const b = pt.booking || { id: '', patientUid: pt.uid, patientName: pt.name, patientPhone: pt.phone, doctorName: state.profile.name, ticket: '—', date: L.dateKey(new Date()) };
    b._onSent = () => renderDoctorRxInbox();
    openPrescription(b);
  };
}

/* ---------- المساعد الذكي: محادثة ثابتة + نموذج خارجي مجاني + بديل محلي ---------- */
const ASSISTANT_TEXT = {
  ar: { hello:'مرحباً بك، أنا المساعد الذكي في «حجز الدكتور». أساعدك في الوصول إلى الطبيب المناسب المتاح، وأرشدك إلى كل ما تحتاجه داخل التطبيق. كيف أستطيع مساعدتك اليوم؟',
    maker:'المطور هو حسين رضوان.', refusal:'آسف، لا أستطيع الإجابة عن هذا السؤال. أنا هنا فقط لمساعدتك في البحث عن الأطباء واستخدام التطبيق.',
    found:'إليك أقرب الأطباء المتاحين على التطبيق:', none:'لم أجد طبيباً مطابقاً على التطبيق بعد. جرّب تخصصاً أو مدينة أخرى، أو تصفح قائمة الأطباء من الرئيسية.',
    available:'متاح اليوم', closed:'مغلق اليوم', km:'كم', book:'احجز', away:'يبعد نحو',
    typing:'يكتب الآن…', clear:'مسح المحادثة', send:'إرسال', placeholder:'اكتب رسالتك هنا…',
    privacy:'تُعالج رسائلك لتوليد الردود، ولا تُرسل بيانات حسابك أو حجوزاتك.',
    chips:['أقرب طبيب متاح اليوم','كيف أستخدم التطبيق؟','ما التخصصات المتاحة؟'],
    specialties:'التخصصات المتاحة على التطبيق حالياً:', specialtiesNone:'لا توجد تخصصات مسجلة على التطبيق بعد، وسيظهر الأطباء هنا فور تسجيلهم.' },
  en: { hello:'Welcome, I am the smart assistant in Doctor Booking. I help you reach the right available doctor and guide you through everything in the app. How can I help you today?',
    maker:'The developer is Hussein Radwan.', refusal:'Sorry, I cannot answer that question. I am here only to help you find doctors and use the app.',
    found:'Here are the nearest available doctors on the app:', none:'I could not find a matching doctor on the app yet. Try another specialty or city, or browse the doctors list.',
    available:'Available today', closed:'Closed today', km:'km', book:'Book', away:'about',
    typing:'Typing…', clear:'Clear chat', send:'Send', placeholder:'Type your message here…',
    privacy:'Your messages are processed to generate replies; your account and booking data are not sent.',
    chips:['Nearest doctor available today','How do I use the app?','What specialties are available?'],
    specialties:'Specialties currently available on the app:', specialtiesNone:'No specialties are registered on the app yet; doctors will appear here once they register.' },
  ru: { hello:'Здравствуйте, я умный помощник в приложении «Запись к врачу». Помогу найти подходящего доступного врача и подскажу, как пользоваться приложением. Чем могу помочь сегодня?',
    maker:'Разработчик — Хусейн Радван.', refusal:'Извините, я не могу ответить на этот вопрос. Я здесь только для поиска врачей и помощи с приложением.',
    found:'Вот ближайшие доступные врачи в приложении:', none:'Подходящий врач в приложении пока не найден. Попробуйте другую специальность или город.',
    available:'Доступен сегодня', closed:'Сегодня закрыто', km:'км', book:'Записаться', away:'примерно',
    typing:'Печатает…', clear:'Очистить чат', send:'Отправить', placeholder:'Напишите сообщение…',
    privacy:'Ваши сообщения обрабатываются для генерации ответов; данные аккаунта и записей не отправляются.',
    chips:['Ближайший доступный врач сегодня','Как пользоваться приложением?','Какие специальности доступны?'],
    specialties:'Специальности, доступные сейчас в приложении:', specialtiesNone:'В приложении пока нет зарегистрированных специальностей.' },
  es: { hello:'Hola, soy el asistente inteligente de Reserva de médico. Te ayudo a llegar al médico disponible adecuado y te guío en todo lo que necesites dentro de la app. ¿Cómo puedo ayudarte hoy?',
    maker:'El desarrollador es Hussein Radwan.', refusal:'Lo siento, no puedo responder a eso. Solo estoy aquí para ayudarte a buscar médicos y usar la app.',
    found:'Estos son los médicos disponibles más cercanos en la app:', none:'Aún no encontré un médico que coincida en la app. Prueba otra especialidad o ciudad.',
    available:'Disponible hoy', closed:'Cerrado hoy', km:'km', book:'Reservar', away:'a unos',
    typing:'Escribiendo…', clear:'Borrar chat', send:'Enviar', placeholder:'Escribe tu mensaje…',
    privacy:'Tus mensajes se procesan para generar respuestas; no se envían datos de tu cuenta ni de tus reservas.',
    chips:['Médico disponible más cercano hoy','¿Cómo uso la app?','¿Qué especialidades hay?'],
    specialties:'Especialidades disponibles ahora en la app:', specialtiesNone:'Aún no hay especialidades registradas en la app.' }
};
const ASSISTANT_HELP = {
  ar: { book:'للحجز: من الرئيسية اختر الطبيب، اضغط «احجز»، اكتب اسم المريض ثلاثياً ورقم الهاتف ورقماً بديلاً، اختر نوع الزيارة واليوم، ثم «تأكيد الحجز». ستصلك تذكرة برقم دورك ورمز الحجز، وتنبيهات قبل دورك.',
    cancel:'لإلغاء حجز: افتح «سجل الحجوزات»، اضغط «إلغاء الحجز» بجانب حجزك، واكتب السبب إن أردت، ثم أكّد. سيصل إشعار إلى الطبيب فوراً.',
    prescription:'روشتتك الإلكترونية تجدها في خانة «الروشتة الإلكترونية» في القائمة السفلية، وتصلك إشعارات عند إرسال روشتة جديدة إليك.',
    account:'لإنشاء حساب: اضغط «حسابي» ثم «إنشاء حساب جديد» واختر حساب مريض أو طبيب. وللدخول بحسابك اضغط «تسجيل الدخول إلى حسابك» واكتب رقم هاتفك وكلمة المرور.',
    update:'عند وجود تحديث سيظهر لك تنبيه داخل التطبيق، اضغط «تحديث الآن» وسيُنزَّل التحديث ثم أكّد التثبيت. يمكنك أيضاً التحقق من «حسابي» ثم «تفاصيل الإعدادات».',
    emergency:'أرقام الطوارئ في خانة «الطوارئ»: الإسعاف 123، النجدة 122، الإطفاء 180. اضغط الرقم وسيطلب منك التطبيق التأكيد قبل الاتصال.',
    price:'أسعار كل طبيب ظاهرة في بطاقته: سعر الكشف والاستشارة والإعادة بالجنيه، وتظهر أيضاً عند اختيار نوع الزيارة أثناء الحجز.',
    notification:'تصلك إشعارات قبل دورك: عندما يبقى أمامك 3 أشخاص ثم شخصان ثم شخص واحد ثم عند حلول دورك، حتى لو كان التطبيق مغلقاً، مع اهتزاز الهاتف. اسمح بالإشعارات من إعدادات هاتفك.',
    guest:'يمكنك الدخول كزائر لتصفح الأطباء ومشاهدة كل شيء، لكن تأكيد الحجز يحتاج إلى حساب مريض حتى يصلك دورك وإشعاراتك.',
    useApp:'من الرئيسية تتصفح الأطباء وتحجز موعدك، ومن القائمة السفلية تتابع إشعاراتك وسجل حجوزاتك وروشتتك الإلكترونية وأرقام الطوارئ وحسابك، ومن القائمة الجانبية تصل إلى المساعد الذكي واللغة والوضع الليلي والدعم الفني. اسألني عن أي خطوة وسأرشدك إليها.',
    doctorJoin:'إذا كنت طبيباً: أنشئ «حساب طبيب» واكتب تخصصك واسم العيادة وعنوانها وأيام العمل والمواعيد وأسعار الكشف والاستشارة والإعادة، وستظهر للمرضى في قائمة الأطباء.' },
  en: { book:'To book: choose a doctor on Home, tap “Book”, enter the patient full name, phone and an alternative phone, pick visit type and day, then confirm. You get a ticket with your turn number and code, plus reminders before your turn.',
    cancel:'To cancel: open Booking history, tap “Cancel booking”, add a reason if you like, and confirm. The doctor is notified immediately.',
    prescription:'Your e-prescriptions are in the “E-prescription” tab in the bottom menu, and you get a notification when a new one is sent.',
    account:'To create an account: tap “My account”, then “Create a new account”, and choose patient or doctor. To log in, tap “Log in to your account” with your phone and password.',
    update:'When an update exists, a notice appears in the app. Tap “Update now”, then confirm installation. You can also check in My account → Settings details.',
    emergency:'Emergency numbers are in the Emergency tab: ambulance 123, police 122, fire 180. The app asks for confirmation before calling.',
    price:'Each doctor prices are on his card: consultation, advice and follow-up in EGP, also shown when choosing the visit type while booking.',
    notification:'You get reminders before your turn: when 3, then 2, then 1 person is ahead, and when your turn comes, even if the app is closed, with vibration. Allow notifications in your phone settings.',
    guest:'You can continue as guest to browse doctors and see everything, but confirming a booking needs a patient account so your turn and notifications reach you.',
    useApp:'On Home you browse doctors and book; the bottom menu holds notifications, booking history, e-prescriptions, emergency numbers and your account; the side menu holds the smart assistant, language, night mode and support. Ask me about any step.',
    doctorJoin:'If you are a doctor: create a doctor account with your specialty, clinic name and address, working days, times, and consultation/advice/follow-up prices, and you will appear in the doctors list.' }
};
function assistantLang(){ const l = window.HajzI18n ? window.HajzI18n.lang : 'ar'; return ASSISTANT_TEXT[l] ? l : 'ar'; }

/* محادثة محفوظة على الجهاز لكل حساب، حتى تبقى ثابتة عند الخروج والعودة */
function assistantChatKey(){ return 'hajz-assistant-chat-' + ((state.user && state.user.uid) || 'guest'); }
let assistantMsgs = null, assistantBusy = false;
function loadAssistantMsgs(){
  try { const raw = JSON.parse(localStorage.getItem(assistantChatKey()) || '[]'); if (Array.isArray(raw)) return raw; } catch (e) {}
  return [];
}
function saveAssistantMsgs(){
  try { localStorage.setItem(assistantChatKey(), JSON.stringify(assistantMsgs.slice(-100).map(m => { const c = Object.assign({}, m); delete c.html; return c; }))); } catch (e) {}
}
function fmtChatTime(ts){
  if (!ts) return '';
  const d = new Date(ts);
  return d.toLocaleTimeString(assistantLang() === 'ar' ? 'ar-EG' : assistantLang(), { hour: 'numeric', minute: '2-digit' });
}
function doctorCardsHtml(results, T){
  return results.map(r => {
    const d = r.doctor;
    return `<div class="card doctor-mini" data-doctor-details="${esc(d.uid)}" role="button" tabindex="0">
      ${d.photo ? `<img class="avatar" src="${esc(d.photo)}" alt="">` : `<div class="avatar avatar-fallback">${ICONS.stethoscope}</div>`}
      <div class="mini-body"><div class="mini-top"><span class="name">د. ${esc(d.name)}</span>
      <span class="pill ${r.open ? 'open' : 'closed'}"><span class="online-dot ${r.open ? 'on' : 'off'}"></span>${r.open ? T.available : T.closed}</span></div>
      <div class="muted mini-spec">${esc(d.specialty || '')}${d.clinic ? ' · ' + esc(d.clinic) : ''}${d.address ? ' · ' + esc(d.address) : ''}${r.distanceKm != null ? ' · ' + T.away + ' ' + r.distanceKm + ' ' + T.km : ''}${d.priceExam != null ? ' · ' + esc(L.fmtPrice(d.priceExam)) : ''}</div></div>
      <button class="btn small mini-book" data-book="${esc(d.uid)}">${T.book}</button></div>`;
  }).join('');
}
function renderAssistant(){
  const T = ASSISTANT_TEXT[assistantLang()];
  if (!assistantMsgs) assistantMsgs = loadAssistantMsgs();
  if (!assistantMsgs.length) { assistantMsgs = [{ from: 'them', text: T.hello, ts: Date.now() }]; saveAssistantMsgs(); }
  app.innerHTML = `<div class="chat-screen">
    <div class="chat-head"><h2>المساعد الذكي</h2>
      <button class="btn ghost small chat-clear" id="assistantClear">${esc(T.clear)}</button></div>
    <p class="chat-privacy muted small">${esc(T.privacy)}</p>
    <div class="chat-msgs" id="assistantMsgs"></div>
    <div class="chat-chips" id="assistantChips">${T.chips.map(c =>
      `<button class="chip" data-chip="${esc(c)}" data-no-i18n>${esc(c)}</button>`).join('')}</div>
    <div class="chat-inputbar">
      <input id="assistantInput" placeholder="${esc(T.placeholder)}" autocomplete="off" enterkeyhint="send">
      <button class="btn chat-send" id="assistantSend">${esc(T.send)}</button>
    </div></div>`;
  const box = $('#assistantMsgs');
  const draw = typing => {
    box.innerHTML = assistantMsgs.map(m => {
      const cards = (m.cardUids && m.cardUids.length && state.doctors.length)
        ? doctorCardsHtml(m.cardUids.map(uid => {
            const d = state.doctors.find(x => x.uid === uid);
            return d ? { doctor: d, open: d.isOpen !== false && L.isWorkingDay(d, new Date()), distanceKm: null } : null;
          }).filter(Boolean), T) : (m.html || '');
      return `<div class="chat-row-msg ${m.from}"><div class="chat-bubble ${m.from}" data-no-i18n>${esc(m.text || '')}${cards}
        <div class="chat-time">${fmtChatTime(m.ts)}</div></div></div>`;
    }).join('') + (typing ? `<div class="chat-row-msg them"><div class="chat-bubble them typing" data-no-i18n>${esc(T.typing)}<span class="typing-dots"><i></i><i></i><i></i></span></div></div>` : '');
    bindDoctorCards(box);
    box.scrollTop = box.scrollHeight;
  };
  draw(false);
  /* عند فتح الشاشة من جديد قد لا تكون بيانات الأطباء محمّلة بعد لبطاقات المحفوظة */
  if (assistantMsgs.some(m => m.cardUids && m.cardUids.length) && !state.doctors.length)
    fetchDoctors().then(() => { if (state.view === 'assistant') draw(false); }).catch(() => {});
  /* ارتفاع الشاشة يتبع لوحة المفاتيح حتى لا يختفي شريط الإدخال */
  const fit = () => {
    const vv = window.visualViewport;
    const screen = $('.chat-screen'); if (!screen) return;
    const top = screen.getBoundingClientRect().top;
    const nav = $('#bottomNav');
    const navH = (nav && !nav.hidden && (!vv || vv.height > window.innerHeight - 120)) ? nav.offsetHeight : 0;
    const h = (vv ? vv.height : window.innerHeight) - top - navH - 8;
    screen.style.height = Math.max(320, h) + 'px';
    box.scrollTop = box.scrollHeight;
  };
  fit();
  if (window.visualViewport) {
    const onResize = () => { if (state.view === 'assistant') fit(); else window.visualViewport.removeEventListener('resize', onResize); };
    window.visualViewport.addEventListener('resize', onResize);
  }
  const send = async text => {
    const input = $('#assistantInput');
    const q = (text || input.value).trim(); if (!q || assistantBusy) return;
    input.value = ''; assistantBusy = true;
    $('#assistantSend').disabled = true;
    assistantMsgs.push({ from: 'me', text: q, ts: Date.now() }); saveAssistantMsgs(); draw(true);
    let reply;
    try { reply = await assistantReply(q); }
    catch (e) { reply = { from: 'them', text: T.refusal }; }
    reply.ts = Date.now();
    assistantMsgs.push(reply); saveAssistantMsgs();
    assistantBusy = false;
    const btn = $('#assistantSend'); if (btn) btn.disabled = false;
    if (state.view === 'assistant') draw(false);
  };
  $('#assistantSend').onclick = () => send();
  $('#assistantInput').addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
  app.querySelectorAll('[data-chip]').forEach(c => c.onclick = () => send(c.dataset.chip));
  $('#assistantClear').onclick = () => {
    assistantMsgs = [{ from: 'them', text: T.hello, ts: Date.now() }];
    saveAssistantMsgs(); draw(false);
  };
}

/* نموذج خارجي مجاني من دون مفتاح (Pollinations) — يُرسل نص المحادثة ودليل الأطباء العام فقط */
async function fetchAiReply(q, doctors){
  const lang = assistantLang();
  const history = assistantMsgs.slice(-11, -1)
    .filter(m => m.text).slice(-10)
    .map(m => ({ role: m.from === 'me' ? 'user' : 'assistant', content: String(m.text).slice(0, 600) }));
  const messages = [{ role: 'system', content: L.buildAssistantSystemPrompt(lang, doctors, new Date()) }]
    .concat(history, [{ role: 'user', content: q }]);
  for (const model of ['openai-fast', 'openai']) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 22000);
      const res = await fetch('https://text.pollinations.ai/openai', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages }), signal: ctrl.signal
      });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json();
      const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      const clean = L.sanitizeAssistantReply(text);
      if (clean) return clean;
    } catch (e) { /* مهلة أو انقطاع: جرّب النموذج الثاني ثم البديل المحلي */ }
  }
  return null;
}
async function assistantReply(q){
  const lang = assistantLang(), T = ASSISTANT_TEXT[lang];
  const parsed = L.parseAssistantQuery(q);
  /* الهوية والأسرار تُحسم محلياً ولا تصل إلى أي نموذج */
  if (parsed.intent === 'maker') return { from: 'them', text: T.maker };
  if (parsed.intent === 'secret') return { from: 'them', text: T.refusal };
  let doctors = state.doctors;
  try { doctors = await fetchDoctors(); } catch (e) {}
  if (parsed.intent === 'search') {
    const coords = await new Promise(res => {
      if (!navigator.geolocation) return res(null);
      navigator.geolocation.getCurrentPosition(
        p => res({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => res(null), { timeout: 4000, maximumAge: 300000 });
    });
    const results = L.matchDoctors(doctors, parsed, coords, new Date()).slice(0, 5);
    const ai = await fetchAiReply(q, doctors);
    if (!results.length) return { from: 'them', text: T.none };
    /* لا تُقبل مقدمة النموذج إن ذكرت طبيباً غير موجود في النتائج */
    const namesOk = ai && results.some(r => ai.includes(r.doctor.name)) &&
      ![...ai.matchAll(/د\.\s*([^\s،.]+)/g)].some(m => !results.some(r => r.doctor.name.includes(m[1])));
    const intro = ai && ai.length <= 320 && namesOk ? ai : T.found;
    return { from: 'them', text: intro, cardUids: results.map(r => r.doctor.uid),
      html: doctorCardsHtml(results, T) };
  }
  if (parsed.intent === 'specialties') {
    const specs = [...new Set(doctors.map(d => (d.specialty || '').trim()).filter(Boolean))];
    /* قائمة التخصصات من بيانات التطبيق نفسها حتى لا تُخترع تخصصات غير موجودة */
    const local = specs.length ? T.specialties + '\n' + specs.map(s => '• ' + s).join('\n') : T.specialtiesNone;
    return { from: 'them', text: local };
  }
  const ai = await fetchAiReply(q, doctors);
  if (ai) return { from: 'them', text: ai };
  /* بديل محلي كامل عند تعذر النموذج الخارجي أو انقطاع الاتصال */
  if (parsed.intent === 'greeting') return { from: 'them', text: T.hello };
  if (parsed.intent === 'help') {
    const help = (ASSISTANT_HELP[lang] || ASSISTANT_HELP.ar)[parsed.topic] || ASSISTANT_HELP.ar[parsed.topic];
    if (help) return { from: 'them', text: help };
  }
  return { from: 'them', text: T.refusal };
}
