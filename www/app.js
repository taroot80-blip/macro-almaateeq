/* ماكرو المعاتيق — الواجهة */
'use strict';

/* جسر أندرويد؛ وفي المتصفح نسخة تجريبية تحفظ في localStorage للمعاينة */
const M = window.M || (() => {
  const ls = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const apps = [['com.android.chrome', 'كروم'], ['com.whatsapp', 'واتساب'], ['com.google.android.youtube', 'يوتيوب'],
    ['com.quran.labs.androidquran', 'القرآن الكريم'], ['com.android.camera', 'الكاميرا'], ['com.spotify.music', 'سبوتيفاي']];
  return {
    macros: () => ls('macros', '[]'), save: j => set('macros', j), log: () => ls('log', '[]'),
    get: k => ls('ui_' + k, ''), put: (k, v) => set('ui_' + k, v),
    runNow: () => { }, buzz: () => { }, ask: () => { }, theme: () => { },
    apps: () => JSON.stringify(apps.map(([pkg, label]) => ({ pkg, label }))),
    plan: () => JSON.stringify({ life: false, trialDays: 30, passDays: 0, passUsed: false, adFree: true, passPrice: '', lifePrice: '' }), buy: () => { },
    perms: () => JSON.stringify({ access: false, exact: true, overlay: false, dnd: false, write: false, battery: false, notif: true, location: false, bt: true, fsi: true, honor: true })
  };
})();

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = n => String(n).replace(/\d/g, d => AR[d]);
const pad = n => String(n).padStart(2, '0');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const buzz = ms => { try { M.buzz(ms || 10); } catch (e) { } };
const clone = o => JSON.parse(JSON.stringify(o));

const TRIG = {
  time: { i: '⏰', n: 'الوقت' }, power: { i: '🔌', n: 'الشحن' }, battery: { i: '🔋', n: 'البطارية' },
  wifi: { i: '📶', n: 'الواي فاي' }, bt: { i: '🎧', n: 'البلوتوث' }, app: { i: '📱', n: 'فتح تطبيق' }
};
const ACT = {
  open: { i: '🚀', n: 'افتح تطبيقًا' }, close: { i: '⛔', n: 'أغلق تطبيقًا' }, volume: { i: '🔊', n: 'مستوى الصوت' },
  ringer: { i: '🔕', n: 'وضع الرنين' }, bright: { i: '☀️', n: 'السطوع' }, lock: { i: '🔒', n: 'اقفل الشاشة' },
  wake: { i: '💡', n: 'أيقظ الشاشة' }, notify: { i: '🔔', n: 'أرسل تنبيهًا' }, speak: { i: '🗣️', n: 'انطق نصًا' },
  wait: { i: '⏳', n: 'انتظر' }
};
const PERM = {
  access: { i: '♿', n: 'إمكانية الوصول', d: 'لفتح التطبيقات وإغلاقها وقفل الشاشة، ولمعرفة التطبيق المفتوح.', s: 'يحتاج «إمكانية الوصول»' },
  exact: { i: '⏰', n: 'المنبّهات الدقيقة', d: 'ليعمل الماكرو في دقيقته بالضبط لا بعدها.', s: 'يحتاج «المنبّهات الدقيقة»' },
  notif: { i: '🔔', n: 'الإشعارات', d: 'للتنبيهات، ولإشعار المراقبة الدائمة.', s: 'يحتاج إذن الإشعارات' },
  battery: { i: '🔋', n: 'استثناء من توفير البطارية', d: 'حتى لا يوقف النظام الماكرو في الخلفية.', s: 'استثنِه من توفير البطارية' },
  dnd: { i: '🔕', n: 'عدم الإزعاج', d: 'لتغيير وضع الرنين ومستوى الصوت.', s: 'يحتاج إذن «عدم الإزعاج»' },
  write: { i: '☀️', n: 'تعديل إعدادات النظام', d: 'لتغيير السطوع.', s: 'يحتاج «تعديل إعدادات النظام»' },
  overlay: { i: '🪟', n: 'الظهور فوق التطبيقات', d: 'يسمح بفتح التطبيق في وقته وأنت في تطبيق آخر أو الشاشة مقفلة. مهم في هونر.', s: 'يحتاج «الظهور فوق التطبيقات»' },
  location: { i: '📍', n: 'الموقع', d: 'يشترطه أندرويد لمعرفة اسم شبكة الواي فاي فقط.', s: 'اسم الشبكة يحتاج إذن الموقع' },
  bt: { i: '🎧', n: 'أجهزة البلوتوث', d: 'لمعرفة اسم جهاز البلوتوث المتصل.', s: 'اسم الجهاز يحتاج إذن البلوتوث' },
  fsi: { i: '📣', n: 'إشعارات ملء الشاشة', d: 'إن منع النظام فتح تطبيق في وقته، يظهر تنبيه «حان وقت…» فوق الشاشة لتفتحه بلمسة.', s: 'يحتاج «إشعارات ملء الشاشة»' }
};
/* استراحة طبيعية بعد الحفظ: قد يظهر إعلان بيني (مرة كل 3 دقائق على الأكثر) */
const brk = () => setTimeout(() => { try { M.brk && M.brk(); } catch (e) { } }, 1200);
const DAYS = [[1, 'أحد'], [2, 'إثنين'], [3, 'ثلاثاء'], [4, 'أربعاء'], [5, 'خميس'], [6, 'جمعة'], [7, 'سبت']];

