/* ==================== Main Application ==================== */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
  const fmtDate = s => { if (!s) return ''; const [y, m, d] = s.slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
  const fmtTs = s => s ? `${fmtDate(s)} ${s.slice(11, 19)}` : '';
  const monthStart = () => today().slice(0, 8) + '01';
  const view = () => $('#view');

  const IMG = {
    header: '@@IMG:header@@',
    footer: '@@IMG:footer@@',
    logo: '@@IMG:logo@@',
  };

  /* Inline SVG Icons */
  const ICO = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>',
    today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
    all: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    admin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="16" height="16"><polyline points="20 6 9 17 4 12"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>',
  };

  /* Toast */
  function toast(msg, type = 'ok') {
    const t = $('#toast');
    const cls = type === true || type === 'err' ? 'err' : type === 'info' ? '' : 'ok';
    t.textContent = msg;
    t.className = 'no-print show ' + cls;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { t.className = 'no-print'; }, 2800);
  }

  /* In-page Modal (replaces alert/confirm/prompt safely) */
  function showModal({ title, message = '', input = null, confirmText = 'تأكيد', cancelText = 'الغاء', extraText = null, danger = false }) {
    return new Promise(resolve => {
      const root = $('#modal-root');
      root.innerHTML = `
        <div class="modal-box">
          <h3>${esc(title)}</h3>
          ${message ? `<p>${esc(message)}</p>` : ''}
          ${input ? `<div class="field"><label>${esc(input.label || '')}</label>
            <input id="m-in" type="${esc(input.type || 'text')}" value="${esc(input.value || '')}" placeholder="${esc(input.placeholder || '')}"></div>` : ''}
          <div class="modal-actions">
            ${cancelText ? `<button class="btn ghost small" data-m="cancel">${esc(cancelText)}</button>` : ''}
            ${extraText ? `<button class="btn soft small" data-m="extra">${esc(extraText)}</button>` : ''}
            <button class="btn small ${danger ? 'red' : ''}" data-m="ok">${esc(confirmText)}</button>
          </div>
        </div>`;
      root.classList.add('open');
      const inp = $('#m-in', root);
      if (inp) setTimeout(() => { inp.focus(); inp.select(); }, 30);
      const close = val => {
        root.classList.remove('open');
        document.removeEventListener('keydown', onKey);
        setTimeout(() => { root.innerHTML = ''; }, 180);
        resolve(val);
      };
      const onKey = e => {
        if (e.key === 'Escape') close(null);
        if (e.key === 'Enter' && (!inp || document.activeElement === inp)) {
          e.preventDefault();
          close(input ? inp.value : true);
        }
      };
      document.addEventListener('keydown', onKey);
      root.onclick = e => {
        if (e.target === root) return close(null);
        const btn = e.target.closest('[data-m]');
        if (!btn) return;
        const m = btn.dataset.m;
        if (m === 'cancel') close(null);
        else if (m === 'extra') close('extra');
        else close(input ? inp.value : true);
      };
    });
  }

  /* Theme & Sidebar Persistence */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    Store.set('rw.theme', theme);
    const btn = $('#theme-toggle');
    if (btn) btn.innerHTML = theme === 'dark' ? ICO.sun : ICO.moon;
  }
  applyTheme(Store.get('rw.theme', 'light'));
  if (Store.get('rw.sbCollapsed') === '1') document.body.classList.add('sb-collapsed');

  $('#theme-toggle').onclick = () => {
    const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(cur);
  };
  $('#sb-toggle').onclick = () => {
    const c = document.body.classList.toggle('sb-collapsed');
    Store.set('rw.sbCollapsed', c ? '1' : '0');
  };
  const closeDrawer = () => {
    document.body.classList.remove('sb-mobile-open');
    $('#sb-backdrop').classList.remove('open');
  };
  $('#mobile-menu').onclick = () => {
    const open = document.body.classList.toggle('sb-mobile-open');
    $('#sb-backdrop').classList.toggle('open', open);
  };
  $('#sb-backdrop').onclick = closeDrawer;

  /* Global Quick Search (Ctrl+K) */
  $('#qs-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const val = e.target.value.trim();
      Store.sset('rw.q', val);
      go('search');
      e.target.blur();
    }
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && S.user) {
      e.preventDefault();
      const qs = $('#qs-input');
      if (qs && getComputedStyle(qs).display !== 'none') { qs.focus(); qs.select(); }
      else go('search');
    }
  });

  /* SHA-256 (WebCrypto + fallback) */
  function sha256Fallback(ascii) {
    const rr = (v, a) => (v >>> a) | (v << (32 - a));
    const K = []; const H = []; let p = 2;
    for (let c = 0; c < 64; p++) {
      let prime = true; for (let i = 2; i * i <= p; i++) if (p % i === 0) { prime = false; break; }
      if (prime) { if (c < 8) H[c] = (Math.pow(p, 1 / 2) * 4294967296) | 0; K[c++] = (Math.pow(p, 1 / 3) * 4294967296) | 0; }
    }
    const bytes = Array.from(new TextEncoder().encode(ascii));
    const bitLen = bytes.length * 8; bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i > 3 ? 0 : (bitLen >>> (i * 8)) & 255);
    for (let j = 0; j < bytes.length; j += 64) {
      const w = []; for (let i = 0; i < 16; i++) w[i] = (bytes[j + i * 4] << 24) | (bytes[j + i * 4 + 1] << 16) | (bytes[j + i * 4 + 2] << 8) | bytes[j + i * 4 + 3];
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        if (i >= 16) { const w15 = w[i - 15], w2 = w[i - 2]; w[i] = (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0; }
        const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
    }
    return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
  }
  async function sha256(str) {
    if (window.crypto && crypto.subtle) {
      try {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      } catch (e) { /* fallback */ }
    }
    return sha256Fallback(str);
  }
  const hashPw = (u, p) => sha256(`rw::${u}::${p}`);

  function sanitize(html) {
    const doc = new DOMParser().parseFromString(`<div>${html || ''}</div>`, 'text/html');
    $$('script,style,iframe,object,embed,link,meta,form,input,button', doc).forEach(n => n.remove());
    $$('*', doc).forEach(n => {
      for (const a of Array.from(n.attributes)) {
        const name = a.name.toLowerCase();
        if (name.startsWith('on') || (['href', 'src'].includes(name) && /^\s*javascript:/i.test(a.value))) n.removeAttribute(a.name);
      }
    });
    return doc.body.firstChild.innerHTML;
  }
  const plainText = html => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const hasText = html => !!String(html || '').replace(/<[^>]+>|&nbsp;|\*|\s/g, '');

  function download(name, content, type) {
    const blob = content instanceof Blob ? content : new Blob([content], { type });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ================= State / Settings ================= */
  const DEFAULTS = {
    testers: ['هيثم', 'صفاء', 'كرار', 'سلام'],
    testTypes: ['MRI', 'CT'],
    contrasts: ['Native', 'Contrast'],
    notes: ['بدون تقرير', 'تقرير فقط', 'فقط صبغة', 'فحص الاول', 'فحص الثاني', 'فحص الثالث', 'مجاني', 'نسبة'],
    prices: { 'MRI|Native': 75, 'MRI|Contrast': 125, 'CT|Native': 60, 'CT|Contrast': 125 },
    currency: 'الف دينار',
    signature: 'Dr. Nibras Jaleel Al-Obaidi\nSpecialist Radiologist',
    receiptThanks: 'شكرا لاختيارك مركزنا .. نعمل دائما لخدمتكم',
    templates: [
      { name: 'BRAIN MRI native - normal', html: '<div><font color="#0072BC"><b>BRAIN MRI native</b></font></div><div>&nbsp;</div><div>Normal gray and white matter parenchymal signal and differentiation. No mid line shift. No hydrocephalus. No bleeding. No major acute infarction. No detectable masses as native scan.</div><div>&nbsp;</div><div>Basal ganglia are normal. Brain stem is normal.</div><div>&nbsp;</div><div>Normal looking sellar &amp; suprasellar area, no SOL.</div><div>&nbsp;</div><div>Please correlate clinically and compare with old images if available.</div>' },
      { name: 'LUMBOSACRAL SPINE MRI - normal', html: '<div><font color="#0072BC"><b>Lumbosacral SPINE MRI WITH MYELOGRAM</b></font></div><div>&nbsp;</div><div>No disc dehydration. No disc space narrowing. No osteophytes. No anterolisthesis. No endplate degenerative bone changes.</div><div>&nbsp;</div><div>No discitis changes. No compressed fractures.</div><div>&nbsp;</div><div>Please correlate clinically.</div>' },
      { name: 'ABDOMEN CT - normal', html: '<div><font color="#0072BC"><b>ABDOMEN CT</b></font></div><div>&nbsp;</div><div>The liver is normally positioned and has normal size and smooth borders. Its internal structure and attenuation values are normal. The spleen is orthotopic and of normal size. It has smooth outer contours and a homogenous internal structure.</div><div>&nbsp;</div><div>Both kidneys show normal size and position. No stones. No hydronephrosis or hydroureter. The adrenal glands are unremarkable.</div><div>&nbsp;</div><div>Normal UB without cystitis changes or masses.</div>' },
    ],
  };
  const S = { user: null, settings: { ...DEFAULTS }, dirtyGuard: null };
  const isAdmin = () => S.user && S.user.Role === 'Admin';

  async function loadSettings() {
    const rows = await DB.all('settings');
    S.settings = { ...DEFAULTS };
    rows.forEach(r => { S.settings[r.key] = r.value; });
  }
  async function saveSetting(key, value) { S.settings[key] = value; await DB.put('settings', { key, value }); }

  async function audit(UserName, Status) {
    const ts = new Date();
    const local = `${today()}T${nowTime()}`;
    await DB.put('audit', { id: 'a' + ts.getTime() + Math.random().toString(36).slice(2, 6), UserName, Timestamp: local, Status });
  }

  async function nextPID(dateStr) {
    const d = dateStr || today();
    const prefix = Number(d.slice(2, 4) + d.slice(5, 7));
    const all = await DB.all('patients');
    let max = 0;
    all.forEach(p => { if (Math.floor(p.PID / 1000) === prefix) max = Math.max(max, p.PID % 1000); });
    return prefix * 1000 + max + 1;
  }

  /* ================= Router ================= */
  const routes = {};
  const NAV = [
    ['home', 'الواجهة الرئيسية', 'home'],
    ['new', 'مريض جديد', 'plus'],
    ['today', 'مرضى اليوم', 'today'],
    ['all', 'كل المرضى', 'all'],
    ['search', 'البحث في النظام', 'search'],
    ['admin', 'ادوات النظام', 'admin', true],
    ['password', 'تغير كلمة السر', 'key'],
  ];
  const PAGE_TITLES = {
    home: 'الواجهة الرئيسية',
    new: 'اضافة مريض جديد',
    edit: 'تعديل بيانات المريض',
    write: 'كتابة التقرير الطبي',
    today: 'مرضى اليوم',
    all: 'سجل كل المرضى',
    search: 'البحث في النظام',
    admin: 'ادوات النظام',
    password: 'تغير كلمة السر',
  };

  async function refreshNavBadge() {
    const pts = await DB.all('patients');
    const t = today();
    const pend = pts.filter(p => p.DT === t && p.State !== 'Completed').length;
    const el = $('#today-pending-badge');
    if (el) {
      el.textContent = pend;
      el.classList.toggle('hidden', pend === 0);
    }
  }

  async function render() {
    closeDrawer();
    const [name, arg] = (location.hash.slice(1) || 'home').split('/');
    const shell = $('#app-shell');
    const sb = $('#sidebar');
    const bar = $('#topbar');

    if (!S.user) {
      shell.classList.add('auth-mode');
      sb.classList.add('hidden');
      bar.classList.add('hidden');
      const users = await DB.all('users');
      return users.length ? routes.login() : routes.setup();
    }

    shell.classList.remove('auth-mode');
    sb.classList.remove('hidden');
    bar.classList.remove('hidden');
    $('#who').textContent = S.user.UserName;
    $('#who-role').textContent = S.user.Role === 'Admin' ? 'مدير النظام' : 'مستخدم';
    $('#user-avatar').textContent = (S.user.UserName || 'م').slice(0, 1).toUpperCase();

    const b = $('#backend-badge');
    b.textContent = DB.adapter.name === 'firebase' ? 'Firebase' : 'محلي';
    b.className = 'badge ' + (DB.adapter.name === 'firebase' ? 'fb' : 'local');

    $('#nav').innerHTML = NAV.filter(n => !n[3] || isAdmin())
      .map(([h, t, ico]) => `<a href="#${h}" class="${h === name ? 'active' : ''}" title="${t}">
        ${ICO[ico]}
        <span class="nav-label">${t}</span>
        ${h === 'today' ? '<span id="today-pending-badge" class="nav-badge hidden num">0</span>' : ''}
      </a>`).join('');
    $('#topbar-title').textContent = PAGE_TITLES[name] || 'الواجهة الرئيسية';

    const fn = routes[name] || routes.home;
    if (name === 'admin' && !isAdmin()) return routes.home();
    window.scrollTo(0, 0);
    try {
      await fn(arg);
      await refreshNavBadge();
    } catch (e) {
      console.error(e);
      view().innerHTML = `<div class="card">حدث خطأ: ${esc(e.message)}</div>`;
    }
  }

  let _skipHashGuard = false;
  window.addEventListener('hashchange', async e => {
    if (!_skipHashGuard && S.dirtyGuard && S.dirtyGuard()) {
      const ok = await showModal({
        title: 'تغييرات غير محفوظة',
        message: 'لديك تعديلات غير محفوظة في التقرير. هل تريد المغادرة بدون حفظ؟',
        confirmText: 'مغادرة بدون حفظ',
        cancelText: 'البقاء في المحرر',
        danger: true,
      });
      if (!ok) {
        _skipHashGuard = true;
        location.hash = new URL(e.oldURL).hash || '#home';
        setTimeout(() => { _skipHashGuard = false; }, 0);
        return;
      }
      S.dirtyGuard = null;
    }
    render();
  });

  const go = h => {
    if (location.hash === '#' + h) render();
    else location.hash = h;
  };

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-action="logout"]');
    if (a) {
      S.dirtyGuard = null;
      Store.sdel('rw.user');
      S.user = null;
      location.hash = '';
      render();
    }
    const pwBtn = e.target.closest('.pw-toggle');
    if (pwBtn) {
      const inp = pwBtn.parentElement.querySelector('input');
      if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
    }
  });

  /* ================= Demo Seed Helper (Optional on First Run) ================= */
  async function seedDemoData() {
    const u = 'admin';
    await DB.put('users', { UserName: u, PassHash: await hashPw(u, '1234'), Role: 'Admin' });
    const t = today();
    const y = daysAgo(1);
    const base = Number(t.slice(2, 4) + t.slice(5, 7)) * 1000;
    const sample = [
      { PID: base + 1, DT: t, PName: 'علي حسين كاظم', PAGE: '42', PSEX: 'ذكر', PHONE: '07701234567', Dname: 'د. أحمد الجبوري', TestType: 'MRI', Contrast: 'Native', PRICE: 75, Testeer: 'هيثم', Notess: 'فحص الاول', RTXT: DEFAULTS.templates[0].html, PRINTDATE: t, PRINTTIME: '09:30:00', NUSER: u, State: 'Completed' },
      { PID: base + 2, DT: t, PName: 'فاطمة محمد جاسم', PAGE: '35', PSEX: 'انثى', PHONE: '07812345678', Dname: 'د. سارة العزاوي', TestType: 'MRI', Contrast: 'Contrast', PRICE: 125, Testeer: 'صفاء', Notess: 'تقرير فقط', RTXT: '', PRINTDATE: '', PRINTTIME: '', NUSER: u, State: 'Pending' },
      { PID: base + 3, DT: t, PName: 'مصطفى كريم ناصر', PAGE: '58', PSEX: 'ذكر', PHONE: '07719876543', Dname: 'د. حيدر التميمي', TestType: 'CT', Contrast: 'Native', PRICE: 60, Testeer: 'كرار', Notess: '', RTXT: '', PRINTDATE: '', PRINTTIME: '', NUSER: u, State: 'Pending' },
      { PID: base + 4, DT: t, PName: 'زينب عبد الله سلمان', PAGE: '29', PSEX: 'انثى', PHONE: '07805551234', Dname: 'د. أحمد الجبوري', TestType: 'MRI', Contrast: 'Native', PRICE: 75, Testeer: 'سلام', Notess: '', RTXT: DEFAULTS.templates[1].html, PRINTDATE: '', PRINTTIME: '', NUSER: u, State: 'Completed' },
      { PID: base + 5, DT: y, PName: 'حسن عباس جواد', PAGE: '64', PSEX: 'ذكر', PHONE: '07703334455', Dname: 'د. حيدر التميمي', TestType: 'CT', Contrast: 'Contrast', PRICE: 125, Testeer: 'هيثم', Notess: 'فحص الثاني', RTXT: DEFAULTS.templates[2].html, PRINTDATE: y, PRINTTIME: '14:15:00', NUSER: u, State: 'Completed' },
    ];
    await DB.bulkPut('patients', sample);
    S.user = { UserName: u, Role: 'Admin' };
    Store.sset('rw.user', JSON.stringify(S.user));
    Store.set('rw.lastUser', u);
    await audit(u, 'Successful Login');
    toast('تم تفعيل الوضع التجريبي (المستخدم: admin / كلمة السر: 1234)');
    location.hash = 'home';
    render();
  }

  /* ================= First Run Setup ================= */
  routes.setup = function () {
    view().innerHTML = `
      <div class="auth-bg">
        <div class="login-wrap">
          <img class="logo" src="${IMG.logo}" alt="شعار المستشفى">
          <h1>اعداد النظام لاول مرة</h1>
          <p class="login-sub">انشئ حساب المدير للبدء، او استورد نسخة احتياطية من جهازك.</p>
          <form id="f" class="grid" style="grid-template-columns:1fr">
            <div class="field"><label>اسم المستخدم</label><input name="u" required autocomplete="username" placeholder="مثال: admin"></div>
            <div class="field"><label>كلمة السر</label>
              <div class="pw-wrap"><input name="p" type="password" required autocomplete="new-password" placeholder="اختر كلمة سر قوية">
              <button type="button" class="pw-toggle" title="اظهار / اخفاء">${ICO.eye}</button></div>
            </div>
            <button class="btn" style="width:100%;padding:10px">انشاء حساب المدير</button>
          </form>
          <div class="divider">او</div>
          <div style="display:flex;flex-direction:column;gap:8px">
            <label class="btn ghost" style="width:100%">استيراد نسخة احتياطية (JSON)
              <input type="file" id="imp" accept=".json,application/json" hidden></label>
            <button type="button" class="btn soft" id="demo-btn" style="width:100%">معاينة سريعة ببيانات تجريبية</button>
          </div>
          ${DB.firebaseError ? `<p style="color:var(--red);font-size:13px;margin-top:12px">تعذر الاتصال بـ Firebase: ${esc(DB.firebaseError)}</p>` : ''}
        </div>
      </div>`;
    $('#f').onsubmit = async e => {
      e.preventDefault();
      const u = e.target.u.value.trim(), p = e.target.p.value;
      if (!u) return;
      await DB.put('users', { UserName: u, PassHash: await hashPw(u, p), Role: 'Admin' });
      toast('تم انشاء حساب المدير بنجاح');
      render();
    };
    $('#imp').onchange = e => importBackup(e.target.files[0], false).then(render);
    $('#demo-btn').onclick = () => seedDemoData();
  };

  /* ================= Login ================= */
  routes.login = async function () {
    const users = await DB.all('users');
    view().innerHTML = `
      <div class="auth-bg">
        <div class="login-wrap">
          <img class="logo" src="${IMG.logo}" alt="شعار المستشفى">
          <h1>تسجيل الدخول للنظام</h1>
          <p class="login-sub">مستشفى الشفاء الاهلي — نظام كتابة التقارير الطبية</p>
          <form id="f" class="grid" style="grid-template-columns:1fr">
            <div class="field"><label>اسم المستخدم</label>
              <select name="u" autocomplete="username">${users.map(u => `<option>${esc(u.UserName)}</option>`).join('')}</select></div>
            <div class="field"><label>كلمة السر</label>
              <div class="pw-wrap"><input name="p" type="password" autocomplete="current-password" autofocus placeholder="ادخل كلمة السر">
              <button type="button" class="pw-toggle" title="اظهار / اخفاء">${ICO.eye}</button></div>
            </div>
            <button class="btn" style="width:100%;padding:10px">الدخول الى النظام</button>
          </form>
          ${DB.firebaseError ? `<p style="color:var(--red);font-size:13px;margin-top:12px">تعذر الاتصال بـ Firebase، يعمل النظام على البيانات المحلية.</p>` : ''}
        </div>
      </div>`;
    const last = Store.get('rw.lastUser');
    if (last && users.some(u => u.UserName === last)) $('#f').u.value = last;
    $('#f').p.focus();
    $('#f').onsubmit = async e => {
      e.preventDefault();
      const u = e.target.u.value, p = e.target.p.value;
      const rec = await DB.get('users', u);
      if (rec && rec.PassHash === await hashPw(u, p)) {
        S.user = { UserName: rec.UserName, Role: rec.Role };
        Store.sset('rw.user', JSON.stringify(S.user));
        Store.set('rw.lastUser', u);
        await audit(u, 'Successful Login');
        location.hash = 'home'; render();
      } else {
        await audit(u, 'Failed Login');
        toast('اسم المستخدم او كلمة السر غير صحيحة', 'err');
        e.target.p.value = ''; e.target.p.focus();
      }
    };
  };

  /* ================= Home Dashboard ================= */
  routes.home = async function () {
    const pts = await DB.all('patients');
    const t = today();
    const todays = pts.filter(p => p.DT === t).sort((a, b) => a.PID - b.PID);
    const pend = todays.filter(p => p.State !== 'Completed');
    const done = todays.filter(p => p.State === 'Completed');
    const pct = todays.length ? Math.round((done.length / todays.length) * 100) : 0;
    const todayRev = todays.reduce((s, p) => s + (+p.PRICE || 0), 0);

    const tiles = [
      ['new', 'plus', 'مريض جديد', 'تسجيل فحص وطباعة الوصل'],
      ['today', 'today', 'مرضى اليوم', `${pend.length} بانتظار التقرير`],
      ['all', 'all', 'كل المرضى', 'التصفية، الاحصائيات والتصدير'],
      ['search', 'search', 'البحث في النظام', 'بالاسم، الهاتف او التسلسل'],
      ['password', 'key', 'تغير كلمة السر', 'تحديث بيانات الحساب'],
    ];
    if (isAdmin()) tiles.push(['admin', 'admin', 'ادوات النظام', 'المستخدمين، الاعدادات والنسخ']);

    const queueRows = [...pend, ...done].slice(0, 8);
    view().innerHTML = `
      <div class="hero-card">
        <div class="hero-info">
          <img class="hero-logo" src="${IMG.logo}" alt="">
          <div>
            <h1>مستشفى الشفاء الاهلي</h1>
            <p>قسم الاشعة والرنين والمفراس — تاريخ اليوم: <span class="num">${fmtDate(t)}</span></p>
          </div>
        </div>
        <div class="hero-actions">
          <a href="#new" class="hero-btn">+ تسجيل مريض جديد</a>
          <a href="#today" class="hero-btn outline">قائمة مرضى اليوم (${todays.length})</a>
        </div>
      </div>

      <div class="stats">
        <div class="stat">
          <div class="stat-ico">${ICO.today}</div>
          <div class="stat-body">
            <div class="stat-label">مرضى اليوم</div>
            <div class="stat-val num">${todays.length}</div>
          </div>
        </div>
        <div class="stat">
          <div class="stat-ico amber">${ICO.clock}</div>
          <div class="stat-body">
            <div class="stat-label">بانتظار التقرير</div>
            <div class="stat-val num">${pend.length}</div>
          </div>
        </div>
        <div class="stat">
          <div class="stat-ico green">${ICO.check}</div>
          <div class="stat-body">
            <div class="stat-label">نسبة الانجاز اليوم (${done.length}/${todays.length})</div>
            <div class="stat-val num">${pct}%</div>
            <div class="progress-bar"><span style="width:${pct}%"></span></div>
          </div>
        </div>
        ${isAdmin() ? `<div class="stat">
          <div class="stat-ico teal">${ICO.wallet}</div>
          <div class="stat-body">
            <div class="stat-label">مبلغ اليوم</div>
            <div class="stat-val num">${todayRev} <small>${esc(S.settings.currency)}</small></div>
          </div>
        </div>` : ''}
        <div class="stat">
          <div class="stat-ico">${ICO.all}</div>
          <div class="stat-body">
            <div class="stat-label">اجمالي السجلات</div>
            <div class="stat-val num">${pts.length}</div>
          </div>
        </div>
      </div>

      <div class="tiles">
        ${tiles.map(([h, ico, title, sub]) => `<a class="tile" href="#${h}">
          <div class="tile-ico">${ICO[ico]}</div>
          <div class="tile-txt">${title}<small>${sub}</small></div>
        </a>`).join('')}
      </div>

      <div class="card" style="padding:0;overflow:hidden">
        <div class="row" style="padding:14px 16px;border-bottom:1px solid var(--border)">
          <h2 style="margin:0">قائمة مرضى اليوم السريعة</h2>
          <span class="spacer"></span>
          <a href="#today" class="btn small ghost">عرض الكل (${todays.length})</a>
        </div>
        ${queueRows.length ? `<div style="overflow-x:auto"><table class="list"><thead><tr>
          <th>التسلسل</th><th>اسم المريض</th><th>العمر</th><th>الطبيب</th><th>الفحص</th><th>الحالة</th><th>الاجراءات</th>
        </tr></thead><tbody>
          ${queueRows.map(p => `<tr>
            <td class="num"><b>${p.PID}</b></td>
            <td><b>${esc(p.PName)}</b></td>
            <td class="num">${esc(p.PAGE)}</td>
            <td>${esc(p.Dname)}</td>
            <td><span class="exam-tag ${(p.TestType || '').toLowerCase()}">${esc(p.TestType)}</span> <span class="muted">${esc(p.Contrast)}</span></td>
            <td><span class="pill ${esc(p.State)}">${p.State === 'Completed' ? 'مكتمل' : 'انتظار'}</span></td>
            <td class="actions-cell">
              <a class="btn small ${p.State === 'Completed' ? 'ghost' : ''}" href="#write/${p.PID}">${p.State === 'Completed' ? 'تعديل التقرير' : 'كتابة التقرير'}</a>
              ${p.State === 'Completed' ? `<button class="btn small green" data-print="${p.PID}">طباعة</button>` : ''}
              <button class="btn small ghost" data-receipt="${p.PID}">وصل</button>
            </td>
          </tr>`).join('')}
        </tbody></table></div>` : `<div class="empty-state">${ICO.today}<p>لا يوجد مرضى مسجلون اليوم حتى الان.</p></div>`}
      </div>`;
    bindPrintButtons();
  };

  /* ================= Patient Form (New / Edit) ================= */
  function opts(list, sel, blank) {
    return (blank ? '<option value=""></option>' : '') +
      list.map(v => `<option ${String(v) === String(sel) ? 'selected' : ''}>${esc(v)}</option>`).join('');
  }
  const contrastLabel = c => c === 'Contrast' ? 'Contrast (ملون)' : c === 'Native' ? 'Native (عادي)' : c;

  async function patientForm(p, isNew) {
    const st = S.settings;
    const all = await DB.all('patients');
    const doctors = [...new Set(all.map(x => (x.Dname || '').trim()).filter(Boolean))].sort();
    const notes = [...new Set([...st.notes, ...all.map(x => (x.Notess || '').trim()).filter(Boolean)])];
    const withCur = (list, v) => (v && !list.includes(v) ? [...list, v] : list);
    const typesList = withCur(st.testTypes, p.TestType);
    const contrastsList = withCur(st.contrasts, p.Contrast);

    view().innerHTML = `
      <div class="page-head">
        <h1>${isNew ? 'اضافة معلومات المريض' : `تعديل بيانات المريض <span class="badge num">#${esc(p.PID)}</span>`}</h1>
        <a class="btn small ghost" href="javascript:history.back()">رجوع</a>
      </div>
      <form id="f" autocomplete="off">
        <div class="card">
          <h2>1. البيانات الشخصية للمريض</h2>
          <div class="grid">
            <div class="field"><label>تسلسل المريض</label><input name="PID" value="${esc(p.PID)}" readonly class="ltr num"></div>
            <div class="field"><label>تاريخ الفحص</label><input name="DT" type="date" value="${esc(p.DT)}" required></div>
            <div class="field" style="grid-column: span 2"><label>اسم المريض الكامل *</label><input name="PName" value="${esc(p.PName)}" required placeholder="الاسم الثلاثي للمريض"></div>
            <div class="field"><label>العمر</label><input name="PAGE" value="${esc(p.PAGE)}" inputmode="numeric" placeholder="مثال: 35"></div>
            <div class="field">
              <label>الجنس</label>
              <input type="hidden" name="PSEX" value="${esc(p.PSEX)}">
              <div class="seg-group" data-seg="PSEX">
                ${['ذكر', 'انثى'].map(g => `<button type="button" class="seg-btn ${p.PSEX === g ? 'active' : ''}" data-val="${g}">${g}</button>`).join('')}
              </div>
            </div>
            <div class="field"><label>رقم الهاتف</label><input name="PHONE" value="${esc(p.PHONE)}" class="ltr num" inputmode="tel" placeholder="07xxxxxxxxx"></div>
            <div class="field"><label>اسم الطبيب المحول</label><input name="Dname" value="${esc(p.Dname)}" list="dl-doc" placeholder="اختر او اكتب اسم الطبيب"></div>
          </div>
        </div>

        <div class="card">
          <h2>2. تفاصيل الفحص والتسعير</h2>
          <div class="grid">
            <div class="field">
              <label>نوع الفحص</label>
              <input type="hidden" name="TestType" value="${esc(p.TestType)}">
              <div class="seg-group" data-seg="TestType">
                ${typesList.map(t => `<button type="button" class="seg-btn ${p.TestType === t ? 'active' : ''}" data-val="${esc(t)}">${esc(t)}</button>`).join('')}
              </div>
            </div>
            <div class="field">
              <label>الصبغة</label>
              <input type="hidden" name="Contrast" value="${esc(p.Contrast)}">
              <div class="seg-group" data-seg="Contrast">
                ${contrastsList.map(c => `<button type="button" class="seg-btn ${p.Contrast === c ? 'active' : ''}" data-val="${esc(c)}">${esc(contrastLabel(c))}</button>`).join('')}
              </div>
            </div>
            <div class="field">
              <label><span>السعر (${esc(st.currency)})</span> <span id="price-tag" class="badge">تلقائي</span></label>
              <input name="PRICE" type="number" value="${esc(p.PRICE)}" min="0" class="num">
            </div>
            <div class="field"><label>الفاحص</label><select name="Testeer">${opts(withCur(st.testers, p.Testeer), p.Testeer, true)}</select></div>
            <div class="field wide">
              <label>الملاحظات</label>
              <input name="Notess" value="${esc(p.Notess)}" list="dl-notes" placeholder="اكتب ملاحظة او اختر من الاختصارات ادناه">
              <div class="chips" id="note-chips">
                ${st.notes.map(n => `<button type="button" class="chip" data-note="${esc(n)}">${esc(n)}</button>`).join('')}
              </div>
            </div>
            <div class="field"><label>المستخدم المسجل</label><input value="${esc(p.NUSER)}" readonly></div>
            ${isNew ? '' : `<div class="field"><label>حالة التقرير</label><input value="${p.State === 'Completed' ? 'مكتمل' : 'بانتظار التقرير'}" readonly></div>`}
          </div>
        </div>

        <datalist id="dl-doc">${doctors.map(d => `<option value="${esc(d)}">`).join('')}</datalist>
        <datalist id="dl-notes">${notes.map(d => `<option value="${esc(d)}">`).join('')}</datalist>

        <div class="card" style="padding:12px 16px">
          <div class="actions" style="margin:0">
            <button class="btn" data-do="save">${ICO.check} حفظ</button>
            <button class="btn green" data-do="print">${ICO.print} ${isNew ? 'حفظ وطباعة الوصل' : 'حفظ - طباعة الوصل'}</button>
            <button class="btn soft" data-do="report">حفظ وكتابة التقرير</button>
            ${isNew ? '<button class="btn ghost" type="reset" data-do="reset">مسح الحقول</button>' : ''}
            ${!isNew && isAdmin() ? '<button class="btn red" type="button" id="del-btn">حذف المريض</button>' : ''}
            <span class="spacer"></span>
            <a class="btn ghost" href="javascript:history.back()">رجوع</a>
          </div>
        </div>
      </form>`;

    const f = $('#f');
    let priceTouched = !isNew;
    const priceTag = $('#price-tag');
    const updatePriceTag = () => {
      priceTag.textContent = priceTouched ? 'يدوي' : 'تلقائي';
      priceTag.className = 'badge ' + (priceTouched ? 'fb' : 'local');
    };
    const autoPrice = () => {
      if (priceTouched) return;
      const v = st.prices[`${f.TestType.value}|${f.Contrast.value}`];
      if (v != null) f.PRICE.value = v;
      updatePriceTag();
    };
    f.PRICE.oninput = () => { priceTouched = true; updatePriceTag(); };

    $$('.seg-group', f).forEach(grp => {
      grp.addEventListener('click', e => {
        const b = e.target.closest('.seg-btn'); if (!b) return;
        const field = grp.dataset.seg;
        const cur = f[field].value;
        // allow toggling off gender if clicked again
        const nextVal = (field === 'PSEX' && cur === b.dataset.val) ? '' : b.dataset.val;
        f[field].value = nextVal;
        $$('.seg-btn', grp).forEach(x => x.classList.toggle('active', x.dataset.val === nextVal));
        if (field === 'TestType' || field === 'Contrast') autoPrice();
      });
    });

    $('#note-chips').addEventListener('click', e => {
      const c = e.target.closest('.chip'); if (!c) return;
      const cur = f.Notess.value.trim();
      f.Notess.value = cur ? (cur.includes(c.dataset.note) ? cur : `${cur} - ${c.dataset.note}`) : c.dataset.note;
      f.Notess.focus();
    });

    if (isNew) { autoPrice(); f.DT.onchange = async () => { f.PID.value = await nextPID(f.DT.value); }; }
    else updatePriceTag();

    let action = 'save';
    $$('button[data-do]', f).forEach(b => b.addEventListener('click', () => { action = b.dataset.do; }));

    const delBtn = $('#del-btn');
    if (delBtn) {
      delBtn.onclick = async () => {
        const ok = await showModal({
          title: 'حذف سجل المريض',
          message: `هل انت متأكد من حذف المريض "${p.PName}" (${p.PID}) نهائياً؟ لا يمكن التراجع عن هذا الاجراء.`,
          confirmText: 'نعم، احذف نهائياً',
          danger: true,
        });
        if (!ok) return;
        await DB.del('patients', p.PID);
        toast('تم حذف سجل المريض');
        go('all');
      };
    }

    f.onreset = () => setTimeout(async () => {
      f.DT.value = today();
      f.PID.value = await nextPID();
      f.PSEX.value = '';
      f.TestType.value = st.testTypes[0] || 'MRI';
      f.Contrast.value = st.contrasts[0] || 'Native';
      $$('.seg-group', f).forEach(grp => {
        const val = f[grp.dataset.seg].value;
        $$('.seg-btn', grp).forEach(x => x.classList.toggle('active', x.dataset.val === val));
      });
      priceTouched = false;
      autoPrice();
      f.PName.focus();
    });

    f.onsubmit = async e => {
      e.preventDefault();
      const rec = { ...p };
      ['DT', 'PName', 'PAGE', 'PSEX', 'PHONE', 'Dname', 'TestType', 'Contrast', 'Testeer', 'Notess'].forEach(k => { rec[k] = f[k].value.trim(); });
      rec.PRICE = Number(f.PRICE.value) || 0;
      if (isNew) {
        rec.PID = await nextPID(rec.DT);
        while (await DB.get('patients', rec.PID)) rec.PID++;
      }
      await DB.put('patients', rec);
      await refreshNavBadge();
      toast(`تم الحفظ — تسلسل المريض ${rec.PID}`);
      if (action === 'print') await printReceipt(rec);
      if (action === 'report') return go('write/' + rec.PID);
      if (isNew) f.reset();
      else if (action === 'save') history.back();
    };
  }

  routes.new = async function () {
    await patientForm({
      PID: await nextPID(), DT: today(), PName: '', PAGE: '', PSEX: '', PHONE: '', Dname: '',
      TestType: S.settings.testTypes[0] || 'MRI', Contrast: S.settings.contrasts[0] || 'Native', PRICE: '',
      Testeer: '', Notess: '', RTXT: '', PRINTDATE: '', PRINTTIME: '', NUSER: S.user.UserName, State: 'Pending',
    }, true);
    $('#f').PName.focus();
  };
  routes.edit = async function (pid) {
    const p = await DB.get('patients', Number(pid));
    if (!p) { view().innerHTML = '<div class="card">المريض غير موجود</div>'; return; }
    await patientForm(p, false);
  };

  /* ================= Report Editor (WriteReport) ================= */
  routes.write = async function (pid) {
    const p = await DB.get('patients', Number(pid));
    if (!p) { view().innerHTML = '<div class="card">المريض غير موجود</div>'; return; }

    // Find prev/next patient from the same date for quick radiologist stepping
    const sameDay = (await DB.all('patients')).filter(x => x.DT === p.DT).sort((a, b) => a.PID - b.PID);
    const idx = sameDay.findIndex(x => x.PID === p.PID);
    const prevP = idx > 0 ? sameDay[idx - 1] : null;
    const nextP = idx >= 0 && idx < sameDay.length - 1 ? sameDay[idx + 1] : null;

    const tpls = S.settings.templates || [];
    const splitOn = Store.get('rw.splitPreview') === '1';

    view().innerHTML = `
      <div class="page-head">
        <h1>كتابة التقرير <span class="badge num">#${esc(p.PID)}</span></h1>
        <div class="row">
          ${prevP ? `<a class="btn small ghost" href="#write/${prevP.PID}" title="${esc(prevP.PName)}">← السابق</a>` : ''}
          ${nextP ? `<a class="btn small ghost" href="#write/${nextP.PID}" title="${esc(nextP.PName)}">التالي →</a>` : ''}
          <button class="btn small ${splitOn ? 'soft' : 'ghost'}" id="preview">${ICO.eye} معاينة A4 مباشرة</button>
          <a class="btn small ghost" href="javascript:history.back()">رجوع</a>
        </div>
      </div>

      <div class="pinfo-bar">
        <div class="pinfo-item"><span>اسم المريض</span><strong>${esc(p.PName)}</strong></div>
        <div class="pinfo-item"><span>العمر / الجنس</span><strong>${esc(p.PAGE || '-')} ${p.PSEX ? '· ' + esc(p.PSEX) : ''}</strong></div>
        <div class="pinfo-item"><span>الطبيب</span><strong>${esc(p.Dname || '-')}</strong></div>
        <div class="pinfo-item"><span>التاريخ</span><strong class="num">${fmtDate(p.DT)}</strong></div>
        <div class="pinfo-item"><span>الفحص</span><strong><span class="exam-tag ${(p.TestType || '').toLowerCase()}">${esc(p.TestType)}</span> ${esc(contrastLabel(p.Contrast))}</strong></div>
        ${p.Notess ? `<div class="pinfo-item"><span>الملاحظات</span><strong>${esc(p.Notess)}</strong></div>` : ''}
        <div class="spacer"></div>
        <div class="pinfo-item" style="align-items:flex-end">
          <span id="status-pill" class="pill ${esc(p.State)}">${p.State === 'Completed' ? 'مكتمل' : 'بانتظار التقرير'}</span>
          <small id="print-meta" class="muted" style="font-size:11px;margin-top:3px">${p.PRINTDATE ? `طبع ${fmtDate(p.PRINTDATE)} ${esc(p.PRINTTIME)}` : 'لم يطبع بعد'}</small>
        </div>
      </div>

      <div class="card" style="padding:10px 14px;margin-bottom:12px">
        <div class="row">
          <select id="tpl" style="min-width:230px"><option value="">— ادراج قالب جاهز —</option>${tpls.map((t, i) => `<option value="${i}">${esc(t.name)}</option>`).join('')}</select>
          <button class="btn small ghost" id="tpl-save">حفظ النص كقالب</button>
          <span class="spacer"></span>
          <input id="copy-pid" placeholder="نسخ من تسلسل مريض..." class="ltr num" style="width:185px;padding:6px 10px">
          <button class="btn small ghost" id="copy-btn">نسخ التقرير</button>
        </div>
      </div>

      <div class="editor-workspace ${splitOn ? 'split' : ''}" id="ed-ws">
        <div class="editor-shell">
          <div class="toolbar" id="tb">
            <button data-c="bold" title="عريض (Ctrl+B)"><b>B</b></button>
            <button data-c="italic" title="مائل (Ctrl+I)"><i>I</i></button>
            <button data-c="underline" title="تسطير (Ctrl+U)"><u>U</u></button>
            <span class="tb-sep"></span>
            <button class="swatch" data-c="foreColor" data-v="#0072BC" title="ازرق طبي" style="background:#0072BC"></button>
            <button class="swatch" data-c="foreColor" data-v="#000000" title="اسود" style="background:#000000"></button>
            <button class="swatch" data-c="foreColor" data-v="#C00000" title="احمر" style="background:#C00000"></button>
            <input type="color" id="color" value="#0072bc" title="لون مخصص">
            <select id="fsize" title="حجم الخط">
              <option value="">حجم الخط</option>
              <option value="2">صغير</option>
              <option value="3">عادي</option>
              <option value="4">متوسط</option>
              <option value="5">كبير</option>
              <option value="6">كبير جدا</option>
            </select>
            <span class="tb-sep"></span>
            <button data-c="insertUnorderedList" title="قائمة نقطية">• —</button>
            <button data-c="insertOrderedList" title="قائمة مرقمة">1.</button>
            <button data-c="justifyLeft" title="محاذاة يسار">⇤</button>
            <button data-c="justifyCenter" title="توسيط">≡</button>
            <button data-c="justifyRight" title="محاذاة يمين">⇥</button>
            <span class="tb-sep"></span>
            <button data-c="removeFormat" title="ازالة التنسيق">⌫</button>
            <button data-c="undo" title="تراجع">↶</button>
            <button data-c="redo" title="اعادة">↷</button>
          </div>
          <div id="ed" class="editor" contenteditable="true" spellcheck="true" lang="en"></div>
          <div class="editor-statusbar">
            <span id="dirty-ind" class="dirty-dot">محفوظ</span>
            <span id="word-cnt" class="num">0 كلمة</span>
          </div>
          <div class="actions" style="margin:0;padding:12px 14px;border-top:1px solid var(--border);background:var(--surface)">
            <button class="btn" id="save">${ICO.check} حفظ (Ctrl+S)</button>
            <button class="btn green" id="saveprint">${ICO.print} حفظ وطباعة التقرير</button>
            <a class="btn ghost" href="#edit/${p.PID}">تعديل المريض</a>
            <button class="btn ghost" id="receipt">طباعة الوصل</button>
          </div>
        </div>

        <div class="preview-pane ${splitOn ? '' : 'hidden'}" id="pv-pane">
          <div class="preview-pane-head">
            <span>معاينة الطباعة الحية (A4)</span>
            <span class="muted">تحديث تلقائي</span>
          </div>
          <div id="pv"></div>
        </div>
      </div>`;

    const ed = $('#ed');
    ed.innerHTML = sanitize(p.RTXT || '');
    try { document.execCommand('styleWithCSS', false, false); } catch (e) { /* ignore */ }

    let dirty = false;
    S.dirtyGuard = () => dirty;

    const updateStatus = () => {
      const txt = plainText(ed.innerHTML);
      const words = txt ? txt.split(/\s+/).length : 0;
      $('#word-cnt').textContent = `${words} كلمة`;
      const ind = $('#dirty-ind');
      ind.textContent = dirty ? 'تغييرات غير محفوظة' : 'محفوظ';
      ind.className = 'dirty-dot' + (dirty ? ' unsaved' : '');
      if (!$('#pv-pane').classList.contains('hidden')) {
        $('#pv').innerHTML = `<div class="sheet">${reportHTML({ ...p, RTXT: sanitize(ed.innerHTML) })}</div>`;
      }
    };

    const updateToolbarState = () => {
      ['bold', 'italic', 'underline', 'insertUnorderedList', 'insertOrderedList'].forEach(cmd => {
        const b = $(`button[data-c="${cmd}"]`, $('#tb'));
        if (b) {
          try { b.classList.toggle('active', document.queryCommandState(cmd)); } catch (e) { /* ignore */ }
        }
      });
    };

    ed.addEventListener('input', () => { dirty = true; updateStatus(); });
    ed.addEventListener('keyup', updateToolbarState);
    ed.addEventListener('mouseup', updateToolbarState);

    $('#preview').onclick = () => {
      const ws = $('#ed-ws');
      const pane = $('#pv-pane');
      const on = pane.classList.toggle('hidden') === false;
      ws.classList.toggle('split', on);
      $('#preview').className = 'btn small ' + (on ? 'soft' : 'ghost');
      Store.set('rw.splitPreview', on ? '1' : '0');
      if (on) updateStatus();
    };

    $('#tb').addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    $('#tb').addEventListener('click', e => {
      const b = e.target.closest('button[data-c]'); if (!b) return;
      document.execCommand(b.dataset.c, false, b.dataset.v || null);
      ed.focus(); dirty = true; updateStatus(); updateToolbarState();
    });
    $('#color').onchange = e => { ed.focus(); document.execCommand('foreColor', false, e.target.value); dirty = true; updateStatus(); };
    $('#fsize').onchange = e => { if (e.target.value) { ed.focus(); document.execCommand('fontSize', false, e.target.value); } e.target.value = ''; dirty = true; updateStatus(); };

    $('#tpl').onchange = async e => {
      const t = tpls[e.target.value]; e.target.value = ''; if (!t) return;
      if (hasText(ed.innerHTML)) {
        const res = await showModal({
          title: 'ادراج القالب',
          message: `هل تريد استبدال النص الحالي بقالب "${t.name}" ام اضافته في النهاية؟`,
          confirmText: 'استبدال النص',
          extraText: 'اضافة في النهاية',
          cancelText: 'الغاء',
        });
        if (!res) return;
        if (res === 'extra') ed.innerHTML += t.html;
        else ed.innerHTML = t.html;
      } else {
        ed.innerHTML = t.html;
      }
      dirty = true; updateStatus(); ed.focus();
    };

    $('#tpl-save').onclick = async () => {
      if (!hasText(ed.innerHTML)) return toast('لا يوجد نص لحفظه كقالب', 'err');
      const name = await showModal({
        title: 'حفظ النص كقالب جديد',
        input: { label: 'اسم القالب', placeholder: 'مثال: KNEE MRI - normal' },
        confirmText: 'حفظ القالب',
      });
      if (!name || !name.trim()) return;
      const list = [...(S.settings.templates || []), { name: name.trim(), html: sanitize(ed.innerHTML) }];
      await saveSetting('templates', list);
      tpls.push(list[list.length - 1]);
      $('#tpl').insertAdjacentHTML('beforeend', `<option value="${list.length - 1}">${esc(name.trim())}</option>`);
      toast('تم حفظ القالب بنجاح');
    };

    $('#copy-btn').onclick = async () => {
      const src = await DB.get('patients', Number($('#copy-pid').value.trim()));
      if (!src || !hasText(src.RTXT)) return toast('لا يوجد تقرير لهذا التسلسل', 'err');
      if (hasText(ed.innerHTML)) {
        const ok = await showModal({
          title: 'استبدال النص الحالي',
          message: `سيتم استبدال النص الحالي بتقرير المريض "${src.PName}" (${src.PID}).`,
          confirmText: 'استبدال',
          danger: true,
        });
        if (!ok) return;
      }
      ed.innerHTML = sanitize(src.RTXT); dirty = true; updateStatus();
      toast('تم نسخ التقرير');
    };

    const save = async (printing) => {
      const rec = await DB.get('patients', p.PID) || p;
      rec.RTXT = sanitize(ed.innerHTML);
      rec.State = hasText(rec.RTXT) ? 'Completed' : 'Pending';
      if (printing) { rec.PRINTDATE = today(); rec.PRINTTIME = nowTime(); }
      await DB.put('patients', rec);
      dirty = false;
      updateStatus();
      const sp = $('#status-pill');
      sp.className = 'pill ' + rec.State;
      sp.textContent = rec.State === 'Completed' ? 'مكتمل' : 'بانتظار التقرير';
      if (rec.PRINTDATE) $('#print-meta').textContent = `طبع ${fmtDate(rec.PRINTDATE)} ${rec.PRINTTIME}`;
      await refreshNavBadge();
      toast('تم حفظ التقرير بنجاح');
      return rec;
    };

    $('#save').onclick = () => save(false);
    $('#saveprint').onclick = async () => printReport(await save(true));
    $('#receipt').onclick = () => printReceipt(p);

    ed.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(false); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') { e.preventDefault(); save(true).then(printReport); }
    });

    const guard = e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', guard);
    window.addEventListener('hashchange', function off() {
      window.removeEventListener('beforeunload', guard);
      window.removeEventListener('hashchange', off);
    });

    updateStatus();
    ed.focus();
  };

  /* ================= TodayReview ================= */
  routes.today = async function () {
    const t = today();
    const pts = (await DB.all('patients')).filter(p => p.DT === t).sort((a, b) => a.PID - b.PID);
    const pending = pts.filter(p => p.State !== 'Completed');
    const done = pts.filter(p => p.State === 'Completed');
    const pct = pts.length ? Math.round((done.length / pts.length) * 100) : 0;

    let activeTab = 'Pending';
    if (!pending.length && done.length) activeTab = 'all';

    view().innerHTML = `
      <div class="page-head">
        <h1>مرضى اليوم <span class="badge num">${fmtDate(t)}</span></h1>
        <div class="row">
          <input id="t-q" placeholder="تصفية سريعة بالاسم او الطبيب..." style="width:230px;padding:7px 12px">
          <a href="#new" class="btn small">+ مريض جديد</a>
        </div>
      </div>

      <div class="card" style="padding:14px 16px">
        <div class="row" style="margin-bottom:6px">
          <strong>تقدم تقارير اليوم</strong>
          <span class="spacer"></span>
          <span class="num muted">${done.length} مكتمل من اصل ${pts.length} (${pct}%)</span>
        </div>
        <div class="progress-bar"><span style="width:${pct}%"></span></div>
      </div>

      <div class="tabs" id="t-tabs">
        <button data-t="Pending" class="${activeTab === 'Pending' ? 'active' : ''}">بانتظار التقرير <span class="tab-count num">${pending.length}</span></button>
        <button data-t="Completed" class="${activeTab === 'Completed' ? 'active' : ''}">مكتمل <span class="tab-count num">${done.length}</span></button>
        <button data-t="all" class="${activeTab === 'all' ? 'active' : ''}">الكل <span class="tab-count num">${pts.length}</span></button>
      </div>
      <div id="t-list"></div>`;

    const draw = () => {
      const q = $('#t-q').value.trim().toLowerCase();
      const rows = pts.filter(p => {
        if (activeTab === 'Pending' && p.State === 'Completed') return false;
        if (activeTab === 'Completed' && p.State !== 'Completed') return false;
        if (q && !(`${p.PID} ${p.PName} ${p.Dname} ${p.TestType} ${p.Notess}`.toLowerCase().includes(q))) return false;
        return true;
      });
      $('#t-list').innerHTML = rows.length ? `<div class="table-wrap"><table class="list"><thead><tr>
        <th>التسلسل</th><th>اسم المريض</th><th>العمر</th><th>الطبيب</th><th>الفحص</th><th>الصبغة</th><th>الملاحظات</th><th>الحالة</th><th>الاجراءات</th>
      </tr></thead><tbody>
        ${rows.map(p => `<tr>
          <td class="num"><b>${p.PID}</b></td>
          <td><b>${esc(p.PName)}</b></td>
          <td class="num">${esc(p.PAGE)}</td>
          <td>${esc(p.Dname)}</td>
          <td><span class="exam-tag ${(p.TestType || '').toLowerCase()}">${esc(p.TestType)}</span></td>
          <td>${esc(p.Contrast)}</td>
          <td>${esc(p.Notess)}</td>
          <td><span class="pill ${esc(p.State)}">${p.State === 'Completed' ? 'مكتمل' : 'انتظار'}</span></td>
          <td class="actions-cell">
            <a class="btn small ${p.State === 'Completed' ? 'ghost' : ''}" href="#write/${p.PID}">${p.State === 'Completed' ? 'تعديل التقرير' : 'كتابة التقرير'}</a>
            ${p.State === 'Completed' ? `<button class="btn small green" data-print="${p.PID}">طباعة</button>` : ''}
            <button class="btn small ghost" data-receipt="${p.PID}">وصل</button>
            <a class="btn small ghost" href="#edit/${p.PID}">تعديل</a>
          </td>
        </tr>`).join('')}
      </tbody></table></div>` : `<div class="card empty-state">${ICO.today}<p>لا توجد سجلات مطابقة.</p></div>`;
      bindPrintButtons();
    };

    $('#t-tabs').onclick = e => {
      const b = e.target.closest('button[data-t]'); if (!b) return;
      activeTab = b.dataset.t;
      $$('button', $('#t-tabs')).forEach(x => x.classList.toggle('active', x === b));
      draw();
    };
    $('#t-q').oninput = draw;
    draw();
  };

  function bindPrintButtons() {
    $$('[data-print]').forEach(b => { b.onclick = async () => printReport(await markPrinted(Number(b.dataset.print))); });
    $$('[data-receipt]').forEach(b => { b.onclick = async () => printReceipt(await DB.get('patients', Number(b.dataset.receipt))); });
  }
  async function markPrinted(pid) {
    const p = await DB.get('patients', pid);
    p.PRINTDATE = today(); p.PRINTTIME = nowTime();
    await DB.put('patients', p); return p;
  }

  /* ================= All Patients (Collapsible Filters + Pagination + Analytics) ================= */
  const listState = {
    from: null, to: null, q: '', PID: '', PName: '', Dname: '',
    Testeer: '', TestType: '', Contrast: '', State: '', Notess: '',
    sort: 'PID', dir: -1, page: 1, pageSize: 50, filtersOpen: false,
  };

  routes.all = async function () {
    const st = S.settings, L = listState, admin = isAdmin();
    if (L.from === null) { L.from = monthStart(); L.to = today(); }
    const all = await DB.all('patients');
    const cols = [
      ['PID', 'التسلسل'], ['PName', 'اسم المريض'], ['Dname', 'الطبيب'], ['DT', 'التاريخ'], ['TestType', 'الفحص'],
      ['Contrast', 'الصبغة'], ['PRICE', 'السعر'], ['PAGE', 'العمر'], ['PHONE', 'الهاتف'],
      ...(admin ? [['Testeer', 'الفاحص']] : []), ['Notess', 'الملاحظات'], ['NUSER', 'المستخدم'], ['State', 'الحالة'],
    ];

    const countActiveFilters = () => ['PID', 'PName', 'Dname', 'Testeer', 'TestType', 'Contrast', 'State', 'Notess'].filter(k => L[k]).length;

    view().innerHTML = `
      <div class="page-head">
        <h1>سجل كل المرضى</h1>
        <div class="row">
          <button class="btn small ghost" type="button" id="xls">تصدير اكسل (CSV)</button>
          <button class="btn small ghost" type="button" id="pdf">${ICO.print} طباعة / PDF</button>
        </div>
      </div>

      <form id="flt" class="card">
        <div class="row">
          <input name="q" value="${esc(L.q)}" placeholder="بحث سريع بالاسم، التسلسل، الهاتف او الطبيب..." style="flex:1;min-width:220px">
          <button class="btn small ${L.from === today() && L.to === today() ? 'soft' : 'ghost'}" type="button" id="todayBtn" data-range="today">اليوم</button>
          <button class="btn small ${L.from === daysAgo(6) && L.to === today() ? 'soft' : 'ghost'}" type="button" data-range="week">آخر 7 ايام</button>
          <button class="btn small ${L.from === monthStart() && L.to === today() ? 'soft' : 'ghost'}" type="button" data-range="month">هذا الشهر</button>
          <button class="btn small ${!L.from && !L.to ? 'soft' : 'ghost'}" type="button" data-range="all">الكل</button>
          <button class="btn small ghost" type="button" id="toggle-flt">
            ${ICO.filter} فلاتر متقدمة <span id="flt-cnt" class="badge ${countActiveFilters() ? '' : 'hidden'}">${countActiveFilters()}</span>
          </button>
        </div>

        <div id="adv-flt" class="filter-panel ${L.filtersOpen ? '' : 'hidden'}">
          <div class="grid">
            <div class="field"><label>من تاريخ</label><input type="date" name="from" value="${esc(L.from)}"></div>
            <div class="field"><label>الى تاريخ</label><input type="date" name="to" value="${esc(L.to)}"></div>
            <div class="field"><label>تسلسل المريض</label><input name="PID" value="${esc(L.PID)}" class="ltr num"></div>
            <div class="field"><label>اسم المريض</label><input name="PName" value="${esc(L.PName)}"></div>
            <div class="field"><label>اسم الطبيب</label><input name="Dname" value="${esc(L.Dname)}"></div>
            ${admin ? `<div class="field"><label>الفاحص</label><select name="Testeer">${opts(st.testers, L.Testeer, true)}</select></div>` : ''}
            <div class="field"><label>نوع الفحص</label><select name="TestType">${opts(st.testTypes, L.TestType, true)}</select></div>
            <div class="field"><label>الصبغة</label><select name="Contrast">${opts(st.contrasts, L.Contrast, true)}</select></div>
            <div class="field"><label>الحالة</label><select name="State"><option value=""></option>
              <option value="Pending" ${L.State === 'Pending' ? 'selected' : ''}>بانتظار التقرير</option>
              <option value="Completed" ${L.State === 'Completed' ? 'selected' : ''}>مكتمل</option></select></div>
            <div class="field"><label>الملاحظات</label><input name="Notess" value="${esc(L.Notess)}"></div>
          </div>
          <div class="actions" style="margin-top:12px">
            <button class="btn small">تطبيق الفلاتر</button>
            <button class="btn small ghost" type="button" id="clr">مسح كل الفلاتر</button>
          </div>
        </div>
      </form>

      <div id="sum" class="stats"></div>

      <div class="table-wrap">
        <table class="list">
          <thead><tr>${cols.map(([k, t]) => `<th data-k="${k}">${t}${L.sort === k ? (L.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}<th>الاجراءات</th></tr></thead>
          <tbody id="tb"></tbody>
        </table>
        <div id="pager" class="pager"></div>
      </div>

      <div id="groups" style="margin-top:16px"></div>`;

    const f = $('#flt');
    const readForm = () => {
      ['from', 'to', 'q', 'PID', 'PName', 'Dname', 'TestType', 'Contrast', 'State', 'Notess'].forEach(k => { L[k] = f[k].value.trim(); });
      if (admin) L.Testeer = f.Testeer.value;
      const cnt = countActiveFilters();
      const badge = $('#flt-cnt');
      badge.textContent = cnt;
      badge.classList.toggle('hidden', cnt === 0);
      L.page = 1;
    };

    const filtered = () => {
      const inc = (a, b) => String(a || '').toLowerCase().includes(b.toLowerCase());
      const rows = all.filter(p =>
        (!L.from || p.DT >= L.from) && (!L.to || p.DT <= L.to)
        && (!L.q || inc(`${p.PID} ${p.PName} ${p.PHONE} ${p.Dname} ${p.Notess}`, L.q))
        && (!L.PID || String(p.PID).includes(L.PID))
        && (!L.PName || inc(p.PName, L.PName))
        && (!L.Dname || inc(p.Dname, L.Dname))
        && (!L.Testeer || p.Testeer === L.Testeer)
        && (!L.TestType || p.TestType === L.TestType)
        && (!L.Contrast || p.Contrast === L.Contrast)
        && (!L.State || (p.State || 'Pending') === L.State)
        && (!L.Notess || inc(p.Notess, L.Notess))
      );
      rows.sort((a, b) => {
        const x = a[L.sort], y = b[L.sort];
        return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x || '').localeCompare(String(y || ''), 'ar')) * L.dir;
      });
      return rows;
    };

    const draw = () => {
      const rows = filtered();
      const total = rows.reduce((s, p) => s + (+p.PRICE || 0), 0);
      const compCount = rows.filter(p => p.State === 'Completed').length;
      const pendCount = rows.length - compCount;

      $('#sum').innerHTML = `
        <div class="stat"><div class="stat-ico">${ICO.all}</div><div class="stat-body"><div class="stat-label">العدد</div><div class="stat-val num">${rows.length}</div></div></div>
        <div class="stat"><div class="stat-ico teal">${ICO.wallet}</div><div class="stat-body"><div class="stat-label">المبلغ الكلي</div><div class="stat-val num">${total} <small>${esc(st.currency)}</small></div></div></div>
        <div class="stat"><div class="stat-ico green">${ICO.check}</div><div class="stat-body"><div class="stat-label">مكتمل</div><div class="stat-val num">${compCount}</div></div></div>
        <div class="stat"><div class="stat-ico amber">${ICO.clock}</div><div class="stat-body"><div class="stat-label">بانتظار التقرير</div><div class="stat-val num">${pendCount}</div></div></div>`;

      const pages = Math.max(1, Math.ceil(rows.length / L.pageSize));
      if (L.page > pages) L.page = pages;
      const slice = rows.slice((L.page - 1) * L.pageSize, L.page * L.pageSize);

      $('#tb').innerHTML = slice.length ? slice.map(p => `<tr>${cols.map(([k]) => {
        if (k === 'PID') return `<td class="num"><b>${p.PID}</b></td>`;
        if (k === 'PName') return `<td><b>${esc(p.PName)}</b></td>`;
        if (k === 'DT') return `<td class="num">${fmtDate(p.DT)}</td>`;
        if (k === 'PRICE' || k === 'PAGE') return `<td class="num">${esc(p[k])}</td>`;
        if (k === 'TestType') return `<td><span class="exam-tag ${(p.TestType || '').toLowerCase()}">${esc(p.TestType)}</span></td>`;
        if (k === 'State') return `<td><span class="pill ${esc(p.State)}">${p.State === 'Completed' ? 'مكتمل' : 'انتظار'}</span></td>`;
        if (k === 'PHONE') return `<td class="ltr num">${esc(p.PHONE)}</td>`;
        return `<td>${esc(p[k])}</td>`;
      }).join('')}<td class="actions-cell">
        <a class="btn small ghost" href="#edit/${p.PID}">تعديل</a>
        <a class="btn small" href="#write/${p.PID}">التقرير</a>
        <button class="btn small ghost" data-receipt="${p.PID}">وصل</button>
      </td></tr>`).join('') : `<tr><td colspan="${cols.length + 1}" class="empty-state">لا توجد سجلات مطابقة للفلاتر الحالية</td></tr>`;

      $('#pager').innerHTML = rows.length ? `
        <span class="muted num">عرض ${(L.page - 1) * L.pageSize + 1} - ${Math.min(L.page * L.pageSize, rows.length)} من ${rows.length}</span>
        <div class="row">
          <button class="btn small ghost" id="pg-prev" ${L.page <= 1 ? 'disabled' : ''}>السابق</button>
          <span class="num">صفحة ${L.page} / ${pages}</span>
          <button class="btn small ghost" id="pg-next" ${L.page >= pages ? 'disabled' : ''}>التالي</button>
        </div>` : '';
      const pPrev = $('#pg-prev'), pNext = $('#pg-next');
      if (pPrev) pPrev.onclick = () => { L.page--; draw(); };
      if (pNext) pNext.onclick = () => { L.page++; draw(); };

      bindPrintButtons();

      const grp = key => { const m = {}; rows.forEach(p => { const g = p[key] || '-'; m[g] = m[g] || { n: 0, s: 0 }; m[g].n++; m[g].s += +p.PRICE || 0; }); return m; };
      const gt = (title, m) => {
        const entries = Object.entries(m).sort((a, b) => b[1].n - a[1].n);
        const maxN = Math.max(1, ...entries.map(x => x[1].n));
        return `<div class="card" style="flex:1;min-width:270px;margin-bottom:0">
          <h2>${title}</h2>
          ${entries.length ? `<table class="list"><thead><tr><th>البند</th><th>العدد</th><th>المبلغ</th></tr></thead><tbody>
            ${entries.map(([k, v]) => `<tr>
              <td><div class="mini-bar-wrap"><span>${esc(k)}</span><div class="mini-bar"><span style="width:${Math.round((v.n / maxN) * 100)}%"></span></div></div></td>
              <td class="num"><b>${v.n}</b></td>
              <td class="num">${v.s}</td>
            </tr>`).join('')}
          </tbody></table>` : '<p class="muted">لا توجد بيانات</p>'}
        </div>`;
      };
      const byType = {};
      rows.forEach(p => { const g = `${p.TestType} ${p.Contrast}`; byType[g] = byType[g] || { n: 0, s: 0 }; byType[g].n++; byType[g].s += +p.PRICE || 0; });
      $('#groups').innerHTML = `<div class="row" style="align-items:stretch">${gt('حسب نوع الفحص', byType)}${admin ? gt('حسب الفاحص', grp('Testeer')) : ''}${gt('حسب الطبيب', grp('Dname'))}</div>`;
      return rows;
    };

    $('#toggle-flt').onclick = () => {
      L.filtersOpen = !L.filtersOpen;
      $('#adv-flt').classList.toggle('hidden', !L.filtersOpen);
    };
    $$('[data-range]', f).forEach(b => {
      b.onclick = () => {
        const r = b.dataset.range;
        if (r === 'today') { L.from = L.to = today(); }
        else if (r === 'week') { L.from = daysAgo(6); L.to = today(); }
        else if (r === 'month') { L.from = monthStart(); L.to = today(); }
        else { L.from = ''; L.to = ''; }
        L.page = 1;
        routes.all();
      };
    });
    f.onsubmit = e => { e.preventDefault(); readForm(); draw(); };
    f.q.oninput = () => { readForm(); draw(); };
    f.addEventListener('change', () => { readForm(); draw(); });
    $('#clr').onclick = () => {
      Object.assign(L, { from: '', to: '', q: '', PID: '', PName: '', Dname: '', Testeer: '', TestType: '', Contrast: '', State: '', Notess: '', page: 1 });
      routes.all();
    };
    $$('th[data-k]').forEach(th => {
      th.onclick = () => {
        if (L.sort === th.dataset.k) L.dir *= -1;
        else { L.sort = th.dataset.k; L.dir = 1; }
        routes.all();
      };
    });
    $('#xls').onclick = () => exportCSV(filtered(), cols, `patients_${L.from || 'all'}_${L.to || ''}.csv`);
    $('#pdf').onclick = () => printList(filtered(), cols, L);
    draw();
  };

  function exportCSV(rows, cols, name) {
    const q = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const lines = [cols.map(c => q(c[1])).join(',')].concat(rows.map(p => cols.map(([k]) => q(k === 'DT' ? fmtDate(p[k]) : p[k])).join(',')));
    download(name, '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
  }

  /* ================= Global Search ================= */
  routes.search = async function () {
    view().innerHTML = `
      <div class="page-head"><h1>البحث في النظام</h1></div>
      <div class="card">
        <div class="row">
          <input id="q" placeholder="ابحث باسم المريض، رقم الهاتف، التسلسل، او الطبيب..." style="flex:1;font-size:15.5px;padding:11px 14px" autofocus>
          <label style="flex-direction:row;align-items:center;gap:6px;cursor:pointer;font-size:13px">
            <input type="checkbox" id="in-rtxt"> البحث داخل نص التقارير
          </label>
        </div>
        <div id="s-meta" class="muted" style="font-size:12.5px;margin-top:8px"></div>
      </div>
      <div id="res"></div>`;
    const all = (await DB.all('patients')).sort((a, b) => b.PID - a.PID);
    const q = $('#q'), inRtxt = $('#in-rtxt');
    q.value = Store.sget('rw.q', '');

    const run = () => {
      const s = q.value.trim(); Store.sset('rw.q', s);
      if (!s) {
        $('#s-meta').textContent = `اجمالي السجلات المتاحة للبحث: ${all.length}`;
        $('#res').innerHTML = `<div class="card empty-state">${ICO.search}<p>ابدأ بكتابة اسم المريض او رقم الهاتف او التسلسل للبحث الفوري.</p></div>`;
        return;
      }
      const sl = s.toLowerCase();
      const ph = s.replace(/^0/, '');
      const checkTxt = inRtxt.checked;
      const rows = all.filter(p =>
        String(p.PID).includes(s)
        || (p.PName || '').toLowerCase().includes(sl)
        || (p.PHONE || '').includes(ph)
        || (p.Dname || '').toLowerCase().includes(sl)
        || (checkTxt && plainText(p.RTXT).toLowerCase().includes(sl))
      ).slice(0, 300);

      $('#s-meta').textContent = `تم العثور على ${rows.length} نتيجة${rows.length === 300 ? ' (عرض اول 300)' : ''}`;
      $('#res').innerHTML = rows.length ? `<div class="table-wrap"><table class="list"><thead><tr>
        <th>التسلسل</th><th>اسم المريض</th><th>العمر</th><th>الهاتف</th><th>التاريخ</th><th>الفحص</th><th>الطبيب</th><th>الحالة</th><th>الاجراءات</th>
      </tr></thead><tbody>
        ${rows.map(p => `<tr>
          <td class="num"><b>${p.PID}</b></td>
          <td><b>${esc(p.PName)}</b></td>
          <td class="num">${esc(p.PAGE)}</td>
          <td class="ltr num">${esc(p.PHONE)}</td>
          <td class="num">${fmtDate(p.DT)}</td>
          <td><span class="exam-tag ${(p.TestType || '').toLowerCase()}">${esc(p.TestType)}</span> ${esc(p.Contrast)}</td>
          <td>${esc(p.Dname)}</td>
          <td><span class="pill ${esc(p.State)}">${p.State === 'Completed' ? 'مكتمل' : 'انتظار'}</span></td>
          <td class="actions-cell">
            <a class="btn small" href="#write/${p.PID}">فتح التقرير</a>
            <a class="btn small ghost" href="#edit/${p.PID}">تعديل</a>
            ${hasText(p.RTXT) ? `<button class="btn small green" data-print="${p.PID}">طباعة</button>` : ''}
            <button class="btn small ghost" data-receipt="${p.PID}">وصل</button>
          </td>
        </tr>`).join('')}
      </tbody></table></div>` : `<div class="card empty-state">${ICO.search}<p>لا توجد نتائج مطابقة لـ "${esc(s)}"</p></div>`;
      bindPrintButtons();
    };
    q.oninput = run;
    inRtxt.onchange = run;
    run();
    q.focus();
  };

  /* ================= Change Password ================= */
  routes.password = function () {
    view().innerHTML = `
      <div class="login-wrap" style="margin:24px auto">
        <h1>تغير كلمة السر</h1>
        <p class="login-sub">الحساب الحالي: <b>${esc(S.user.UserName)}</b></p>
        <form id="f" class="grid" style="grid-template-columns:1fr">
          <div class="field"><label>كلمة السر الحالية</label>
            <div class="pw-wrap"><input name="o" type="password" required autocomplete="current-password">
            <button type="button" class="pw-toggle">${ICO.eye}</button></div>
          </div>
          <div class="field"><label>كلمة السر الجديدة</label>
            <div class="pw-wrap"><input name="n" type="password" required autocomplete="new-password">
            <button type="button" class="pw-toggle">${ICO.eye}</button></div>
          </div>
          <div class="field"><label>تأكيد كلمة السر الجديدة</label>
            <div class="pw-wrap"><input name="c" type="password" required autocomplete="new-password">
            <button type="button" class="pw-toggle">${ICO.eye}</button></div>
          </div>
          <button class="btn" style="width:100%">حفظ كلمة السر الجديدة</button>
        </form>
      </div>`;
    $('#f').onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      const u = await DB.get('users', S.user.UserName);
      if (u.PassHash !== await hashPw(u.UserName, f.o.value)) return toast('كلمة السر الحالية غير صحيحة', 'err');
      if (f.n.value !== f.c.value) return toast('كلمتا السر غير متطابقتين', 'err');
      u.PassHash = await hashPw(u.UserName, f.n.value); await DB.put('users', u);
      toast('تم تغيير كلمة السر بنجاح'); go('home');
    };
  };

  /* ================= Admin Tools ================= */
  routes.admin = async function (tab) {
    tab = tab || 'users';
    const tabs = [
      ['users', 'المستخدمين'],
      ['audit', 'سجل عمليات الدخول'],
      ['settings', 'الاعدادات والقوائم'],
      ['firebase', 'Firebase'],
      ['backup', 'النسخ الاحتياطي'],
    ];
    view().innerHTML = `
      <div class="page-head"><h1>ادوات النظام</h1></div>
      <div class="tabs">${tabs.map(([k, t]) => `<a href="#admin/${k}" class="${k === tab ? 'active' : ''}">${t}</a>`).join('')}</div>
      <div id="tab"></div>`;
    await (adminTabs[tab] || adminTabs.users)($('#tab'));
  };

  const adminTabs = {
    async users(el) {
      const users = await DB.all('users');
      el.innerHTML = `
        <form id="add" class="card">
          <h2>اضافة مستخدم جديد</h2>
          <div class="grid">
            <div class="field"><label>اسم المستخدم</label><input name="u" required maxlength="20"></div>
            <div class="field"><label>كلمة السر</label>
              <div class="pw-wrap"><input name="p" type="password" required autocomplete="new-password">
              <button type="button" class="pw-toggle">${ICO.eye}</button></div>
            </div>
            <div class="field"><label>الصلاحية</label><select name="r"><option value="Member">Member - مستخدم</option><option value="Admin">Admin - مدير</option></select></div>
          </div>
          <div class="actions"><button class="btn">اضافة مستخدم</button></div>
        </form>
        <div class="table-wrap"><table class="list"><thead><tr><th>اسم المستخدم</th><th>الصلاحية</th><th>الاجراءات</th></tr></thead><tbody>
        ${users.map(u => `<tr>
          <td><b>${esc(u.UserName)}</b></td>
          <td><span class="badge ${u.Role === 'Admin' ? 'fb' : 'local'}">${u.Role === 'Admin' ? 'مدير (Admin)' : 'مستخدم (Member)'}</span></td>
          <td class="actions-cell">
            <button class="btn small ghost" data-reset="${esc(u.UserName)}">تعيين كلمة سر</button>
            <button class="btn small ghost" data-role="${esc(u.UserName)}">${u.Role === 'Admin' ? 'جعله مستخدم' : 'جعله مدير'}</button>
            ${u.UserName !== S.user.UserName ? `<button class="btn small red" data-del="${esc(u.UserName)}">حذف</button>` : ''}
          </td>
        </tr>`).join('')}
        </tbody></table></div>`;
      $('#add', el).onsubmit = async e => {
        e.preventDefault(); const f = e.target; const u = f.u.value.trim();
        if (await DB.get('users', u)) return toast('المستخدم موجود مسبقا', 'err');
        await DB.put('users', { UserName: u, PassHash: await hashPw(u, f.p.value), Role: f.r.value });
        toast('تمت اضافة المستخدم'); routes.admin('users');
      };
      $$('[data-reset]', el).forEach(b => {
        b.onclick = async () => {
          const p = await showModal({
            title: `تعيين كلمة سر لـ ${b.dataset.reset}`,
            input: { label: 'كلمة السر الجديدة', type: 'password' },
            confirmText: 'حفظ',
          });
          if (!p) return;
          const u = await DB.get('users', b.dataset.reset);
          u.PassHash = await hashPw(u.UserName, p);
          await DB.put('users', u);
          toast('تم تحديث كلمة السر');
        };
      });
      $$('[data-role]', el).forEach(b => {
        b.onclick = async () => {
          const u = await DB.get('users', b.dataset.role);
          if (u.UserName === S.user.UserName && u.Role === 'Admin') return toast('لا يمكنك ازالة صلاحية المدير عن نفسك', 'err');
          u.Role = u.Role === 'Admin' ? 'Member' : 'Admin';
          await DB.put('users', u);
          toast('تم تحديث الصلاحية');
          routes.admin('users');
        };
      });
      $$('[data-del]', el).forEach(b => {
        b.onclick = async () => {
          const ok = await showModal({
            title: 'حذف مستخدم',
            message: `هل تريد حذف المستخدم "${b.dataset.del}"؟`,
            confirmText: 'حذف',
            danger: true,
          });
          if (!ok) return;
          await DB.del('users', b.dataset.del);
          toast('تم حذف المستخدم');
          routes.admin('users');
        };
      });
    },

    async audit(el) {
      const rows = (await DB.all('audit')).sort((a, b) => String(b.Timestamp).localeCompare(String(a.Timestamp)));
      el.innerHTML = `<div class="card row"><input id="au" placeholder="تصفية حسب المستخدم..."><input id="ad" type="date"><span class="spacer"></span><span class="badge num" id="ac"></span></div>
        <div class="table-wrap"><table class="list"><thead><tr><th>المستخدم</th><th>الوقت</th><th>الحالة</th></tr></thead><tbody id="ab"></tbody></table></div>`;
      const draw = () => {
        const u = $('#au').value.trim(), d = $('#ad').value;
        const r = rows.filter(x => (!u || (x.UserName || '').includes(u)) && (!d || String(x.Timestamp).startsWith(d)));
        $('#ac').textContent = `العدد: ${r.length}`;
        $('#ab').innerHTML = r.slice(0, 1000).map(x => `<tr>
          <td><b>${esc(x.UserName)}</b></td>
          <td class="num">${fmtTs(x.Timestamp)}</td>
          <td><span class="pill ${x.Status === 'Successful Login' ? 'Completed' : 'Pending'}" style="${x.Status === 'Successful Login' ? '' : 'background:var(--red-soft);color:var(--red)'}">
            ${x.Status === 'Successful Login' ? 'دخول ناجح' : 'محاولة فاشلة'}</span></td>
        </tr>`).join('') || '<tr><td colspan="3" class="empty-state">لا توجد سجلات</td></tr>';
      };
      $('#au').oninput = $('#ad').onchange = draw; draw();
    },

    async settings(el) {
      const st = S.settings;
      const lines = a => esc((a || []).join('\n'));
      el.innerHTML = `<form id="sf" class="card">
        <h2>القوائم والتسعير والتوقيع</h2>
        <div class="grid">
          <div class="field"><label>الفاحصين (سطر لكل اسم)</label><textarea name="testers" rows="6">${lines(st.testers)}</textarea></div>
          <div class="field"><label>انواع الفحص</label><textarea name="testTypes" rows="6" class="ltr">${lines(st.testTypes)}</textarea></div>
          <div class="field"><label>الصبغة</label><textarea name="contrasts" rows="6" class="ltr">${lines(st.contrasts)}</textarea></div>
          <div class="field"><label>الملاحظات الجاهزة</label><textarea name="notes" rows="6">${lines(st.notes)}</textarea></div>
          <div class="field"><label>الاسعار التلقائية (الفحص|الصبغة=السعر)</label><textarea name="prices" rows="6" class="ltr">${esc(Object.entries(st.prices || {}).map(([k, v]) => `${k}=${v}`).join('\n'))}</textarea></div>
          <div class="field">
            <label>العملة</label><input name="currency" value="${esc(st.currency)}">
            <label style="margin-top:10px">التوقيع في اسفل التقرير</label><textarea name="signature" rows="3" class="ltr">${esc(st.signature)}</textarea>
            <label style="margin-top:10px">عبارة الوصل</label><input name="receiptThanks" value="${esc(st.receiptThanks)}">
          </div>
        </div>
        <div class="actions"><button class="btn">حفظ الاعدادات</button></div>
      </form>
      <div class="card">
        <h2>قوالب التقارير (${(st.templates || []).length})</h2>
        ${(st.templates || []).map((t, i) => `<div class="row" style="border-bottom:1px solid var(--border);padding:8px 0">
          <span class="ltr" style="flex:1;font-weight:600">${esc(t.name)}</span>
          <button class="btn small red" data-tdel="${i}">حذف</button>
        </div>`).join('') || '<p class="muted">لا توجد قوالب محفوظة</p>'}
        <p class="muted" style="margin:10px 0 0;font-size:13px">لاضافة قالب جديد: اكتب التقرير في شاشة كتابة التقرير ثم اضغط "حفظ النص كقالب".</p>
      </div>`;
      $('#sf').onsubmit = async e => {
        e.preventDefault(); const f = e.target;
        const arr = n => f[n].value.split('\n').map(s => s.trim()).filter(Boolean);
        const prices = {};
        f.prices.value.split('\n').forEach(l => { const [k, v] = l.split('='); if (k && v != null && v.trim() !== '') prices[k.trim()] = Number(v); });
        for (const k of ['testers', 'testTypes', 'contrasts', 'notes']) await saveSetting(k, arr(k));
        await saveSetting('prices', prices);
        for (const k of ['currency', 'signature', 'receiptThanks']) await saveSetting(k, f[k].value);
        toast('تم حفظ الاعدادات بنجاح');
      };
      $$('[data-tdel]', el).forEach(b => {
        b.onclick = async () => {
          const list = [...st.templates]; list.splice(+b.dataset.tdel, 1);
          await saveSetting('templates', list);
          toast('تم حذف القالب');
          routes.admin('settings');
        };
      });
    },

    async firebase(el) {
      const cfg = DB.getBackendConfig();
      const on = DB.adapter.name === 'firebase';
      el.innerHTML = `<div class="card">
        <div class="row" style="margin-bottom:12px">
          <span>الوضع الحالي:</span>
          <span class="badge ${on ? 'fb' : 'local'}">${on ? 'Firebase (سحابي + نسخة محلية)' : 'محلي فقط (على هذا الجهاز)'}</span>
        </div>
        ${DB.firebaseError ? `<p style="color:var(--red)">خطأ الاتصال: ${esc(DB.firebaseError)}</p>` : ''}
        <p class="muted">لتفعيل المزامنة بين عدة اجهزة: انشئ مشروع Firebase، فعل Firestore و Anonymous sign-in، ثم الصق اعدادات تطبيق الويب (firebaseConfig) هنا.</p>
        <div class="field"><label>firebaseConfig (JSON)</label>
          <textarea id="fbc" class="code" placeholder='{"apiKey":"...","authDomain":"...","projectId":"...","appId":"..."}'>${cfg.config ? esc(JSON.stringify(cfg.config, null, 2)) : ''}</textarea></div>
        <div class="field" style="max-width:300px;margin-top:10px"><label>بادئة اسماء المجموعات (اختياري)</label><input id="fbp" class="ltr" value="${esc(cfg.prefix || '')}" placeholder="clinic1_"></div>
        <div class="actions">
          <button class="btn" id="fb-on">حفظ وتفعيل Firebase</button>
          ${on ? '<button class="btn ghost" id="fb-up">رفع البيانات المحلية الى Firebase</button><button class="btn ghost" id="fb-down">تنزيل بيانات Firebase الى الجهاز</button>' : ''}
          ${cfg.backend === 'firebase' ? '<button class="btn red" id="fb-off">الرجوع للوضع المحلي</button>' : ''}
        </div>
      </div>`;
      $('#fb-on').onclick = () => {
        const conf = parseConfig($('#fbc').value);
        if (!conf) return toast('صيغة الاعدادات غير صحيحة', 'err');
        if (!conf.projectId || !conf.apiKey) return toast('يجب ان تحتوي الاعدادات على apiKey و projectId', 'err');
        DB.setBackendConfig({ backend: 'firebase', config: conf, prefix: $('#fbp').value.trim() });
        toast('سيتم اعادة التحميل...'); setTimeout(() => location.reload(), 600);
      };
      const off = $('#fb-off'); if (off) off.onclick = () => { DB.setBackendConfig({ ...cfg, backend: 'local' }); location.reload(); };
      const up = $('#fb-up'); if (up) up.onclick = async () => {
        const ok = await showModal({ title: 'رفع البيانات الى Firebase', message: 'رفع كل البيانات المحلية الى Firebase؟ السجلات بنفس الرقم ستستبدل.', confirmText: 'رفع الان' });
        if (!ok) return;
        up.disabled = true; const c = await DB.copy(DB.LocalAdapter, DB.FirebaseAdapter);
        toast(`تم الرفع: ${c.patients} مريض، ${c.users} مستخدم`); up.disabled = false;
      };
      const down = $('#fb-down'); if (down) down.onclick = async () => {
        down.disabled = true; const c = await DB.copy(DB.FirebaseAdapter, DB.LocalAdapter);
        toast(`تم التنزيل: ${c.patients} مريض`); down.disabled = false;
      };
    },

    async backup(el) {
      el.innerHTML = `
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
          <div class="card">
            <h2>تصدير نسخة احتياطية</h2>
            <p class="muted">احفظ نسخة احتياطية بشكل دوري (البيانات المحلية محفوظة داخل المتصفح على هذا الجهاز فقط).</p>
            <div class="actions"><button class="btn" id="exp">تنزيل نسخة احتياطية كاملة (JSON)</button></div>
          </div>
          <div class="card">
            <h2>استيراد نسخة احتياطية</h2>
            <p class="muted">يقبل ملف النسخة الاحتياطية او الملف المحول من قاعدة Access بصيغة JSON.</p>
            <div class="actions">
              <label class="btn ghost">دمج مع البيانات الحالية<input type="file" id="imp-merge" accept=".json" hidden></label>
              <label class="btn red">استبدال كل البيانات<input type="file" id="imp-rep" accept=".json" hidden></label>
            </div>
          </div>
        </div>`;
      $('#exp').onclick = async () => {
        const data = { app: 'report-writer', version: 1, exported: new Date().toISOString() };
        for (const s of Object.keys(DB.STORES)) data[s] = await DB.all(s);
        download(`report-writer-backup_${today()}.json`, JSON.stringify(data), 'application/json');
        toast('تم تنزيل النسخة الاحتياطية');
      };
      $('#imp-merge').onchange = e => importBackup(e.target.files[0], false);
      $('#imp-rep').onchange = async e => {
        const file = e.target.files[0]; if (!file) return;
        const ok = await showModal({
          title: 'استبدال كل البيانات',
          message: 'سيتم حذف كل البيانات الحالية واستبدالها بمحتوى الملف المختار. هل تريد المتابعة؟',
          confirmText: 'نعم، استبدال الكل',
          danger: true,
        });
        if (ok) importBackup(file, true);
        e.target.value = '';
      };
    },
  };

  function parseConfig(text) {
    const body = (text.match(/\{[\s\S]*\}/) || [''])[0];
    try { return JSON.parse(body); } catch (e) { /* try JS object literal */ }
    try { return JSON.parse(body.replace(/'/g, '"').replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":').replace(/,\s*}/g, '}')); }
    catch (e) { return null; }
  }

  async function importBackup(file, replace) {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.patients)) throw new Error('ملف غير صالح');
      for (const s of Object.keys(DB.STORES)) {
        if (!Array.isArray(data[s])) continue;
        if (replace) await DB.clear(s);
        const rows = s === 'patients' ? data[s].map(p => ({ ...p, PID: Number(p.PID), RTXT: sanitize(p.RTXT || '') })) : data[s];
        await DB.bulkPut(s, rows);
      }
      await loadSettings();
      await refreshNavBadge();
      toast(`تم الاستيراد: ${data.patients.length} مريض، ${(data.users || []).length} مستخدم`);
    } catch (e) { toast('فشل الاستيراد: ' + e.message, 'err'); }
  }

  /* ================= Printing (Preserved Official Layouts) ================= */
  async function printDoc(html, pageCss) {
    const area = $('#print-area');
    area.innerHTML = html;
    $('#page-style').textContent = pageCss;
    await Promise.all($$('img', area).map(img => img.complete ? Promise.resolve() : new Promise(r => { img.onload = img.onerror = r; })));
    window.print();
  }

  function infoTable(p) {
    return `<table class="info">
      <tr><td class="k">اسم المريض</td><td>${esc(p.PName)}</td><td class="k">العمر</td><td>${esc(p.PAGE)}</td><td class="k">التاريخ</td><td>${fmtDate(p.DT)}</td></tr>
      <tr><td class="k">اسم الطبيب</td><td>${esc(p.Dname)}</td><td class="k">نوع الفحص</td><td>${esc(p.TestType)} - ${esc(p.Contrast)}</td><td class="k">التسلسل</td><td>${esc(p.PID)}</td></tr>
    </table>`;
  }

  function reportHTML(p) {
    return `<div class="doc report">
      <img class="hdr" src="${IMG.header}" alt="">
      ${infoTable(p)}
      <div class="body-pad"><div class="rtxt">${sanitize(p.RTXT)}</div>
      <div class="sign">${esc(S.settings.signature).replace(/\n/g, '<br>')}</div></div>
      <img class="ftr" src="${IMG.footer}" alt="">
    </div>`;
  }
  const printReport = p => printDoc(reportHTML(p), '@page { size: A4; margin: 8mm 8mm 8mm 8mm; }');

  function printReceipt(p) {
    const st = S.settings;
    const html = `<div class="doc receipt-doc">
      <img class="hdr" src="${IMG.header}" alt="">
      <div class="receipt-title">وصل تسجيل المريض</div>
      <table class="info receipt">
        <tr><td class="k">التسلسل</td><td><b>${esc(p.PID)}</b></td><td class="k">التاريخ</td><td>${fmtDate(p.DT)} ${nowTime().slice(0, 5)}</td></tr>
        <tr><td class="k">اسم المريض</td><td>${esc(p.PName)}</td><td class="k">العمر</td><td>${esc(p.PAGE)}</td></tr>
        <tr><td class="k">اسم الطبيب</td><td>${esc(p.Dname)}</td><td class="k">رقم الهاتف</td><td dir="ltr" style="text-align:right">${esc(p.PHONE)}</td></tr>
        <tr><td class="k">نوع الفحص</td><td>${esc(p.TestType)}</td><td class="k">الصبغة</td><td>${esc(contrastLabel(p.Contrast))}</td></tr>
        <tr><td class="k">المبلغ</td><td><b>${esc(p.PRICE)} ${esc(st.currency)}</b></td><td class="k">المستخدم</td><td>${esc(p.NUSER)}</td></tr>
        ${p.Notess ? `<tr><td class="k">الملاحظات</td><td colspan="3">${esc(p.Notess)}</td></tr>` : ''}
      </table>
      <div class="thanks">${esc(st.receiptThanks)}</div>
      <img class="ftr" src="${IMG.footer}" alt="">
    </div>`;
    return printDoc(html, '@page { size: A5 portrait; margin: 6mm; }');
  }

  function printList(rows, cols, L) {
    const total = rows.reduce((s, p) => s + (+p.PRICE || 0), 0);
    const html = `<div class="doc listing">
      <img class="hdr" src="${IMG.header}" alt="" style="max-height:28mm;object-fit:contain">
      <h3 style="text-align:center;margin:6px 0">قائمة المرضى ${L.from ? 'من ' + fmtDate(L.from) : ''} ${L.to ? 'الى ' + fmtDate(L.to) : ''}</h3>
      <table><thead><tr>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>
      ${rows.map(p => `<tr>${cols.map(([k]) => `<td>${esc(k === 'DT' ? fmtDate(p[k]) : k === 'State' ? (p.State === 'Completed' ? 'مكتمل' : 'انتظار') : p[k])}</td>`).join('')}</tr>`).join('')}
      </tbody></table>
      <p><b>العدد: ${rows.length} &nbsp;&nbsp; المبلغ الكلي: ${total} ${esc(S.settings.currency)}</b> &nbsp; — طبع بواسطة ${esc(S.user.UserName)} ${fmtDate(today())} ${nowTime()}</p>
    </div>`;
    return printDoc(html, '@page { size: A4 landscape; margin: 8mm; }');
  }

  /* ================= Boot ================= */
  async function boot() {
    try { await DB.init(); } catch (e) { view().innerHTML = `<div class="card">تعذر فتح قاعدة البيانات: ${esc(e.message)}</div>`; return; }
    await loadSettings();
    try {
      const u = JSON.parse(Store.sget('rw.user', 'null'));
      if (u) { const rec = await DB.get('users', u.UserName); if (rec) S.user = { UserName: rec.UserName, Role: rec.Role }; }
    } catch (e) { /* ignore */ }
    render();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(console.warn);
  }
  boot();
})();
