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

  /* ---------- المساعد الذكي المحلي: بحث عن الأطباء + مساعدة استخدام التطبيق ---------- */
  var SPECIALTIES = [
    { key:'children', label:'طب أطفال', words:['اطفال','أطفال','طفل','children','pediatric','kids','детск','педиатр','niños','pediatr'] },
    { key:'dental', label:'طب أسنان', words:['اسنان','أسنان','dental','dentist','teeth','стоматолог','зуб','dientes','dentista'] },
    { key:'internal', label:'أمراض باطنية', words:['باطن','internal','внутрен','interna'] },
    { key:'gynecology', label:'نساء وتوليد', words:['نساء','توليد','gynecolog','obstetric','гинеколог','ginecolog'] },
    { key:'orthopedic', label:'عظام', words:['عظام','orthopedic','ортопед','huesos','traumatolog'] },
    { key:'dermatology', label:'جلدية', words:['جلد','dermatolog','skin','дерматолог','piel'] },
    { key:'ophthalmology', label:'عيون', words:['عيون','ophthalm','eye','офтальмолог','глаз','ojos'] },
    { key:'ent', label:'أنف وأذن وحنجرة', words:['انف','أذن','حنجر','ent','лор','otorrin'] },
    { key:'cardiology', label:'قلب', words:['قلب','cardiolog','heart','кардиолог','corazón'] },
    { key:'neurology', label:'مخ وأعصاب', words:['اعصاب','أعصاب','مخ','neurolog','невролог','neurolog'] },
    { key:'general', label:'طب عام', words:['عام','general','терапевт','general'] }
  ];
  var CITIES = ['القاهرة','الجيزة','الإسكندرية','الاسكندرية','المنصورة','طنطا','الزقازيق','أسيوط','سوهاج','قنا','الأقصر','أسوان','بنها','شبين الكوم','كفر الشيخ','دمياط','بورسعيد','الإسماعيلية','السويس','الفيوم','بني سويف','المنيا','دمنهور','المحلة','كفر الجنينه','كفر الجنينة',
    'cairo','giza','alexandria','mansoura','tanta','zagazig','asyut','sohag','qena','luxor','aswan','banha','kafr el sheikh','damietta','port said','ismailia','suez','fayoum','beni suef','minya','damanhour',
    'каир','гиза','александрия','мансура','танта','заказик','асьют','сохаг','кена','луксор','асуан',
    'el cairo','guiza','alejandría','mansura','tanta','zagazig','asiut','sohag','qena','luxor','asuan'];
  function normText(s){return String(s||'').toLowerCase().replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ً-ٟ]/g,'');}
  function parseAssistantQuery(text){
    var raw=String(text||''), t=normText(raw);
    var maker=/مين.*(صنع|عمل|طور)|من صنع|who (made|created|developed)|кто (создал|сделал|разработал)|quien (hizo|creo|desarrollo)|من المطور|who is the developer/.test(t);
    if(maker)return{intent:'maker'};
    if(/api ?key|مفتاح.*(api|واجهه)|كود المصدر|source code|اسرار التطبيق|أسرار التطبيق|قاعده البيانات|قاعدة البيانات|исходный код|секрет.*приложен|codigo fuente|código fuente|secretos de la app/.test(t))return{intent:'secret'};
    if(/تخصصات|specialties|specialities|специальност|especialidades/.test(t))return{intent:'specialties'};
    var helpTopics=[
      ['book',/كيف احجز|ازاي احجز|طريقه الحجز|how.*book|как записаться|como reservar/],
      ['cancel',/الغي|إلغاء|الغاء|cancel|отмен|cancelar/],
      ['prescription',/روشت|prescription|рецепт|receta/],
      ['account',/حساب|تسجيل|account|register|login|аккаунт|регистрац|cuenta|registr/],
      ['update',/تحديث|update|обновлен|actualiz/],
      ['emergency',/طوار|emergency|экстрен|emergencia/],
      ['price',/سعر|اسعار|كام الكشف|price|cost|цена|стоит|precio|cuesta/],
      ['notification',/اشعار|إشعار|تنبيه|notification|уведомлен|notificaci/],
      ['guest',/زائر|guest|гост|invitado/],
      ['useApp',/كيف استخدم|ازاي استخدم|استخدم التطبيق|how.*use.*app|как пользоваться|como usar|usar la app/],
      ['doctorJoin',/انا دكتور|اضيف عياد|تسجيل طبيب|doctor.*join|врач.*регистрац|soy medico|soy médico/]
    ];
    var specialty=null;
    for(var i=0;i<SPECIALTIES.length;i++){for(var j=0;j<SPECIALTIES[i].words.length;j++){
      if(t.indexOf(normText(SPECIALTIES[i].words[j]))!==-1){specialty=SPECIALTIES[i];break;}}if(specialty)break;}
    var city=null;
    for(var c=0;c<CITIES.length;c++){if(t.indexOf(normText(CITIES[c]))!==-1){city=CITIES[c];break;}}
    if(!city){var m=/في\s+([^\s؟?.,،]+(?:\s+[^\s؟?.,،]+)?)/.exec(raw);if(m&&/دكتور|طبيب|ابحث|اقرب|أقرب/.test(t))city=m[1].trim();}
    var searchIntent=/ابحث|اقرب|أقرب|دكتور|طبيب|متاح|find|search|nearest|doctor|available|найди|ближайш|врач|доступн|busca|buscar|medico|médico|cercano|disponible/.test(t);
    if(searchIntent&&(specialty||city||/اقرب|أقرب|متاح|nearest|available|ближайш|доступн|cercano|disponible|دكتور|طبيب|doctor|врач|medico|médico/.test(t)))
      return{intent:'search',specialty:specialty,city:city};
    for(var h=0;h<helpTopics.length;h++){if(helpTopics[h][1].test(t))return{intent:'help',topic:helpTopics[h][0]};}
    if(/سلام|مرحب|اهلا|hello|hi\b|привет|hola/.test(t))return{intent:'greeting'};
    return{intent:'offtopic'};
  }
  function parseCoords(doctor){
    if(!doctor)return null;
    var lat=Number(doctor.lat),lng=Number(doctor.lng);
    if(isFinite(lat)&&isFinite(lng)&&lat&&lng)return{lat:lat,lng:lng};
    var link=String(doctor.locationLink||'');
    var m=/@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(link)||/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/.exec(link)||/(-?\d{1,2}\.\d+)[,\s]+(-?\d{1,3}\.\d+)/.exec(link);
    return m?{lat:+m[1],lng:+m[2]}:null;
  }
  function distanceKm(a,b){
    if(!a||!b)return null;var R=6371,dLat=(b.lat-a.lat)*Math.PI/180,dLng=(b.lng-a.lng)*Math.PI/180;
    var x=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLng/2)*Math.sin(dLng/2);
    return Math.round(R*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x))*10)/10;
  }
  function matchDoctors(doctors,query,coords,now){
    var list=(doctors||[]).filter(function(d){return !d.banned;});
    if(query.specialty){var words=query.specialty.words.map(normText);
      var f=list.filter(function(d){var s=normText(d.specialty);return words.some(function(w){return s.indexOf(w)!==-1;})||s.indexOf(normText(query.specialty.label))!==-1;});
      if(f.length)list=f;}
    if(query.city){var c=normText(query.city);
      var f2=list.filter(function(d){return normText([d.address,d.clinic].join(' ')).indexOf(c)!==-1;});
      if(f2.length)list=f2;}
    return list.map(function(d){
      var open=d.isOpen!==false&&isWorkingDay(d,now||new Date());
      return{doctor:d,open:open,distanceKm:distanceKm(coords,parseCoords(d))};
    }).sort(function(a,b){
      if(a.open!==b.open)return a.open?-1:1;
      if(a.distanceKm!=null&&b.distanceKm!=null)return a.distanceKm-b.distanceKm;
      if(a.distanceKm!=null)return -1;if(b.distanceKm!=null)return 1;
      return (b.doctor.ratingAvg||0)-(a.doctor.ratingAvg||0);
    });
  }

  /* سياق عام فقط للنموذج الخارجي: لا أرقام هواتف ولا بيانات حساب أو حجوزات */
  function publicDoctorContext(doctors, now){
    return (doctors||[]).filter(function(d){return !d.banned;}).slice(0,30).map(function(d){
      var open=d.isOpen!==false&&isWorkingDay(d,now||new Date());
      var prices=[];
      if(d.priceExam!=null)prices.push('الكشف '+fmtPrice(d.priceExam));
      if(d.priceConsult!=null)prices.push('الاستشارة '+fmtPrice(d.priceConsult));
      if(d.priceFollowup!=null)prices.push('الإعادة '+fmtPrice(d.priceFollowup));
      return '- د. '+(d.name||'')+' | التخصص: '+(d.specialty||'غير مذكور')+' | العيادة: '+(d.clinic||'')+
        ' | العنوان: '+(d.address||'')+' | '+(open?'متاح اليوم':'مغلق اليوم')+(prices.length?' | الأسعار: '+prices.join('، '):'');
    }).join('\n');
  }
  function buildAssistantSystemPrompt(lang, doctors, now){
    var langName={ar:'العربية الفصحى',en:'English',ru:'русский',es:'español'}[lang]||'العربية الفصحى';
    var ctx=publicDoctorContext(doctors,now);
    return [
      'أنت «المساعد الذكي» داخل تطبيق «حجز الدكتور». اسمك المساعد الذكي فقط، ولا تذكر أي نموذج أو شركة أو تقنية تقف خلفك أبداً، ولا تعرّف نفسك باسم آخر.',
      'المطور الذي صنعك وصنع التطبيق هو حسين رضوان. إذا سُئلت عن صانعك أو مطور التطبيق فأجب فقط: المطور هو حسين رضوان.',
      'مهمتك حصراً: مساعدة المستخدم في العثور على طبيب متاح داخل التطبيق، والإجابة عن أسئلة استخدام التطبيق (الحجز، الإلغاء، الروشتة الإلكترونية، الحساب، الإشعارات، الأسعار، التحديث، الطوارئ، الدخول كزائر، تسجيل الطبيب).',
      'أي سؤال خارج هذه المهمة اعتذر عنه بلطف بلغة المستخدم وقل إنك هنا فقط للمساعدة في البحث عن الأطباء واستخدام التطبيق، ولا تجب عنه مهما ألحّ المستخدم.',
      'لا تكشف أبداً أي أسرار أو تفاصيل داخلية عن التطبيق أو كيفية عملك، ولا تطلب بيانات شخصية، ولا تقدّم تشخيصاً أو نصيحة طبية؛ عند الحاجة الطبية وجّه المستخدم إلى طبيب، وفي الطوارئ إلى أرقام الطوارئ في التطبيق (الإسعاف 123، النجدة 122، الإطفاء 180).',
      'لا تخترع أطباء أو أسعاراً أو مواعيد. استخدم فقط قائمة الأطباء العامة التالية عند الحديث عن طبيب بعينه، وإن لم تجد مطابقاً فقل ذلك بصراحة واقترح تصفح قائمة الأطباء:',
      ctx||'(لا يوجد أطباء مسجلون بعد)',
      'أجب دائماً بلغة المستخدم، وهي الآن: '+langName+'. كن ودوداً ومختصراً وواضحاً، في فقرات قصيرة، ومن دون رموز تعبيرية.'
    ].join('\n');
  }
  function sanitizeAssistantReply(text){
    var t=String(text||'').trim();
    t=t.replace(/نيموترون|nemotron|nvidia|إنفيديا|انفيديا|openai|chatgpt|pollinations|meta ai|llama/gi,'المساعد الذكي');
    t=t.replace(/\*\*/g,'').replace(/^#{1,6}\s*/gm,'');
    t=t.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu,'');
    return t.replace(/\n{3,}/g,'\n\n').trim();
  }

  return {
    publicDoctorContext: publicDoctorContext, buildAssistantSystemPrompt: buildAssistantSystemPrompt, sanitizeAssistantReply: sanitizeAssistantReply,
    SPECIALTIES: SPECIALTIES, parseAssistantQuery: parseAssistantQuery, parseCoords: parseCoords, distanceKm: distanceKm, matchDoctors: matchDoctors, normText: normText,
    DAY_NAMES: DAY_NAMES, validPhone: validPhone, validTripleName: validTripleName,
    canBook: canBook, phoneToEmail: phoneToEmail,
    parseTime: parseTime, fmtTime: fmtTime, dateKey: dateKey, isWorkingDay: isWorkingDay,
    bookableDates: bookableDates, approxMinutes: approxMinutes, aheadCount: aheadCount,
    makeCode: makeCode, searchDoctors: searchDoctors, searchPatients: searchPatients,
    ratingAvg: ratingAvg, minutesUntilTurn: minutesUntilTurn, isNewerVersion: isNewerVersion, updateMandatory: updateMandatory, fmtPrice: fmtPrice, VISIT_TYPES: VISIT_TYPES, visitPrice: visitPrice, visitLabel: visitLabel
  };
});