const PLATFORM = (() => { try { return (M.platform && M.platform()) || 'android'; } catch (e) { return 'android'; } })();
const WIN = PLATFORM === 'windows';
if (WIN) {
  delete TRIG.bt;                       // البلوتوث غير متاح في نسخة ويندوز الأولى
  TRIG.power.n = 'الشاحن';
  ACT.ringer.n = 'كتم الصوت';
  PERM.autostart = { i: '🪟', n: 'التشغيل مع ويندوز', d: 'يبدأ البرنامج مخفيًا بجانب الساعة عند تشغيل الكمبيوتر، فتعمل ماكروهاتك دون أن تفتحه.' };
  PERM.voice = { i: '🗣️', n: 'الصوت العربي', d: 'لنطق النصوص بالعربية: أضف اللغة العربية مع ميزة «تحويل النص إلى كلام» من إعدادات اللغة.' };
}

let list = [], perms = {}, appsCache = null, cur = null, curIsNew = false, view = 'home';

/* ———————— أدوات ———————— */
function load() { try { list = JSON.parse(M.macros()) || []; } catch (e) { list = []; } }
function persist() { M.save(JSON.stringify(list)); }
function loadPerms() { try { perms = JSON.parse(M.perms()) || {}; } catch (e) { perms = {}; } }
function apps() { if (!appsCache) { try { appsCache = JSON.parse(M.apps()); } catch (e) { appsCache = []; } } return appsCache; }
const icon = pkg => 'https://icon.macro/' + encodeURIComponent(pkg);
const norm = s => String(s).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ً-ْ]/g, '');

function fmt(h, m) { return ar((h % 12) || 12) + ':' + ar(pad(m)) + ' ' + (h < 12 ? 'ص' : 'م'); }
function daysText(d) {
  if (!d || !d.length || d.length === 7) return 'كل يوم';
  const s = [...d].sort().join();
  if (s === '1,2,3,4,5') return 'الأحد – الخميس';
  if (s === '6,7') return 'الجمعة والسبت';
  return DAYS.filter(x => d.includes(x[0])).map(x => x[1]).join('، ');
}
function trigText(t) {
  if (!t) return 'لم يُحدَّد';
  switch (t.type) {
    case 'time': return fmt(t.h, t.m) + ' · ' + daysText(t.days);
    case 'power': return t.on === false ? 'عند فصل الشاحن' : 'عند توصيل الشاحن';
    case 'battery': return 'عند نزول البطارية إلى ' + ar(t.below) + '٪';
    case 'wifi': return t.on === false ? 'عند انقطاع الواي فاي' : (t.name ? 'عند الاتصال بشبكة ' + t.name : 'عند الاتصال بالواي فاي');
    case 'bt': return (t.on === false ? 'عند فصل ' : 'عند اتصال ') + (t.name || 'أي جهاز بلوتوث');
    case 'app': return 'عند فتح ' + (t.label || 'تطبيق');
  }
  return '';
}
function actText(a) {
  switch (a.type) {
    case 'open': return 'افتح ' + (a.label || '…');
    case 'close': return 'أغلق ' + (a.label || '…');
    case 'volume': return (WIN ? 'الصوت ' : 'صوت ' + ({ media: 'الوسائط', ring: 'الرنين', alarm: 'المنبه' }[a.stream]) + ' ') + ar(a.level) + '٪';
    case 'ringer': return WIN ? (a.mode === 'normal' ? 'أعد الصوت' : 'اكتم الصوت') : { normal: 'رنين عادي', vibrate: 'اهتزاز', silent: 'صامت' }[a.mode];
    case 'bright': return a.auto ? 'سطوع تلقائي' : 'سطوع ' + ar(a.level) + '٪';
    case 'wait': return 'انتظر ' + durText(a.sec);
    default: return ACT[a.type].n;
  }
}
function durText(s) { return s < 60 ? ar(s) + ' ثانية' : ar(Math.round(s / 60)) + ' دقيقة'; }

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2400);
}
function flash() { const f = document.createElement('div'); f.className = 'flash'; document.body.appendChild(f); setTimeout(() => f.remove(), 700); }
function warn(k) { return perms[k] ? '' : `<div class="warn">⚠️ ${PERM[k].s}<button data-ask="${k}">فعّل</button></div>`; }

/* ———————— التنقل ———————— */
function go(v) {
  if (v === view) return;
  const from = $('#v-' + view), to = $('#v-' + v);
  from.classList.remove('on');
  to.classList.remove('left');
  view = v;
  to.classList.add('on');
  document.body.classList.toggle('editing', v === 'edit');
  $$('.tab').forEach(b => b.classList.toggle('on', b.dataset.go === v));
  if (v === 'log') renderLog();
  if (v === 'perm') renderPerms();
  if (v === 'home') renderHome();
}
window.toast = toast;
window.back = () => {
  if ($('#sheet').classList.contains('on')) { closeSheet(); return true; }
  if (view !== 'home') { go('home'); return true; }
  return false;
};
window.refresh = () => {
  loadPerms(); load();
  if (view === 'home') renderHome();
  if (view === 'perm') renderPerms();
  if (view === 'edit') { renderTrigger(); renderActions(); }
};

/* ———————— الرئيسية ———————— */
function renderHome() {
  const on = list.filter(m => m.on !== false).length;
  $('#count').textContent = list.length ? ar(list.length) + ' ماكرو · ' + ar(on) + ' مفعّل' : 'لا ماكرو بعد';
  $('#needAccess').hidden = !!perms.access || !list.some(m => m.trigger && m.trigger.type === 'app' || (m.actions || []).some(a => /open|close|lock/.test(a.type)));
  $('#empty').hidden = list.length > 0;
  $('#list').innerHTML = list.map((m, i) => {
    const t = m.trigger || {};
    const ti = TRIG[t.type] || { i: '❔' };
    return `<button class="tile ${m.on === false ? 'off' : ''}" data-edit="${esc(m.id)}" style="animation-delay:${i * 50}ms">
      <span class="switch ${m.on === false ? '' : 'on'}" data-toggle="${esc(m.id)}" role="switch" aria-checked="${m.on !== false}" aria-label="تفعيل"></span>
      <span class="ico">${ti.i}</span>
      <h4>${esc(m.name)}</h4>
      <span class="sum">${esc(trigText(m.trigger))}</span>
      <span class="acts">${(m.actions || []).map(a => `<span title="${esc(actText(a))}">${ACT[a.type] ? ACT[a.type].i : ''}</span>`).join('<span class="muted">‹</span>')}</span>
    </button>`;
  }).join('');
  const missing = (WIN ? ['autostart'] : ['access', 'overlay', 'exact', 'battery', 'notif']).filter(k => !perms[k]).length;
  $('#permBadge').hidden = !missing;
  $('#permBadge').textContent = ar(missing);
}

