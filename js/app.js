/* Report Writer PWA — rebuild of ReportWriting.accdb
 * Access form        -> view (#hash)
 *   SysLogin/SysLoginCheck -> #login        SysHOME      -> #home
 *   DATAIN                 -> #new          EDITE        -> #edit/PID
 *   WriteReport            -> #write/PID    TodayReview  -> #today
 *   All / AllMember        -> #all          SysSEARCH    -> #search
 *   Admin/SysUserAdd       -> #admin        SysUserChange-> #password
 * Access report      -> print layout
 *   ONCEA4 (A4 report) · REGISTER / RegEdite (patient receipt) · ALL / AllMember (list)
 */
(function () {
  'use strict';

  /* ================= helpers ================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
  const fmtDate = s => { if (!s) return ''; const [y, m, d] = s.slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
  const fmtTs = s => s ? `${fmtDate(s)} ${s.slice(11, 19)}` : '';
  const monthStart = () => today().slice(0, 8) + '01';
  const view = () => $('#view');
  // image paths in one place (the single-file build swaps these for embedded data)
  const IMG = { header: 'assets/header.jpg', footer: 'assets/footer.jpg', logo: 'assets/icons/icon-192.png' };

  function toast(msg, err) {
    const t = $('#toast'); t.textContent = msg; t.className = 'show' + (err ? ' err' : '');
    clearTimeout(toast._t); toast._t = setTimeout(() => { t.className = ''; }, 2600);
  }

  /* SHA-256 (WebCrypto when available, pure-JS fallback for insecure contexts) */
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
      } catch (e) { /* fall through */ }
    }
    return sha256Fallback(str);
  }
  const hashPw = (u, p) => sha256(`rw::${u}::${p}`);

  /* Report HTML comes from the rich editor; strip anything executable before storing/printing. */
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
  const hasText = html => !!String(html || '').replace(/<[^>]+>|&nbsp;|\*|\s/g, '');

  function download(name, content, type) {
    const blob = content instanceof Blob ? content : new Blob([content], { type });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ================= state / settings ================= */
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
  const S = { user: null, settings: { ...DEFAULTS } };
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

  /* PID = YYMM + 3-digit sequence (same as the Access database, e.g. 2503184) */
  async function nextPID(dateStr) {
    const d = dateStr || today();
    const prefix = Number(d.slice(2, 4) + d.slice(5, 7));
    const all = await DB.all('patients');
    let max = 0;
    all.forEach(p => { if (Math.floor(p.PID / 1000) === prefix) max = Math.max(max, p.PID % 1000); });
    return prefix * 1000 + max + 1;
  }

  /* ================= router ================= */
  const routes = {};
  const NAV = [
    ['home', 'الواجهة الرئيسية'], ['new', 'مريض جديد'], ['today', 'مرضى اليوم'], ['all', 'كل المرضى'],
    ['search', 'البحث في النظام'], ['admin', 'ادوات النظام', true], ['password', 'تغير كلمة السر'],
  ];

  async function render() {
    const [name, arg] = (location.hash.slice(1) || 'home').split('/');
    const bar = $('#topbar');
    if (!S.user) {
      bar.classList.add('hidden');
      const users = await DB.all('users');
      return users.length ? routes.login() : routes.setup();
    }
    bar.classList.remove('hidden');
    $('#who').textContent = `${S.user.UserName} (${S.user.Role === 'Admin' ? 'مدير' : 'مستخدم'})`;
    const b = $('#backend-badge');
    b.textContent = DB.adapter.name === 'firebase' ? 'Firebase' : 'محلي';
    b.className = 'badge' + (DB.adapter.name === 'firebase' ? ' fb' : '');
    $('#nav').innerHTML = NAV.filter(n => !n[2] || isAdmin())
      .map(([h, t]) => `<a href="#${h}" class="${h === name ? 'active' : ''}">${t}</a>`).join('');
    const fn = routes[name] || routes.home;
    if (name === 'admin' && !isAdmin()) return routes.home();
    window.scrollTo(0, 0);
    try { await fn(arg); } catch (e) { console.error(e); view().innerHTML = `<div class="card">خطأ: ${esc(e.message)}</div>`; }
  }
  window.addEventListener('hashchange', render);
  const go = h => { if (location.hash === '#' + h) render(); else location.hash = h; };

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-action="logout"]');
    if (a) { sessionStorage.removeItem('rw.user'); S.user = null; location.hash = ''; render(); }
  });

  /* ================= first run (no users) ================= */
  routes.setup = function () {
    view().innerHTML = `
      <div class="login-wrap card">
        <img class="logo" src="${IMG.logo}" alt="">
        <h1>اعداد النظام لاول مرة</h1>
        <p class="muted">لا يوجد مستخدمون بعد. انشئ حساب المدير، او استورد نسخة احتياطية (مثلا البيانات المحولة من ملف Access).</p>
        <form id="f" class="grid" style="grid-template-columns:1fr">
          <div class="field"><label>اسم المستخدم</label><input name="u" required autocomplete="username"></div>
          <div class="field"><label>كلمة السر</label><input name="p" type="password" required autocomplete="new-password"></div>
          <button class="btn">انشاء حساب المدير</button>
        </form>
        <hr style="margin:18px 0;border:0;border-top:1px solid var(--line)">
        <label class="btn ghost" style="width:100%;justify-content:center">استيراد نسخة احتياطية (JSON)
          <input type="file" id="imp" accept=".json,application/json" hidden></label>
        ${DB.firebaseError ? `<p style="color:var(--red)">تعذر الاتصال بـ Firebase: ${esc(DB.firebaseError)}</p>` : ''}
      </div>`;
    $('#f').onsubmit = async e => {
      e.preventDefault();
      const u = e.target.u.value.trim(), p = e.target.p.value;
      await DB.put('users', { UserName: u, PassHash: await hashPw(u, p), Role: 'Admin' });
      toast('تم انشاء حساب المدير'); render();
    };
    $('#imp').onchange = e => importBackup(e.target.files[0], false).then(render);
  };

  /* ================= SysLogin ================= */
  routes.login = async function () {
    const users = await DB.all('users');
    view().innerHTML = `
      <div class="login-wrap card">
        <img class="logo" src="${IMG.logo}" alt="">
        <h1>تسجيل الدخول للنظام</h1>
        <form id="f" class="grid" style="grid-template-columns:1fr">
          <div class="field"><label>اسم المستخدم</label>
            <select name="u" autocomplete="username">${users.map(u => `<option>${esc(u.UserName)}</option>`).join('')}</select></div>
          <div class="field"><label>كلمة السر</label><input name="p" type="password" autocomplete="current-password" autofocus></div>
          <button class="btn">الدخول</button>
        </form>
        ${DB.firebaseError ? `<p style="color:var(--red)">تعذر الاتصال بـ Firebase، يعمل النظام على البيانات المحلية: ${esc(DB.firebaseError)}</p>` : ''}
      </div>`;
    const last = localStorage.getItem('rw.lastUser');
    if (last) $('#f').u.value = last;
    $('#f').p.focus();
    $('#f').onsubmit = async e => {
      e.preventDefault();
      const u = e.target.u.value, p = e.target.p.value;
      const rec = await DB.get('users', u);
      if (rec && rec.PassHash === await hashPw(u, p)) {
        S.user = { UserName: rec.UserName, Role: rec.Role };
        sessionStorage.setItem('rw.user', JSON.stringify(S.user));
        localStorage.setItem('rw.lastUser', u);
        await audit(u, 'Successful Login');
        location.hash = 'home'; render();
      } else {
        await audit(u, 'Failed Login');
        toast('اسم المستخدم او كلمة السر غير صحيحة', true);
        e.target.p.value = ''; e.target.p.focus();
      }
    };
  };

  /* ================= SysHOME ================= */
  routes.home = async function () {
    const pts = await DB.all('patients');
    const t = today();
    const todays = pts.filter(p => p.DT === t);
    const pend = todays.filter(p => p.State !== 'Completed').length;
    const tiles = [
      ['new', '➕', 'مريض جديد'], ['today', '📝', 'مرضى اليوم / كتابة التقارير'], ['all', '📋', 'كل المرضى'],
      ['search', '🔍', 'البحث في النظام'], ['password', '🔑', 'تغير كلمة السر'],
    ];
    if (isAdmin()) tiles.push(['admin', '⚙️', 'ادوات النظام']);
    view().innerHTML = `
      <img class="banner" src="${IMG.header}" alt="مستشفى الشفاء الاهلي">
      <div class="stats">
        <div class="stat">مرضى اليوم<b>${todays.length}</b></div>
        <div class="stat">بانتظار التقرير اليوم<b>${pend}</b></div>
        ${isAdmin() ? `<div class="stat">مبلغ اليوم<b>${todays.reduce((s, p) => s + (+p.PRICE || 0), 0)}</b></div>` : ''}
        <div class="stat">مجموع المرضى<b>${pts.length}</b></div>
      </div>
      <div class="tiles">
        ${tiles.map(([h, i, t]) => `<a class="tile" href="#${h}"><span class="ico">${i}</span>${t}</a>`).join('')}
        <a class="tile" data-action="logout"><span class="ico">🚪</span>الخروج من النظام</a>
      </div>`;
  };

  /* ================= DATAIN / EDITE ================= */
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
    view().innerHTML = `
      <h1>${isNew ? 'اضافة معلومات المريض' : 'تعديل بيانات المريض'}</h1>
      <form id="f" class="card" autocomplete="off">
        <div class="grid">
          <div class="field"><label>تسلسل المريض</label><input name="PID" value="${esc(p.PID)}" readonly class="ltr"></div>
          <div class="field"><label>تاريخ الفحص</label><input name="DT" type="date" value="${esc(p.DT)}" required></div>
          <div class="field"><label>اسم المريض</label><input name="PName" value="${esc(p.PName)}" required></div>
          <div class="field"><label>العمر</label><input name="PAGE" value="${esc(p.PAGE)}" inputmode="numeric"></div>
          <div class="field"><label>الجنس</label><select name="PSEX">${opts(['ذكر', 'انثى'], p.PSEX, true)}</select></div>
          <div class="field"><label>رقم الهاتف</label><input name="PHONE" value="${esc(p.PHONE)}" class="ltr" inputmode="tel"></div>
          <div class="field"><label>اسم الطبيب</label><input name="Dname" value="${esc(p.Dname)}" list="dl-doc"></div>
          <div class="field"><label>نوع الفحص</label><select name="TestType">${opts(withCur(st.testTypes, p.TestType), p.TestType)}</select></div>
          <div class="field"><label>الصبغة</label><select name="Contrast">${withCur(st.contrasts, p.Contrast).map(c => `<option value="${esc(c)}" ${c === p.Contrast ? 'selected' : ''}>${esc(contrastLabel(c))}</option>`).join('')}</select></div>
          <div class="field"><label>السعر (${esc(st.currency)})</label><input name="PRICE" type="number" value="${esc(p.PRICE)}" min="0"></div>
          <div class="field"><label>الفاحص</label><select name="Testeer">${opts(withCur(st.testers, p.Testeer), p.Testeer, true)}</select></div>
          <div class="field"><label>الملاحظات</label><input name="Notess" value="${esc(p.Notess)}" list="dl-notes"></div>
          <div class="field"><label>المستخدم</label><input value="${esc(p.NUSER)}" readonly></div>
          ${isNew ? '' : `<div class="field"><label>الحالة</label><input value="${p.State === 'Completed' ? 'مكتمل' : 'بانتظار التقرير'}" readonly></div>`}
        </div>
        <datalist id="dl-doc">${doctors.map(d => `<option value="${esc(d)}">`).join('')}</datalist>
        <datalist id="dl-notes">${notes.map(d => `<option value="${esc(d)}">`).join('')}</datalist>
        <div class="actions">
          <button class="btn" data-do="save">حفظ</button>
          <button class="btn green" data-do="print">${isNew ? 'حفظ و طباعة الوصل' : 'حفظ - طباعة الوصل'}</button>
          <button class="btn ghost" data-do="report">كتابة التقرير</button>
          ${isNew ? '<button class="btn ghost" type="reset" data-do="reset">مسح</button>' : ''}
          ${!isNew && isAdmin() ? '<button class="btn red" data-do="delete">حذف المريض</button>' : ''}
          <span class="spacer"></span>
          <a class="btn ghost" href="javascript:history.back()">رجوع</a>
        </div>
      </form>`;

    const f = $('#f');
    let priceTouched = !isNew;
    f.PRICE.oninput = () => { priceTouched = true; };
    const autoPrice = () => {
      if (priceTouched) return;
      const v = st.prices[`${f.TestType.value}|${f.Contrast.value}`];
      if (v != null) f.PRICE.value = v;
    };
    f.TestType.onchange = f.Contrast.onchange = autoPrice;
    if (isNew) autoPrice();
    if (isNew) f.DT.onchange = async () => { f.PID.value = await nextPID(f.DT.value); };

    let action = 'save';
    $$('button[data-do]', f).forEach(b => b.addEventListener('click', () => { action = b.dataset.do; }));
    f.onreset = () => setTimeout(async () => { f.DT.value = today(); f.PID.value = await nextPID(); priceTouched = false; autoPrice(); });
    f.onsubmit = async e => {
      e.preventDefault();
      if (action === 'delete') {
        if (!confirm(`حذف المريض ${p.PName} (${p.PID}) نهائيا؟`)) return;
        await DB.del('patients', p.PID); toast('تم الحذف'); return go('all');
      }
      const rec = { ...p };
      ['DT', 'PName', 'PAGE', 'PSEX', 'PHONE', 'Dname', 'TestType', 'Contrast', 'Testeer', 'Notess'].forEach(k => { rec[k] = f[k].value.trim(); });
      rec.PRICE = Number(f.PRICE.value) || 0;
      if (isNew) {
        // recompute right before saving so two devices (Firebase) don't take the same number
        rec.PID = await nextPID(rec.DT);
        while (await DB.get('patients', rec.PID)) rec.PID++;
      }
      await DB.put('patients', rec);
      toast(`تم الحفظ - تسلسل المريض ${rec.PID}`);
      if (action === 'print') await printReceipt(rec);
      if (action === 'report') return go('write/' + rec.PID);
      if (isNew) { f.reset(); } else if (action === 'save') { history.back(); }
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

  /* ================= WriteReport ================= */
  routes.write = async function (pid) {
    const p = await DB.get('patients', Number(pid));
    if (!p) { view().innerHTML = '<div class="card">المريض غير موجود</div>'; return; }
    const tpls = S.settings.templates || [];
    view().innerHTML = `
      <h1>كتابة التقرير</h1>
      <div class="card pinfo">
        <div><span>تسلسل المريض:</span> <b>${esc(p.PID)}</b></div>
        <div><span>اسم المريض:</span> <b>${esc(p.PName)}</b></div>
        <div><span>العمر:</span> ${esc(p.PAGE)}</div>
        <div><span>الطبيب:</span> ${esc(p.Dname)}</div>
        <div><span>تاريخ الفحص:</span> ${fmtDate(p.DT)}</div>
        <div><span>نوع الفحص:</span> ${esc(p.TestType)} - ${esc(contrastLabel(p.Contrast))}</div>
        <div><span>الملاحظات:</span> ${esc(p.Notess)}</div>
        <div><span>الحالة:</span> <span class="pill ${esc(p.State)}">${p.State === 'Completed' ? 'مكتمل' : 'بانتظار التقرير'}</span>
          ${p.PRINTDATE ? `<span class="muted"> · طبع ${fmtDate(p.PRINTDATE)} ${esc(p.PRINTTIME)}</span>` : ''}</div>
      </div>
      <div class="row" style="margin-bottom:8px">
        <select id="tpl"><option value="">— ادراج قالب —</option>${tpls.map((t, i) => `<option value="${i}">${esc(t.name)}</option>`).join('')}</select>
        <button class="btn small ghost" id="tpl-save">حفظ النص كقالب</button>
        <span class="spacer"></span>
        <input id="copy-pid" placeholder="نسخ من تقرير مريض (التسلسل)" class="ltr" style="width:210px">
        <button class="btn small ghost" id="copy-btn">نسخ</button>
      </div>
      <div class="toolbar" id="tb">
        <button data-c="bold" title="عريض"><b>B</b></button>
        <button data-c="italic" title="مائل"><i>I</i></button>
        <button data-c="underline" title="تسطير"><u>U</u></button>
        <input type="color" id="color" value="#0072bc" title="لون النص">
        <button data-c="foreColor" data-v="#0072BC" title="ازرق" style="color:#0072BC">A</button>
        <button data-c="foreColor" data-v="#000000" title="اسود">A</button>
        <button data-c="foreColor" data-v="#C00000" title="احمر" style="color:#C00000">A</button>
        <select id="fsize" title="حجم الخط"><option value="">الحجم</option><option value="2">صغير</option><option value="3">عادي</option><option value="4">متوسط</option><option value="5">كبير</option><option value="6">كبير جدا</option></select>
        <button data-c="insertUnorderedList" title="نقاط">• —</button>
        <button data-c="insertOrderedList" title="ترقيم">1.</button>
        <button data-c="justifyLeft" title="يسار">⇤</button>
        <button data-c="justifyCenter" title="وسط">≡</button>
        <button data-c="justifyRight" title="يمين">⇥</button>
        <button data-c="removeFormat" title="ازالة التنسيق">⌫</button>
        <button data-c="undo" title="تراجع">↶</button>
        <button data-c="redo" title="اعادة">↷</button>
      </div>
      <div id="ed" class="editor" contenteditable="true" spellcheck="true" lang="en"></div>
      <div class="actions">
        <button class="btn" id="save">حفظ</button>
        <button class="btn green" id="saveprint">حفظ و طباعة</button>
        <button class="btn ghost" id="preview">معاينة</button>
        <a class="btn ghost" href="#edit/${p.PID}">تعديل المريض</a>
        <button class="btn ghost" id="receipt">طباعة الوصل</button>
        <span class="spacer"></span>
        <a class="btn ghost" href="javascript:history.back()">رجوع</a>
      </div>
      <div id="pv" style="margin-top:16px"></div>`;
    const ed = $('#ed');
    ed.innerHTML = sanitize(p.RTXT || '');
    document.execCommand('styleWithCSS', false, false);
    let dirty = false;
    ed.addEventListener('input', () => { dirty = true; });
    $('#tb').addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    $('#tb').addEventListener('click', e => {
      const b = e.target.closest('button[data-c]'); if (!b) return;
      document.execCommand(b.dataset.c, false, b.dataset.v || null); ed.focus(); dirty = true;
    });
    $('#color').onchange = e => { ed.focus(); document.execCommand('foreColor', false, e.target.value); dirty = true; };
    $('#fsize').onchange = e => { if (e.target.value) { ed.focus(); document.execCommand('fontSize', false, e.target.value); } e.target.value = ''; dirty = true; };
    $('#tpl').onchange = e => {
      const t = tpls[e.target.value]; e.target.value = ''; if (!t) return;
      if (hasText(ed.innerHTML) && !confirm('استبدال النص الحالي بالقالب؟ (الغاء = اضافة في النهاية)')) ed.innerHTML += t.html;
      else ed.innerHTML = t.html;
      dirty = true; ed.focus();
    };
    $('#tpl-save').onclick = async () => {
      const name = prompt('اسم القالب:'); if (!name) return;
      const list = [...(S.settings.templates || []), { name, html: sanitize(ed.innerHTML) }];
      await saveSetting('templates', list); toast('تم حفظ القالب');
      $('#tpl').insertAdjacentHTML('beforeend', `<option value="${list.length - 1}">${esc(name)}</option>`);
      tpls.push(list[list.length - 1]);
    };
    $('#copy-btn').onclick = async () => {
      const src = await DB.get('patients', Number($('#copy-pid').value.trim()));
      if (!src || !hasText(src.RTXT)) return toast('لا يوجد تقرير لهذا التسلسل', true);
      if (hasText(ed.innerHTML) && !confirm('استبدال النص الحالي؟')) return;
      ed.innerHTML = sanitize(src.RTXT); dirty = true;
    };
    const save = async (printing) => {
      const rec = await DB.get('patients', p.PID) || p;
      rec.RTXT = sanitize(ed.innerHTML);
      rec.State = hasText(rec.RTXT) ? 'Completed' : 'Pending';
      if (printing) { rec.PRINTDATE = today(); rec.PRINTTIME = nowTime(); }
      await DB.put('patients', rec); dirty = false;
      toast('تم حفظ التقرير');
      return rec;
    };
    $('#save').onclick = () => save(false);
    $('#saveprint').onclick = async () => printReport(await save(true));
    $('#receipt').onclick = () => printReceipt(p);
    $('#preview').onclick = () => {
      const tmp = { ...p, RTXT: sanitize(ed.innerHTML) };
      $('#pv').innerHTML = `<div class="sheet">${reportHTML(tmp)}</div>`;
      $('#pv').scrollIntoView({ behavior: 'smooth' });
    };
    ed.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(false); } });
    const guard = e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', guard);
    window.addEventListener('hashchange', function off() {
      window.removeEventListener('beforeunload', guard); window.removeEventListener('hashchange', off);
    });
    ed.focus();
  };

  /* ================= TodayReview ================= */
  routes.today = async function () {
    const t = today();
    const pts = (await DB.all('patients')).filter(p => p.DT === t).sort((a, b) => a.PID - b.PID);
    const pending = pts.filter(p => p.State !== 'Completed');
    const done = pts.filter(p => p.State === 'Completed');
    const table = (rows) => rows.length ? `<div class="table-wrap"><table class="list"><thead><tr>
        <th>التسلسل</th><th>اسم المريض</th><th>العمر</th><th>الطبيب</th><th>الفحص</th><th>الصبغة</th><th>الملاحظات</th><th></th></tr></thead><tbody>
        ${rows.map(p => `<tr><td>${p.PID}</td><td>${esc(p.PName)}</td><td>${esc(p.PAGE)}</td><td>${esc(p.Dname)}</td><td>${esc(p.TestType)}</td>
          <td>${esc(p.Contrast)}</td><td>${esc(p.Notess)}</td>
          <td><a class="btn small" href="#write/${p.PID}">${p.State === 'Completed' ? 'تعديل التقرير' : 'كتابة التقرير'}</a>
              ${p.State === 'Completed' ? `<button class="btn small green" data-print="${p.PID}">طباعة</button>` : ''}</td></tr>`).join('')}
        </tbody></table></div>` : '<p class="muted">لا يوجد</p>';
    view().innerHTML = `
      <h1>مرضى اليوم ${fmtDate(t)}</h1>
      <h2>بانتظار التقرير (${pending.length})</h2>${table(pending)}
      <h2>مكتمل (${done.length})</h2>${table(done)}`;
    bindPrintButtons();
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

  /* ================= All / AllMember ================= */
  const listState = { from: null, to: null, PID: '', PName: '', Dname: '', Testeer: '', TestType: '', Contrast: '', State: '', Notess: '', sort: 'PID', dir: -1 };
  routes.all = async function () {
    const st = S.settings, L = listState, admin = isAdmin();
    if (L.from === null) { L.from = monthStart(); L.to = today(); }
    const all = await DB.all('patients');
    const cols = [
      ['PID', 'التسلسل'], ['PName', 'اسم المريض'], ['Dname', 'الطبيب'], ['DT', 'التاريخ'], ['TestType', 'الفحص'],
      ['Contrast', 'الصبغة'], ['PRICE', 'السعر'], ['PAGE', 'العمر'], ['PHONE', 'الهاتف'],
      ...(admin ? [['Testeer', 'الفاحص']] : []), ['Notess', 'الملاحظات'], ['NUSER', 'المستخدم'], ['State', 'الحالة'],
    ];
    view().innerHTML = `
      <h1>كل المرضى</h1>
      <form id="flt" class="card">
        <div class="grid">
          <div class="field"><label>من تاريخ</label><input type="date" name="from" value="${esc(L.from)}"></div>
          <div class="field"><label>الى تاريخ</label><input type="date" name="to" value="${esc(L.to)}"></div>
          <div class="field"><label>تسلسل المريض</label><input name="PID" value="${esc(L.PID)}" class="ltr"></div>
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
        <div class="actions">
          <button class="btn">تحديث</button>
          <button class="btn ghost" type="button" id="clr">الكل</button>
          <button class="btn ghost" type="button" id="todayBtn">اليوم</button>
          <span class="spacer"></span>
          <button class="btn ghost" type="button" id="xls">ملف اكسل</button>
          <button class="btn ghost" type="button" id="pdf">ملف Pdf / طباعة</button>
        </div>
      </form>
      <div id="sum" class="stats"></div>
      <div class="table-wrap"><table class="list"><thead><tr>${cols.map(([k, t]) => `<th data-k="${k}">${t}${L.sort === k ? (L.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}<th></th></tr></thead>
        <tbody id="tb"></tbody></table></div>
      <div id="groups"></div>`;

    const f = $('#flt');
    const readForm = () => { ['from', 'to', 'PID', 'PName', 'Dname', 'TestType', 'Contrast', 'State', 'Notess'].forEach(k => { L[k] = f[k].value.trim(); }); if (admin) L.Testeer = f.Testeer.value; };
    const filtered = () => {
      const inc = (a, b) => String(a || '').toLowerCase().includes(b.toLowerCase());
      const rows = all.filter(p => (!L.from || p.DT >= L.from) && (!L.to || p.DT <= L.to)
        && (!L.PID || String(p.PID).includes(L.PID)) && (!L.PName || inc(p.PName, L.PName)) && (!L.Dname || inc(p.Dname, L.Dname))
        && (!L.Testeer || p.Testeer === L.Testeer) && (!L.TestType || p.TestType === L.TestType) && (!L.Contrast || p.Contrast === L.Contrast)
        && (!L.State || (p.State || 'Pending') === L.State) && (!L.Notess || inc(p.Notess, L.Notess)));
      rows.sort((a, b) => { const x = a[L.sort], y = b[L.sort]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x || '').localeCompare(String(y || ''), 'ar')) * L.dir; });
      return rows;
    };
    const draw = () => {
      const rows = filtered();
      const total = rows.reduce((s, p) => s + (+p.PRICE || 0), 0);
      $('#sum').innerHTML = `<div class="stat">العدد<b>${rows.length}</b></div><div class="stat">المبلغ الكلي<b>${total} <small class="muted">${esc(st.currency)}</small></b></div>
        <div class="stat">مكتمل<b>${rows.filter(p => p.State === 'Completed').length}</b></div><div class="stat">بانتظار التقرير<b>${rows.filter(p => p.State !== 'Completed').length}</b></div>`;
      $('#tb').innerHTML = rows.map(p => `<tr>${cols.map(([k]) => {
        if (k === 'DT') return `<td>${fmtDate(p.DT)}</td>`;
        if (k === 'State') return `<td><span class="pill ${esc(p.State)}">${p.State === 'Completed' ? 'مكتمل' : 'انتظار'}</span></td>`;
        if (k === 'PHONE') return `<td class="ltr">${esc(p.PHONE)}</td>`;
        return `<td>${esc(p[k])}</td>`;
      }).join('')}<td><a class="btn small ghost" href="#edit/${p.PID}">تعديل</a> <a class="btn small" href="#write/${p.PID}">التقرير</a>
        <button class="btn small ghost" data-receipt="${p.PID}">وصل</button></td></tr>`).join('');
      bindPrintButtons();
      // group summary (useful for testers' percentage / نسبة)
      const grp = (key) => { const m = {}; rows.forEach(p => { const g = p[key] || '-'; m[g] = m[g] || { n: 0, s: 0 }; m[g].n++; m[g].s += +p.PRICE || 0; }); return m; };
      const gt = (title, m) => `<div class="card" style="flex:1;min-width:260px"><h2 style="margin-top:0">${title}</h2><table class="list"><thead><tr><th></th><th>العدد</th><th>المبلغ</th></tr></thead><tbody>
        ${Object.entries(m).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v.n}</td><td>${v.s}</td></tr>`).join('')}</tbody></table></div>`;
      const byType = {}; rows.forEach(p => { const g = `${p.TestType} ${p.Contrast}`; byType[g] = byType[g] || { n: 0, s: 0 }; byType[g].n++; byType[g].s += +p.PRICE || 0; });
      $('#groups').innerHTML = `<div class="row" style="align-items:stretch;margin-top:14px">${gt('حسب نوع الفحص', byType)}${admin ? gt('حسب الفاحص', grp('Testeer')) : ''}${gt('حسب الطبيب', grp('Dname'))}</div>`;
      return rows;
    };
    f.onsubmit = e => { e.preventDefault(); readForm(); draw(); };
    f.addEventListener('change', () => { readForm(); draw(); });
    $('#clr').onclick = () => { Object.assign(L, { from: '', to: '', PID: '', PName: '', Dname: '', Testeer: '', TestType: '', Contrast: '', State: '', Notess: '' }); routes.all(); };
    $('#todayBtn').onclick = () => { L.from = L.to = today(); routes.all(); };
    $$('th[data-k]').forEach(th => { th.onclick = () => { if (L.sort === th.dataset.k) L.dir *= -1; else { L.sort = th.dataset.k; L.dir = 1; } routes.all(); }; });
    $('#xls').onclick = () => exportCSV(filtered(), cols, `patients_${L.from || 'all'}_${L.to || ''}.csv`);
    $('#pdf').onclick = () => printList(filtered(), cols, L);
    draw();
  };

  function exportCSV(rows, cols, name) {
    const q = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const lines = [cols.map(c => q(c[1])).join(',')].concat(rows.map(p => cols.map(([k]) => q(k === 'DT' ? fmtDate(p[k]) : p[k])).join(',')));
    download(name, '﻿' + lines.join('\r\n'), 'text/csv;charset=utf-8');
  }

  /* ================= SysSEARCH ================= */
  routes.search = async function () {
    view().innerHTML = `
      <h1>البحث في النظام</h1>
      <div class="card row"><input id="q" placeholder="اسم المريض , رقم الهاتف , معرف المريض" style="flex:1;font-size:17px" autofocus></div>
      <div id="res"></div>`;
    const all = (await DB.all('patients')).sort((a, b) => b.PID - a.PID);
    const q = $('#q');
    q.value = sessionStorage.getItem('rw.q') || '';
    const run = () => {
      const s = q.value.trim(); sessionStorage.setItem('rw.q', s);
      if (!s) { $('#res').innerHTML = ''; return; }
      const sl = s.toLowerCase();
      const rows = all.filter(p => String(p.PID).includes(s) || (p.PName || '').toLowerCase().includes(sl) || (p.PHONE || '').includes(s.replace(/^0/, ''))).slice(0, 300);
      $('#res').innerHTML = rows.length ? `<div class="table-wrap"><table class="list"><thead><tr><th>التسلسل</th><th>اسم المريض</th><th>العمر</th><th>الهاتف</th><th>التاريخ</th><th>الفحص</th><th>الطبيب</th><th>الحالة</th><th></th></tr></thead><tbody>
        ${rows.map(p => `<tr><td>${p.PID}</td><td>${esc(p.PName)}</td><td>${esc(p.PAGE)}</td><td class="ltr">${esc(p.PHONE)}</td><td>${fmtDate(p.DT)}</td>
        <td>${esc(p.TestType)} ${esc(p.Contrast)}</td><td>${esc(p.Dname)}</td><td><span class="pill ${esc(p.State)}">${p.State === 'Completed' ? 'مكتمل' : 'انتظار'}</span></td>
        <td><a class="btn small" href="#write/${p.PID}">فتح التقرير</a> <a class="btn small ghost" href="#edit/${p.PID}">تعديل</a>
        ${hasText(p.RTXT) ? `<button class="btn small green" data-print="${p.PID}">طباعة</button>` : ''} <button class="btn small ghost" data-receipt="${p.PID}">وصل</button></td></tr>`).join('')}
        </tbody></table></div>` : '<p class="muted card">لا توجد نتائج</p>';
      bindPrintButtons();
    };
    q.oninput = run; run(); q.focus();
  };

  /* ================= SysUserChange ================= */
  routes.password = function () {
    view().innerHTML = `
      <div class="login-wrap card"><h1>تغير كلمة السر</h1>
        <form id="f" class="grid" style="grid-template-columns:1fr">
          <div class="field"><label>كلمة السر الحالية</label><input name="o" type="password" required autocomplete="current-password"></div>
          <div class="field"><label>كلمة السر الجديدة</label><input name="n" type="password" required autocomplete="new-password"></div>
          <div class="field"><label>تأكيد كلمة السر الجديدة</label><input name="c" type="password" required autocomplete="new-password"></div>
          <button class="btn">حفظ</button>
        </form></div>`;
    $('#f').onsubmit = async e => {
      e.preventDefault(); const f = e.target;
      const u = await DB.get('users', S.user.UserName);
      if (u.PassHash !== await hashPw(u.UserName, f.o.value)) return toast('كلمة السر الحالية غير صحيحة', true);
      if (f.n.value !== f.c.value) return toast('كلمتا السر غير متطابقتين', true);
      u.PassHash = await hashPw(u.UserName, f.n.value); await DB.put('users', u);
      toast('تم تغيير كلمة السر'); go('home');
    };
  };

  /* ================= Admin (ادوات النظام) ================= */
  routes.admin = async function (tab) {
    tab = tab || 'users';
    const tabs = [['users', 'المستخدمين'], ['audit', 'سجل عمليات الدخول'], ['settings', 'الاعدادات والقوائم'], ['firebase', 'Firebase'], ['backup', 'النسخ الاحتياطي']];
    view().innerHTML = `<h1>ادوات النظام</h1>
      <div class="tabs">${tabs.map(([k, t]) => `<a href="#admin/${k}" class="${k === tab ? 'active' : ''}">${t}</a>`).join('')}</div><div id="tab"></div>`;
    await adminTabs[tab]($('#tab'));
  };

  const adminTabs = {
    async users(el) {
      const users = await DB.all('users');
      el.innerHTML = `
        <form id="add" class="card"><h2 style="margin-top:0">اضافة مستخدم جديد</h2><div class="grid">
          <div class="field"><label>اسم المستخدم</label><input name="u" required maxlength="20"></div>
          <div class="field"><label>كلمة السر</label><input name="p" type="password" required autocomplete="new-password"></div>
          <div class="field"><label>الصلاحية</label><select name="r"><option value="Member">Member - مستخدم</option><option value="Admin">Admin - مدير</option></select></div>
        </div><div class="actions"><button class="btn">اضافة مستخدم</button></div></form>
        <div class="table-wrap"><table class="list"><thead><tr><th>اسم المستخدم</th><th>الصلاحية</th><th></th></tr></thead><tbody>
        ${users.map(u => `<tr><td>${esc(u.UserName)}</td><td>${esc(u.Role)}</td><td>
          <button class="btn small ghost" data-reset="${esc(u.UserName)}">تعيين كلمة سر</button>
          <button class="btn small ghost" data-role="${esc(u.UserName)}">${u.Role === 'Admin' ? 'جعله مستخدم' : 'جعله مدير'}</button>
          ${u.UserName !== S.user.UserName ? `<button class="btn small red" data-del="${esc(u.UserName)}">حذف</button>` : ''}</td></tr>`).join('')}
        </tbody></table></div>`;
      $('#add', el).onsubmit = async e => {
        e.preventDefault(); const f = e.target; const u = f.u.value.trim();
        if (await DB.get('users', u)) return toast('المستخدم موجود مسبقا', true);
        await DB.put('users', { UserName: u, PassHash: await hashPw(u, f.p.value), Role: f.r.value });
        toast('تمت الاضافة'); routes.admin('users');
      };
      $$('[data-reset]', el).forEach(b => { b.onclick = async () => {
        const p = prompt('كلمة السر الجديدة لـ ' + b.dataset.reset); if (!p) return;
        const u = await DB.get('users', b.dataset.reset); u.PassHash = await hashPw(u.UserName, p); await DB.put('users', u); toast('تم');
      }; });
      $$('[data-role]', el).forEach(b => { b.onclick = async () => {
        const u = await DB.get('users', b.dataset.role);
        if (u.UserName === S.user.UserName && u.Role === 'Admin') return toast('لا يمكنك ازالة صلاحية المدير عن نفسك', true);
        u.Role = u.Role === 'Admin' ? 'Member' : 'Admin'; await DB.put('users', u); routes.admin('users');
      }; });
      $$('[data-del]', el).forEach(b => { b.onclick = async () => {
        if (!confirm('حذف المستخدم ' + b.dataset.del + '؟')) return; await DB.del('users', b.dataset.del); routes.admin('users');
      }; });
    },

    async audit(el) {
      const rows = (await DB.all('audit')).sort((a, b) => String(b.Timestamp).localeCompare(String(a.Timestamp)));
      el.innerHTML = `<div class="card row"><input id="au" placeholder="المستخدم"><input id="ad" type="date"><span class="muted" id="ac"></span></div>
        <div class="table-wrap"><table class="list"><thead><tr><th>المستخدم</th><th>الوقت</th><th>الحالة</th></tr></thead><tbody id="ab"></tbody></table></div>`;
      const draw = () => {
        const u = $('#au').value.trim(), d = $('#ad').value;
        const r = rows.filter(x => (!u || (x.UserName || '').includes(u)) && (!d || String(x.Timestamp).startsWith(d)));
        $('#ac').textContent = `العدد: ${r.length}`;
        $('#ab').innerHTML = r.slice(0, 1000).map(x => `<tr><td>${esc(x.UserName)}</td><td>${fmtTs(x.Timestamp)}</td>
          <td style="color:${x.Status === 'Successful Login' ? 'var(--green)' : 'var(--red)'}">${x.Status === 'Successful Login' ? 'دخول ناجح' : 'محاولة فاشلة'}</td></tr>`).join('');
      };
      $('#au').oninput = $('#ad').onchange = draw; draw();
    },

    async settings(el) {
      const st = S.settings;
      const lines = a => esc((a || []).join('\n'));
      el.innerHTML = `<form id="sf" class="card"><div class="grid">
          <div class="field"><label>الفاحصين (سطر لكل اسم)</label><textarea name="testers" rows="6">${lines(st.testers)}</textarea></div>
          <div class="field"><label>انواع الفحص</label><textarea name="testTypes" rows="6" class="ltr">${lines(st.testTypes)}</textarea></div>
          <div class="field"><label>الصبغة</label><textarea name="contrasts" rows="6" class="ltr">${lines(st.contrasts)}</textarea></div>
          <div class="field"><label>الملاحظات الجاهزة</label><textarea name="notes" rows="6">${lines(st.notes)}</textarea></div>
          <div class="field"><label>الاسعار التلقائية (الفحص|الصبغة=السعر)</label><textarea name="prices" rows="6" class="ltr">${esc(Object.entries(st.prices || {}).map(([k, v]) => `${k}=${v}`).join('\n'))}</textarea></div>
          <div class="field"><label>العملة</label><input name="currency" value="${esc(st.currency)}">
            <label style="margin-top:10px">التوقيع في اسفل التقرير</label><textarea name="signature" rows="3" class="ltr">${esc(st.signature)}</textarea>
            <label style="margin-top:10px">عبارة الوصل</label><input name="receiptThanks" value="${esc(st.receiptThanks)}"></div>
        </div><div class="actions"><button class="btn">حفظ الاعدادات</button></div></form>
        <div class="card"><h2 style="margin-top:0">قوالب التقارير</h2>
        ${(st.templates || []).map((t, i) => `<div class="row" style="border-bottom:1px solid var(--line);padding:6px 0"><span class="ltr" style="flex:1">${esc(t.name)}</span><button class="btn small red" data-tdel="${i}">حذف</button></div>`).join('') || '<p class="muted">لا يوجد</p>'}
        <p class="muted">لاضافة قالب: اكتب التقرير في شاشة كتابة التقرير ثم اضغط "حفظ النص كقالب".</p></div>`;
      $('#sf').onsubmit = async e => {
        e.preventDefault(); const f = e.target;
        const arr = n => f[n].value.split('\n').map(s => s.trim()).filter(Boolean);
        const prices = {};
        f.prices.value.split('\n').forEach(l => { const [k, v] = l.split('='); if (k && v != null && v.trim() !== '') prices[k.trim()] = Number(v); });
        for (const k of ['testers', 'testTypes', 'contrasts', 'notes']) await saveSetting(k, arr(k));
        await saveSetting('prices', prices);
        for (const k of ['currency', 'signature', 'receiptThanks']) await saveSetting(k, f[k].value);
        toast('تم حفظ الاعدادات');
      };
      $$('[data-tdel]', el).forEach(b => { b.onclick = async () => {
        const list = [...st.templates]; list.splice(+b.dataset.tdel, 1); await saveSetting('templates', list); routes.admin('settings');
      }; });
    },

    async firebase(el) {
      const cfg = DB.getBackendConfig();
      const on = DB.adapter.name === 'firebase';
      el.innerHTML = `<div class="card">
        <p>الوضع الحالي: <b>${on ? 'Firebase (سحابي + نسخة محلية بدون انترنت)' : 'محلي فقط (على هذا الجهاز)'}</b></p>
        ${DB.firebaseError ? `<p style="color:var(--red)">خطأ الاتصال: ${esc(DB.firebaseError)}</p>` : ''}
        <p class="muted">لتفعيل المزامنة بين عدة اجهزة: انشئ مشروع Firebase، فعل Firestore و Anonymous sign-in، ثم الصق اعدادات تطبيق الويب (firebaseConfig) هنا. التفاصيل في ملف README.</p>
        <div class="field"><label>firebaseConfig (JSON)</label>
          <textarea id="fbc" class="code" placeholder='{"apiKey":"...","authDomain":"...","projectId":"...","appId":"..."}'>${cfg.config ? esc(JSON.stringify(cfg.config, null, 2)) : ''}</textarea></div>
        <div class="field" style="max-width:300px;margin-top:8px"><label>بادئة اسماء المجموعات (اختياري)</label><input id="fbp" class="ltr" value="${esc(cfg.prefix || '')}" placeholder="clinic1_"></div>
        <div class="actions">
          <button class="btn" id="fb-on">حفظ وتفعيل Firebase</button>
          ${on ? '<button class="btn ghost" id="fb-up">رفع البيانات المحلية الى Firebase</button><button class="btn ghost" id="fb-down">تنزيل بيانات Firebase الى الجهاز</button>' : ''}
          ${cfg.backend === 'firebase' ? '<button class="btn red" id="fb-off">الرجوع للوضع المحلي</button>' : ''}
        </div></div>`;
      $('#fb-on').onclick = () => {
        const conf = parseConfig($('#fbc').value);
        if (!conf) return toast('صيغة الاعدادات غير صحيحة', true);
        if (!conf.projectId || !conf.apiKey) return toast('يجب ان تحتوي الاعدادات على apiKey و projectId', true);
        DB.setBackendConfig({ backend: 'firebase', config: conf, prefix: $('#fbp').value.trim() });
        toast('سيتم اعادة التحميل...'); setTimeout(() => location.reload(), 600);
      };
      const off = $('#fb-off'); if (off) off.onclick = () => { DB.setBackendConfig({ ...cfg, backend: 'local' }); location.reload(); };
      const up = $('#fb-up'); if (up) up.onclick = async () => {
        if (!confirm('رفع كل البيانات المحلية الى Firebase؟ السجلات بنفس الرقم ستستبدل.')) return;
        up.disabled = true; const c = await DB.copy(DB.LocalAdapter, DB.FirebaseAdapter);
        toast(`تم الرفع: ${c.patients} مريض، ${c.users} مستخدم`); up.disabled = false;
      };
      const down = $('#fb-down'); if (down) down.onclick = async () => {
        down.disabled = true; const c = await DB.copy(DB.FirebaseAdapter, DB.LocalAdapter);
        toast(`تم التنزيل: ${c.patients} مريض`); down.disabled = false;
      };
    },

    async backup(el) {
      el.innerHTML = `<div class="card">
        <h2 style="margin-top:0">تصدير</h2>
        <p class="muted">احفظ نسخة احتياطية بشكل دوري (البيانات المحلية محفوظة داخل المتصفح على هذا الجهاز فقط).</p>
        <div class="actions"><button class="btn" id="exp">تنزيل نسخة احتياطية كاملة (JSON)</button></div>
        <h2>استيراد</h2>
        <p class="muted">يقبل ملف النسخة الاحتياطية او الملف المحول من قاعدة Access بواسطة tools/accdb_to_json.py</p>
        <div class="actions">
          <label class="btn ghost">دمج مع البيانات الحالية<input type="file" id="imp-merge" accept=".json" hidden></label>
          <label class="btn red">استبدال كل البيانات<input type="file" id="imp-rep" accept=".json" hidden></label>
        </div></div>`;
      $('#exp').onclick = async () => {
        const data = { app: 'report-writer', version: 1, exported: new Date().toISOString() };
        for (const s of Object.keys(DB.STORES)) data[s === 'settings' ? 'settings' : s] = await DB.all(s);
        download(`report-writer-backup_${today()}.json`, JSON.stringify(data), 'application/json');
      };
      $('#imp-merge').onchange = e => importBackup(e.target.files[0], false);
      $('#imp-rep').onchange = e => { if (confirm('سيتم حذف كل البيانات الحالية واستبدالها. متابعة؟')) importBackup(e.target.files[0], true); };
    },
  };

  /* Accept strict JSON, or the `const firebaseConfig = { apiKey: "..." };` snippet copied from the console. */
  function parseConfig(text) {
    const body = (text.match(/\{[\s\S]*\}/) || [''])[0];
    try { return JSON.parse(body); } catch (e) { /* try JS object literal */ }
    try {
      return JSON.parse(body.replace(/'/g, '"').replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":').replace(/,\s*}/g, '}'));
    } catch (e) { return null; }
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
      toast(`تم الاستيراد: ${data.patients.length} مريض، ${(data.users || []).length} مستخدم`);
    } catch (e) { toast('فشل الاستيراد: ' + e.message, true); }
  }

  /* ================= printing ================= */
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
  // ONCEA4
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

  // REGISTER / RegEdite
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

  // ALL / AllMember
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

  /* ================= boot ================= */
  async function boot() {
    try { await DB.init(); } catch (e) { view().innerHTML = `<div class="card">تعذر فتح قاعدة البيانات: ${esc(e.message)}</div>`; return; }
    await loadSettings();
    try {
      const u = JSON.parse(sessionStorage.getItem('rw.user'));
      if (u) { const rec = await DB.get('users', u.UserName); if (rec) S.user = { UserName: rec.UserName, Role: rec.Role }; }
    } catch (e) { /* ignore */ }
    render();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(console.warn);
  }
  boot();
})();