/* ———————— المحرّر ———————— */
function openEditor(m) {
  curIsNew = !m;
  cur = m ? clone(m) : { id: 'm' + Date.now(), name: '', on: true, trigger: null, actions: [] };
  $('#editTitle').textContent = m ? 'تعديل الماكرو' : 'ماكرو جديد';
  $('#name').value = cur.name || '';
  $('#del').hidden = !m;
  renderTrigger(); renderActions();
  $('#v-edit .scroll').scrollTop = 0;
  go('edit');
}

function seg(attr, key, opts, val) {
  return `<div class="seg">${opts.map(([v, n]) => `<button data-${attr}="${key}:${v}" class="${String(val) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
}
function range(attr, key, val, min, max, step, unit) {
  const p = (val - min) / (max - min) * 100;
  return `<div class="row"><input type="range" data-${attr}="${key}" min="${min}" max="${max}" step="${step}" value="${val}" style="--p:${p}%"><span class="val">${ar(val)}${unit}</span></div>`;
}
function appChip(attr, pkg, label) {
  return pkg
    ? `<button class="app-chip" data-${attr}><img src="${icon(pkg)}" alt=""><span>${esc(label)}</span><em>تغيير</em></button>`
    : `<button class="btn ghost wide" data-${attr}>اختر التطبيق</button>`;
}
function miniClock(h, m) {
  const ha = ((h % 12) + m / 60) * 30, ma = m * 6;
  return `<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="35" fill="rgba(11,8,5,.7)" stroke="#F2B632" stroke-width="2.5"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => `<line x1="40" y1="8" x2="40" y2="${i % 3 ? 12 : 15}" stroke="rgba(242,182,50,.6)" stroke-width="2" transform="rotate(${i * 30} 40 40)"/>`).join('')}
    <line x1="40" y1="40" x2="40" y2="21" stroke="#F2B632" stroke-width="4" stroke-linecap="round" transform="rotate(${ha} 40 40)"/>
    <line x1="40" y1="40" x2="40" y2="13" stroke="#fff2c9" stroke-width="2.5" stroke-linecap="round" transform="rotate(${ma} 40 40)"/>
    <circle cx="40" cy="40" r="3.5" fill="#F2B632"/></svg>`;
}

function renderTrigger() {
  const box = $('#trigger'), t = cur.trigger;
  if (!t) {
    box.innerHTML = `<div class="picks">${Object.entries(TRIG).map(([k, v], i) =>
      `<button class="pick" data-tpick="${k}" style="animation-delay:${i * 40}ms"><i>${v.i}</i>${v.n}</button>`).join('')}</div>`;
    return;
  }
  let body = '';
  switch (t.type) {
    case 'time':
      body = `<button class="time-face" data-tclock>${miniClock(t.h, t.m)}<span><span class="big">${fmt(t.h, t.m)}</span><br><span class="sub">اضغط لتحريك العقارب</span></span></button>
        <div class="days">${DAYS.map(([d, n]) => `<button data-day="${d}" class="${(t.days || []).includes(d) ? 'on' : ''}">${n}</button>`).join('')}</div>
        <p class="note">${(t.days || []).length ? daysText(t.days) : 'لم تختر يومًا، فسيعمل كل يوم.'}</p>${warn('exact')}`;
      break;
    case 'power':
      body = seg('tset', 'on', [[true, 'عند توصيل الشاحن'], [false, 'عند فصله']], t.on !== false) + warn('battery');
      break;
    case 'battery':
      body = `<p class="note">يعمل حين تنزل البطارية إلى هذه النسبة:</p>` + range('tin', 'below', t.below, 5, 95, 5, '٪') + warn('battery');
      break;
    case 'wifi':
    case 'bt': {
      const wifi = t.type === 'wifi';
      body = seg('tset', 'on', [[true, wifi ? 'عند الاتصال' : 'عند اتصال جهاز'], [false, wifi ? 'عند الانقطاع' : 'عند فصله']], t.on !== false)
        + `<label class="field" style="margin:12px 0 0"><span>${wifi ? 'اسم الشبكة (اختياري)' : 'اسم الجهاز (اختياري)'}</span>
           <input data-tin="name" value="${esc(t.name || '')}" placeholder="${wifi ? 'اتركه فارغًا لأي شبكة' : 'مثل: سماعة أو السيارة'}"></label>`
        + (t.name ? warn(wifi ? 'location' : 'bt') : '') + warn('battery');
      break;
    }
    case 'app':
      body = appChip('tapp', t.pkg, t.label) + warn('access');
      break;
  }
  box.innerHTML = `<div class="card"><div class="card-head"><span class="ico">${TRIG[t.type].i}</span><b>${TRIG[t.type].n}</b>
    <button class="link" data-tchange>تغيير</button></div>${body}</div>`;
}

function renderActions() {
  $('#actions').innerHTML = cur.actions.map((a, i) => {
    let body = '';
    switch (a.type) {
      case 'open': body = appChip('aapp', a.pkg, a.label) + (warn('access') || warn('overlay')); break;
      case 'close': body = appChip('aapp', a.pkg, a.label) + warn('access'); break;
      case 'volume': body = (WIN ? '' : seg('aset', 'stream', [['media', 'الوسائط'], ['ring', 'الرنين'], ['alarm', 'المنبه']], a.stream))
        + range('ain', 'level', a.level, 0, 100, 5, '٪') + (a.stream === 'ring' ? warn('dnd') : ''); break;
      case 'ringer': body = WIN ? seg('aset', 'mode', [['silent', 'اكتم الصوت'], ['normal', 'أعد الصوت']], a.mode)
        : seg('aset', 'mode', [['normal', 'عادي'], ['vibrate', 'اهتزاز'], ['silent', 'صامت']], a.mode) + warn('dnd'); break;
      case 'bright': body = seg('aset', 'auto', [[false, 'يدوي'], [true, 'تلقائي']], !!a.auto)
        + (a.auto ? '' : range('ain', 'level', a.level, 5, 100, 5, '٪')) + warn('write'); break;
      case 'lock': body = `<p class="note">${WIN ? 'يُقفل ويندوز كما لو ضغطت Win + L.' : 'تُقفل الشاشة كما لو ضغطت زر التشغيل.'}</p>` + warn('access'); break;
      case 'wake': body = `<p class="note">تُضاء الشاشة عشر ثوانٍ.</p>`; break;
      case 'notify': body = `<input data-ain="text" value="${esc(a.text)}" placeholder="نص التنبيه">` + warn('notif'); break;
      case 'speak': body = `<input data-ain="text" value="${esc(a.text)}" placeholder="الجملة التي يقرؤها الهاتف بصوت مسموع">`; break;
      case 'wait': body = `<div class="row between"><button class="btn ghost" data-wait="-1" aria-label="أقل">−</button>
        <span class="val" style="font-size:22px">${durText(a.sec)}</span><button class="btn ghost" data-wait="1" aria-label="أكثر">+</button></div>`; break;
    }
    return `<li class="card" data-i="${i}" style="animation-delay:${i * 40}ms"><div class="card-head"><span class="ico">${ACT[a.type].i}</span>
      <b>${ACT[a.type].n}</b><button class="link red" data-adel>حذف</button></div>${body}</li>`;
  }).join('');
}

const NEW_ACT = {
  open: () => ({ type: 'open', pkg: '', label: '' }), close: () => ({ type: 'close', pkg: '', label: '' }),
  volume: () => ({ type: 'volume', stream: 'media', level: 50 }), ringer: () => ({ type: 'ringer', mode: 'silent' }),
  bright: () => ({ type: 'bright', auto: false, level: 50 }), lock: () => ({ type: 'lock' }), wake: () => ({ type: 'wake' }),
  notify: () => ({ type: 'notify', text: '' }), speak: () => ({ type: 'speak', text: '' }), wait: () => ({ type: 'wait', sec: 10 })
};
const NEW_TRIG = {
  time: () => ({ type: 'time', h: 7, m: 0, days: [] }), power: () => ({ type: 'power', on: true }),
  battery: () => ({ type: 'battery', below: 20 }), wifi: () => ({ type: 'wifi', on: true, name: '' }),
  bt: () => ({ type: 'bt', on: true, name: '' }), app: () => ({ type: 'app', pkg: '', label: '' })
};
const val = v => v === 'true' ? true : v === 'false' ? false : (v !== '' && !isNaN(v) ? Number(v) : v);

function validate() {
  const t = cur.trigger;
  if (!t) return 'اختر متى يعمل الماكرو.';
  if (t.type === 'app' && !t.pkg) return 'اختر التطبيق الذي يُشغّل الماكرو.';
  if (!cur.actions.length) return 'أضف إجراءً واحدًا على الأقل.';
  for (const a of cur.actions) {
    if ((a.type === 'open' || a.type === 'close') && !a.pkg) return 'اختر التطبيق في إجراء «' + ACT[a.type].n + '».';
    if ((a.type === 'notify' || a.type === 'speak') && !String(a.text).trim()) return 'اكتب النص في إجراء «' + ACT[a.type].n + '».';
  }
  return '';
}
function commit() {
  cur.name = $('#name').value.trim() || (cur.actions.length ? actText(cur.actions[0]) : 'ماكرو') + ' · ' + trigText(cur.trigger);
  const i = list.findIndex(m => m.id === cur.id);
  if (i >= 0) list[i] = clone(cur); else list.unshift(clone(cur));
  persist();
  curIsNew = false;
  $('#del').hidden = false;
}

/* ———————— النافذة السفلية ———————— */
function openSheet(html) {
  const s = $('#sheet'), b = $('#sheetBody');
  b.innerHTML = html;
  b.scrollTop = 0;
  if (!s.classList.contains('on')) { s.classList.add('on'); $('#scrim').classList.add('on'); }
  else { b.animate([{ opacity: 0, transform: 'translateX(-20px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.23,1,.32,1)' }); }
  return b;
}
function closeSheet() { $('#sheet').classList.remove('on'); $('#scrim').classList.remove('on'); }
$('#scrim').onclick = closeSheet;

/* سحب النافذة إلى الأسفل لإغلاقها */
(() => {
  const s = $('#sheet'); let y0 = null, dy = 0, t0 = 0;
  s.addEventListener('touchstart', e => { if ($('#sheetBody').scrollTop > 0 || e.target.closest('.dial,input')) return; y0 = e.touches[0].clientY; t0 = Date.now(); dy = 0; s.style.transition = 'none'; }, { passive: true });
  s.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); s.style.transform = `translateY(${dy}px)`; }, { passive: true });
  s.addEventListener('touchend', () => {
    if (y0 == null) return; s.style.transition = ''; s.style.transform = '';
    if (dy > 120 || dy / (Date.now() - t0) > .6) closeSheet();
    y0 = null;
  });
})();

function pickApp(title, cb) {
  const all = apps();
  const b = openSheet(`<h3>${title}</h3><input type="search" id="appQ" placeholder="ابحث باسم التطبيق"><ul class="apps" id="appL"></ul>`);
  const draw = q => {
    const n = norm(q || '');
    b.querySelector('#appL').innerHTML = all.filter(a => !n || norm(a.label).includes(n) || a.pkg.includes(n)).map(a =>
      `<li><button data-pkg="${esc(a.pkg)}" data-label="${esc(a.label)}"><img loading="lazy" src="${icon(a.pkg)}" alt=""><span>${esc(a.label)}</span></button></li>`).join('')
      || '<li class="note" style="text-align:center;padding:20px">لا تطبيق بهذا الاسم.</li>';
  };
  draw('');
  b.querySelector('#appQ').oninput = e => draw(e.target.value);
  b.querySelector('#appL').onclick = e => {
    const x = e.target.closest('[data-pkg]'); if (!x) return;
    buzz(12); cb(x.dataset.pkg, x.dataset.label);
  };
}

/* ساعة العقارب: اسحب عقرب الساعات ثم عقرب الدقائق */
function pickTime(title, h, m, cb, okText) {
  let mode = 'h', pm = h >= 12, H = h, Mn = m, dragging = false;
  const b = openSheet(`<h3>${title}</h3>
    <div class="clock-top"><button id="cH"></button><span class="colon">:</span><button id="cM"></button>
      <div class="ampm"><button id="cAM">ص</button><button id="cPM">م</button></div></div>
    <svg class="dial" id="dial" viewBox="0 0 300 300"></svg>
    <button class="btn gold wide" id="cOK">${okText || 'تم'}</button>`);
  const dial = b.querySelector('#dial');
  const pos = (deg, r) => [150 + r * Math.sin(deg * Math.PI / 180), 150 - r * Math.cos(deg * Math.PI / 180)];
  function draw(swap) {
    b.querySelector('#cH').textContent = ar((H % 12) || 12);
    b.querySelector('#cM').textContent = ar(pad(Mn));
    b.querySelector('#cH').classList.toggle('on', mode === 'h');
    b.querySelector('#cM').classList.toggle('on', mode === 'm');
    b.querySelector('#cAM').classList.toggle('on', !pm);
    b.querySelector('#cPM').classList.toggle('on', pm);
    const sel = mode === 'h' ? ((H % 12) || 12) * 30 % 360 : Mn * 6;
    const [kx, ky] = pos(sel, 112);
    const other = mode === 'h' ? Mn * 6 : ((H % 12) + Mn / 60) * 30;
    const [ox, oy] = pos(other, mode === 'h' ? 80 : 60);
    let labels = '';
    for (let i = 0; i < 12; i++) {
      const v = mode === 'h' ? (i || 12) : i * 5, [x, y] = pos(i * 30, 112);
      const on = mode === 'h' ? ((H % 12) || 12) === v : Mn === v;
      labels += `<text x="${x}" y="${y}" class="${on ? 'sel' : ''}">${mode === 'h' ? ar(v) : ar(pad(v))}</text>`;
    }
    let ticks = '';
    for (let i = 0; i < 60; i++) { const [x1, y1] = pos(i * 6, 140), [x2, y2] = pos(i * 6, i % 5 ? 135 : 131); ticks += `<line class="tick" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }
    dial.innerHTML = `<circle class="face" cx="150" cy="150" r="146"/>${ticks}
      <line class="hand sec" x1="150" y1="150" x2="${ox}" y2="${oy}"/>
      <line class="hand" x1="150" y1="150" x2="${kx}" y2="${ky}"/>
      <circle class="knob" cx="${kx}" cy="${ky}" r="21"/><circle class="pin" cx="150" cy="150" r="6"/>
      <g class="face-g ${swap ? 'swap' : ''}">${labels}</g>`;
    if (swap) requestAnimationFrame(() => requestAnimationFrame(() => { const g = dial.querySelector('.face-g'); g && g.classList.remove('swap'); }));
  }
  function at(e) {
    const r = dial.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 300 - 150, y = (e.clientY - r.top) / r.height * 300 - 150;
    const deg = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
    if (mode === 'h') { let v = Math.round(deg / 30) % 12; const nh = v + (pm ? 12 : 0); if (nh !== H) { H = nh; buzz(8); } }
    else { const nm = Math.round(deg / 6) % 60; if (nm !== Mn) { Mn = nm; if (nm % 5 === 0) buzz(6); } }
    draw();
  }
  dial.addEventListener('pointerdown', e => { dragging = true; dial.setPointerCapture(e.pointerId); at(e); });
  dial.addEventListener('pointermove', e => { if (dragging) at(e); });
  dial.addEventListener('pointerup', () => { dragging = false; if (mode === 'h') setTimeout(() => { mode = 'm'; draw(true); }, 180); });
  b.querySelector('#cH').onclick = () => { mode = 'h'; draw(true); };
  b.querySelector('#cM').onclick = () => { mode = 'm'; draw(true); };
  b.querySelector('#cAM').onclick = () => { if (pm) { pm = false; H -= 12; buzz(8); draw(); } };
  b.querySelector('#cPM').onclick = () => { if (!pm) { pm = true; H += 12; buzz(8); draw(); } };
  b.querySelector('#cOK').onclick = () => { buzz(15); cb(H, Mn); };
  draw();
}

/* ———————— البطاقة الذهبية: فتح وإغلاق في وقت محدد ———————— */
function quick() {
  pickApp('أي تطبيق تريد فتحه وإغلاقه؟', (pkg, label) => {
    pickTime('متى يُفتح «' + label + '»؟', 7, 0, (h1, m1) => {
      const h2 = (h1 + 1) % 24;
      pickTime('ومتى يُغلق؟', h2, m1, (h2b, m2) => {
        let days = [];
        const b = openSheet(`<h3>في أي أيام؟</h3>
          <div class="days" id="qd">${DAYS.map(([d, n]) => `<button data-d="${d}">${n}</button>`).join('')}</div>
          <p class="note" id="qn">لم تختر يومًا، فسيعمل كل يوم.</p>
          <div class="card" style="margin:12px 0">
            <div class="app-chip" style="border:0;background:none;padding:0"><img src="${icon(pkg)}" alt=""><span>${esc(label)}</span></div>
            <p class="note">يُفتح ${fmt(h1, m1)}، ويُغلق ${fmt(h2b, m2)}.</p></div>
          <button class="btn gold wide" id="qok">أنشئ الماكرو</button>`);
        b.querySelector('#qd').onclick = e => {
          const x = e.target.closest('[data-d]'); if (!x) return;
          const d = +x.dataset.d; days = days.includes(d) ? days.filter(v => v !== d) : [...days, d];
          x.classList.toggle('on'); buzz(8);
          b.querySelector('#qn').textContent = days.length ? daysText(days) : 'لم تختر يومًا، فسيعمل كل يوم.';
        };
        b.querySelector('#qok').onclick = () => {
          const id = Date.now();
          list.unshift(
            { id: 'm' + id, name: 'إغلاق ' + label, on: true, trigger: { type: 'time', h: h2b, m: m2, days }, actions: [{ type: 'close', pkg, label }] },
            { id: 'm' + (id + 1), name: 'فتح ' + label, on: true, trigger: { type: 'time', h: h1, m: m1, days }, actions: [{ type: 'open', pkg, label }] });
          persist(); closeSheet(); flash(); buzz(30); renderHome();
          toast(perms.access ? 'جاهز: يُفتح ويُغلق في وقته.' : 'أنشئ الماكرو. فعّل «إمكانية الوصول» ليعمل.');
          brk();
        };
      }, 'التالي');
    }, 'التالي');
  });
}

/* ———————— السجل والأذونات ———————— */
function renderLog() {
  let l = []; try { l = JSON.parse(M.log()); } catch (e) { }
  const f = new Intl.DateTimeFormat('ar', { weekday: 'long', hour: 'numeric', minute: '2-digit' });
  $('#logList').innerHTML = l.length ? l.map((e, i) => {
    const ok = e.note === 'نُفّذ';
    return `<li style="animation-delay:${i * 30}ms"><span class="${ok ? 'ok' : 'bad'}">${ok ? '✔' : '⚠'}</span>
      <div><b>${esc(e.name)}</b><small>${esc(f.format(new Date(e.t)))} — ${esc(e.note)}</small></div></li>`;
  }).join('') : '<li><div><b>لا شيء بعد</b><small>يظهر هنا كل ماكرو يعمل، ووقته، وما تعذّر منه.</small></div></li>';
}
function renderPerms() {
  const order = WIN ? ['autostart', 'voice'] : ['access', 'overlay', 'fsi', 'battery', 'notif', 'exact', 'dnd', 'write', 'location', 'bt'];
  $('#permList').innerHTML = order.map((k, i) => `<div class="perm" style="animation-delay:${i * 40}ms"><span class="ico">${PERM[k].i}</span>
    <div><b>${PERM[k].n}</b><small>${PERM[k].d}</small></div>
    ${perms[k] ? (k === 'autostart' ? `<button class="state ok" data-ask="${k}">مفعّل ✔</button>` : '<span class="state ok">مفعّل ✔</span>') : `<button class="state go" data-ask="${k}">فعّل</button>`}</div>`).join('');
  $('#honorBox').hidden = !perms.honor;
  const pv = $('#privBox');
  if (pv) {
    pv.hidden = WIN; const rb = $('#rateBox'); if (rb) rb.hidden = WIN;
    let need = false; try { need = !!(M.privacyNeeded && M.privacyNeeded()); } catch (e) { }
    $('#privOpts').hidden = !need;
  }
}

/* ———————— الأحداث ———————— */
document.addEventListener('click', e => {
  const t = e.target;
  const fb = t.closest('[data-fb]');
  if (fb) { buzz(8); try { M[fb.dataset.fb] && M[fb.dataset.fb](); } catch (e) { } return; }
  const lk = t.closest('[data-url]');
  if (lk) { buzz(8); try { M.url && M.url(lk.dataset.url); } catch (e) { } return; }
  if (t.closest('#privOpts')) { buzz(8); try { M.privacy && M.privacy(); } catch (e) { } return; }
  const ask = t.closest('[data-ask]');
  if (ask) { buzz(10); M.ask(ask.dataset.ask); return; }
  const tog = t.closest('[data-toggle]');
  if (tog) {
    const m = list.find(x => x.id === tog.dataset.toggle);
    if (m) { m.on = m.on === false; persist(); buzz(15); renderHome(); toast(m.on ? 'فُعّل «' + m.name + '»' : 'أُوقف «' + m.name + '»'); }
    return;
  }
  const ed = t.closest('[data-edit]');
  if (ed) { buzz(10); openEditor(list.find(x => x.id === ed.dataset.edit)); return; }
  const gt = t.closest('[data-go]');
  if (gt) { buzz(8); go(gt.dataset.go); return; }
  if (t.closest('[data-back]')) { window.back(); return; }

  /* داخل المحرّر */
  if (!t.closest('#v-edit')) return;
  const tp = t.closest('[data-tpick]');
  if (tp) {
    buzz(12); cur.trigger = NEW_TRIG[tp.dataset.tpick](); renderTrigger();
    if (cur.trigger.type === 'time') openTriggerClock();
    if (cur.trigger.type === 'app') openTriggerApp();
    return;
  }
  if (t.closest('[data-tchange]')) { cur.trigger = null; renderTrigger(); return; }
  if (t.closest('[data-tclock]')) { openTriggerClock(); return; }
  if (t.closest('[data-tapp]')) { openTriggerApp(); return; }
  const day = t.closest('[data-day]');
  if (day) {
    const d = +day.dataset.day, ds = cur.trigger.days || [];
    cur.trigger.days = ds.includes(d) ? ds.filter(x => x !== d) : [...ds, d];
    buzz(8); renderTrigger(); return;
  }
  const ts = t.closest('[data-tset]');
  if (ts) { const [k, v] = ts.dataset.tset.split(':'); cur.trigger[k] = val(v); buzz(8); renderTrigger(); return; }

  const li = t.closest('[data-i]');
  if (li) {
    const a = cur.actions[+li.dataset.i];
    if (t.closest('[data-adel]')) {
      li.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateX(-40px) scale(.95)' }], { duration: 200, easing: 'ease-out' })
        .onfinish = () => { cur.actions.splice(+li.dataset.i, 1); renderActions(); };
      buzz(15); return;
    }
    const as = t.closest('[data-aset]');
    if (as) { const [k, v] = as.dataset.aset.split(':'); a[k] = val(v); buzz(8); renderActions(); return; }
    if (t.closest('[data-aapp]')) {
      pickApp(a.type === 'open' ? 'أي تطبيق يُفتح؟' : 'أي تطبيق يُغلق؟', (pkg, label) => { a.pkg = pkg; a.label = label; closeSheet(); renderActions(); });
      return;
    }
    const w = t.closest('[data-wait]');
    if (w) {
      const up = +w.dataset.wait > 0, s = a.sec;
      a.sec = up ? (s < 60 ? s + 5 : s + 60) : (s > 60 ? s - 60 : Math.max(5, s - 5));
      if (a.sec > 60 && a.sec % 60) a.sec = Math.round(a.sec / 60) * 60;
      buzz(8); renderActions(); return;
    }
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.type === 'range') {
    t.style.setProperty('--p', (t.value - t.min) / (t.max - t.min) * 100 + '%');
    const v = t.nextElementSibling; if (v) v.textContent = ar(t.value) + '٪';
  }
  if (t.dataset.tin) { cur.trigger[t.dataset.tin] = t.type === 'range' ? +t.value : t.value; if (t.dataset.tin === 'name') debounceTrigger(); }
  const li = t.closest('[data-i]');
  if (li && t.dataset.ain) cur.actions[+li.dataset.i][t.dataset.ain] = t.type === 'range' ? +t.value : t.value;
});
let dT; function debounceTrigger() { clearTimeout(dT); dT = setTimeout(() => { const f = document.activeElement; const pos = f && f.selectionStart; renderTrigger(); const n = $('#trigger input[data-tin=name]'); if (n && f && f.dataset && f.dataset.tin === 'name') { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } } }, 600); }

function openTriggerClock() {
  pickTime('متى يعمل الماكرو؟', cur.trigger.h, cur.trigger.m, (h, m) => { cur.trigger.h = h; cur.trigger.m = m; closeSheet(); renderTrigger(); });
}
function openTriggerApp() {
  pickApp('عند فتح أي تطبيق؟', (pkg, label) => { cur.trigger.pkg = pkg; cur.trigger.label = label; closeSheet(); renderTrigger(); });
}

$('#addAct').onclick = () => {
  buzz(10);
  const b = openSheet(`<h3>أضف إجراءً</h3><div class="picks">${Object.entries(ACT).map(([k, v], i) =>
    `<button class="pick" data-anew="${k}" style="animation-delay:${i * 30}ms"><i>${v.i}</i>${v.n}</button>`).join('')}</div>`);
  b.querySelector('.picks').onclick = e => {
    const x = e.target.closest('[data-anew]'); if (!x) return;
    const a = NEW_ACT[x.dataset.anew]();
    cur.actions.push(a); buzz(12);
    if (a.type === 'open' || a.type === 'close') {
      pickApp(a.type === 'open' ? 'أي تطبيق يُفتح؟' : 'أي تطبيق يُغلق؟', (pkg, label) => { a.pkg = pkg; a.label = label; closeSheet(); renderActions(); });
    } else closeSheet();
    renderActions();
    setTimeout(() => { const l = $('#actions').lastElementChild; l && l.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 120);
  };
};

/* ———————— الخطة: شهر مجاني، ثم إعلانات حتى شراء 6 أشهر أو النسخة الكاملة ———————— */
let plan = null;
try { plan = JSON.parse(M.plan ? M.plan() : 'null'); } catch (e) { plan = null; }
const days = n => ar(n) + ' ' + (n > 10 || n < 3 ? 'يومًا' : 'أيام');
function paintPlan() {
  let el = $('#planChip');
  if (!el) {
    el = document.createElement('button'); el.id = 'planChip';
    $('#count').insertAdjacentElement('afterend', el);
    el.onclick = e => { e.stopPropagation(); buzz(10); paywall(); };
    // تعرّف المالك: ضغطة مطوّلة (ثانيتان) على الشارة تفتح نافذة أندرويد لاختيار الحساب، مرة واحدة على الجهاز
    let t = null;
    const start = () => { t = setTimeout(() => { t = null; try { M.owner && M.owner(); } catch (e) { } }, 2000); };
    const stop = () => { if (t) { clearTimeout(t); t = null; } };
    el.addEventListener('touchstart', start, { passive: true }); el.addEventListener('mousedown', start);
    ['touchend', 'touchcancel', 'mouseup', 'mouseleave'].forEach(ev => el.addEventListener(ev, stop));
  }
  if (!plan) { el.hidden = true; return; }
  el.hidden = false;
  if (plan.owner) { el.className = 'plan-chip ok'; el.textContent = '👑 أنت المالك'; return; }
  el.className = 'plan-chip' + (plan.adFree ? (plan.life ? ' ok' : '') : ' end');
  el.textContent = plan.life ? 'النسخة الكاملة ✓ · بلا إعلانات'
    : plan.passDays > 0 ? 'بلا إعلانات: باقٍ ' + days(plan.passDays)
    : plan.trialDays > 0 ? 'الشهر المجاني: باقٍ ' + days(plan.trialDays)
    : 'أزل الإعلانات';
}
function paywall() {
  const p = plan || {};
  if (p.owner) {
    openSheet(`<h3>👑 أنت المالك</h3><p class="note" style="text-align:center">كل شيء مفتوح لك دائمًا.</p>`);
    return;
  }
  if (p.life) {
    openSheet(`<h3>النسخة الكاملة ✓</h3><p class="note" style="text-align:center">كل شيء مفتوح مدى الحياة، وبلا إعلانات.</p>`);
    return;
  }
  const head = p.passDays > 0 ? 'باقٍ ' + days(p.passDays) + ' بلا إعلانات'
    : p.trialDays > 0 ? 'باقٍ لك ' + days(p.trialDays) + ' من الشهر المجاني'
    : 'انتهت الفترة المجانية، وعادت الإعلانات';
  const canPass = !p.passUsed;
  const b = openSheet(`<h3>أزل الإعلانات</h3>
    <p class="note" style="text-align:center">${head}. ماكروهاتك تعمل في كل الأحوال.</p>
    <ul class="perks"><li>دفعة واحدة من Google Play، لا اشتراك يتجدد</li><li>بلا إعلانات</li></ul>
    ${p.error ? '<p class="note" style="color:#e66">' + esc(p.error) + '</p>' : ''}
    <button class="btn gold wide" id="pLife">النسخة الكاملة مدى الحياة${p.lifePrice ? ' · ' + esc(p.lifePrice) : ''}</button>
    ${canPass ? `<button class="btn ghost wide" id="pPass" style="margin-top:10px">ستة أشهر بلا إعلانات${p.passPrice ? ' · ' + esc(p.passPrice) : ''} (مرة واحدة فقط)</button>` : ''}`);
  b.querySelector('#pLife').onclick = () => { buzz(15); try { M.buy('life'); } catch (e) { } };
  if (canPass) b.querySelector('#pPass').onclick = () => { buzz(15); try { M.buy('pass'); } catch (e) { } };
}
window.onPlan = d => {
  const was = plan; plan = d; paintPlan();
  if (d.error) { paywall(); return; }
  if (was && !was.life && d.life) { closeSheet(); flash(); toast('شكرًا لك: النسخة الكاملة مفتوحة مدى الحياة وبلا إعلانات'); }
  else if (was && !(was.passDays > 0) && d.passDays > 0) { closeSheet(); flash(); toast('شكرًا لك: ستة أشهر بلا إعلانات'); }
};
const locked = () => false;
$('#save').onclick = () => {
  if (locked()) { paywall(true); return; }
  const err = validate(); if (err) { toast(err); buzz(40); return; }
  commit(); flash(); buzz(30); toast('حُفظ الماكرو'); go('home'); brk(); try { M.win && M.win(); } catch (e) { }
};
$('#test').onclick = () => {
  if (locked()) { paywall(true); return; }
  const err = validate(); if (err) { toast(err); buzz(40); return; }
  commit(); M.runNow(cur.id); buzz(20); toast('يُنفّذ الآن… راقب هاتفك'); setTimeout(brk, 4000);
};
$('#del').onclick = () => {
  buzz(15);
  const b = openSheet(`<h3>احذف «${esc(cur.name || 'هذا الماكرو')}»؟</h3><p class="note" style="text-align:center">لا يمكن التراجع عن الحذف.</p>
    <div class="row"><button class="btn ghost grow" id="dNo">أبقِه</button><button class="btn red grow" id="dYes">احذف</button></div>`);
  b.querySelector('#dNo').onclick = closeSheet;
  b.querySelector('#dYes').onclick = () => {
    list = list.filter(m => m.id !== cur.id); persist(); closeSheet(); buzz(30); toast('حُذف الماكرو'); go('home');
  };
};
$('#add').onclick = () => { buzz(12); if (locked()) { paywall(true); return; } openEditor(null); };
$('#quick').onclick = () => { buzz(12); if (locked()) { paywall(true); return; } quick(); };

/* جزيئات لامعة تصعد في الخلفية */
(() => {
  const s = $('.sparks');
  for (let i = 0; i < 14; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + '%';
    p.style.top = 60 + Math.random() * 45 + '%';
    p.style.animationDuration = 7 + Math.random() * 8 + 's';
    p.style.animationDelay = -Math.random() * 12 + 's';
    s.appendChild(p);
  }
})();

/* واجهتان: الذهبية الداكنة، وواجهة «تسويق» الفاتحة */
function applyTheme(t, anim) {
  const light = t === 'tasweeq';
  document.body.classList.toggle('tasweeq', light);
  $('#themeName').textContent = light ? 'تسويق' : 'الذهبية';
  document.querySelector('meta[name=theme-color]').content = light ? '#173a2b' : '#0b0805';
  try { M.theme(light); } catch (e) { }
  if (anim) { flash(); toast(light ? 'واجهة تسويق' : 'الواجهة الذهبية'); }
}
$('#themeBtn').onclick = () => {
  const t = document.body.classList.contains('tasweeq') ? 'gold' : 'tasweeq';
  M.put('theme', t); buzz(15); applyTheme(t, true);
};
applyTheme(M.get('theme') || 'gold');

document.body.classList.toggle('win', WIN);
document.addEventListener('keydown', e => { if (e.key === 'Escape') window.back(); });

loadPerms(); load(); renderHome(); paintPlan();
