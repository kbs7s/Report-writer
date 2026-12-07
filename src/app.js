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
    archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><line x1="10" y1="12" x2="14" y2="12"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="3" y1="20" x2="21" y2="20"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>',
  };

  /* Toast */
  function toast(msg, type = 'ok') {
    const t = $('#toast');
    const cls = type === true || type === 'err' ? 'err' : type === 'info' ? '' : 'ok';
    if (cls === 'err' && typeof ErrLog !== 'undefined' && !/^تنبيه صيانة/.test(msg)) ErrLog.add('message', msg);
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
  const legacyHash = (u, p) => sha256(`rw::${u}::${p}`);   // old scheme (also produced by the .accdb converter)
  /* Passwords: PBKDF2-SHA256, 150k iterations, random 16-byte salt -> "pbkdf2$150000$<salt>$<hash>".
   * Users sync between devices, so a slow salted hash matters. Old SHA-256 hashes still log in once and are
   * upgraded on that login. */
  const PBKDF2_ITER = 150000;
  const hex = b => Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
  async function pbkdf2(p, saltHex, iter) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(p), 'PBKDF2', false, ['deriveBits']);
    const salt = new Uint8Array(saltHex.match(/../g).map(h => parseInt(h, 16)));
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256));
  }
  async function hashPw(u, p) {
    if (!(window.crypto && crypto.subtle)) return legacyHash(u, p);   // very old browser fallback
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    return `pbkdf2$${PBKDF2_ITER}$${salt}$${await pbkdf2(p, salt, PBKDF2_ITER)}`;
  }
  /** password policy for NEW passwords: at least 6 characters and not a common one */
  const COMMON_PW = new Set(['123456', '1234567', '12345678', '123456789', '1234567890', '000000', '111111', '123123', 'password', 'admin123', 'qwerty', '654321', '112233', 'abc123']);
  const pwProblem = p => (String(p || '').length < 6 ? 'كلمة السر قصيرة — 6 احرف على الاقل' : COMMON_PW.has(String(p).toLowerCase()) ? 'كلمة السر شائعة وسهلة التخمين — اختر غيرها' : '');
  const safeEq = (a, b) => { a = String(a); b = String(b); if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
  /** true when p is the password of user record rec; upgrades an old hash in place */
  async function verifyPw(rec, p) {
    if (!rec || !rec.PassHash) return false;
    const h = String(rec.PassHash);
    if (h.startsWith('pbkdf2$')) {
      const parts = h.split('$');
      if (!(window.crypto && crypto.subtle) || parts.length !== 4) return false;
      return safeEq(await pbkdf2(p, parts[2], +parts[1]), parts[3]);
    }
    const ok = safeEq(await legacyHash(rec.UserName, p), h);
    if (ok && window.crypto && crypto.subtle) { try { await DB.put('users', { ...rec, PassHash: await hashPw(rec.UserName, p) }); } catch (e) { /* keep old */ } }
    return ok;
  }
  /* login throttling (per device): 5 wrong passwords -> wait 30 s, doubling every 5 more, max 15 min */
  const Throttle = {
    state() { try { return JSON.parse(Store.get('rw.loginFail', '{}')) || {}; } catch (e) { return {}; } },
    wait() { const st = this.state(); return Math.max(0, (st.until || 0) - Date.now()); },
    fail() { const st = this.state(); st.n = (st.n || 0) + 1; if (st.n >= 5) st.until = Date.now() + Math.min(900000, 30000 * 2 ** Math.floor((st.n - 5) / 5)); Store.set('rw.loginFail', JSON.stringify(st)); return st; },
    ok() { Store.set('rw.loginFail', '{}'); },
  };

  /* HTML sanitizer — allowlist. Report text can come from other devices (sync), backups and imported files,
   * so only formatting tags/attributes survive; links must be http(s)/mailto/tel; images data:image or http(s). */
  const SAFE_TAGS = new Set('div p span b strong i em u s strike sub sup br hr font table thead tbody tfoot tr td th caption colgroup col ul ol li h1 h2 h3 h4 h5 h6 blockquote pre code small big mark center img a figure figcaption'.split(' '));
  const DROP_TAGS = 'script,style,iframe,frame,frameset,object,embed,applet,link,meta,base,form,input,button,textarea,select,option,svg,math,template,noscript,noembed,noframes,xmp,plaintext,title,head,audio,video,source,track,canvas,dialog,portal';
  const SAFE_ATTRS = new Set(['style', 'color', 'face', 'size', 'align', 'valign', 'dir', 'lang', 'class', 'colspan', 'rowspan', 'width', 'height', 'border', 'cellpadding', 'cellspacing', 'title', 'alt', 'href', 'src', 'start', 'type', 'data-sec']);
  const safeUrl = (v, img) => {
    const u = String(v || '').replace(/[\u0000- \u007f-\u009f]+/g, '');
    if (img) return /^data:image\/(png|jpe?g|gif|webp|bmp);base64,[a-z0-9+/=]+$/i.test(u) || /^https?:\/\//i.test(u) || /^blob:/i.test(u) ? v : '';
    return /^(https?:|mailto:|tel:|#)/i.test(u) ? v : '';
  };
  function sanitize(html) {
    const doc = new DOMParser().parseFromString(`<div>${html || ''}</div>`, 'text/html');
    const root = doc.body.firstChild; if (!root) return '';
    root.querySelectorAll(DROP_TAGS).forEach(n => n.remove());
    for (const n of Array.from(root.querySelectorAll('*'))) {
      if (!n.isConnected) continue;
      const tag = n.localName;
      if (!SAFE_TAGS.has(tag)) { n.replaceWith(...Array.from(n.childNodes)); continue; }   // unknown tag: keep its text
      for (const a of Array.from(n.attributes)) {
        const name = a.name.toLowerCase();
        if (!SAFE_ATTRS.has(name)) { n.removeAttribute(a.name); continue; }
        if (name === 'href' && !safeUrl(a.value)) n.removeAttribute(a.name);
        else if (name === 'src' && !safeUrl(a.value, true)) n.removeAttribute(a.name);
        else if (name === 'style' && /url\s*\(|expression|javascript:|@import|behavior|-moz-binding/i.test(a.value)) n.removeAttribute(a.name);
      }
      if (tag === 'a' && n.getAttribute('href')) { n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener noreferrer'); }
    }
    return root.innerHTML;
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
    testTypes: ['MRI', 'CT', 'US', 'X-RAY'],
    contrasts: ['Native', 'Contrast'],
    notes: ['بدون تقرير', 'تقرير فقط', 'فقط صبغة', 'فحص الاول', 'فحص الثاني', 'فحص الثالث', 'مجاني', 'نسبة'],
    prices: { 'MRI|Native': 75, 'MRI|Contrast': 125, 'CT|Native': 60, 'CT|Contrast': 125 },
    currency: 'الف دينار',
    signature: 'Dr. Nibras Jaleel Al-Obaidi\nSpecialist Radiologist',
    receiptThanks: 'شكرا لاختيارك مركزنا .. نعمل دائما لخدمتكم',
    waMessage: 'مرحباً {name}\nنرفق لكم تقرير فحص {exam} بتاريخ {date}.\nالطبيب المحول: {doctor}\nالطبيب المختص: {signer}\n{hospital}',
    autoPdfOnPrint: false,
    autoLibrary: true,
    hospitalName: 'مستشفى الشفاء الاهلي',
    hospitalUnit: 'قسم الاشعة والرنين والمفراس',
    // report writing
    editorFont: 'Times New Roman', editorFontSize: 16, editorLang: 'en', spellcheck: true, browserSpellcheck: false,
    autosaveSec: 30, qualityBeforePrint: true, editorLayout: '3col', minReportWords: 15, pageNumbers: true,
    // accounting & archive
    trackPayments: false, allowReportsInClosedPeriod: true, membersViewArchive: true,
    autoDownloadBackupOnClose: true, keepBackups: 20, csvDelimiter: ',',
    templates: [
      { name: 'BRAIN MRI native - normal', html: '<div><font color="#0072BC"><b>BRAIN MRI native</b></font></div><div>&nbsp;</div><div>Normal gray and white matter parenchymal signal and differentiation. No mid line shift. No hydrocephalus. No bleeding. No major acute infarction. No detectable masses as native scan.</div><div>&nbsp;</div><div>Basal ganglia are normal. Brain stem is normal.</div><div>&nbsp;</div><div>Normal looking sellar &amp; suprasellar area, no SOL.</div><div>&nbsp;</div><div>Please correlate clinically and compare with old images if available.</div>' },
      { name: 'LUMBOSACRAL SPINE MRI - normal', html: '<div><font color="#0072BC"><b>Lumbosacral SPINE MRI WITH MYELOGRAM</b></font></div><div>&nbsp;</div><div>No disc dehydration. No disc space narrowing. No osteophytes. No anterolisthesis. No endplate degenerative bone changes.</div><div>&nbsp;</div><div>No discitis changes. No compressed fractures.</div><div>&nbsp;</div><div>Please correlate clinically.</div>' },
      { name: 'ABDOMEN CT - normal', html: '<div><font color="#0072BC"><b>ABDOMEN CT</b></font></div><div>&nbsp;</div><div>The liver is normally positioned and has normal size and smooth borders. Its internal structure and attenuation values are normal. The spleen is orthotopic and of normal size. It has smooth outer contours and a homogenous internal structure.</div><div>&nbsp;</div><div>Both kidneys show normal size and position. No stones. No hydronephrosis or hydroureter. The adrenal glands are unremarkable.</div><div>&nbsp;</div><div>Normal UB without cystitis changes or masses.</div>' },
    ],
  };
  const S = { user: null, settings: { ...DEFAULTS }, dirtyGuard: null };
  // Roles: Service (خدمة النظام, technical owner) > Admin (مدير) > Member (مستخدم)
  const ROLE_AR = { Service: 'خدمة النظام', Admin: 'مدير', Member: 'مستخدم' };
  const isService = () => !!(S.user && S.user.Role === 'Service');
  const isAdmin = () => !!(S.user && (S.user.Role === 'Admin' || S.user.Role === 'Service'));
  // Firebase / server settings: Service only (an Admin sees them only until the first Service account exists)
  const canSeeServer = () => isService() || (isAdmin() && !S.hasService);
  // Member (مستخدم) role: register patients, find old reports, write/print reports — nothing else.
  const MEMBER_ROUTES = new Set(['home', 'new', 'today', 'search', 'write', 'password', 'signature', 'library']);
  const canRoute = r => (r === 'maintenance' ? isService() : (S.user && S.user.Remote && (r === 'password' || r === 'signature')) ? false : isAdmin() || MEMBER_ROUTES.has(r));
  const canViewArchive = () => isAdmin();
  const Spell = RW_Spell.createEngine();
  const Dict = RW_Dict.createDict(DB);
  const Acct = RW_Accounting.createAccounting(DB, { hash: s => sha256(s), settings: () => S.settings });
  const curPeriod = () => Acct.periodKeyOf(today());
  const money = n => (n == null ? '—' : Number(n).toLocaleString('en-US'));
  const errMsg = e => (e && e.message) || String(e);
  const STATUS_AR = { Open: 'مفتوح', Closed: 'مغلق', Reopened: 'معاد فتحه' };

  /* ================= Backups (history kept locally in the 'backups' store) ================= */
  async function collectBackup() {
    const data = { app: 'report-writer', version: 2, schemaVersion: S.settings.schemaVersion || 1, exported: new Date().toISOString() };
    for (const s of Object.keys(DB.STORES)) if (!DB.LOCAL_ONLY.has(s)) data[s] = await DB.all(s);
    return data;
  }
  async function contentHash(data) { const { exported, ...rest } = data; return sha256(JSON.stringify(rest)); }
  async function createBackup(reason, { download: dl = false, pinned = false } = {}) {
    const data = await collectBackup();
    const json = JSON.stringify(data);
    const h = await contentHash(data);
    const list = (await DB.all('backups')).sort((a, b) => b.CreatedAt.localeCompare(a.CreatedAt));
    let rec = list.find(b => b.Hash === h);
    const duplicate = !!rec;
    if (!rec) {
      rec = { id: 'B' + Date.now(), CreatedAt: new Date().toISOString(), Reason: reason, CreatedBy: S.user ? S.user.UserName : 'system',
        Hash: h, Size: json.length, Pinned: pinned, Counts: Object.fromEntries(Object.keys(data).filter(k => Array.isArray(data[k])).map(k => [k, data[k].length])), Data: json };
      await DB.put('backups', rec);
      const unpinned = list.filter(b => !b.Pinned);
      const keep = Math.max(3, +S.settings.keepBackups || 20);
      for (const old of unpinned.slice(keep - 1)) await DB.del('backups', old.id);
    } else if (pinned && !rec.Pinned) { rec.Pinned = true; await DB.put('backups', rec); }
    if (dl) download(`report-writer-backup_${today()}_${nowTime().replace(/:/g, '')}.json`, rec.Data, 'application/json');
    return { id: rec.id, duplicate, hash: h };
  }

  /* ================= Database migration (v1 -> v2) ================= */
  async function runMigrations() {
    if ((S.settings.schemaVersion || 1) >= 2) return null;
    const before = await DB.all('patients');
    const bk = await createBackup('نسخة استرداد تلقائية قبل ترقية قاعدة البيانات (v1 → v2)', { pinned: true });
    const r = await Acct.migratePatients('migration');
    await Dict.seedMedicalTerms();
    const after = await DB.all('patients');
    const missing = after.filter(p => /^\d{4}-\d{2}/.test(p.DT || '') && (p.MonthlyNumber == null || !p.PeriodKey));
    const entry = { at: new Date().toISOString(), from: 1, to: 2, patientsBefore: before.length, patientsAfter: after.length, updated: r.updated, backupId: bk.id,
      ok: after.length === before.length && !missing.length };
    await saveSetting('migrationLog', [...(S.settings.migrationLog || []), entry]);
    if (!entry.ok) throw new Error(`فشل التحقق من الترحيل (قبل ${before.length} / بعد ${after.length}، بدون رقم ${missing.length}). البيانات الاصلية محفوظة في النسخة الاحتياطية ${bk.id}.`);
    await saveSetting('schemaVersion', 2);
    await Acct.log({ user: 'system', action: 'Database migrated', description: `v1 → v2: ${before.length} مريض، تحديث ${r.updated} سجل، نسخة احتياطية ${bk.id}` });
    return entry;
  }

  /* ================= Reference library (MRI · CT · US · X-RAY) ================= */
  /** add / update the anonymous library entry of a saved report (one entry per report, kept in sync with edits) */
  async function libraryFromReport(p) {
    if (S.settings.autoLibrary === false) return;
    const id = `rep-${p.PID}`;
    const old = await DB.get('referenceReports', id);
    if (!hasText(p.RTXT)) { if (old) await DB.del('referenceReports', id); return; }
    const e = RW_Library.entryFromReport(p, S.user ? S.user.UserName : '');
    if (old) {
      if (old.Hash === e.Hash && old.Modality === e.Modality) return;
      Object.assign(e, { Favorite: old.Favorite, Uses: old.Uses, Keywords: old.Keywords, CreatedAt: old.CreatedAt, RegionManual: old.RegionManual, TitleManual: old.TitleManual,
        Region: old.RegionManual ? old.Region : e.Region, Title: old.TitleManual ? old.Title : e.Title });
    }
    await DB.put('referenceReports', e);
  }
  /** seed built-in references (never re-adds ones an admin deleted) and add all earlier reports once */
  async function initLibrary() {
    try {
      const have = new Set((await DB.all('referenceReports')).map(e => e.id));
      const removed = new Set(S.settings.libraryRemoved || []);
      const add = RW_Library.BUILTIN.filter(b => !have.has(b.id) && !removed.has(b.id));
      if (add.length) await DB.bulkPut('referenceReports', add);
      if (!S.settings.libraryBackfilled && S.settings.autoLibrary !== false) {
        const rows = (await DB.all('patients')).filter(x => hasText(x.RTXT) && !have.has(`rep-${x.PID}`))
          .map(x => RW_Library.entryFromReport(x, x.ReportBy || x.UpdatedBy || x.NUSER || ''));
        for (let i = 0; i < rows.length; i += 300) await DB.bulkPut('referenceReports', rows.slice(i, i + 300));
        await saveSetting('libraryBackfilled', new Date().toISOString());
        if (rows.length) Acct.log({ user: 'system', action: 'Library updated', description: `اضافة ${rows.length} تقرير سابق الى المكتبة المرجعية` }).catch(() => {});
      }
    } catch (e) { console.error('library init', e); }
  }
  const modOptions = sel => RW_Library.MODALITIES.map(([v, l]) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const regOptions = (sel, all = 'كل المناطق') => `<option value="">${all}</option>` + RW_Library.REGIONS.map(([v, l]) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const SRC_AR = { builtin: 'مرجع جاهز', report: 'من تقاريرنا', user: 'مضاف يدوياً', import: 'مستورد' };
  const libBadges = e => `<span class="badge">${esc(e.Modality)}</span><span class="badge local">${esc(RW_Library.regionName(e.Region))}</span><span class="badge src-${esc(e.Source)}">${SRC_AR[e.Source] || esc(e.Source)}</span>${e.Contrast ? `<span class="badge">${esc(e.Contrast)}</span>` : ''}${e.Count > 1 ? `<span class="badge fb" title="عدد التقارير المتطابقة او شبه المتطابقة">تكرر ${e.Count} مرة</span>` : ''}${e.Favorite ? '<span class="fav-on" title="مفضلة">⭐</span>' : ''}`;

  /* ================= Spelling engine bootstrap ================= */
  S.spellReady = false;
  async function initSpell() {
    try {
      if (!Spell.general.size) Spell.setGeneral(await RW_Spell.loadGeneralWords(RW_Spell.EN_WORDS_B64));
      await Dict.seedMedicalTerms();
      await Dict.loadInto(Spell, S.user ? S.user.UserName : '');
      if (!(await DB.get('learningStatistics', '__meta'))) {
        await Dict.learnFromReports(await DB.all('patients'), Spell);
        await Dict.loadInto(Spell, S.user ? S.user.UserName : '');
      }
      S.spellReady = true;
      window.dispatchEvent(new Event('rw-spell-ready'));
    } catch (e) { console.error('spell init', e); }
  }
  async function reloadDictionary() { await Dict.loadInto(Spell, S.user ? S.user.UserName : ''); window.dispatchEvent(new Event('rw-spell-ready')); }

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

  /* Preview only — the real number is allocated atomically when the patient is saved */
  async function previewNumber(dateStr) {
    const key = Acct.periodKeyOf(dateStr || today());
    const c = await DB.get('sequenceCounters', key);
    const n = ((c && c.Last) || 0) + 1;
    return { key, n, pid: Acct.pidFor(key, n) };
  }
  async function nextPID(dateStr) { return (await previewNumber(dateStr)).pid; }
  const digits = v => String(v || '').replace(/\D/g, '').slice(-10);
  const normName = v => RW_Spell.normArabic(String(v || '').trim().replace(/\s+/g, ' '));

  /* ================= Service (maintenance) accounts — created ONLY in Firebase Console =================
   * Authentication → Users → Add user (e-mail + password), then Firestore users/{UID} =
   *   { name, email, role: 'service', active: true, status: 'active' }.
   * Login: the e-mail is typed in the user-name box. Needs internet. Uses a separate Firebase app instance,
   * so the device's sync session is not touched; the service session itself is not kept after login. */
  const loadJs = src => new Promise((res, rej) => { const x = document.createElement('script'); x.src = src; x.onload = res; x.onerror = () => rej(new Error('تعذر تحميل مكتبة Firebase')); document.head.appendChild(x); });
  async function firebaseConfigForLogin() {
    const c = DB.getBackendConfig().config; if (c && c.apiKey) return c;
    if (/^https?:$/.test(location.protocol)) { try { const r = await fetch('/__/firebase/init.json', { cache: 'no-store' }); if (r.ok) { const j = await r.json(); if (j.apiKey) return j; } } catch (e) { /* not on hosting */ } }
    return null;
  }
  async function defaultServiceAuth(email, password) {
    const cfg = await firebaseConfigForLogin();
    if (!cfg) throw new Error('البرنامج غير مربوط بمشروع Firebase على هذا الجهاز');
    if (!navigator.onLine) throw new Error('دخول حساب الخدمة يحتاج اتصال انترنت');
    const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
    if (!window.firebase) await loadJs(base + 'firebase-app-compat.js');
    if (!firebase.auth) await loadJs(base + 'firebase-auth-compat.js');
    if (!firebase.firestore) await loadJs(base + 'firebase-firestore-compat.js');
    const conf = Object.fromEntries(Object.entries(cfg).filter(([, v]) => v !== '' && v != null));   // init.json has databaseURL: ""
    const app = firebase.apps.find(a => a.name === 'rw-service') || firebase.initializeApp(conf, 'rw-service');
    const auth = app.auth();
    try { await auth.setPersistence(firebase.auth.Auth.Persistence.NONE); } catch (e) { /* ignore */ }
    const cred = await auth.signInWithEmailAndPassword(email, password);
    try {
      const d = await app.firestore().collection('users').doc(cred.user.uid).get();
      return d.exists ? { uid: cred.user.uid, ...d.data() } : { uid: cred.user.uid };
    } finally { auth.signOut().catch(() => {}); }
  }
  /* Offline login for service accounts: after a successful online login, this device keeps a PBKDF2 hash of the
   * password (never the password, never synced) for 30 days, so the account can work during an outage.
   * Deactivation in Firebase takes effect at the next online login on that device. */
  const SVC_OFF_KEY = 'rw.svcOffline', SVC_OFF_DAYS = 30;
  const NET_ERR = /network-request-failed|network|timeout|unavailable|failed to fetch|تعذر تحميل|يحتاج اتصال/i;
  const svcCache = () => { try { return JSON.parse(Store.get(SVC_OFF_KEY, '{}')) || {}; } catch (e) { return {}; } };
  const withTimeoutMs = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  async function serviceLoginOffline(email, password) {
    const c = svcCache()[email.toLowerCase()];
    if (!c || !String(c.hash || '').startsWith('pbkdf2$')) throw new Error('لا يوجد اتصال بالانترنت. حساب الخدمة يحتاج دخولاً واحداً على الاقل بالانترنت على هذا الجهاز ليعمل بعدها بدون انترنت. باقي الحسابات تعمل بدون انترنت.');
    if (Date.now() - Date.parse(c.at) > SVC_OFF_DAYS * 864e5) throw new Error(`لا يوجد اتصال بالانترنت، ومضى اكثر من ${SVC_OFF_DAYS} يوماً على آخر دخول بالانترنت لهذا الحساب على هذا الجهاز.`);
    if (!(await verifyPw({ UserName: email, PassHash: c.hash }, password))) throw new Error('اسم المستخدم او كلمة السر غير صحيحة');
    return { UserName: c.name, Role: 'Service', Email: c.email || email, Remote: true, Offline: true };
  }
  async function serviceLogin(email, password) {
    const fn = window.__rwServiceAuth || defaultServiceAuth;   // replaceable in tests
    if (!navigator.onLine) return serviceLoginOffline(email, password);
    let d;
    try { d = await withTimeoutMs(fn(email, password), 12000); } catch (e) {
      const m = errMsg(e);
      if (NET_ERR.test(m) || /auth\/network/i.test(String(e && e.code))) return serviceLoginOffline(email, password);   // "online" but no internet
      throw new Error(/wrong-password|invalid-credential|user-not-found|invalid-login|invalid-email/i.test(m) ? 'اسم المستخدم او كلمة السر غير صحيحة'
        : /too-many-requests/i.test(m) ? 'محاولات كثيرة — انتظر قليلاً ثم اعد المحاولة'
          : /permission|user-disabled/i.test(m) ? 'الحساب غير مفعّل كحساب خدمة' : m);
    }
    const cache = svcCache();
    if (!d || d.role !== 'service' || d.active !== true || d.status !== 'active') {
      delete cache[email.toLowerCase()]; Store.set(SVC_OFF_KEY, JSON.stringify(cache));   // deactivated: no offline login either
      throw new Error('الحساب غير مفعّل كحساب خدمة');
    }
    const name = String(d.name || email).trim();
    try { cache[email.toLowerCase()] = { name, email: String(d.email || email), hash: await hashPw(email, password), at: new Date().toISOString() }; Store.set(SVC_OFF_KEY, JSON.stringify(cache)); } catch (e) { /* offline login just won't be available */ }
    // remember the name (synced) so the account stays hidden from managers/members and they lose server settings
    const rec = await DB.get('settings', 'serviceAccounts'); const list = (rec && rec.value) || [];
    if (!list.includes(name)) await DB.put('settings', { key: 'serviceAccounts', value: [...list, name] });
    return { UserName: name, Role: 'Service', Email: String(d.email || email), Remote: true };
  }
  async function serviceNames() {
    const set = new Set((await DB.all('users')).filter(u => u.Role === 'Service').map(u => u.UserName));
    const rec = await DB.get('settings', 'serviceAccounts'); for (const n of (rec && rec.value) || []) set.add(n);
    return set;
  }

  /* ================= Error notifications (maintenance) =================
   * Every unexpected error on this device is kept (last 300) for the maintenance account: JS errors,
   * failed promises, page errors, sync errors and error messages shown to users. */
  const ErrLog = {
    KEY: 'rw.errors',
    all() { try { return JSON.parse(Store.get(this.KEY, '[]')) || []; } catch (e) { return []; } },
    save(list) { Store.set(this.KEY, JSON.stringify(list.slice(-300))); },
    add(kind, msg, extra = {}) {
      msg = String(msg || '').slice(0, 500); if (!msg) return;
      const list = this.all(); const last = list[list.length - 1];
      if (last && last.msg === msg && last.kind === kind && Date.now() - new Date(last.t).getTime() < 5000) { last.n = (last.n || 1) + 1; this.save(list); return; }
      list.push({ t: new Date().toISOString(), kind, msg, stack: String(extra.stack || '').slice(0, 1500), route: location.hash || '#home', user: (S && S.user && S.user.UserName) || '', seen: false });
      this.save(list); this.badge();
    },
    unseen() { return this.all().filter(x => !x.seen).length; },
    markSeen() { const l = this.all(); l.forEach(x => { x.seen = true; }); this.save(l); this.badge(); },
    clear() { this.save([]); this.badge(); },
    badge() { const b = document.getElementById('maint-badge'); if (b) { const n = this.unseen(); b.textContent = n; b.classList.toggle('hidden', !n); } },
  };
  window.addEventListener('error', e => { if (e && e.message) ErrLog.add('js', e.message, { stack: e.error && e.error.stack ? e.error.stack : `${e.filename || ''}:${e.lineno || ''}` }); });
  window.addEventListener('unhandledrejection', e => { const r = e && e.reason; ErrLog.add('promise', (r && r.message) || String(r), { stack: r && r.stack }); });

  /* ================= Router ================= */
  const routes = {};
  const NAV = [
    ['home', 'الواجهة الرئيسية', 'home'],
    ['new', 'مريض جديد', 'plus'],
    ['today', 'مرضى اليوم', 'today'],
    ['all', 'كل المرضى', 'all'],
    ['search', 'البحث في النظام', 'search'],
    ['library', 'المكتبة المرجعية', 'book'],
    ['accounting', 'المحاسبة والتقارير المالية', 'chart', true],
    ['closing', 'إغلاق الشهر والأرشيف', 'archive', 'archive'],
    ['templates', 'قوالب الطباعة', 'print', true],
    ['admin', 'ادوات النظام', 'admin', true],
    ['signature', 'توقيعي', 'pen'],
    ['password', 'تغير كلمة السر', 'key'],
    ['maintenance', 'الصيانة والاخطاء', 'lock'],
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
    accounting: 'المحاسبة والتقارير المالية',
    templates: 'قوالب الطباعة',
    library: 'المكتبة المرجعية للتقارير',
    signature: 'توقيعي واعدادات PDF',
    closing: 'إغلاق الشهر والأرشيف الشهري',
    archive: 'الأرشيف الشهري',
    password: 'تغير كلمة السر',
    maintenance: 'الصيانة واشعارات الاخطاء',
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

  function updateSyncBadge() {
    const b = $('#backend-badge'); if (!b) return;
    const st = DB.sync;
    if (DB.cloud && st.error && st.error !== updateSyncBadge.lastErr) ErrLog.add('sync', st.error);
    updateSyncBadge.lastErr = st.error;
    if (!DB.cloud) { b.textContent = 'محلي'; b.className = 'badge local'; b.title = 'البيانات محفوظة على هذا الجهاز'; return; }
    if (S.user && !canSeeServer()) { // managers and members: simple status, no server details
      b.onclick = () => DB.syncNow(); b.style.cursor = 'pointer';
      const off = !st.online || !st.connected;
      b.textContent = off ? (st.pending ? `بدون اتصال · ${st.pending} بانتظار` : 'بدون اتصال') : (st.pending || st.syncing ? 'جاري الحفظ…' : 'متزامن ✓');
      b.className = 'badge ' + (off ? 'sync-off' : st.pending ? 'fb' : 'sync-ok');
      b.title = off ? 'العمل مستمر على هذا الجهاز وسيتم الارسال عند عودة الاتصال' : 'البيانات متزامنة';
      return;
    }
    b.onclick = () => { if (isAdmin()) go('admin/firebase'); else DB.syncNow(); };
    b.style.cursor = 'pointer';
    if (st.needsLogin) { b.textContent = 'Firebase: يلزم تسجيل الدخول'; b.className = 'badge sync-off'; b.title = 'ادوات النظام ← Firebase'; }
    else if (!st.online || !st.connected) { b.textContent = st.pending ? `غير متصل · ${st.pending} بانتظار الرفع` : 'غير متصل — العمل محلي'; b.className = 'badge sync-off'; b.title = 'كل شيء يحفظ على الجهاز ويرفع تلقائياً عند عودة الانترنت' + (st.error ? ' — ' + st.error : ''); }
    else if (st.pending || st.syncing) { b.textContent = `جاري المزامنة${st.pending ? ' · ' + st.pending : '…'}`; b.className = 'badge fb'; b.title = 'تغييرات في طريقها الى Firebase'; }
    else { b.textContent = 'Firebase ✓ متزامن'; b.className = 'badge sync-ok'; b.title = st.lastSync ? 'آخر مزامنة ' + fmtTs(toLocalTs(st.lastSync)) : 'متصل'; }
    if (st.conflicts) b.title += ` — تعارضات: ${st.conflicts}`;
  }
  window.addEventListener('rw-sync', updateSyncBadge);
  const toLocalTs = iso => { const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
  // another device changed data: refresh settings/dictionary, and re-render list pages (never an open form/editor)
  let remoteT = null;
  window.addEventListener('rw-remote-change', () => {
    clearTimeout(remoteT);
    remoteT = setTimeout(async () => {
      await loadSettings();
      reloadDictionary().catch(() => {});
      const name = (location.hash.slice(1) || 'home').split('/')[0];
      if (S.user && ['home', 'today', 'all', 'closing', 'archive', 'accounting'].includes(name) && !document.querySelector('#modal-root.open')) render();
      else if (!S.user && document.querySelector('#join-box')) render(); // only the first-run screen, never a login form being typed in
      refreshNavBadge().catch(() => {});
    }, 600);
  });
  window.addEventListener('rw-sync-conflict', e => {
    const d = e.detail || {};
    toast(`تعارض مزامنة في ${d.store}: تم اعتماد النسخة الاحدث من جهاز آخر، ونسختك محفوظة في ادوات النظام ← Firebase`, 'err');
    Acct.log({ user: S.user ? S.user.UserName : 'sync', action: 'Sync conflict', period: (d.mine && d.mine.PeriodKey) || '', recordId: d.mine ? (d.mine.PID || d.mine.PeriodKey || d.mine.ArchiveID || '') : '', description: `اعتمدت نسخة ${d.theirs && d.theirs._device} (${d.theirs && d.theirs._updatedAt}) بدلاً من نسخة هذا الجهاز (${d.mine && d.mine._updatedAt})` }).catch(() => {});
  });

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
    $('#who-role').textContent = ROLE_AR[S.user.Role] || 'مستخدم';
    S.hasService = (await serviceNames()).size > 0;
    $('#user-avatar').textContent = (S.user.UserName || 'م').slice(0, 1).toUpperCase();

    updateSyncBadge();

    document.body.classList.toggle('role-member', !isAdmin());
    $('#nav').innerHTML = NAV.filter(n => canRoute(n[0]))
      .map(([h, t, ico]) => `<a href="#${h}" class="${h === name ? 'active' : ''}" title="${t}">
        ${ICO[ico]}
        <span class="nav-label">${t}</span>
        ${h === 'today' ? '<span id="today-pending-badge" class="nav-badge hidden num">0</span>' : ''}
        ${h === 'maintenance' ? '<span id="maint-badge" class="nav-badge hidden num">0</span>' : ''}
      </a>`).join('');
    $('#topbar-title').textContent = PAGE_TITLES[name] || 'الواجهة الرئيسية';
    ErrLog.badge();

    const fn = routes[name] || routes.home;
    if (routes[name] && !canRoute(name)) {
      if (name === 'maintenance') { location.replace('#home'); return; }   // hidden: no hint that it exists
      toast('هذه الصفحة متاحة للمدير فقط. صلاحيات المستخدم: تسجيل مريض، البحث في التقارير، كتابة التقرير.', 'err');
      location.replace('#home');
      return;
    }
    window.scrollTo(0, 0);
    try {
      await fn(arg);
      await refreshNavBadge();
    } catch (e) {
      console.error(e);
      ErrLog.add('page', `${name}: ${errMsg(e)}`, { stack: e && e.stack });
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
      // render exactly once: via hashchange when the hash changes, directly otherwise
      if (location.hash && location.hash !== '#') location.hash = '';
      else render();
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
          <p class="login-sub">انشئ حساب <b>المدير</b>، او استورد نسخة احتياطية، او اربط الجهاز بمشروع Firebase. حساب خدمة النظام يُنشأ من Firebase Console فقط.</p>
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
            <button type="button" class="btn soft" id="join-btn" style="width:100%">ربط هذا الجهاز بمشروع Firebase موجود</button>
            <button type="button" class="btn ghost" id="demo-btn" style="width:100%">معاينة سريعة ببيانات تجريبية</button>
          </div>
          <div id="join-box"></div>
          ${DB.sync.error ? `<p style="color:var(--red);font-size:13px;margin-top:12px">Firebase: ${esc(DB.sync.error)}</p>` : ''}
        </div>
      </div>`;
    $('#f').onsubmit = async e => {
      e.preventDefault();
      const u = e.target.u.value.trim(), p = e.target.p.value;
      if (!u) return;
      if (pwProblem(p)) return toast(pwProblem(p), 'err');
      if (u.includes('@')) return toast('اسم المستخدم لا يحتوي @ (البريد مخصص لحسابات الخدمة من Firebase)', 'err');
      await DB.put('users', { UserName: u, PassHash: await hashPw(u, p), Role: 'Admin' });
      toast('تم انشاء حساب المدير — سجل الدخول به');
      render();
    };
    $('#imp').onchange = e => importBackup(e.target.files[0], false).then(render);
    $('#demo-btn').onclick = () => seedDemoData();
    $('#join-btn').onclick = () => firebaseConnectForm($('#join-box'), async st => {
      if (!st.connected) return;
      toast('تم الربط — جاري تنزيل البيانات…', 'info');
      await DB.syncNow(); await loadSettings();
      const n = (await DB.all('users')).length;
      toast(n ? `تم تنزيل البيانات (${(await DB.all('patients')).length} مريض). سجل الدخول بحسابك المعتاد.` : 'تم الربط لكن المشروع فارغ — انشئ حساب المدير');
      render();
    }, { compact: true });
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
              <input name="u" autocomplete="username" required autocapitalize="off" spellcheck="false" placeholder="اكتب اسم المستخدم" dir="auto"></div>
            <div class="field"><label>كلمة السر</label>
              <div class="pw-wrap"><input name="p" type="password" autocomplete="current-password" required placeholder="ادخل كلمة السر">
              <button type="button" class="pw-toggle" title="اظهار / اخفاء">${ICO.eye}</button></div>
            </div>
            <button class="btn" style="width:100%;padding:10px">الدخول الى النظام</button>
          </form>
          ${DB.cloud && DB.sync.needsLogin ? '<p class="tiny" style="color:var(--amber);margin-top:12px">المزامنة متوقفة حتى يعيد المدير تسجيل الدخول لحساب Firebase. العمل محلياً مستمر.</p>' : ''}
        </div>
      </div>`;
    void users;
    $('#f').u.focus();
    $('#f').onsubmit = async e => {
      e.preventDefault();
      const u = e.target.u.value.trim(), p = e.target.p.value;
      const wait = Throttle.wait();
      if (wait) return toast(`محاولات خاطئة كثيرة — انتظر ${Math.ceil(wait / 1000)} ثانية`, 'err');
      if (u.includes('@')) {
        const btn = e.target.querySelector('button.btn'); btn.disabled = true;
        try {
          S.user = await serviceLogin(u, p);
          Throttle.ok(); Store.sset('rw.user', JSON.stringify(S.user)); Store.set('rw.lastUser', '');
          await audit(S.user.UserName, 'Successful Login');
          reloadDictionary().catch(() => {});
          const n = ErrLog.unseen(); if (n) setTimeout(() => toast(`تنبيه صيانة: ${n} خطأ جديد — صفحة الصيانة`, 'err'), 600);
          if (S.user.Offline) setTimeout(() => toast('دخول بدون انترنت (آخر دخول متصل على هذا الجهاز). المزامنة ستتم عند عودة الاتصال.', 'info'), 300);
          location.hash = 'maintenance'; render();
        } catch (er) {
          btn.disabled = false;
          await audit(u, 'Failed Login'); const t = Throttle.fail();
          toast(t.until && t.until > Date.now() ? `محاولات خاطئة كثيرة — تم القفل ${Math.ceil((t.until - Date.now()) / 1000)} ثانية` : errMsg(er), 'err');
          e.target.p.value = '';
        }
        return;
      }
      const rec = await DB.get('users', u);
      if (await verifyPw(rec, p)) {
        Throttle.ok();
        S.user = { UserName: rec.UserName, Role: rec.Role };
        Store.sset('rw.user', JSON.stringify(S.user));
        Store.set('rw.lastUser', '');
        await audit(u, 'Successful Login');
        reloadDictionary().catch(() => {});
        if (rec.Role === 'Service') { const n = ErrLog.unseen(); if (n) setTimeout(() => toast(`تنبيه صيانة: ${n} خطأ جديد — صفحة الصيانة`, 'err'), 600); }
        location.hash = 'home'; render();
      } else {
        await audit(u, 'Failed Login');
        const t = Throttle.fail();
        toast(t.until && t.until > Date.now() ? `محاولات خاطئة كثيرة — تم القفل ${Math.ceil((t.until - Date.now()) / 1000)} ثانية` : 'اسم المستخدم او كلمة السر غير صحيحة', 'err');
        e.target.p.value = ''; e.target.p.focus();
      }
    };
  };

  /* ================= Home Dashboard ================= */
  routes.home = async function () {
    if (!isAdmin()) return memberHome();
    const pts = await DB.all('patients');
    const t = today();
    const pk = curPeriod();
    const todays = pts.filter(p => p.DT === t).sort((a, b) => a.PID - b.PID);
    const pend = todays.filter(p => p.State !== 'Completed');
    const done = todays.filter(p => p.State === 'Completed');
    const pct = todays.length ? Math.round((done.length / todays.length) * 100) : 0;
    const todayRev = todays.reduce((s, p) => s + (+p.PRICE || 0), 0);
    const monthRows = Acct.inPeriod(pts, pk);
    const ms = Acct.summarize(monthRows, { trackPayments: S.settings.trackPayments });
    const period = await Acct.getPeriod(pk);
    const periods = await Acct.listPeriods();
    const lastClosed = periods.find(x => x.Status === 'Closed');
    const openPast = periods.filter(x => x.PeriodKey < pk && x.Status !== 'Closed').length;
    const recent = pts.filter(p => p.State === 'Completed').sort((a, b) => String(b._updatedAt || b.PRINTDATE || b.DT).localeCompare(String(a._updatedAt || a.PRINTDATE || a.DT))).slice(0, 6);

    // daily examinations of the current month (simple bar chart)
    const { StartDate, EndDate } = Acct.periodBounds(pk);
    const days = []; for (let d = 1; d <= +EndDate.slice(8); d++) days.push(`${pk}-${pad(d)}`);
    const perDay = days.map(d => ({ d, n: monthRows.filter(p => p.DT === d).length, s: monthRows.filter(p => p.DT === d).reduce((x, p) => x + (+p.PRICE || 0), 0) }));
    const maxN = Math.max(1, ...perDay.map(x => x.n));

    const tiles = [
      ['new', 'plus', 'مريض جديد', 'تسجيل فحص وطباعة الوصل'],
      ['today', 'today', 'مرضى اليوم', `${pend.length} بانتظار التقرير`],
      ['all', 'all', 'كل المرضى', 'التصفية، الاحصائيات والتصدير'],
      ['search', 'search', 'البحث في النظام', 'بالاسم، الهاتف او التسلسل'],
      ['password', 'key', 'تغير كلمة السر', 'تحديث بيانات الحساب'],
    ];
    if (isAdmin()) tiles.push(['accounting', 'chart', 'المحاسبة', 'ملخصات مالية يومية وشهرية وسنوية']);
    if (canViewArchive()) tiles.push(['closing', 'archive', 'إغلاق الشهر والأرشيف', `الشهر الحالي: ${STATUS_AR[(period && period.Status) || 'Open']}`]);
    tiles.push(['library', 'book', 'المكتبة المرجعية', 'تقارير مرجعية وكل التقارير المحفوظة']);
    if (isAdmin()) tiles.push(['templates', 'print', 'قوالب الطباعة', 'تصميم التقرير والوصل والفاتورة']);
    if (isAdmin()) tiles.push(['admin', 'admin', 'ادوات النظام', 'المستخدمين، القاموس، الاعدادات والنسخ']);

    const queueRows = [...pend, ...done].slice(0, 8);
    const stat = (ico, cls, label, val, extra = '') => `<div class="stat"><div class="stat-ico ${cls}">${ICO[ico]}</div><div class="stat-body"><div class="stat-label">${label}</div><div class="stat-val num">${val}</div>${extra}</div></div>`;
    view().innerHTML = `
      ${S.migrationError && isAdmin() ? `<div class="alert err">${ICO.lock} <div><b>تعذر اكمال ترقية قاعدة البيانات</b><br>${esc(S.migrationError)}</div></div>` : ''}
      <div class="hero-card">
        <div class="hero-info">
          <img class="hero-logo" src="${IMG.logo}" alt="">
          <div>
            <h1>${esc(S.settings.hospitalName)}</h1>
            <p>${esc(S.settings.hospitalUnit)} — تاريخ اليوم: <span class="num">${fmtDate(t)}</span> · الفترة المحاسبية: <b>${esc(Acct.periodName(pk))}</b></p>
          </div>
        </div>
        <div class="hero-actions">
          <a href="#new" class="hero-btn">+ تسجيل مريض جديد</a>
          <a href="#today" class="hero-btn outline">قائمة مرضى اليوم (${todays.length})</a>
        </div>
      </div>

      <h2 class="section-title">اليوم</h2>
      <div class="stats">
        ${stat('today', '', 'مرضى / فحوصات اليوم', todays.length)}
        ${stat('clock', 'amber', 'تقارير بانتظار الكتابة', pend.length)}
        ${stat('check', 'green', `تقارير مكتملة (${done.length}/${todays.length})`, pct + '%', `<div class="progress-bar"><span style="width:${pct}%"></span></div>`)}
        ${isAdmin() ? stat('wallet', 'teal', 'المبلغ المفوتر اليوم', `${money(todayRev)} <small>${esc(S.settings.currency)}</small>`) : ''}
      </div>

      <h2 class="section-title">الشهر الحالي — ${esc(Acct.periodName(pk))} <span class="badge ${period && period.Status === 'Closed' ? 'fb' : 'local'}">${STATUS_AR[(period && period.Status) || 'Open']}</span></h2>
      <div class="stats">
        ${stat('all', '', 'فحوصات الشهر', ms.TotalExaminations)}
        ${stat('check', 'green', 'تقارير مكتملة', ms.CompletedReports)}
        ${stat('clock', 'amber', 'بانتظار التقرير', ms.PendingReports)}
        ${isAdmin() ? stat('wallet', 'teal', 'المبلغ المفوتر للشهر', `${money(ms.TotalRevenue)} <small>${esc(S.settings.currency)}</small>`, `<small class="muted">MRI ${money(ms.TotalMRI)} · CT ${money(ms.TotalCT)}</small>`) : ''}
      </div>

      <div class="dash-grid">
        <div class="card">
          <h2>الفحوصات اليومية خلال ${esc(Acct.periodName(pk))}</h2>
          <div class="bar-chart" role="img" aria-label="عدد الفحوصات لكل يوم">
            ${perDay.map(x => `<div class="bc-col ${x.d === t ? 'today' : ''}" title="${fmtDate(x.d)}: ${x.n} فحص${isAdmin() ? ' — ' + money(x.s) : ''}"><span style="height:${Math.round((x.n / maxN) * 100)}%"></span><i>${+x.d.slice(8)}</i></div>`).join('')}
          </div>
        </div>
        <div class="card">
          <h2>حالة الأرشيف الشهري</h2>
          <div class="kv"><span>الفترة الحالية</span><b>${esc(Acct.periodName(pk))} — ${STATUS_AR[(period && period.Status) || 'Open']}</b></div>
          <div class="kv"><span>آخر شهر مغلق</span><b>${lastClosed ? `${esc(lastClosed.PeriodName)} <small class="muted">(${fmtTs((lastClosed.ClosedAt || '').replace('Z', '').slice(0, 19))} — ${esc(lastClosed.ClosedBy || '')})</small>` : 'لا يوجد بعد'}</b></div>
          <div class="kv"><span>اشهر سابقة غير مغلقة</span><b class="${openPast ? 'warn-txt' : ''}">${openPast}</b></div>
          ${canViewArchive() ? '<a class="btn small ghost" href="#closing" style="margin-top:10px">فتح صفحة الاغلاق والأرشيف</a>' : ''}
        </div>
        <div class="card">
          <h2>آخر التقارير المكتملة</h2>
          ${recent.length ? recent.map(p => `<a class="recent-row" href="#write/${p.PID}"><b>${esc(p.PName)}</b><span class="muted">${esc(p.TestType)} · ${fmtDate(p.DT)}</span></a>`).join('') : '<p class="muted">لا توجد تقارير بعد</p>'}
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
          <th>الرقم الشهري</th><th>اسم المريض</th><th>العمر</th><th>الطبيب</th><th>الفحص</th><th>الحالة</th><th>الاجراءات</th>
        </tr></thead><tbody>
          ${queueRows.map(p => `<tr>
            <td class="num"><b>${p.MonthlyNumber ?? '-'}</b> <small class="muted">${p.PID}</small></td>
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

  /* Simplified start page for the Member role */
  async function memberHome() {
    const pts = await DB.all('patients');
    const t = today();
    const todays = pts.filter(p => p.DT === t).sort((a, b) => a.PID - b.PID);
    const pend = todays.filter(p => p.State !== 'Completed');
    view().innerHTML = `
      <div class="hero-card">
        <div class="hero-info"><img class="hero-logo" src="${IMG.logo}" alt="">
          <div><h1>${esc(S.settings.hospitalName)}</h1><p>اهلاً ${esc(S.user.UserName)} — تاريخ اليوم: <span class="num">${fmtDate(t)}</span></p></div></div>
      </div>
      <div class="tiles member-tiles">
        <a class="tile" href="#new"><div class="tile-ico">${ICO.plus}</div><div class="tile-txt">تسجيل مريض جديد<small>تسجيل الفحص وطباعة الوصل</small></div></a>
        <a class="tile" href="#today"><div class="tile-ico">${ICO.today}</div><div class="tile-txt">كتابة تقارير اليوم<small>${pend.length} تقرير بانتظار الكتابة من ${todays.length}</small></div></a>
        <a class="tile" href="#search"><div class="tile-ico">${ICO.search}</div><div class="tile-txt">البحث عن تقرير سابق<small>بالاسم، الهاتف، التسلسل او نص التقرير</small></div></a>
        <a class="tile" href="#library"><div class="tile-ico">${ICO.book}</div><div class="tile-txt">المكتبة المرجعية<small>تقارير مرجعية MRI · CT · US · X-RAY</small></div></a>
      </div>
      <div class="card" style="padding:0;overflow:hidden">
        <div class="row" style="padding:14px 16px;border-bottom:1px solid var(--border)"><h2 style="margin:0">تقارير اليوم بانتظار الكتابة (${pend.length})</h2></div>
        ${pend.length ? `<div style="overflow-x:auto"><table class="list"><thead><tr><th>الرقم الشهري</th><th>اسم المريض</th><th>الطبيب</th><th>الفحص</th><th></th></tr></thead><tbody>
          ${pend.map(p => `<tr><td class="num"><b>${p.MonthlyNumber ?? '-'}</b></td><td><b>${esc(p.PName)}</b></td><td>${esc(p.Dname)}</td>
            <td><span class="exam-tag ${(p.TestType || '').toLowerCase()}">${esc(p.TestType)}</span> ${esc(p.Contrast)}</td>
            <td class="actions-cell"><a class="btn small" href="#write/${p.PID}">كتابة التقرير</a><button class="btn small ghost" data-receipt="${p.PID}">وصل</button></td></tr>`).join('')}
        </tbody></table></div>` : `<div class="empty-state">${ICO.check}<p>لا توجد تقارير معلقة اليوم.</p></div>`}
      </div>`;
    bindPrintButtons();
  }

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
        <h1>${isNew ? 'اضافة معلومات المريض' : `تعديل بيانات المريض <span class="badge num">#${esc(p.MonthlyNumber ?? p.PID)}</span>`}</h1>
        <a class="btn small ghost" href="javascript:history.back()">رجوع</a>
      </div>
      <div id="period-alert"></div>
      <form id="f" autocomplete="off" novalidate>
        <div class="card">
          <h2>1. البيانات الشخصية للمريض</h2>
          <div class="grid">
            <div class="field"><label>الرقم الشهري ${isNew ? '<span class="badge local">يحجز عند الحفظ</span>' : ''}</label>
              <div class="monthly-no"><b id="mn-val" class="num">${esc(p.MonthlyNumber ?? '-')}</b><span id="mn-period">${esc(Acct.periodName(p.PeriodKey || Acct.periodKeyOf(p.DT)))}</span></div></div>
            <div class="field"><label>التسلسل الدائم (PID)</label><input name="PID" value="${esc(p.PID)}" readonly class="ltr num"></div>
            <div class="field"><label>تاريخ الفحص</label><input name="DT" type="date" value="${esc(p.DT)}" required></div>
            <div class="field" style="grid-column: span 2"><label>اسم المريض الكامل *</label><input name="PName" value="${esc(p.PName)}" required placeholder="الاسم الثلاثي للمريض"><small class="field-err" data-for="PName"></small></div>
            <div class="field"><label>العمر</label><input name="PAGE" value="${esc(p.PAGE)}" inputmode="numeric" placeholder="مثال: 35"><small class="field-err" data-for="PAGE"></small></div>
            <div class="field">
              <label>الجنس</label>
              <input type="hidden" name="PSEX" value="${esc(p.PSEX)}">
              <div class="seg-group" data-seg="PSEX">
                ${['ذكر', 'انثى'].map(g => `<button type="button" class="seg-btn ${p.PSEX === g ? 'active' : ''}" data-val="${g}">${g}</button>`).join('')}
              </div>
            </div>
            <div class="field"><label>رقم الهاتف</label><input name="PHONE" value="${esc(p.PHONE)}" class="ltr num" inputmode="tel" placeholder="07xxxxxxxxx"><small class="field-err" data-for="PHONE"></small></div>
            <div class="field"><label>اسم الطبيب المحول</label><input name="Dname" value="${esc(p.Dname)}" list="dl-doc" placeholder="اختر او اكتب اسم الطبيب"></div>
          </div>
          <div id="dup-box"></div>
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
              <input name="PRICE" type="number" value="${esc(p.PRICE)}" min="0" class="num"><small class="field-err" data-for="PRICE"></small>
            </div>
            ${st.trackPayments ? `<div class="field"><label>المبلغ المستلم فعلياً (${esc(st.currency)})</label><input name="PAID" type="number" min="0" class="num" value="${esc(p.PAID ?? '')}" placeholder="اتركه فارغاً اذا لم يُستلم"></div>` : ''}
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
            ${!isNew ? `<a class="btn ghost" href="#write/${p.PID}">فتح التقرير</a>` : ''}
            <span class="spacer"></span>
            <a class="btn ghost" href="javascript:history.back()">رجوع</a>
          </div>
        </div>
      </form>`;

    const f = $('#f');
    let priceTouched = !isNew;
    let locked = false;
    const periodOf = () => Acct.periodKeyOf(f.DT.value || p.DT);
    const refreshPeriod = async () => {
      const key = periodOf();
      const per = await Acct.getPeriod(key);
      const closed = per && per.Status === 'Closed';
      $('#mn-period').textContent = Acct.periodName(key);
      if (isNew) {
        const pv = await previewNumber(f.DT.value);
        $('#mn-val').textContent = pv.n; f.PID.value = pv.pid;
      }
      locked = !!closed;
      $('#period-alert').innerHTML = closed ? `<div class="alert warn">${ICO.lock}<div><b>${isNew ? 'لا يمكن التسجيل في هذا التاريخ' : 'سجل للقراءة فقط'}</b><br>
        شهر ${esc(Acct.periodName(key))} مغلق محاسبياً${per.ClosedBy ? ` (اغلقه ${esc(per.ClosedBy)})` : ''}. ${isAdmin() ? 'يمكنك اعادة فتحه من صفحة اغلاق الشهر.' : 'راجع المدير لاعادة فتحه.'}
        ${isNew ? '' : '<br>يمكن مع ذلك كتابة التقرير الطبي الناقص من شاشة التقرير.'}</div></div>`
        : (isNew && key < curPeriod() ? `<div class="alert info">تسجيل بتاريخ في شهر سابق (${esc(Acct.periodName(key))}) — سيتم تسجيل ذلك في سجل التدقيق.</div>` : '');
      $$('input:not([readonly]),select,textarea', f).forEach(x => { x.disabled = locked && !(isNew && x.name === 'DT'); });
      $$('.seg-btn,.chip', f).forEach(x => { x.disabled = locked; });
      $$('button[data-do="save"],button[data-do="print"],button[data-do="report"],#del-btn', f).forEach(x => { x.disabled = locked; });
      if (!isNew && locked) { const pr = $$('button[data-do="print"]', f)[0]; if (pr) { pr.disabled = false; pr.dataset.do = 'reprint'; pr.innerHTML = `${ICO.print} طباعة الوصل`; } }
    };

    /* duplicate patient warning */
    const all2 = all;
    const checkDup = () => {
      const ph = digits(f.PHONE.value), nm = normName(f.PName.value);
      if (!ph && nm.length < 5) { $('#dup-box').innerHTML = ''; return []; }
      const hits = all2.filter(x => x.PID !== p.PID && ((ph.length >= 9 && digits(x.PHONE) === ph) || (nm.length >= 5 && normName(x.PName) === nm)))
        .sort((a, b) => String(b.DT).localeCompare(String(a.DT)));
      const sameDay = hits.filter(x => x.DT === f.DT.value);
      $('#dup-box').innerHTML = hits.length ? `<div class="alert ${sameDay.length ? 'warn' : 'info'}"><div>
        <b>${sameDay.length ? 'تنبيه: يوجد مريض بنفس الاسم/الهاتف مسجل في نفس اليوم' : `مريض سابق بنفس الاسم او الهاتف (${hits.length})`}</b>
        <div class="dup-list">${hits.slice(0, 5).map(x => `<a href="#edit/${x.PID}" target="_self">${esc(x.PName)} · ${fmtDate(x.DT)} · ${esc(x.TestType)} ${esc(x.Contrast)} · <span class="num">${esc(x.PHONE)}</span></a>`).join('')}</div>
        </div></div>` : '';
      return sameDay;
    };
    f.PHONE.addEventListener('change', checkDup); f.PName.addEventListener('change', checkDup);

    const setErr = (name, msg) => { const el = $(`.field-err[data-for="${name}"]`, f); if (el) el.textContent = msg || ''; if (f[name]) f[name].classList.toggle('invalid', !!msg); };
    const validate = () => {
      let ok = true;
      ['PName', 'PAGE', 'PHONE', 'PRICE'].forEach(k => setErr(k, ''));
      if (f.PName.value.trim().length < 2) { setErr('PName', 'اسم المريض مطلوب'); ok = false; }
      const age = f.PAGE.value.trim();
      if (age && !/^\d{1,3}(\s*(سنة|شهر|يوم|y|m|d))?$/i.test(age)) setErr('PAGE', 'تأكد من العمر (رقم)');
      if (age && /^\d+$/.test(age) && +age > 130) { setErr('PAGE', 'العمر غير منطقي'); ok = false; }
      const ph = f.PHONE.value.trim();
      if (ph && !/^0?7\d{9}$/.test(ph.replace(/[\s-]/g, ''))) setErr('PHONE', 'رقم الهاتف لا يطابق الصيغة 07xxxxxxxxx (تحذير فقط)');
      if (f.PRICE.value === '' || +f.PRICE.value < 0) { setErr('PRICE', 'السعر مطلوب ولا يكون سالباً'); ok = false; }
      if (!f.DT.value) ok = false;
      return ok;
    };
    const priceTag = $('#price-tag');
    const updatePriceTag = () => {
      priceTag.textContent = priceTouched ? 'يدوي' : 'تلقائي';
      priceTag.className = 'badge ' + (priceTouched ? 'fb' : 'local');
    };
    const autoPrice = () => {
      if (priceTouched) return;
      const v = st.prices[`${f.TestType.value}|${f.Contrast.value}`];
      f.PRICE.value = v != null ? v : '';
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

    if (isNew) { autoPrice(); f.DT.onchange = refreshPeriod; }
    else { updatePriceTag(); f.DT.onchange = refreshPeriod; }
    await refreshPeriod();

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
        if (await Acct.isClosed(p.PeriodKey || Acct.periodKeyOf(p.DT))) return toast('لا يمكن حذف مريض ضمن شهر مغلق', 'err');
        await DB.del('patients', p.PID);
        await Acct.log({ user: S.user.UserName, action: 'Patient deleted', period: p.PeriodKey || Acct.periodKeyOf(p.DT), recordId: p.PID, description: `${p.PName} — ${p.TestType} ${p.Contrast} — ${p.PRICE}` });
        toast('تم حذف سجل المريض');
        go('all');
      };
    }

    f.onreset = () => setTimeout(async () => {
      f.DT.value = today();
      $('#dup-box').innerHTML = ''; await refreshPeriod();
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

    let saving = false;
    f.onsubmit = async e => {
      e.preventDefault();
      if (saving) return;
      if (action === 'reprint') return printReceipt(p);
      if (locked) return toast('هذا الشهر مغلق محاسبياً', 'err');
      if (!validate()) { toast('يرجى تصحيح الحقول المؤشرة', 'err'); const bad = $('.invalid', f); if (bad) bad.focus(); return; }
      if (isNew && checkDup().length) {
        const ok = await showModal({ title: 'مريض مكرر محتمل', message: 'يوجد مريض بنفس الاسم او الهاتف مسجل في نفس اليوم. هل تريد تسجيله مرة اخرى (فحص اضافي)؟', confirmText: 'نعم، سجل فحصاً جديداً' });
        if (!ok) return;
      }
      const rec = { ...p };
      ['DT', 'PName', 'PAGE', 'PSEX', 'PHONE', 'Dname', 'TestType', 'Contrast', 'Testeer', 'Notess'].forEach(k => { rec[k] = f[k].value.trim(); });
      rec.PRICE = Number(f.PRICE.value) || 0;
      if (f.PAID) rec.PAID = f.PAID.value === '' ? '' : Number(f.PAID.value);
      saving = true;
      let saved;
      try {
        if (isNew) {
          saved = await Acct.registerPatient(rec, S.user.UserName, { today: today() });
        } else {
          rec.UpdatedBy = S.user.UserName;
          const info = await Acct.checkEdit(p, rec);
          await DB.put('patients', rec);
          await Acct.logEdit(p, rec, S.user.UserName, info);
          saved = rec;
        }
      } catch (err) { saving = false; return toast(errMsg(err), 'err'); }
      saving = false;
      await refreshNavBadge();
      toast(isNew ? `تم الحفظ — الرقم الشهري ${saved.MonthlyNumber} (${Acct.periodName(saved.PeriodKey)})${saved.SeqProvisional ? ' — رقم مؤقت (بدون اتصال)' : ''}` : 'تم حفظ التعديلات');
      const rec2 = saved;
      if (action === 'print') await printReceipt(rec2);
      if (action === 'report') return go('write/' + rec2.PID);
      if (isNew) f.reset();
      else if (action === 'save') history.back();
    };
  }

  routes.new = async function () {
    const pv = await previewNumber();
    await patientForm({
      PID: pv.pid, MonthlyNumber: pv.n, PeriodKey: pv.key, DT: today(), PName: '', PAGE: '', PSEX: '', PHONE: '', Dname: '',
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

  /* ================= Report Editor (WriteReport) — smart writing workspace ================= */
  const LEVEL_AR = { error: 'خطأ', warning: 'تحذير', suggestion: 'اقتراح', info: 'معلومة', unverified: 'غير موجود في القاموس' };
  const LEVEL_GROUP = { error: 'error', warning: 'warning', suggestion: 'suggestion', info: 'info', unverified: 'info' };
  const SPELL_CODES = new Set(['spelling', 'spelling-ar', 'missing-space', 'learned-close', 'unknown']);
  const FONTS = ['Times New Roman', 'Georgia', 'Arial', 'Calibri', 'Tahoma', 'Segoe UI', 'Cairo', 'Traditional Arabic'];
  const SIZES = [['1', '10'], ['2', '13'], ['3', '16'], ['4', '18'], ['5', '24'], ['6', '32']];
  const HL_COLORS = [['#fff176', 'اصفر'], ['#b9f6ca', 'اخضر'], ['#b3e5fc', 'ازرق'], ['#f8bbd0', 'وردي'], ['#ffe0b2', 'برتقالي'], ['#e1bee7', 'بنفسجي']];
  const SYMBOLS = ['°', '±', '×', 'µ', '≤', '≥', '<', '>', '≈', '~', '→', '←', '↑', '↓', '½', '¼', '²', '³', '•', '✓', '✗', '‰', '%', '…', 'Ø', 'α', 'β', 'Δ', '«', '»'];
  const SECTIONS = ['CLINICAL DATA', 'TECHNIQUE', 'COMPARISON', 'FINDINGS', 'IMPRESSION', 'RECOMMENDATION', 'CONCLUSION'];
  const HL_OK = typeof Highlight !== 'undefined' && window.CSS && CSS.highlights;

  function cleanPastedHtml(html) {
    const doc = new DOMParser().parseFromString(`<div>${sanitize(html)}</div>`, 'text/html');
    const root = doc.body.firstChild;
    $$('*', root).forEach(n => {
      const keep = { FONT: ['color'], A: [], SPAN: [], DIV: ['dir'], P: ['dir'] }[n.tagName] || [];
      for (const a of Array.from(n.attributes)) if (!keep.includes(a.name)) n.removeAttribute(a.name);
      if (/^(O:P|XML|META|TITLE)$/i.test(n.tagName)) n.remove();
    });
    return root.innerHTML.replace(/<!--[\s\S]*?-->/g, '');
  }

  routes.write = async function (pid) {
    const p = await DB.get('patients', Number(pid));
    if (!p) { view().innerHTML = '<div class="card">المريض غير موجود</div>'; return; }
    const st = S.settings;
    const key = p.PeriodKey || Acct.periodKeyOf(p.DT);
    const period = await Acct.getPeriod(key);
    const closed = period && period.Status === 'Closed';
    const readOnly = closed && st.allowReportsInClosedPeriod === false;

    const tpls = S.settings.templates || [];
    const qKey = `Q-${p.PID}`;
    const qh = (await DB.get('reportQualityHistory', qKey)) || { id: qKey, PID: p.PID, Dismissed: [], History: [] };
    const dismissed = new Set(qh.Dismissed || []);
    let sideTab = Store.get('rw.sideTab', 'lib');
    let libMode = Store.get('rw.libMode', 'sent') === 'full' ? 'full' : 'sent';
    const sideW = +Store.get('rw.sideW', '420');

    view().innerHTML = `
      <div class="page-head">
        <h1>كتابة التقرير <span class="badge num" title="PID ${esc(p.PID)}">#${esc(p.MonthlyNumber ?? p.PID)}</span></h1>
        <div class="row">
          <button class="btn small ghost ws-toggle" id="tg-info" title="اظهار / اخفاء لوحة بيانات المريض">👤 بيانات المريض</button>
          <button class="btn small ghost ws-toggle" id="tg-side" title="اظهار / اخفاء المساعد والمعاينة">💡 المساعد</button>
          <button class="btn small soft" id="tg-wide" title="توسيع مساحة الكتابة (اخفاء اللوحتين)">⇔ توسيع مساحة الكتابة</button>
          <button class="btn small ghost" id="focus-btn" title="وضع الكتابة بملء الشاشة (Ctrl+Shift+F)">⛶ ملء الشاشة</button>
          <a class="btn small ghost" href="javascript:history.back()">رجوع</a>
        </div>
      </div>
      ${closed ? `<div class="alert ${readOnly ? 'warn' : 'info'}">${ICO.lock}<div><b>شهر ${esc(Acct.periodName(key))} مغلق محاسبياً.</b>
        ${readOnly ? ' التقرير للقراءة فقط حسب الاعدادات.' : ' يمكن اكمال نص التقرير، وكل تعديل يسجل في سجل التدقيق. البيانات المالية مقفلة.'}</div></div>` : ''}

      <div class="mobile-tabs" id="m-tabs">
        <button data-p="info">المريض</button><button data-p="editor" class="active">المحرر</button><button data-p="assist">المساعد</button><button data-p="preview">معاينة A4</button><button data-p="lib">📚 المرجع</button>
      </div>

      <div class="ws3 layout-${esc(st.editorLayout || '3col')}" id="ws" style="--side-w:${sideW}px" data-mpanel="editor">
        <aside class="ws-info panel-info">
          <div class="pi-list">
            <div><span>اسم المريض</span><b>${esc(p.PName)}</b></div>
            <div><span>العمر / الجنس</span><b>${esc(p.PAGE || '-')} ${p.PSEX ? '· ' + esc(p.PSEX) : ''}</b></div>
            <div><span>الطبيب المحول</span><b>${esc(p.Dname || '-')}</b></div>
            <div><span>تاريخ الفحص</span><b class="num">${fmtDate(p.DT)}</b></div>
            <div><span>الفحص</span><b><span class="exam-tag ${(p.TestType || '').toLowerCase()}">${esc(p.TestType)}</span> ${esc(contrastLabel(p.Contrast))}</b></div>
            <div><span>الرقم الشهري / PID</span><b class="num">${esc(p.MonthlyNumber ?? '-')} / ${esc(p.PID)}</b></div>
            ${p.Notess ? `<div><span>الملاحظات</span><b>${esc(p.Notess)}</b></div>` : ''}
            <div><span>الحالة</span><b><span id="status-pill" class="pill ${esc(p.State)}">${p.State === 'Completed' ? 'مكتمل' : 'بانتظار التقرير'}</span></b></div>
            <div><span>الطباعة</span><b id="print-meta" class="muted">${p.PRINTDATE ? `طبع ${fmtDate(p.PRINTDATE)} ${esc(p.PRINTTIME)}` : 'لم يطبع بعد'}</b></div>
          </div>
          <div class="pi-tools">
            <label>القوالب الجاهزة</label>
            <select id="tpl"><option value="">— ادراج قالب —</option>${tpls.map((t, i) => `<option value="${i}">${esc(t.name)}</option>`).join('')}</select>
            <button class="btn small ghost" id="tpl-save" ${readOnly ? 'disabled' : ''}>حفظ النص كقالب</button>
            <label>نسخ من تقرير مريض آخر</label>
            <div class="row" style="flex-wrap:nowrap"><input id="copy-pid" placeholder="PID" class="ltr num" style="min-width:0;flex:1"><button class="btn small ghost" id="copy-btn" ${readOnly ? 'disabled' : ''}>نسخ</button></div>
            <a class="btn small ghost" href="#edit/${p.PID}">تعديل بيانات المريض</a>
            <button class="btn small ghost" id="receipt">${ICO.print} طباعة الوصل</button>
            <label>📷 صور الفحص (تطبع مع التقرير) <span id="ph-count" class="badge num"></span></label>
            <div id="ph-list" class="ph-list"></div>
            <label class="btn small ghost ${readOnly ? 'hidden' : ''}">＋ اضافة صور<input type="file" id="ph-add" accept="image/*" multiple hidden></label>
            <p class="muted tiny" style="margin:0">او الصق صورة (Ctrl+V) داخل المحرر لاضافتها هنا</p>
            <label>التوقيع</label>
            <div id="sig-state" class="tiny"></div>
          </div>
        </aside>

        <section class="ws-editor panel-editor">
          <div class="editor-shell">
            <div class="toolbar" id="tb">
              <select id="ffont" title="نوع الخط">${FONTS.map(f => `<option ${f === st.editorFont ? 'selected' : ''} style="font-family:'${f}'">${f}</option>`).join('')}</select>
              <select id="fsize" title="حجم الخط"><option value="">الحجم</option>${SIZES.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>
              <span class="fs-step"><button type="button" id="fs-dn" title="تصغير الخط: للنص المحدد، او لنص المحرر على الشاشة اذا لم يحدد شيء">A−</button><span id="fs-val" class="num" title="حجم خط المحرر على الشاشة"></span><button type="button" id="fs-up" title="تكبير الخط: للنص المحدد، او لنص المحرر على الشاشة اذا لم يحدد شيء">A+</button></span>
              <span class="tb-sep"></span>
              <button data-c="bold" title="عريض (Ctrl+B)"><b>B</b></button>
              <button data-c="italic" title="مائل (Ctrl+I)"><i>I</i></button>
              <button data-c="underline" title="تسطير (Ctrl+U)"><u>U</u></button>
              <button class="swatch" data-c="foreColor" data-v="#0072BC" title="ازرق طبي" style="background:#0072BC"></button>
              <button class="swatch" data-c="foreColor" data-v="#000000" title="اسود" style="background:#000000"></button>
              <button class="swatch" data-c="foreColor" data-v="#C00000" title="احمر" style="background:#C00000"></button>
              <input type="color" id="color" value="#0072bc" title="لون مخصص">
              <span class="tb-sep"></span>
              <button data-c="justifyLeft" title="محاذاة يسار">⇤</button>
              <button data-c="justifyCenter" title="توسيط">≡</button>
              <button data-c="justifyRight" title="محاذاة يمين">⇥</button>
              <button data-c="justifyFull" title="ضبط">☰</button>
              <button data-c="indent" title="زيادة المسافة البادئة">⇥|</button>
              <button data-c="outdent" title="انقاص المسافة البادئة">|⇤</button>
              <button data-c="insertUnorderedList" title="قائمة نقطية">•</button>
              <button data-c="insertOrderedList" title="قائمة مرقمة">1.</button>
              <span class="tb-sep"></span>
              <button data-dir="ltr" title="فقرة من اليسار لليمين (انكليزي)">LTR</button>
              <button data-dir="rtl" title="فقرة من اليمين لليسار (عربي)">RTL</button>
              <span class="tb-sep"></span>
              <button data-c="undo" title="تراجع (Ctrl+Z)">↶</button>
              <button data-c="redo" title="اعادة (Ctrl+Y)">↷</button>
              <button id="find-btn" title="بحث واستبدال (Ctrl+F / Ctrl+H)">🔍</button>
              <button data-c="copy" title="نسخ">⧉</button>
              <button id="paste-plain" title="لصق كنص عادي بدون تنسيق">📋</button>
              <button data-c="removeFormat" title="ازالة التنسيق">⌫</button>
              <span class="tb-break"></span>
              <select id="fblock" title="نمط الفقرة"><option value="">نمط الفقرة</option><option value="div">نص عادي</option><option value="h2">عنوان رئيسي</option><option value="h3">عنوان فرعي</option><option value="h4">عنوان صغير</option><option value="blockquote">ملاحظة بارزة</option></select>
              <button data-c="strikeThrough" title="يتوسطه خط"><s>S</s></button>
              <button data-c="superscript" title="نص علوي (مثل cm²)">x²</button>
              <button data-c="subscript" title="نص سفلي">x₂</button>
              <span class="tb-label" title="تظليل النص">🖍</span>
              ${HL_COLORS.map(([c, t]) => `<button class="swatch" data-c="hiliteColor" data-v="${c}" title="تظليل ${t}" style="background:${c}"></button>`).join('')}
              <label class="hl-pick" title="اختيار لون تظليل مخصص"><input type="color" id="hlcolor" value="${esc(Store.get('rw.hlColor', '#ffcc80'))}"><span>لون آخر</span></label>
              <button id="hl-last" title="تطبيق آخر لون تظليل مخصص" style="background:${esc(Store.get('rw.hlColor', '#ffcc80'))}" class="swatch hl-last"></button>
              <button data-c="hiliteColor" data-v="transparent" title="ازالة التظليل">⊘</button>
              <select id="lh" title="تباعد الاسطر"><option value="">تباعد الاسطر</option><option value="1">1.0</option><option value="1.15">1.15</option><option value="1.5">1.5</option><option value="2">2.0</option></select>
              <select id="tcase" title="حالة الاحرف للنص المحدد"><option value="">حالة الاحرف</option><option value="upper">ABC كبيرة</option><option value="lower">abc صغيرة</option><option value="title">Abc اول كل كلمة</option><option value="sentence">Abc. اول الجملة</option></select>
              <span class="tb-sep"></span>
              <div class="tb-dd"><button type="button" data-dd="dd-ins" title="ادراج">＋ ادراج ▾</button>
                <div class="tb-dd-menu hidden" id="dd-ins">
                  <button data-ins="table">▦ جدول…</button><button data-ins="row">اضافة صف للجدول</button><button data-ins="col">اضافة عمود للجدول</button><button data-ins="delrow">حذف صف من الجدول</button><button data-ins="delcol">حذف عمود من الجدول</button>
                  <hr><button data-ins="hr">― خط فاصل</button><button data-ins="pb">⤓ فاصل صفحة (للطباعة)</button>
                  <button data-ins="date">📅 تاريخ اليوم</button><button data-ins="time">🕒 الوقت الحالي</button><button data-ins="measure">📏 قياس __ × __ mm</button>
                  <hr><div class="dd-label">عناوين اقسام التقرير</div>
                  ${SECTIONS.map(x => `<button data-sec="${x}" class="ltr-inline">${x}:</button>`).join('')}
                </div></div>
              <div class="tb-dd"><button type="button" data-dd="dd-sym" title="رموز خاصة">Ω رموز ▾</button>
                <div class="tb-dd-menu sym hidden" id="dd-sym">${SYMBOLS.map(x => `<button data-sym="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
              <select id="zoom" title="تكبير عرض المحرر (لا يؤثر على الطباعة)"><option value="">العرض</option>${[80, 90, 100, 110, 125, 150].map(z => `<option value="${z}">${z}%</option>`).join('')}</select>
              <button id="clear-all" title="مسح كل نص التقرير">🗑</button>
            </div>
            <div class="findbar hidden" id="findbar">
              <input id="f-q" placeholder="بحث..." class="ltr">
              <input id="f-r" placeholder="استبدال بـ..." class="ltr">
              <label class="chk"><input type="checkbox" id="f-case"> حساسية الاحرف</label>
              <button class="btn small ghost" id="f-prev">▲</button><button class="btn small ghost" id="f-next">▼</button>
              <button class="btn small ghost" id="f-one">استبدال</button><button class="btn small ghost" id="f-all">استبدال الكل</button>
              <span id="f-cnt" class="muted num"></span><button class="btn small ghost" id="f-close">✕</button>
            </div>
            <div id="ed" class="editor" contenteditable="${readOnly ? 'false' : 'true'}" spellcheck="${st.browserSpellcheck ? 'true' : 'false'}"
              lang="${st.editorLang === 'ar' ? 'ar' : 'en'}" dir="${st.editorLang === 'ar' ? 'rtl' : 'ltr'}"
              style="font-family:'${esc(st.editorFont)}';font-size:${+st.editorFontSize || 16}px"></div>
            <div class="editor-statusbar">
              <span id="dirty-ind" class="dirty-dot">محفوظ</span>
              <span id="counts" class="num"></span>
              <span id="qa-ind" class="qa-ind"></span>
            </div>
            <div class="actions" style="margin:0;padding:12px 14px;border-top:1px solid var(--border);background:var(--surface)">
              <button class="btn" id="save" ${readOnly ? 'disabled' : ''}>${ICO.check} حفظ (Ctrl+S)</button>
              <button class="btn green" id="saveprint">${ICO.print} ${readOnly ? 'طباعة التقرير' : 'حفظ وطباعة التقرير'}</button>
              <button class="btn ghost" id="check-now">فحص التقرير</button>
              <span class="spacer"></span>
              <select id="rtpl" title="${isAdmin() ? 'قالب طباعة التقرير' : 'قالب الطباعة يحدده المدير'}" ${isAdmin() ? '' : 'disabled'}>${tplOptions('report', activeTpl('report').id)}</select>
              <button class="btn ghost" id="sign-btn" ${readOnly ? 'disabled' : ''} title="توقيع الطبيب مباشرة على هذا التقرير">✍ توقيع مباشر</button>
              <button class="btn ghost" id="pdf-btn" title="حفظ التقرير PDF في مجلد على الحاسوب">📄 حفظ PDF</button>
              <button class="btn ghost" id="send-btn" title="ارسال التقرير PDF الى رقم المريض">📤 ارسال للمريض</button>
            </div>
          </div>
        </section>

        <div class="ws-resizer" id="resizer" title="اسحب لتغيير العرض"></div>
        <aside class="ws-side">
          <div class="side-tabs" id="side-tabs">
            <button data-t="assist" class="${sideTab === 'assist' ? 'active' : ''}">المساعد الذكي <span id="qa-badge" class="tab-count num"></span></button>
            <button data-t="preview" class="${sideTab === 'preview' ? 'active' : ''}">معاينة A4</button>
            <button data-t="lib" class="${sideTab === 'lib' ? 'active' : ''}">✍ الجمل والمرجع</button>
          </div>
          <div class="side-body panel-assist ${sideTab === 'assist' ? '' : 'hidden'}" id="side-assist">
            <div class="qa-summary" id="qa-summary"></div>
            <div class="row" style="margin:8px 0">
              <button class="btn small ghost" id="fix-spaces" ${readOnly ? 'disabled' : ''}>اصلاح كل المسافات</button>
              <label class="chk"><input type="checkbox" id="show-unv" ${Store.get('rw.showUnv') === '1' ? 'checked' : ''}> اظهار الكلمات غير الموجودة في القاموس</label>
            </div>
            <div id="qa-list" class="qa-list"></div>
            <p class="muted tiny" id="spell-state"></p>
          </div>
          <div class="side-body panel-preview ${sideTab === 'preview' ? '' : 'hidden'}" id="side-preview"><div id="pv"></div></div>
          <div class="side-body panel-lib ${sideTab === 'lib' ? '' : 'hidden'}" id="side-lib">
            <div class="lib-filters">
              <select id="lb-mod" aria-label="نوع الفحص">${modOptions(RW_Library.normalizeModality(p.TestType))}</select>
              <select id="lb-reg" aria-label="المنطقة">${regOptions(hasText(p.RTXT) ? RW_Library.detectRegion(p.RTXT) : '')}</select>
              <input id="lb-q" class="ltr" placeholder="بحث: disc, fatty liver, fracture…">
              <label class="chk"><input type="checkbox" id="lb-fav"> ⭐ المفضلة</label>
            </div>
            <div class="lb-mode" id="lb-mode">
              <button data-m="sent" class="${libMode === 'sent' ? 'active' : ''}">✍ كتابة بالجمل</button>
              <button data-m="full" class="${libMode === 'full' ? 'active' : ''}">📄 تقارير كاملة</button>
            </div>
            <div id="lb-sent" class="lb-sent ${libMode === 'sent' ? '' : 'hidden'}"></div>
            <div id="lb-res" class="lb-res ${libMode === 'full' ? '' : 'hidden'}"></div>
          </div>
        </aside>
      </div>
      <div id="sp-menu" class="sp-menu hidden" role="menu"></div>
      <div id="ac-pop" class="ac-pop hidden" role="listbox" dir="ltr"></div>`;

    const ed = $('#ed');
    ed.innerHTML = sanitize(p.RTXT || '');
    try { document.execCommand('styleWithCSS', false, false); document.execCommand('defaultParagraphSeparator', false, 'div'); } catch (e) { /* ignore */ }

    let dirty = false, saving = false, lastSavedAt = null, findings = [], analysisTimer = null, previewTimer = null;
    let baseRec = p;          // record as last loaded/saved (for learning diff + conflict rev)
    S.dirtyGuard = () => dirty;

    /* ---------- direction: every block gets dir=auto unless set explicitly ---------- */
    const normalizeBlocks = () => {
      for (const n of Array.from(ed.childNodes)) {
        if (n.nodeType === 3 && n.nodeValue.trim()) { const d = document.createElement('div'); d.setAttribute('dir', 'auto'); ed.insertBefore(d, n); d.appendChild(n); }
        else if (n.nodeType === 1 && /^(DIV|P|UL|OL|H\d|BLOCKQUOTE)$/.test(n.tagName) && !n.hasAttribute('dir')) n.setAttribute('dir', 'auto');
      }
    };
    const currentBlock = () => {
      const sel = getSelection(); if (!sel.rangeCount) return null;
      let n = sel.getRangeAt(0).startContainer;
      while (n && n !== ed && !(n.nodeType === 1 && /^(DIV|P|LI|H\d|BLOCKQUOTE)$/.test(n.tagName) && n.parentNode === ed)) n = n.parentNode;
      return n && n !== ed ? n : null;
    };

    /* ---------- status ---------- */
    const updateStatus = () => {
      const stt = RW_Spell.textStats(RW_Spell.buildTextMap(ed).text);
      $('#counts').textContent = `${stt.words} كلمة · ${stt.chars} حرف · ${stt.paragraphs} فقرة`;
      const ind = $('#dirty-ind');
      ind.textContent = saving ? 'جاري الحفظ…' : dirty ? 'تغييرات غير محفوظة' : (lastSavedAt ? `محفوظ ${lastSavedAt}` : 'محفوظ');
      ind.className = 'dirty-dot' + (dirty ? ' unsaved' : '');
    };
    let pendingSign = null;   // live signature waiting to be saved with the report
    const currentRec = () => ({ ...baseRec, RTXT: sanitize(ed.innerHTML), ...(pendingSign || {}) });
    const renderPreview = async () => {
      if ($('#side-preview').classList.contains('hidden') && $('#ws').dataset.mpanel !== 'preview') return;
      const r = await reportDoc(currentRec(), { tplId: $('#rtpl') && $('#rtpl').value, preview: true });
      $('#pv').innerHTML = sheetHTML(r);
      fitSheet($('#pv'));   // true paper size (same layout as the printout), scaled to fit the panel
    };

    /* ---------- analysis & highlights ---------- */
    const visible = f => !dismissed.has(f.key) && (f.level !== 'unverified' || $('#show-unv').checked);
    const analyse = () => {
      const map = RW_Spell.buildTextMap(ed);
      const res = Spell.analyze(map.text, { spelling: st.spellcheck !== false && S.spellReady, minWords: +st.minReportWords || 15 });
      findings = res.findings.filter(visible).map(f => ({ ...f, range: f.end > f.start ? map.toRange(f.start, f.end) : null }));
      if (HL_OK) {
        const groups = { 'rw-err': [], 'rw-warn': [], 'rw-unv': [], 'rw-style': [] };
        findings.forEach(f => {
          if (!f.range) return;
          const g = f.level === 'error' ? 'rw-err' : f.level === 'warning' ? 'rw-warn' : f.level === 'unverified' ? 'rw-unv' : 'rw-style';
          groups[g].push(f.range);
        });
        for (const [k, rs] of Object.entries(groups)) CSS.highlights.set(k, new Highlight(...rs));
      }
      renderAssistant();
      return findings;
    };
    const scheduleAnalysis = () => { clearTimeout(analysisTimer); analysisTimer = setTimeout(analyse, 450); };
    const counts = () => { const c = { error: 0, warning: 0, suggestion: 0, info: 0 }; findings.forEach(f => { c[LEVEL_GROUP[f.level]]++; }); return c; };

    const renderAssistant = () => {
      const c = counts();
      $('#qa-badge').textContent = c.error + c.warning || '';
      $('#qa-summary').innerHTML = ['error', 'warning', 'suggestion', 'info'].map(l => `<div class="qa-chip ${l}"><b class="num">${c[l]}</b><span>${{ error: 'اخطاء', warning: 'تحذيرات', suggestion: 'اقتراحات', info: 'معلومات' }[l]}</span></div>`).join('');
      const ready = !c.error && !c.warning;
      $('#qa-ind').innerHTML = ready ? '<span class="ok-txt">✓ جاهز للطباعة</span>' : `<span class="warn-txt">⚠ ${c.error} خطأ · ${c.warning} تحذير</span>`;
      $('#spell-state').textContent = S.spellReady ? `القاموس: ${Spell.general.size.toLocaleString()} كلمة عامة + ${Spell.medical.size.toLocaleString()} مصطلح طبي + ${Spell.approved.size} معتمدة${HL_OK ? '' : ' — المتصفح لا يدعم التظليل داخل النص، استخدم القائمة'}` : 'جاري تحميل القاموس…';
      const list = findings.slice(0, 200);
      $('#qa-list').innerHTML = list.length ? list.map((f, i) => `
        <div class="qa-item ${f.level}" data-i="${i}">
          <div class="qa-head"><span class="qa-lvl ${f.level}">${LEVEL_AR[f.level]}</span> <b class="ltr-inline">${esc(f.text || '')}</b></div>
          <div class="qa-msg">${esc(f.message)}</div>
          <div class="qa-actions">
            ${(f.suggestions || []).slice(0, 4).map((sg, j) => `<button class="btn tiny soft" data-act="sug" data-j="${j}" ${readOnly ? 'disabled' : ''}>${esc(sg)}</button>`).join('')}
            ${f.fix ? `<button class="btn tiny soft" data-act="fix" ${readOnly ? 'disabled' : ''}>اصلاح</button>` : ''}
            ${f.range ? '<button class="btn tiny ghost" data-act="go">انتقال</button>' : ''}
            ${SPELL_CODES.has(f.code) && !RW_Spell.isArabic(f.text) || f.code === 'spelling-ar' ? '<button class="btn tiny ghost" data-act="add">اضافة للقاموس</button>' : ''}
            <button class="btn tiny ghost" data-act="dismiss">تجاهل</button>
          </div>
        </div>`).join('') : `<div class="empty-state small">${ICO.check}<p>${S.spellReady ? 'لا توجد ملاحظات' : 'جاري التحميل…'}</p></div>`;
    };

    /* ---------- applying corrections (always via user click; undoable) ---------- */
    const selectRange = r => { const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); };
    const replaceRange = (r, text) => {
      ed.focus(); selectRange(r);
      if (text === '') document.execCommand('delete'); else document.execCommand('insertText', false, text);
      dirty = true;
    };
    const freshFinding = f => {
      if (f.range && f.range.toString() === (f.text || '') && ed.contains(f.range.startContainer)) return f;
      const again = analyse(); return again.find(x => x.key === f.key && x.code === f.code) || null;
    };
    const applySuggestion = async (f, sug) => {
      f = freshFinding(f); if (!f || !f.range) return;
      replaceRange(f.range, sug);
      if (SPELL_CODES.has(f.code) && f.text) {
        Dict.recordCorrection(f.text, sug, S.user.UserName).catch(() => {});
        Spell.corrections.set(RW_Spell.normalizeWord(f.text), RW_Spell.normalizeWord(sug)); Spell.invalidate();
      }
      afterEdit(); analyse();
    };
    const applyFix = f => {
      f = freshFinding(f); if (!f || !f.fix) return;
      const map = RW_Spell.buildTextMap(ed);
      const r = map.toRange(f.fix.start, f.fix.end); if (!r) return;
      replaceRange(r, f.fix.replacement); afterEdit(); analyse();
    };
    const dismiss = async f => {
      dismissed.add(f.key);
      qh.Dismissed = [...dismissed];
      await DB.put('reportQualityHistory', qh).catch(() => {});
      analyse();
    };
    const addToDictionary = async (f, asMedical) => {
      if (asMedical && isAdmin()) await Dict.addWord({ word: f.text, category: 'medical', approved: true, source: 'editor', user: S.user.UserName });
      else await Dict.addUserWord(S.user.UserName, f.text);
      await reloadDictionary();
      toast(`تمت اضافة "${f.text}" ${asMedical ? 'كمصطلح معتمد' : 'الى قاموسك'}`);
      analyse();
    };

    $('#qa-list').addEventListener('click', e => {
      const b = e.target.closest('button[data-act]'); if (!b) return;
      const f = findings[+b.closest('.qa-item').dataset.i]; if (!f) return;
      const act = b.dataset.act;
      if (act === 'sug') applySuggestion(f, f.suggestions[+b.dataset.j]);
      else if (act === 'fix') applyFix(f);
      else if (act === 'dismiss') dismiss(f);
      else if (act === 'add') addToDictionary(f, false);
      else if (act === 'go' && f.range) { const ff = freshFinding(f); if (ff && ff.range) { ed.focus(); selectRange(ff.range); (ff.range.startContainer.parentElement || ed).scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
    });
    $('#show-unv').onchange = e => { Store.set('rw.showUnv', e.target.checked ? '1' : '0'); analyse(); };
    $('#fix-spaces').onclick = () => {
      const fs = analyse().filter(f => f.fix && ['extra-space', 'space-before-punct'].includes(f.code)).sort((a, b) => b.fix.start - a.fix.start);
      if (!fs.length) return toast('لا توجد مسافات زائدة', 'info');
      for (const f of fs) { const r = RW_Spell.buildTextMap(ed).toRange(f.fix.start, f.fix.end); if (r) replaceRange(r, f.fix.replacement); }
      afterEdit(); analyse(); toast(`تم اصلاح ${fs.length} موضع`);
    };
    $('#check-now').onclick = () => { analyse(); setSide('assist'); };

    /* ---------- right-click / Ctrl+. correction menu ---------- */
    const menu = $('#sp-menu');
    const hideMenu = () => menu.classList.add('hidden');
    const findingAt = (node, offset) => findings.find(f => f.range && (() => { try { return f.range.isPointInRange(node, offset); } catch (e) { return false; } })());
    const openMenu = (f, x, y) => {
      menu.innerHTML = `<div class="sp-title">${esc(LEVEL_AR[f.level])}: <b>${esc(f.text)}</b></div>
        ${(f.suggestions || []).slice(0, 6).map((sg, j) => `<button data-m="sug" data-j="${j}"><b>${esc(sg)}</b></button>`).join('') || '<div class="muted tiny" style="padding:4px 10px">لا توجد اقتراحات</div>'}
        ${f.fix ? '<button data-m="fix">تطبيق الاصلاح المقترح</button>' : ''}
        <hr>
        <button data-m="dismiss">تجاهل في هذا التقرير</button>
        ${SPELL_CODES.has(f.code) ? '<button data-m="user">اضافة الى قاموسي</button>' : ''}
        ${SPELL_CODES.has(f.code) && isAdmin() ? '<button data-m="medical">اضافة كمصطلح طبي معتمد</button>' : ''}`;
      menu.classList.remove('hidden');
      const w = menu.offsetWidth, h = menu.offsetHeight;
      menu.style.left = Math.min(x, innerWidth - w - 8) + 'px'; menu.style.top = Math.min(y, innerHeight - h - 8) + 'px';
      menu.onclick = e => {
        const b = e.target.closest('button[data-m]'); if (!b) return; hideMenu();
        const m = b.dataset.m;
        if (m === 'sug') applySuggestion(f, f.suggestions[+b.dataset.j]);
        else if (m === 'fix') applyFix(f); else if (m === 'dismiss') dismiss(f);
        else if (m === 'user') addToDictionary(f, false); else if (m === 'medical') addToDictionary(f, true);
      };
    };
    const caretAt = (x, y) => {
      if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); return r && { node: r.startContainer, offset: r.startOffset }; }
      if (document.caretPositionFromPoint) { const c = document.caretPositionFromPoint(x, y); return c && { node: c.offsetNode, offset: c.offset }; }
      return null;
    };
    ed.addEventListener('contextmenu', e => {
      if (readOnly) return;
      const c = caretAt(e.clientX, e.clientY); if (!c) return;
      const f = findingAt(c.node, c.offset);
      if (f) { e.preventDefault(); openMenu(f, e.clientX, e.clientY); }
    });
    document.addEventListener('mousedown', function closeMenu(e) {
      if (!document.body.contains(menu)) { document.removeEventListener('mousedown', closeMenu); return; }
      if (!menu.contains(e.target)) hideMenu();
    });

    /* ---------- toolbar ---------- */
    const afterEdit = () => { dirty = true; normalizeBlocks(); updateStatus(); scheduleAnalysis(); clearTimeout(previewTimer); previewTimer = setTimeout(renderPreview, 350); };
    const updateToolbarState = () => {
      ['bold', 'italic', 'underline', 'strikeThrough', 'superscript', 'subscript', 'insertUnorderedList', 'insertOrderedList', 'justifyLeft', 'justifyCenter', 'justifyRight', 'justifyFull'].forEach(cmd => {
        const b = $(`button[data-c="${cmd}"]`, $('#tb'));
        if (b) { try { b.classList.toggle('active', document.queryCommandState(cmd)); } catch (e) { /* ignore */ } }
      });
      const blk = currentBlock(); const d = blk && blk.getAttribute('dir');
      $$('button[data-dir]', $('#tb')).forEach(b => b.classList.toggle('active', !!blk && (d === b.dataset.dir || (d === 'auto' && getComputedStyle(blk).direction === b.dataset.dir))));
    };
    // remember the editor selection so dropdowns / dialogs can act on it after taking focus
    let savedRange = null;
    const saveSel = () => { const sl = getSelection(); if (sl.rangeCount && ed.contains(sl.getRangeAt(0).commonAncestorContainer)) savedRange = sl.getRangeAt(0).cloneRange(); };
    const restoreSel = () => { ed.focus(); if (savedRange && ed.contains(savedRange.commonAncestorContainer)) selectRange(savedRange); };
    ed.addEventListener('input', () => { afterEdit(); saveSel(); });
    ed.addEventListener('keyup', () => { updateToolbarState(); saveSel(); });
    ed.addEventListener('mouseup', () => { updateToolbarState(); saveSel(); });
    ed.addEventListener('blur', saveSel);
    ed.addEventListener('paste', e => {
      if (readOnly) return;
      const cd = e.clipboardData; if (!cd) return;
      e.preventDefault();
      const imgs = Array.from(cd.files || []).filter(f => /^image\//.test(f.type));
      if (imgs.length) { addPhotos(imgs); return; }
      const html = cd.getData('text/html');
      if (html && !pastePlainNext) document.execCommand('insertHTML', false, cleanPastedHtml(html));
      else document.execCommand('insertText', false, cd.getData('text/plain'));
      pastePlainNext = false; afterEdit();
    });
    let pastePlainNext = false;
    $('#paste-plain').onclick = async () => {
      try { const t = await navigator.clipboard.readText(); ed.focus(); document.execCommand('insertText', false, t); afterEdit(); }
      catch (e) { pastePlainNext = true; toast('اضغط Ctrl+V الان للصق كنص عادي', 'info'); ed.focus(); }
    };
    $('#tb').addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    $('#tb').addEventListener('click', e => {
      if (readOnly) return;
      const d = e.target.closest('button[data-dir]');
      if (d) {
        let blk = currentBlock();
        if (!blk) { document.execCommand('formatBlock', false, 'div'); blk = currentBlock(); }
        if (blk) { blk.setAttribute('dir', d.dataset.dir); blk.style.textAlign = d.dataset.dir === 'rtl' ? 'right' : 'left'; afterEdit(); updateToolbarState(); }
        return;
      }
      const b = e.target.closest('button[data-c]'); if (!b) return;
      ed.focus();
      document.execCommand(b.dataset.c, false, b.dataset.v || null);
      if (b.dataset.c !== 'copy') afterEdit();
      updateToolbarState();
    });
    $('#color').onchange = e => { restoreSel(); document.execCommand('foreColor', false, e.target.value); afterEdit(); };
    const applyHl = c => {
      if (readOnly) return;
      restoreSel();
      if (getSelection().isCollapsed) return toast('حدد النص المراد تظليله اولاً', 'info');
      document.execCommand('hiliteColor', false, c); afterEdit();
    };
    $('#hlcolor').oninput = e => { $('#hl-last').style.background = e.target.value; };
    $('#hlcolor').onchange = e => { Store.set('rw.hlColor', e.target.value); $('#hl-last').style.background = e.target.value; applyHl(e.target.value); };
    $('#hl-last').onclick = () => applyHl(Store.get('rw.hlColor', '#ffcc80'));
    /* A+ / A−: selected text → its size changes (printed); nothing selected → editor text size on screen (this device) */
    const edFs = () => parseFloat(ed.style.fontSize) || 16;
    const setEdFs = v => { v = Math.max(10, Math.min(40, v)); ed.style.fontSize = v + 'px'; $('#fs-val').textContent = v; Store.set('rw.edFontSize', String(v)); };
    { const saved = +Store.get('rw.edFontSize', '0'); if (saved) ed.style.fontSize = saved + 'px'; $('#fs-val').textContent = edFs(); }
    const stepFont = d => {
      restoreSel(); const sl = getSelection();
      if (readOnly || !sl.rangeCount || sl.isCollapsed || !ed.contains(sl.anchorNode)) { setEdFs(edFs() + d); return; }
      const el = sl.anchorNode.nodeType === 1 ? sl.anchorNode : sl.anchorNode.parentElement;
      const cur = parseFloat(getComputedStyle(el).fontSize) || edFs();
      const nv = Math.max(8, Math.min(48, Math.round(cur + d)));
      document.execCommand('styleWithCSS', false, false); document.execCommand('fontSize', false, '7');
      ed.querySelectorAll('font[size="7"]').forEach(f => { const sp = document.createElement('span'); sp.style.fontSize = nv + 'px'; while (f.firstChild) sp.appendChild(f.firstChild); f.replaceWith(sp); sp.querySelectorAll('span').forEach(x => { x.style.fontSize = ''; if (!x.getAttribute('style')) x.removeAttribute('style'); }); });
      afterEdit();
    };
    $('#fs-up').onclick = () => stepFont(2); $('#fs-dn').onclick = () => stepFont(-2);
    ['fs-up', 'fs-dn'].forEach(id => $('#' + id).addEventListener('mousedown', e => e.preventDefault()));
    $('#fsize').onchange = e => { if (e.target.value) { restoreSel(); document.execCommand('fontSize', false, e.target.value); afterEdit(); } e.target.value = ''; };
    $('#ffont').onchange = e => { restoreSel(); const sel = getSelection(); if (sel.rangeCount && !sel.isCollapsed) { document.execCommand('fontName', false, e.target.value); afterEdit(); } else { ed.style.fontFamily = `'${e.target.value}'`; } };

    /* ---------- extra editing tools ---------- */
    const blocksInSelection = () => {
      const sl = getSelection(); if (!sl.rangeCount) return [];
      const r = sl.getRangeAt(0);
      const list = Array.from(ed.children).filter(c => r.intersectsNode(c));
      if (!list.length) { const b = currentBlock(); if (b) list.push(b); }
      return list;
    };
    const cellAtCaret = () => { const sl = getSelection(); if (!sl.rangeCount) return null; let n = sl.getRangeAt(0).startContainer; n = n.nodeType === 3 ? n.parentNode : n; const c = n.closest && n.closest('td,th'); return c && ed.contains(c) ? c : null; };
    const CELL = 'border:1px solid #9aa5b1;padding:4px 6px;min-width:40px';
    const insertHtml = html => { restoreSel(); document.execCommand('insertHTML', false, html); afterEdit(); };
    $('#fblock').onchange = e => { const v = e.target.value; e.target.value = ''; if (!v || readOnly) return; restoreSel(); document.execCommand('formatBlock', false, `<${v}>`); normalizeBlocks(); afterEdit(); };
    $('#lh').onchange = e => { const v = e.target.value; e.target.value = ''; if (!v || readOnly) return; restoreSel(); blocksInSelection().forEach(b => { b.style.lineHeight = v; }); afterEdit(); };
    $('#tcase').onchange = e => {
      const v = e.target.value; e.target.value = ''; if (!v || readOnly) return;
      restoreSel(); const sl = getSelection(); const t = sl.toString();
      if (!t) return toast('حدد النص اولاً ثم اختر حالة الاحرف', 'info');
      const out = v === 'upper' ? t.toUpperCase() : v === 'lower' ? t.toLowerCase()
        : v === 'title' ? t.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase())
        : t.toLowerCase().replace(/(^\s*|[.!?]\s+)([a-z])/g, (m, a, c) => a + c.toUpperCase());
      document.execCommand('insertText', false, out); afterEdit();
    };
    const zoom = +Store.get('rw.edZoom', '100') || 100; ed.style.zoom = zoom / 100;
    $('#zoom').onchange = e => { const v = +e.target.value; e.target.value = ''; if (!v) return; ed.style.zoom = v / 100; Store.set('rw.edZoom', String(v)); toast(`عرض المحرر ${v}%`, 'info'); };
    $('#clear-all').onclick = async () => {
      if (readOnly || !hasText(ed.innerHTML)) return;
      const ok = await showModal({ title: 'مسح كل النص', message: 'سيتم مسح كل نص التقرير (يمكن التراجع بـ Ctrl+Z).', confirmText: 'مسح', danger: true });
      if (!ok) return; ed.focus(); const r = document.createRange(); r.selectNodeContents(ed); selectRange(r); document.execCommand('delete'); afterEdit();
    };
    const closeDD = () => $$('.tb-dd-menu').forEach(m => m.classList.add('hidden'));
    $('#tb').addEventListener('click', async e => {
      const dd = e.target.closest('button[data-dd]');
      if (dd) { const m = $('#' + dd.dataset.dd); const open = m.classList.contains('hidden'); closeDD(); m.classList.toggle('hidden', !open); return; }
      const sym = e.target.closest('button[data-sym]');
      const sec = e.target.closest('button[data-sec]');
      const ins = e.target.closest('button[data-ins]');
      if (!sym && !sec && !ins) return;
      closeDD(); if (readOnly) return;
      if (sym) { restoreSel(); document.execCommand('insertText', false, sym.dataset.sym); afterEdit(); return; }
      if (sec) { insertHtml(`<div dir="auto"><b><u>${esc(sec.dataset.sec)}:</u></b></div><div dir="auto"><br></div>`); return; }
      const a = ins.dataset.ins;
      if (a === 'hr') insertHtml('<hr>');
      else if (a === 'pb') insertHtml('<div class="pb" style="break-after:page;page-break-after:always"></div><div dir="auto"><br></div>');
      else if (a === 'date') { restoreSel(); document.execCommand('insertText', false, fmtDate(today())); afterEdit(); }
      else if (a === 'time') { restoreSel(); document.execCommand('insertText', false, nowTime().slice(0, 5)); afterEdit(); }
      else if (a === 'measure') { restoreSel(); document.execCommand('insertText', false, '__ × __ mm'); afterEdit(); }
      else if (a === 'table') {
        const keep = savedRange;
        const v = await showModal({ title: 'ادراج جدول', input: { label: 'عدد الصفوف × الاعمدة', value: '3x2', placeholder: '3x2' }, confirmText: 'ادراج' });
        const m = String(v || '').match(/(\d+)\s*[x×*\s]\s*(\d+)/); if (!m) return;
        const rows = Math.min(30, Math.max(1, +m[1])), cols = Math.min(10, Math.max(1, +m[2]));
        savedRange = keep;
        insertHtml(`<table style="border-collapse:collapse;width:100%;margin:4px 0">${Array.from({ length: rows }, () => `<tr>${Array.from({ length: cols }, () => `<td style="${CELL}"><br></td>`).join('')}</tr>`).join('')}</table><div dir="auto"><br></div>`);
      } else {
        restoreSel(); const cell = cellAtCaret();
        if (!cell) return toast('ضع المؤشر داخل خلية في الجدول اولاً', 'info');
        const tr = cell.parentNode, table = cell.closest('table'), idx = Array.from(tr.children).indexOf(cell);
        if (a === 'row') { const nr = tr.cloneNode(true); nr.querySelectorAll('td,th').forEach(c => { c.innerHTML = '<br>'; }); tr.after(nr); }
        else if (a === 'col') table.querySelectorAll('tr').forEach(r => { const c = document.createElement('td'); c.setAttribute('style', CELL); c.innerHTML = '<br>'; const ref = r.children[idx]; ref ? ref.after(c) : r.appendChild(c); });
        else if (a === 'delrow') { if (table.querySelectorAll('tr').length > 1) tr.remove(); else table.remove(); }
        else if (a === 'delcol') { if (tr.children.length > 1) table.querySelectorAll('tr').forEach(r => { if (r.children[idx]) r.children[idx].remove(); }); else table.remove(); }
        afterEdit();
      }
    });
    document.addEventListener('mousedown', function ddOutside(e) {
      if (!document.body.contains(ed)) { document.removeEventListener('mousedown', ddOutside); return; }
      if (!e.target.closest('.tb-dd')) closeDD();
    });

    /* ---------- find & replace ---------- */
    let matches = [], cur = -1;
    const findAll = () => {
      const q = $('#f-q').value; matches = []; cur = -1;
      if (HL_OK) { CSS.highlights.delete('rw-find'); CSS.highlights.delete('rw-find-cur'); }
      if (!q) { $('#f-cnt').textContent = ''; return; }
      const map = RW_Spell.buildTextMap(ed);
      const cs = $('#f-case').checked;
      const hay = cs ? map.text : map.text.toLowerCase(), needle = cs ? q : q.toLowerCase();
      let i = hay.indexOf(needle);
      while (i >= 0) { const r = map.toRange(i, i + q.length); if (r) matches.push(r); i = hay.indexOf(needle, i + Math.max(1, needle.length)); }
      if (HL_OK && matches.length) CSS.highlights.set('rw-find', new Highlight(...matches));
      $('#f-cnt').textContent = matches.length ? `${matches.length} نتيجة` : 'لا توجد نتائج';
    };
    const showMatch = d => {
      if (!matches.length) return;
      cur = (cur + d + matches.length) % matches.length;
      const r = matches[cur];
      if (HL_OK) CSS.highlights.set('rw-find-cur', new Highlight(r));
      (r.startContainer.parentElement || ed).scrollIntoView({ block: 'center', behavior: 'smooth' });
      selectRange(r);
      $('#f-cnt').textContent = `${cur + 1} / ${matches.length}`;
    };
    const openFind = withReplace => { $('#findbar').classList.remove('hidden'); $('#findbar').classList.toggle('with-replace', !!withReplace); const sel = getSelection().toString(); if (sel && sel.length < 60) $('#f-q').value = sel; $('#f-q').focus(); findAll(); };
    $('#find-btn').onclick = () => openFind(true);
    $('#f-q').oninput = findAll; $('#f-case').onchange = findAll;
    $('#f-q').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); showMatch(e.shiftKey ? -1 : 1); } };
    $('#f-next').onclick = () => showMatch(1); $('#f-prev').onclick = () => showMatch(-1);
    $('#f-one').onclick = () => { if (readOnly || !matches.length) return; if (cur < 0) showMatch(1); replaceRange(matches[cur], $('#f-r').value); afterEdit(); findAll(); if (matches.length) showMatch(1); };
    $('#f-all').onclick = () => {
      if (readOnly || !matches.length) return;
      const n = matches.length; const rep = $('#f-r').value;
      for (const r of matches.slice().reverse()) replaceRange(r, rep);
      afterEdit(); findAll(); toast(`تم استبدال ${n} موضع`);
    };
    const closeFind = () => { $('#findbar').classList.add('hidden'); if (HL_OK) { CSS.highlights.delete('rw-find'); CSS.highlights.delete('rw-find-cur'); } ed.focus(); };
    $('#f-close').onclick = closeFind;

    /* ---------- templates / copy ---------- */
    $('#tpl').onchange = async e => {
      const t = tpls[e.target.value]; e.target.value = ''; if (!t || readOnly) return;
      if (hasText(ed.innerHTML)) {
        const res = await showModal({ title: 'ادراج القالب', message: `هل تريد استبدال النص الحالي بقالب "${t.name}" ام اضافته في النهاية؟`, confirmText: 'استبدال النص', extraText: 'اضافة في النهاية', cancelText: 'الغاء' });
        if (!res) return;
        ed.focus(); const r = document.createRange();
        if (res === 'extra') { r.selectNodeContents(ed); r.collapse(false); } else r.selectNodeContents(ed);
        selectRange(r); document.execCommand('insertHTML', false, t.html); // undoable
      } else { ed.focus(); const r = document.createRange(); r.selectNodeContents(ed); selectRange(r); document.execCommand('insertHTML', false, t.html); }
      afterEdit();
    };
    $('#tpl-save').onclick = async () => {
      if (!hasText(ed.innerHTML)) return toast('لا يوجد نص لحفظه كقالب', 'err');
      const name = await showModal({ title: 'حفظ النص كقالب جديد', input: { label: 'اسم القالب', placeholder: 'مثال: KNEE MRI - normal' }, confirmText: 'حفظ القالب' });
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
        const ok = await showModal({ title: 'استبدال النص الحالي', message: `سيتم استبدال النص الحالي بتقرير المريض "${src.PName}" (${src.PID}).`, confirmText: 'استبدال', danger: true });
        if (!ok) return;
      }
      ed.focus(); const r = document.createRange(); r.selectNodeContents(ed); selectRange(r);
      document.execCommand('insertHTML', false, sanitize(src.RTXT)); afterEdit();
      toast('تم نسخ التقرير');
    };

    /* ---------- saving (manual + automatic) ---------- */
    const save = async (printing, { auto = false } = {}) => {
      if (readOnly) return baseRec;
      if (saving) return null;
      saving = true; updateStatus();
      try {
        const latest = await DB.get('patients', p.PID) || p;
        if ((latest._rev || 0) > (baseRec._rev || 0)) throw Object.assign(new Error('conflict'), { code: 'conflict', latest });
        const rec = { ...latest, ...(pendingSign || {}) };
        rec.RTXT = sanitize(ed.innerHTML);
        rec.State = hasText(rec.RTXT) ? 'Completed' : 'Pending';
        if (printing) { rec.PRINTDATE = today(); rec.PRINTTIME = nowTime(); }
        const info = await Acct.checkEdit(latest, rec, { reportOnly: true });
        if (!info.changed.length && !printing) { dirty = false; return latest; }
        rec.UpdatedBy = S.user.UserName;
        if (hasText(rec.RTXT) && rec.RTXT !== latest.RTXT) rec.ReportBy = S.user.UserName;
        await DB.put('patients', rec);
        await Acct.logEdit(latest, rec, S.user.UserName, info);
        if (pendingSign) Acct.log({ user: S.user.UserName, action: 'Report signed', period: rec.PeriodKey || '', recordId: rec.PID, description: `${rec.SignerName || ''} — ${rec.SignedAt || ''}` }).catch(() => {});
        pendingSign = null; showSign(rec);
        libraryFromReport(rec).catch(e => console.warn('library', e));
        Dict.learnOnSave(baseRec.RTXT, rec.RTXT).catch(() => {});
        baseRec = rec;
        dirty = false; lastSavedAt = nowTime().slice(0, 5) + (auto ? ' (تلقائي)' : '');
        const sp = $('#status-pill'); sp.className = 'pill ' + rec.State; sp.textContent = rec.State === 'Completed' ? 'مكتمل' : 'بانتظار التقرير';
        if (rec.PRINTDATE) $('#print-meta').textContent = `طبع ${fmtDate(rec.PRINTDATE)} ${rec.PRINTTIME}`;
        if (!auto) {
          const c = counts();
          qh.History = [...(qh.History || []).slice(-19), { at: new Date().toISOString(), user: S.user.UserName, ...c, printed: !!printing }];
          DB.put('reportQualityHistory', qh).catch(() => {});
          await refreshNavBadge();
          toast('تم حفظ التقرير بنجاح');
        }
        return rec;
      } catch (e) {
        if (e.code === 'conflict') {
          const latest = e.latest || await DB.get('patients', p.PID);
          const res = await showModal({ title: 'تعارض في الحفظ', message: `تم حفظ نسخة احدث من هذا التقرير من جهاز او نافذة اخرى${latest && latest.UpdatedBy ? ` (بواسطة ${latest.UpdatedBy})` : ''}. ماذا تريد؟`,
            confirmText: 'الاحتفاظ بنسختي وحفظها', extraText: 'تحميل النسخة الاحدث', cancelText: 'الغاء', danger: true });
          if (res === 'extra') { dirty = false; S.dirtyGuard = null; render(); }
          else if (res) { baseRec = latest; saving = false; return save(printing, { auto }); }
        } else toast(errMsg(e), 'err');
        return null;
      } finally { saving = false; updateStatus(); }
    };
    const autosaveSec = Math.max(0, +st.autosaveSec || 0);
    const autoTimer = autosaveSec && !readOnly ? setInterval(() => { if (!document.body.contains(ed)) return clearInterval(autoTimer); if (dirty && !saving) save(false, { auto: true }); }, autosaveSec * 1000) : null;

    const finalReview = async () => {
      if (st.qualityBeforePrint === false) return true;
      analyse();
      const c = counts();
      if (!c.error && !c.warning) return true;
      const res = await showModal({ title: 'المراجعة النهائية قبل الطباعة', message: `يوجد ${c.error} خطأ و ${c.warning} تحذير غير محلول في التقرير. لن يتم تعديل اي شيء تلقائياً.`,
        confirmText: 'طباعة على اي حال', extraText: 'مراجعة الملاحظات', cancelText: 'الغاء' });
      if (res === 'extra') { setSide('assist'); return false; }
      return res === true;
    };
    $('#save').onclick = () => save(false);
    $('#saveprint').onclick = async () => {
      if (!(await finalReview())) return;
      const rec = readOnly ? await markPrinted(p.PID) : await save(true);
      if (!rec) return;
      await printReport(rec, $('#rtpl').value);
      if (S.settings.autoPdfOnPrint) saveReportPdf(rec, { tplId: $('#rtpl').value, silent: true }).catch(() => {});
    };
    $('#receipt').onclick = () => printReceipt(baseRec);
    $('#rtpl').onchange = () => { renderPreview(); };
    const savedRec = async () => (readOnly || !dirty && !pendingSign ? (await DB.get('patients', p.PID)) || baseRec : await save(false));
    $('#pdf-btn').onclick = async () => { const rec = await savedRec(); if (rec) saveReportPdf(rec, { tplId: $('#rtpl').value }).catch(e => toast(errMsg(e), 'err')); };
    $('#send-btn').onclick = async () => { const rec = await savedRec(); if (rec) sendReport(rec, { tplId: $('#rtpl').value }).catch(e => toast(errMsg(e), 'err')); };
    /* live signature */
    const showSign = r => {
      const el = $('#sig-state'); if (!el) return;
      el.innerHTML = r.SignatureImg ? `<img src="${r.SignatureImg}" alt="" class="sig-thumb"><div>${esc(r.SignerName || '')} · ${esc(r.SignedAt || '')}${pendingSign ? ' <b class="warn-txt">(غير محفوظ)</b>' : ''}</div>`
        : '<span class="muted">بدون توقيع مباشر — يستخدم توقيع الطبيب المحفوظ او النص الافتراضي</span>';
    };
    showSign(baseRec);
    $('#sign-btn').onclick = async () => {
      const u = await DB.get('users', S.user.UserName);
      const def = String(S.settings.signature || '').split('\n');
      const img = await signaturePad({ title: `توقيع التقرير — ${baseRec.PName}`, hint: `سيظهر باسم ${(u && u.DisplayName) || def[0] || S.user.UserName} مع التاريخ والوقت` });
      if (!img) return;
      pendingSign = { SignatureImg: img, SignerName: (u && u.DisplayName) || def[0] || S.user.UserName, SignerTitle: (u && u.DisplayName ? u.SignTitle : def.slice(1).join('\n')) || '',
        SignedBy: S.user.UserName, SignedAt: `${fmtDate(today())} ${nowTime().slice(0, 5)}` };
      showSign({ ...baseRec, ...pendingSign });
      await save(false);
      renderPreview();
    };
    /* photos printed with the report */
    const drawPhotos = async () => {
      const list = await photosFor(p.PID);
      $('#ph-count').textContent = list.length || '';
      $('#ph-list').innerHTML = list.map(a => `<div class="ph-item" data-id="${esc(a.id)}">
          <img src="${a.dataUrl}" alt="">
          <input class="ph-cap" value="${esc(a.Caption || '')}" placeholder="وصف الصورة" ${readOnly ? 'disabled' : ''}>
          <label class="chk tiny"><input type="checkbox" class="ph-print" ${a.Print !== false ? 'checked' : ''} ${readOnly ? 'disabled' : ''}> طباعة</label>
          ${readOnly ? '' : '<button class="btn tiny ghost ph-del" title="حذف">✕</button>'}</div>`).join('');
    };
    const addPhotos = async files => {
      let n = 0;
      for (const f of files) {
        if (!/^image\//.test(f.type)) continue;
        try {
          const { dataUrl, width, height } = await fileToDataUrl(f);
          await DB.put('attachments', { id: `${p.PID}-${Date.now()}${Math.random().toString(36).slice(2, 6)}`, PID: p.PID, Name: f.name || 'صورة', Caption: '', Print: true, dataUrl, width, height, CreatedAt: new Date().toISOString(), CreatedBy: S.user.UserName });
          n++;
        } catch (e) { toast(errMsg(e), 'err'); }
      }
      if (n) { toast(`تمت اضافة ${n} صورة`); await drawPhotos(); renderPreview(); }
    };
    $('#ph-add').onchange = e => { addPhotos(Array.from(e.target.files)); e.target.value = ''; };
    $('#ph-list').addEventListener('change', async e => {
      const it = e.target.closest('.ph-item'); if (!it) return;
      const a = await DB.get('attachments', it.dataset.id); if (!a) return;
      if (e.target.classList.contains('ph-cap')) a.Caption = e.target.value.trim();
      if (e.target.classList.contains('ph-print')) a.Print = e.target.checked;
      await DB.put('attachments', a); renderPreview();
    });
    $('#ph-list').addEventListener('click', async e => {
      const b = e.target.closest('.ph-del'); if (!b) return;
      const ok = await showModal({ title: 'حذف الصورة', message: 'حذف هذه الصورة من التقرير؟', confirmText: 'حذف', danger: true });
      if (!ok) return; await DB.del('attachments', b.closest('.ph-item').dataset.id); await drawPhotos(); renderPreview();
    });
    drawPhotos();

    /* ---------- sentences + reference library tab ----------
     * Main way of writing: pick sentences (technique / findings / impression) learned from the library and
     * from every saved report, or let the editor complete the sentence being typed (Tab). Whole reports are
     * still available under "تقارير كاملة" but are no longer the default starting point. */
    let libAll = null, libRes = [], sentList = [], sentSec = Store.get('rw.sentSec', '');
    const SEC_NAMES = { tech: ['التقنية', 'ت'], find: ['الموجودات', 'م'], imp: ['الخلاصة', 'خ'] };
    const ensureLib = async () => { if (!libAll) libAll = (await DB.all('referenceReports')).filter(e => e.id !== `rep-${p.PID}`); return libAll; };
    const bankCache = new Map();
    const bankFor = async () => {
      await ensureLib();
      const k = $('#lb-mod').value + '|' + $('#lb-reg').value;
      if (!bankCache.has(k)) bankCache.set(k, RW_Library.sentenceBank(RW_Library.search(libAll, { modality: $('#lb-mod').value, region: $('#lb-reg').value })));
      return bankCache.get(k);
    };
    const sentUses = () => { try { return JSON.parse(Store.get('rw.sentUses', '{}')) || {}; } catch (e) { return {}; } };
    const bumpUse = key => {
      const u = sentUses(); u[key] = (u[key] || 0) + 1;
      const keys = Object.keys(u); if (keys.length > 3000) keys.sort((x, y) => u[x] - u[y]).slice(0, keys.length - 3000).forEach(x => delete u[x]);
      Store.set('rw.sentUses', JSON.stringify(u));
    };
    // the editor line (top-level block) that holds a node
    const blockOf = n => { if (!n || n === ed) return null; while (n.parentNode && n.parentNode !== ed) n = n.parentNode; return n.parentNode === ed ? n : null; };
    const textBefore = (block, r) => { const x = document.createRange(); x.selectNodeContents(block || ed); x.setEnd(r.startContainer, r.startOffset); return x.toString(); };
    const textAfter = (block, r) => { const x = document.createRange(); x.selectNodeContents(block || ed); x.setStart(r.endContainer, r.endOffset); return x.toString(); };
    const posAt = (root, off) => {
      if (root.nodeType === 3) return [root, Math.min(off, root.data.length)];
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n, acc = 0;
      while ((n = w.nextNode())) { if (acc + n.data.length >= off) return [n, off - acc]; acc += n.data.length; }
      return null;
    };
    const caretRange = () => {
      restoreSel();
      if (!savedRange) { const r = document.createRange(); r.selectNodeContents(ed); r.collapse(false); selectRange(r); }
      return getSelection().getRangeAt(0);
    };
    /** insert a sentence: on its own new line (default) or inline at the cursor */
    const insertSentence = (x, inline) => {
      if (readOnly || !x) return;
      const r = caretRange(); const block = blockOf(r.startContainer);
      let text = x.text;
      if (inline) { const before = textBefore(block, r); if (before && !/\s$/.test(before)) text = ' ' + text; text += ' '; }
      else if (block && block.textContent.trim()) {
        const end = document.createRange(); end.selectNodeContents(block); end.collapse(false); selectRange(end);
        document.execCommand('insertParagraph');
      }
      document.execCommand('insertText', false, text);
      bumpUse(x.key); afterEdit(); saveSel();
    };
    const drawSent = async () => {
      const bank = await bankFor();
      const q = $('#lb-q').value.trim();
      sentList = RW_Library.rankSentences(bank, { q, section: sentSec, uses: sentUses(), limit: 120 });
      const counts = { '': bank.length }; for (const x of bank) counts[x.section] = (counts[x.section] || 0) + 1;
      const mod = $('#lb-mod').value, reg = $('#lb-reg').value;
      $('#lb-sent').innerHTML = `
        <div class="lb-secs" id="lb-secs">${[['', 'الكل'], ['tech', SEC_NAMES.tech[0]], ['find', SEC_NAMES.find[0]], ['imp', SEC_NAMES.imp[0]]].map(([k, t]) =>
          `<button data-sec="${k}" class="${sentSec === k ? 'active' : ''}">${t} <span class="num">${counts[k] || 0}</span></button>`).join('')}</div>
        <label class="chk tiny"><input type="checkbox" id="lb-ac" ${Store.get('rw.ac', '1') === '1' ? 'checked' : ''}> اكمال الجملة تلقائياً اثناء الكتابة (Tab للادراج)</label>
        <div class="tiny muted">جمل ${esc(mod)}${reg ? ' — ' + esc(RW_Library.regionName(reg)) : ''} مرتبة حسب التكرار واستخدامك · اضغط = سطر جديد · Shift+ضغط = مكان المؤشر</div>
        <div class="lb-slist">${sentList.map((x, i) => `<button class="lb-sline" data-s="${i}" ${readOnly ? 'disabled' : ''} title="تكررت في ${x.n} تقرير">
            <span class="lb-stag t-${x.section}" title="${SEC_NAMES[x.section][0]}">${SEC_NAMES[x.section][1]}</span>
            <span class="lb-stext">${esc(x.text)}</span><span class="lb-sn num">${x.n}</span></button>`).join('')
          || `<div class="empty-state small">${ICO.book}<p>لا توجد جمل مطابقة${q ? ' — جرّب كلمة اخرى' : ''}</p></div>`}</div>`;
    };
    const drawFull = async () => {
      await ensureLib();
      const mod = $('#lb-mod').value, reg = $('#lb-reg').value, q = $('#lb-q').value.trim(), fav = $('#lb-fav').checked;
      libRes = RW_Library.search(libAll, { modality: mod, region: reg, q, favorites: fav }).slice(0, 60);
      $('#lb-res').innerHTML = `<div class="tiny muted">${libRes.length} نتيجة من ${libAll.length} في المكتبة — للاسترشاد؛ الكتابة بالجمل افضل من نسخ تقرير كامل</div>` + (libRes.map((e, i) => `<div class="lb-item" data-i="${i}">
          <div class="lb-head"><b class="ltr-inline">${esc(e.Title || '(بدون عنوان)')}</b></div>
          <div class="lb-badges">${libBadges(e)}</div>
          <div class="lb-snip ltr-inline">${esc(RW_Library.plain(e.Html).replace(/\n/g, ' · ').slice(0, 170))}…</div>
          <div class="lb-actions">
            <button class="btn tiny ghost" data-a="view">عرض الجمل</button>
            <button class="btn tiny soft" data-a="append" ${readOnly ? 'disabled' : ''}>اضافة للنهاية</button>
            <button class="btn tiny soft" data-a="replace" ${readOnly ? 'disabled' : ''}>استبدال النص</button>
            <button class="btn tiny ghost" data-a="fav" title="مفضلة">${e.Favorite ? '★' : '☆'}</button>
          </div>
          <div class="lb-full hidden" dir="ltr"></div></div>`).join('') || `<div class="empty-state small">${ICO.book}<p>لا توجد تقارير مطابقة</p></div>`);
    };
    const drawLib = () => (libMode === 'sent' ? drawSent() : drawFull());
    let libT = null;
    $('#lb-q').oninput = () => { clearTimeout(libT); libT = setTimeout(drawLib, 200); };
    let regTouched = !!$('#lb-reg').value;
    $('#lb-mod').onchange = $('#lb-fav').onchange = () => drawLib();
    $('#lb-reg').onchange = () => { regTouched = true; drawLib(); };
    // region follows the report's title line ("MRI LUMBOSACRAL SPINE" → spine) until the user picks one
    const autoRegion = () => {
      if (regTouched || $('#lb-reg').value) return;
      const first = (ed.innerText || '').split('\n').find(l => l.trim()) || '';
      const isTitle = first.length > 4 && first.length < 100 && (/\b(mri|mra|mrv|ct|cta|scan|us|ultrasound|sonograph\w*|x-?ray|doppler|examination)\b/i.test(first) || first === first.toUpperCase());
      const r = isTitle ? RW_Library.detectRegion(first) : 'other';
      if (r !== 'other') { $('#lb-reg').value = r; if (!$('#side-lib').classList.contains('hidden')) drawLib(); }
    };
    $('#lb-mode').onclick = e => {
      const b = e.target.closest('button[data-m]'); if (!b) return;
      libMode = b.dataset.m; Store.set('rw.libMode', libMode);
      $$('#lb-mode button').forEach(x => x.classList.toggle('active', x === b));
      $('#lb-sent').classList.toggle('hidden', libMode !== 'sent'); $('#lb-res').classList.toggle('hidden', libMode !== 'full');
      drawLib();
    };
    // keep the editor caret when clicking sentences
    $('#side-lib').addEventListener('mousedown', e => { if (e.target.closest('.lb-sline, .lb-fs')) e.preventDefault(); });
    $('#side-lib').addEventListener('change', e => { if (e.target.id === 'lb-ac') { Store.set('rw.ac', e.target.checked ? '1' : '0'); if (!e.target.checked) acHide(); } });
    $('#side-lib').addEventListener('click', async e => {
      const secB = e.target.closest('#lb-secs button[data-sec]');
      if (secB) { sentSec = secB.dataset.sec; Store.set('rw.sentSec', sentSec); drawSent(); return; }
      const line = e.target.closest('.lb-sline');
      if (line) { insertSentence(sentList[+line.dataset.s], e.shiftKey); return; }
      const fs = e.target.closest('.lb-fs');   // one sentence taken from a whole report
      if (fs) { insertSentence({ text: fs.dataset.t, key: RW_Library.sentKey(fs.dataset.t) }, e.shiftKey); return; }
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const it = b.closest('.lb-item'); const entry = libRes[+it.dataset.i]; if (!entry) return;
      const a = b.dataset.a;
      if (a === 'view') {
        const full = $('.lb-full', it);
        full.innerHTML = full.classList.contains('hidden') ? `<div class="tiny muted" dir="rtl">اضغط اي جملة لادراجها فقط</div>` + RW_Library.sentencesOf(entry.Html).map(x =>
          `<button class="lb-fs" data-t="${esc(x.text)}" ${readOnly ? 'disabled' : ''}><span class="lb-stag t-${x.section}">${SEC_NAMES[x.section][1]}</span> ${esc(x.text)}</button>`).join('') : '';
        full.classList.toggle('hidden'); return;
      }
      if (a === 'fav') { entry.Favorite = !entry.Favorite; await DB.put('referenceReports', { ...entry }); drawFull(); return; }
      if (readOnly) return;
      if (a === 'replace' && hasText(ed.innerHTML)) {
        const ok = await showModal({ title: 'استبدال نص التقرير', message: `سيتم استبدال النص الحالي بـ «${entry.Title}». يمكن التراجع بـ Ctrl+Z.`, confirmText: 'استبدال' });
        if (!ok) return;
      }
      ed.focus(); const r = document.createRange(); r.selectNodeContents(ed); if (a === 'append') r.collapse(false); selectRange(r);
      document.execCommand('insertHTML', false, (a === 'append' && hasText(ed.innerHTML) ? '<div><br></div>' : '') + sanitize(entry.Html));
      afterEdit();
      entry.Uses = (entry.Uses || 0) + 1; DB.put('referenceReports', { ...entry }).catch(() => {});
      toast(a === 'append' ? 'تمت الاضافة — عدّل النص حسب الحالة' : 'تم الاستبدال — عدّل النص حسب الحالة');
    });

    /* ---------- sentence completion while typing ("no disc" + Tab → "No disc bulge or herniation.") ---------- */
    const acPop = $('#ac-pop');
    let acItems = [], acIdx = 0, acMoved = false, acFrag = '', acTimer = null, acSeq = 0;
    const acHide = () => { acPop.classList.add('hidden'); acItems = []; };
    const acDraw = () => {
      acPop.innerHTML = acItems.map((x, i) => `<div class="ac-item ${i === acIdx ? 'on' : ''}" data-i="${i}" role="option"><span class="lb-stag t-${x.section}">${SEC_NAMES[x.section][1]}</span><span>${esc(x.text)}</span><span class="lb-sn num">${x.n}</span></div>`).join('')
        + '<div class="ac-hint" dir="rtl">Tab ادراج · ↑↓ اختيار · Esc اغلاق</div>';
    };
    const acUpdate = async () => {
      const seq = ++acSeq;
      if (readOnly || Store.get('rw.ac', '1') !== '1') return acHide();
      const sel = getSelection(); if (!sel.rangeCount || !sel.isCollapsed) return acHide();
      const r = sel.getRangeAt(0); if (!ed.contains(r.startContainer)) return acHide();
      const block = blockOf(r.startContainer);
      if (textAfter(block, r).trim()) return acHide();          // only at the end of a line
      const frag = textBefore(block, r).split(/(?<=[.!?:])\s+/).pop().replace(/^\s+/, '');
      if (frag.replace(/\s/g, '').length < 3 || /[.!?]\s*$/.test(frag) || !/[a-z]/i.test(frag)) return acHide();
      autoRegion();
      const bank = await bankFor(); if (seq !== acSeq) return;
      acItems = RW_Library.completeSentence(bank, frag, { uses: sentUses(), limit: 6 }); acFrag = frag;
      if (!acItems.length) return acHide();
      acIdx = 0; acMoved = false; acDraw();
      let rect = r.getBoundingClientRect();
      if (!rect.width && !rect.height) rect = (block && block.nodeType === 1 ? block : ed).getBoundingClientRect();
      acPop.classList.remove('hidden');
      const w = Math.min(560, innerWidth - 16); acPop.style.width = w + 'px';
      acPop.style.left = Math.max(8, Math.min(rect.left, innerWidth - w - 8)) + 'px';
      const h = acPop.offsetHeight; acPop.style.top = (rect.bottom + 6 + h > innerHeight ? Math.max(8, rect.top - h - 6) : rect.bottom + 6) + 'px';
    };
    const acAccept = i => {
      const x = acItems[i]; if (!x) return;
      const sel = getSelection(); if (!sel.rangeCount) return acHide();
      const r = sel.getRangeAt(0); const block = blockOf(r.startContainer); const root = block || ed;
      const before = textBefore(block, r); const start = posAt(root, before.length - acFrag.length);
      if (!start) return acHide();
      const rr = document.createRange(); rr.setStart(start[0], start[1]); rr.setEnd(r.endContainer, r.endOffset); selectRange(rr);
      document.execCommand('insertText', false, x.text + ' ');
      bumpUse(x.key); acHide(); afterEdit(); saveSel();
    };
    ed.addEventListener('input', e => { if (e.isComposing) return; clearTimeout(acTimer); if (/^delete/.test(e.inputType || '')) return acHide(); acTimer = setTimeout(acUpdate, 90); });
    ed.addEventListener('keydown', e => {
      if (acPop.classList.contains('hidden')) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); acIdx = (acIdx + (e.key === 'ArrowDown' ? 1 : acItems.length - 1)) % acItems.length; acMoved = true; acDraw(); }
      else if (e.key === 'Tab' || (e.key === 'Enter' && acMoved)) { e.preventDefault(); acAccept(acIdx); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); acHide(); }
      else if (e.key === 'Enter' || e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') acHide();
    });
    ed.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== ed) acHide(); }, 120));
    ed.addEventListener('mousedown', acHide);
    acPop.addEventListener('mousedown', e => e.preventDefault());
    acPop.addEventListener('click', e => { const it = e.target.closest('.ac-item'); if (it) acAccept(+it.dataset.i); });
    $('#ws') && $('#ws').addEventListener('scroll', acHide, true);
    if (sideTab === 'lib') drawLib();

    /* ---------- layout: side tabs, resizer, mobile panels, focus mode ---------- */
    const setSide = t => {
      sideTab = t; Store.set('rw.sideTab', t);
      $$('#side-tabs button').forEach(b => b.classList.toggle('active', b.dataset.t === t));
      $('#side-assist').classList.toggle('hidden', t !== 'assist'); $('#side-preview').classList.toggle('hidden', t !== 'preview');
      $('#side-lib').classList.toggle('hidden', t !== 'lib');
      if (innerWidth <= 1100) setMobile(t);
      if (t === 'preview') renderPreview();
      if (t === 'lib') drawLib();
    };
    const setMobile = t => {
      $('#ws').dataset.mpanel = t;
      $$('#m-tabs button').forEach(b => b.classList.toggle('active', b.dataset.p === t));
      if (t === 'preview') renderPreview();
    };
    $('#side-tabs').onclick = e => { const b = e.target.closest('button[data-t]'); if (b) setSide(b.dataset.t); };
    $('#m-tabs').onclick = e => { const b = e.target.closest('button[data-p]'); if (!b) return; setMobile(b.dataset.p); if (['assist', 'preview', 'lib'].includes(b.dataset.p)) setSide(b.dataset.p); };
    const rz = $('#resizer');
    rz.addEventListener('pointerdown', e => {
      e.preventDefault(); rz.setPointerCapture(e.pointerId);
      const ws = $('#ws'); const startX = e.clientX; const startW = parseInt(getComputedStyle(ws).getPropertyValue('--side-w')) || 420;
      const move = ev => { const w = Math.min(900, Math.max(280, startW + (ev.clientX - startX))); ws.style.setProperty('--side-w', w + 'px'); Store.set('rw.sideW', String(w)); };
      const up = () => { rz.removeEventListener('pointermove', move); rz.removeEventListener('pointerup', up); renderPreview(); };
      rz.addEventListener('pointermove', move); rz.addEventListener('pointerup', up);
    });
    const toggleFocus = on => {
      const v = on == null ? !document.body.classList.contains('writing-focus') : on;
      document.body.classList.toggle('writing-focus', v);
      $('#focus-btn').textContent = v ? '✕ خروج من ملء الشاشة' : '⛶ ملء الشاشة';
      try { if (v && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else if (!v && document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) { /* ignore */ }
    };
    $('#focus-btn').onclick = () => toggleFocus();
    // bigger writing area: hide the patient panel and/or the assistant panel (remembered)
    const ws = $('#ws');
    const applyPanels = () => {
      const noInfo = Store.get('rw.noInfo') === '1', noSide = Store.get('rw.noSide') === '1';
      ws.classList.toggle('no-info', noInfo); ws.classList.toggle('no-side', noSide);
      $('#tg-info').classList.toggle('off', noInfo); $('#tg-side').classList.toggle('off', noSide);
      $('#tg-wide').textContent = noInfo && noSide ? '⇆ اظهار اللوحات' : '⇔ توسيع مساحة الكتابة';
      if (!noSide) renderPreview();
    };
    $('#tg-info').onclick = () => { Store.set('rw.noInfo', Store.get('rw.noInfo') === '1' ? '0' : '1'); applyPanels(); };
    $('#tg-side').onclick = () => { Store.set('rw.noSide', Store.get('rw.noSide') === '1' ? '0' : '1'); applyPanels(); };
    $('#tg-wide').onclick = () => { const wide = Store.get('rw.noInfo') === '1' && Store.get('rw.noSide') === '1'; Store.set('rw.noInfo', wide ? '0' : '1'); Store.set('rw.noSide', wide ? '0' : '1'); applyPanels(); ed.focus(); };
    applyPanels();

    /* ---------- keyboard ---------- */
    const onKey = e => {
      if (!document.body.contains(ed)) { document.removeEventListener('keydown', onKey); return; }
      const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
      if (mod && k === 's') { e.preventDefault(); save(false); }
      else if (mod && k === 'p') { e.preventDefault(); $('#saveprint').click(); }
      else if (mod && k === 'f' && !e.shiftKey) { e.preventDefault(); openFind(false); }
      else if (mod && k === 'h') { e.preventDefault(); openFind(true); }
      else if (mod && e.shiftKey && k === 'f') { e.preventDefault(); toggleFocus(); }
      else if (mod && k === 'y' && document.activeElement === ed) { e.preventDefault(); document.execCommand('redo'); afterEdit(); }
      else if (mod && k === '.') {
        e.preventDefault(); const sel = getSelection(); if (!sel.rangeCount) return;
        const f = findingAt(sel.anchorNode, sel.anchorOffset);
        if (f) { const rect = f.range.getBoundingClientRect(); openMenu(f, rect.left, rect.bottom + 4); }
      } else if (e.key === 'Escape') {
        if (!menu.classList.contains('hidden')) hideMenu();
        else if (!$('#findbar').classList.contains('hidden')) closeFind();
        else if (document.body.classList.contains('writing-focus')) toggleFocus(false);
      }
    };
    document.addEventListener('keydown', onKey);

    const guard = e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', guard);
    const onSpell = () => { if (document.body.contains(ed)) analyse(); else window.removeEventListener('rw-spell-ready', onSpell); };
    window.addEventListener('rw-spell-ready', onSpell);
    window.addEventListener('hashchange', function off() {
      window.removeEventListener('beforeunload', guard);
      window.removeEventListener('hashchange', off);
      window.removeEventListener('rw-spell-ready', onSpell);
      if (autoTimer) clearInterval(autoTimer);
      document.body.classList.remove('writing-focus');
      if (HL_OK) ['rw-err', 'rw-warn', 'rw-unv', 'rw-style', 'rw-find', 'rw-find-cur'].forEach(k => CSS.highlights.delete(k));
    });

    normalizeBlocks();
    updateStatus();
    analyse();
    if (sideTab === 'preview') renderPreview();
    if (!readOnly) ed.focus();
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
      ['MonthlyNumber', 'الرقم الشهري'], ['PID', 'التسلسل'], ['PName', 'اسم المريض'], ['Dname', 'الطبيب'], ['DT', 'التاريخ'], ['TestType', 'الفحص'],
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
        if (k === 'MonthlyNumber') return `<td class="num"><b>${esc(p.MonthlyNumber ?? '')}</b>${p.SeqProvisional ? ' <span class="badge fb" title="رقم مؤقت سجل بدون اتصال">مؤقت</span>' : ''}</td>`;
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
    const d = S.settings.csvDelimiter === ';' ? ';' : ',';
    const lines = [cols.map(c => q(c[1])).join(d)].concat(rows.map(p => cols.map(([k]) => q(k === 'DT' ? fmtDate(p[k]) : k === 'State' ? (p.State === 'Completed' ? 'مكتمل' : 'انتظار') : p[k])).join(d)));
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

  /* ================= Accounting: daily / monthly / annual / comparison ================= */
  const cur = () => esc(S.settings.currency);
  function billedNote(sum) {
    return S.settings.trackPayments
      ? `<div class="stats">${statBox('wallet', 'green', 'المبالغ المستلمة فعلياً', `${money(sum.TotalCollected)} <small>${cur()}</small>`, `<small class="muted">مسجلة لـ ${sum.PaymentsRecorded} من ${sum.TotalExaminations} فحص</small>`)}
         ${statBox('clock', 'amber', 'المبالغ المتبقية (للسجلات المسجل دفعها)', `${money(sum.OutstandingBalance)} <small>${cur()}</small>`)}</div>`
      : `<p class="muted tiny">جميع المبالغ هنا هي <b>مبالغ مفوترة</b> حسب سعر الفحص. النظام لا يسجل المبالغ المستلمة فعلياً (يمكن تفعيل تسجيل الدفعات من الاعدادات).</p>`;
  }
  const statBox = (ico, cls, label, val, extra = '') => `<div class="stat"><div class="stat-ico ${cls}">${ICO[ico]}</div><div class="stat-body"><div class="stat-label">${label}</div><div class="stat-val num">${val}</div>${extra}</div></div>`;
  function summaryCards(sum) {
    return `<div class="stats">
      ${statBox('all', '', 'عدد الفحوصات', sum.TotalExaminations, `<small class="muted">${sum.TotalPatients} مريض مختلف</small>`)}
      ${statBox('check', 'green', 'تقارير مكتملة', sum.CompletedReports)}
      ${statBox('clock', 'amber', 'تقارير معلقة', sum.PendingReports)}
      ${statBox('wallet', 'teal', 'اجمالي المبلغ المفوتر', `${money(sum.TotalRevenue)} <small>${cur()}</small>`, `<small class="muted">MRI ${money(sum.TotalMRI)} · CT ${money(sum.TotalCT)} · المعدل ${money(sum.AverageRevenue)}</small>`)}
    </div>${billedNote(sum)}`;
  }
  function breakdownTable(title, m, { admin = true } = {}) {
    const entries = Object.entries(m || {}).sort((a, b) => b[1].s - a[1].s || b[1].n - a[1].n);
    const tot = entries.reduce((x, [, v]) => x + v.s, 0); const maxS = Math.max(1, ...entries.map(([, v]) => admin ? v.s : v.n));
    return `<div class="card bd-card"><h2>${title}</h2>${entries.length ? `<div class="bd-list">
      <div class="bd-head"><span>البند</span><span>العدد</span>${admin ? '<span>المبلغ</span><span>%</span>' : ''}</div>
      ${entries.map(([k, v]) => `<div class="bd-row${admin ? '' : ' no-money'}">
        <span class="bd-k" title="${esc(k)}">${esc(k)}</span><b class="bd-n num">${v.n}</b>
        ${admin ? `<span class="bd-s num">${money(v.s)}</span><span class="bd-p num">${tot ? Math.round((v.s / tot) * 1000) / 10 : 0}%</span>` : ''}
        <div class="mini-bar bd-bar"><span style="width:${Math.round(((admin ? v.s : v.n) / maxS) * 100)}%"></span></div>
      </div>`).join('')}
      </div>` : '<p class="muted">لا توجد بيانات</p>'}</div>`;
  }
  function breakdowns(sum, opts) {
    return `<div class="bd-grid">
      ${breakdownTable('حسب نوع الفحص والصبغة', sum.RevenueBreakdown.byTypeContrast, opts)}
      ${breakdownTable('حسب نوع الصبغة', sum.RevenueBreakdown.byContrast, opts)}
      ${breakdownTable('حسب الفاحص (المشغل)', sum.OperatorBreakdown, opts)}
      ${breakdownTable('حسب الطبيب المحول', sum.DoctorBreakdown, opts)}
    </div>`;
  }
  function compareTable(a, b, la, lb) {
    const labels = { TotalExaminations: 'عدد الفحوصات', TotalPatients: 'عدد المرضى', CompletedReports: 'تقارير مكتملة', PendingReports: 'تقارير معلقة', TotalMRI: 'مبلغ MRI', TotalCT: 'مبلغ CT', TotalRevenue: 'اجمالي المفوتر', AverageRevenue: 'معدل الفحص' };
    return `<div class="table-wrap"><table class="list"><thead><tr><th>البند</th><th>${esc(la)}</th><th>${esc(lb)}</th><th>الفرق</th><th>التغير %</th></tr></thead><tbody>
      ${Acct.compare(a, b).map(r => `<tr><td>${labels[r.key]}</td><td class="num">${money(r.a)}</td><td class="num">${money(r.b)}</td>
        <td class="num ${r.diff > 0 ? 'ok-txt' : r.diff < 0 ? 'warn-txt' : ''}">${r.diff > 0 ? '+' : ''}${money(r.diff)}</td><td class="num">${r.pct == null ? '—' : r.pct + '%'}</td></tr>`).join('')}
    </tbody></table></div>`;
  }

  routes.accounting = async function (arg) {
    const mode = (arg || 'month').split(':')[0];
    const param = (arg || '').split(':')[1] || '';
    const all = await DB.all('patients');
    const periods = await Acct.listPeriods(all);
    const years = [...new Set(periods.map(p => p.PeriodKey.slice(0, 4)).concat(today().slice(0, 4)))].sort().reverse();
    const tabs = [['day', 'يومي'], ['month', 'شهري'], ['year', 'سنوي'], ['compare', 'مقارنة شهرين']];
    const periodOpts = sel => periods.map(p => `<option value="${p.PeriodKey}" ${p.PeriodKey === sel ? 'selected' : ''}>${esc(p.PeriodName)} — ${STATUS_AR[p.Status]}</option>`).join('');
    let body = '', rows = [], title = '', range = '';

    if (mode === 'day') {
      const d = param || today(); rows = all.filter(p => p.DT === d);
      title = `الملخص اليومي — ${fmtDate(d)}`; range = `${fmtDate(d)}`;
      body = `<div class="card row"><label>التاريخ</label><input type="date" id="acc-d" value="${d}"></div>`;
    } else if (mode === 'year') {
      const y = param || today().slice(0, 4); rows = all.filter(p => String(p.DT).startsWith(y));
      title = `الملخص السنوي — ${y}`; range = `01/01/${y} — 31/12/${y}`;
      const months = Array.from({ length: 12 }, (_, i) => `${y}-${pad(i + 1)}`);
      const perMonth = months.map(k => ({ k, s: Acct.summarize(Acct.inPeriod(all, k)), p: periods.find(x => x.PeriodKey === k) }));
      const maxR = Math.max(1, ...perMonth.map(x => x.s.TotalRevenue));
      body = `<div class="card row"><label>السنة</label><select id="acc-y">${years.map(x => `<option ${x === y ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
        <div class="card"><h2>حسب الشهر</h2><div class="table-wrap"><table class="list"><thead><tr><th>الشهر</th><th>الحالة</th><th>الفحوصات</th><th>MRI</th><th>CT</th><th>المفوتر</th><th></th></tr></thead><tbody>
        ${perMonth.map(x => `<tr><td><a href="#accounting/month:${x.k}">${esc(Acct.periodName(x.k))}</a></td><td>${x.p ? STATUS_AR[x.p.Status] : '—'}</td><td class="num">${x.s.TotalExaminations}</td>
          <td class="num">${money(x.s.TotalMRI)}</td><td class="num">${money(x.s.TotalCT)}</td><td class="num"><b>${money(x.s.TotalRevenue)}</b></td>
          <td style="min-width:120px"><div class="mini-bar"><span style="width:${Math.round((x.s.TotalRevenue / maxR) * 100)}%"></span></div></td></tr>`).join('')}
        </tbody></table></div></div>`;
    } else if (mode === 'compare') {
      const [ka, kb] = (param || `${Acct.prevPeriod(curPeriod())},${curPeriod()}`).split(',');
      const sa = Acct.summarize(Acct.inPeriod(all, ka)), sb = Acct.summarize(Acct.inPeriod(all, kb));
      title = 'مقارنة شهرين'; range = `${Acct.periodName(ka)} ↔ ${Acct.periodName(kb)}`;
      body = `<div class="card row"><label>الشهر الاول</label><select id="cmp-a">${periodOpts(ka)}</select><label>الشهر الثاني</label><select id="cmp-b">${periodOpts(kb)}</select></div>
        ${compareTable(sa, sb, Acct.periodName(ka), Acct.periodName(kb))}
        <div class="bd-grid">${breakdownTable(`${Acct.periodName(ka)} — حسب الفحص`, sa.RevenueBreakdown.byTypeContrast)}${breakdownTable(`${Acct.periodName(kb)} — حسب الفحص`, sb.RevenueBreakdown.byTypeContrast)}</div>`;
    } else {
      const k = param || curPeriod(); rows = Acct.inPeriod(all, k);
      const per = periods.find(x => x.PeriodKey === k);
      const b = Acct.periodBounds(k);
      title = `الملخص الشهري — ${Acct.periodName(k)}`; range = `${fmtDate(b.StartDate)} — ${fmtDate(b.EndDate)} · الفترة المحاسبية ${k} (${STATUS_AR[(per && per.Status) || 'Open']})`;
      body = `<div class="card row"><label>الفترة المحاسبية</label><select id="acc-m">${periodOpts(k)}</select>
        ${per && per.ArchiveID ? `<a class="btn small ghost" href="#archive/${k}">${ICO.archive} فتح الأرشيف</a>` : ''}</div>`;
    }
    const sum = rows.length || mode !== 'compare' ? Acct.summarize(rows, { trackPayments: S.settings.trackPayments }) : null;
    view().innerHTML = `
      <div class="page-head"><h1>المحاسبة والتقارير المالية</h1>
        <div class="row">${mode !== 'compare' ? `<button class="btn small ghost" id="acc-csv">تصدير CSV</button><button class="btn small" id="acc-print">${ICO.print} طباعة الكشف المالي</button>` : ''}</div></div>
      <div class="tabs">${tabs.map(([k, t]) => `<a href="#accounting/${k}" class="${k === mode ? 'active' : ''}">${t}</a>`).join('')}</div>
      ${body}
      ${mode !== 'compare' ? `<div class="period-banner"><b>${esc(title)}</b><span>${esc(range)}</span></div>${summaryCards(sum)}${breakdowns(sum)}` : `<div class="period-banner"><b>${esc(title)}</b><span>${esc(range)}</span></div>`}`;
    const nav = v => go(`accounting/${mode}:${v}`);
    if ($('#acc-d')) $('#acc-d').onchange = e => nav(e.target.value);
    if ($('#acc-y')) $('#acc-y').onchange = e => nav(e.target.value);
    if ($('#acc-m')) $('#acc-m').onchange = e => nav(e.target.value);
    if ($('#cmp-a')) $('#cmp-a').onchange = $('#cmp-b').onchange = () => nav(`${$('#cmp-a').value},${$('#cmp-b').value}`);
    if ($('#acc-csv')) $('#acc-csv').onclick = () => exportCSV(rows, PATIENT_COLS(true), `accounting_${mode}_${param || 'current'}.csv`);
    if ($('#acc-print')) $('#acc-print').onclick = () => printStatement({ title, range, sum, kind: 'statement' });
  };
  const PATIENT_COLS = admin => [
    ['MonthlyNumber', 'الرقم الشهري'], ['PID', 'التسلسل'], ['PName', 'اسم المريض'], ['Dname', 'الطبيب'], ['DT', 'التاريخ'], ['TestType', 'الفحص'],
    ['Contrast', 'الصبغة'], ['PRICE', 'السعر'], ...(S.settings.trackPayments ? [['PAID', 'المستلم']] : []), ['PAGE', 'العمر'], ['PHONE', 'الهاتف'],
    ...(admin ? [['Testeer', 'الفاحص']] : []), ['Notess', 'الملاحظات'], ['NUSER', 'المستخدم'], ['State', 'الحالة'],
  ];

  /* ================= Monthly closing & archive ================= */
  routes.closing = async function (arg) {
    if (arg && arg.startsWith('close-')) return closeWizard(arg.slice(6));
    const all = await DB.all('patients');
    const periods = await Acct.listPeriods(all);
    const archives = await DB.all('monthlyArchives');
    const admin = isAdmin();
    const pk = curPeriod();
    view().innerHTML = `
      <div class="page-head"><h1>إغلاق الشهر والأرشيف الشهري</h1>
        <div class="row"><input id="arc-q" placeholder="بحث عن شهر (مثال 2026-12 او كانون)" style="width:240px"><a class="btn small ghost" href="#accounting/compare">مقارنة شهرين</a></div></div>
      <div class="card info-card">
        <p>اغلاق الشهر <b>لا يحذف</b> اي سجل ولا يصفر قاعدة البيانات: يتم حفظ لقطة مالية ثابتة ومختومة (Hash) للشهر في الأرشيف، ويصبح الشهر للقراءة فقط،
        وتبدأ الفترة الجديدة بترقيم شهري من 1 وبمجاميع صفرية لانها تحسب حسب الفترة فقط. تؤخذ نسخة احتياطية تلقائياً قبل كل اغلاق.</p>
      </div>
      <div class="table-wrap"><table class="list" id="per-table"><thead><tr><th>الفترة</th><th>الحالة</th><th>الفحوصات</th>${admin ? '<th>المفوتر</th>' : ''}<th>معلقة</th><th>اغلق في / بواسطة</th><th>الاجراءات</th></tr></thead><tbody>
      ${periods.map(p => {
        const rows = Acct.inPeriod(all, p.PeriodKey); const s = Acct.summarize(rows);
        const arcs = archives.filter(a => a.PeriodKey === p.PeriodKey);
        return `<tr data-q="${esc(p.PeriodKey + ' ' + p.PeriodName)}">
          <td><b>${esc(p.PeriodName)}</b> <small class="muted num">${p.PeriodKey}</small>${p.PeriodKey === pk ? ' <span class="badge local">الحالية</span>' : ''}</td>
          <td><span class="pill st-${p.Status}">${STATUS_AR[p.Status]}</span></td>
          <td class="num">${s.TotalExaminations}</td>${admin ? `<td class="num">${money(s.TotalRevenue)}</td>` : ''}<td class="num">${s.PendingReports}</td>
          <td class="tiny">${p.ClosedAt ? `${fmtTs(p.ClosedAt.replace('Z', '').slice(0, 19))} — ${esc(p.ClosedBy)}` : '—'}${p.Status === 'Reopened' ? `<br><span class="warn-txt">اعيد فتحه: ${esc(p.ReopenReason || '')}</span>` : ''}</td>
          <td class="actions-cell">
            ${arcs.length ? `<a class="btn small ghost" href="#archive/${p.PeriodKey}">${ICO.archive} الأرشيف (${arcs.length})</a>` : ''}
            ${admin && p.Status !== 'Closed' && rows.length ? `<a class="btn small" href="#closing/close-${p.PeriodKey}">${ICO.lock} اغلاق الشهر</a>` : ''}
            ${admin && p.Status === 'Closed' ? `<button class="btn small red" data-reopen="${p.PeriodKey}">اعادة فتح</button>` : ''}
            <a class="btn small ghost" href="#accounting/month:${p.PeriodKey}">الملخص</a>
          </td></tr>`;
      }).join('') || `<tr><td colspan="7" class="empty-state">لا توجد فترات بعد</td></tr>`}
      </tbody></table></div>`;
    $('#arc-q').oninput = e => { const q = e.target.value.trim(); $$('#per-table tbody tr').forEach(tr => { tr.style.display = !q || (tr.dataset.q || '').includes(q) ? '' : 'none'; }); };
    $$('[data-reopen]').forEach(b => {
      b.onclick = async () => {
        const k = b.dataset.reopen;
        const reason = await showModal({ title: `اعادة فتح ${Acct.periodName(k)}`, message: 'اعادة الفتح عملية مدققة: تسجل باسمك مع السبب. اللقطة المؤرشفة الاصلية لا تتغير، وعند الاغلاق مجدداً تنشأ نسخة جديدة.',
          input: { label: 'سبب اعادة الفتح (اجباري)', placeholder: 'مثال: تصحيح سعر فحص' }, confirmText: 'اعادة الفتح', danger: true });
        if (!reason) return;
        try { await Acct.reopenMonth(k, S.user.UserName, reason); toast('تم اعادة فتح الشهر وتسجيل العملية'); routes.closing(); }
        catch (e) { toast(errMsg(e), 'err'); }
      };
    });
  };

  async function closeWizard(k) {
    if (!isAdmin()) return routes.home();
    const all = await DB.all('patients');
    const rows = Acct.inPeriod(all, k);
    const checks = await Acct.preCloseChecks(k, all, today());
    const sum = Acct.summarize(rows, { trackPayments: S.settings.trackPayments });
    const critical = checks.filter(c => c.level === 'critical');
    const lvl = { critical: ['err', 'مانع'], warning: ['warn', 'تحذير'], info: ['info', 'معلومة'] };
    view().innerHTML = `
      <div class="page-head"><h1>${ICO.lock} اغلاق شهر ${esc(Acct.periodName(k))}</h1><a class="btn small ghost" href="#closing">رجوع</a></div>
      <div class="period-banner"><b>الفترة المحاسبية ${k}</b><span>${fmtDate(Acct.periodBounds(k).StartDate)} — ${fmtDate(Acct.periodBounds(k).EndDate)}</span></div>
      <div class="card"><h2>1. فحوصات ما قبل الاغلاق</h2>
        ${checks.length ? checks.map(c => `<div class="alert ${lvl[c.level][0]}"><div><b>${lvl[c.level][1]}:</b> ${esc(c.message)}
          ${c.items && c.items.length ? `<div class="tiny muted">${c.items.slice(0, 15).map(x => typeof x === 'number' ? `<a href="#edit/${x}">${x}</a>` : esc(x)).join('، ')}${c.items.length > 15 ? ' …' : ''}</div>` : ''}</div></div>`).join('')
        : '<div class="alert ok">لا توجد مشاكل — البيانات متسقة</div>'}
        ${checks.some(c => c.code === 'dup-monthly') ? '<button class="btn small" id="fix-prov">اعادة ترقيم السجلات المؤقتة المكررة</button>' : ''}
      </div>
      <div class="card"><h2>2. ملخص الشهر للتأكيد</h2>${summaryCards(sum)}${breakdowns(sum)}</div>
      <div class="card"><h2>3. التأكيد النهائي</h2>
        <ul class="tiny">
          <li>ستؤخذ نسخة احتياطية كاملة تلقائياً${S.settings.autoDownloadBackupOnClose !== false ? ' وتنزل كملف على جهازك' : ''}.</li>
          <li>ستحفظ لقطة ثابتة لـ ${rows.length} سجل مع بصمة SHA-256 ويتم التحقق منها قبل اعتماد الاغلاق.</li>
          <li>لن يتم حذف او تعديل اي مريض. سجلات الشهر ستصبح للقراءة فقط.</li>
          <li>تبدأ فترة ${esc(Acct.periodName(Acct.nextPeriod(k)))} بترقيم شهري مستقل يبدأ من 1.</li>
        </ul>
        <label class="chk"><input type="checkbox" id="cw-ok"> راجعت الملخص واؤكد صحة الارقام</label>
        <div class="field" style="max-width:320px;margin-top:10px"><label>اكتب رمز الفترة <b class="num">${k}</b> للتأكيد</label><input id="cw-key" class="ltr num" placeholder="${k}"></div>
        <div class="actions"><button class="btn red" id="cw-go" disabled>${ICO.lock} اغلاق الشهر نهائياً</button></div>
        <ol class="steps" id="cw-steps"></ol>
      </div>`;
    const go2 = $('#cw-go');
    const upd = () => { go2.disabled = !!critical.length || !$('#cw-ok').checked || $('#cw-key').value.trim() !== k; };
    $('#cw-ok').onchange = upd; $('#cw-key').oninput = upd; upd();
    const fp = $('#fix-prov');
    if (fp) fp.onclick = async () => {
      const prov = rows.filter(p => p.SeqProvisional);
      if (!prov.length) return toast('الارقام المكررة ليست مؤقتة — راجع السجلات يدوياً', 'err');
      for (const p of prov) {
        const c = await DB.get('sequenceCounters', k); const n = ((c && c.Last) || 0) + 1;
        const old = { ...p };
        await DB.put('sequenceCounters', { PeriodKey: k, Last: n, UpdatedAt: new Date().toISOString() });
        await DB.put('patients', { ...p, MonthlyNumber: n, SeqProvisional: false });
        await Acct.log({ user: S.user.UserName, action: 'Patient record changed', period: k, recordId: p.PID, description: `اعادة ترقيم رقم مؤقت ${old.MonthlyNumber} ← ${n}` });
      }
      toast(`تم اعادة ترقيم ${prov.length} سجل`); closeWizard(k);
    };
    const stepNames = { checks: 'فحص اتساق البيانات', backup: 'انشاء نسخة احتياطية', snapshot: 'توليد لقطة الاغلاق', verify: 'التحقق من سلامة اللقطة', close: 'اعتماد الاغلاق وبدء فترة جديدة' };
    go2.onclick = async () => {
      go2.disabled = true;
      const steps = $('#cw-steps'); steps.innerHTML = '';
      const mark = s => { $$('li', steps).forEach(li => li.classList.add('done')); steps.insertAdjacentHTML('beforeend', `<li class="active">${stepNames[s]}…</li>`); };
      try {
        const { archive } = await Acct.closeMonth(k, S.user.UserName, {
          today: today(), trackPayments: S.settings.trackPayments, onStep: mark,
          backup: async reason => (await createBackup(reason, { pinned: true, download: S.settings.autoDownloadBackupOnClose !== false })).id,
        });
        $$('li', steps).forEach(li => { li.classList.remove('active'); li.classList.add('done'); });
        toast(`تم اغلاق ${Acct.periodName(k)} بنجاح`);
        setTimeout(() => go('archive/' + archive.PeriodKey), 700);
      } catch (e) {
        $$('li.active', steps).forEach(li => { li.classList.remove('active'); li.classList.add('failed'); });
        await showModal({ title: 'لم يتم اغلاق الشهر', message: errMsg(e) + ' — لم تتغير حالة الشهر.', confirmText: 'حسناً', cancelText: null });
        upd();
      }
    };
  }

  routes.archive = async function (arg) {
    const [k, ver] = String(arg || '').split('@');
    if (!k) return go('closing');
    const all = await DB.all('patients');
    const versions = (await DB.all('monthlyArchives')).filter(a => a.PeriodKey === k).sort((a, b) => b.SnapshotVersion - a.SnapshotVersion);
    const period = await Acct.getPeriod(k);
    if (!versions.length) { view().innerHTML = `<div class="card empty-state">${ICO.archive}<p>لا يوجد أرشيف لهذا الشهر بعد.</p><a class="btn small" href="#closing">رجوع</a></div>`; return; }
    const arch = versions.find(a => String(a.SnapshotVersion) === ver) || versions.find(a => !a.Superseded) || versions[0];
    const valid = await Acct.verifyArchive(arch);
    const diff = Acct.diffWithSnapshot(arch, all);
    const rows = Acct.inPeriod(all, k).sort((a, b) => (a.MonthlyNumber || 0) - (b.MonthlyNumber || 0));
    const admin = isAdmin();
    const log = (await DB.all('activityLog')).filter(l => l.Period === k).sort((a, b) => b.Timestamp.localeCompare(a.Timestamp));
    view().innerHTML = `
      <div class="page-head"><h1>${ICO.archive} أرشيف ${esc(arch.PeriodName)}</h1>
        <div class="row">
          <button class="btn small" id="ar-print">${ICO.print} كشف الاغلاق الشهري</button>
          <button class="btn small ghost" id="ar-list">طباعة قائمة المرضى</button>
          <button class="btn small ghost" id="ar-receipts">طباعة كل الوصولات</button>
          <button class="btn small ghost" id="ar-csv">تصدير CSV / Excel</button>
          <button class="btn small ghost" id="ar-json">تصدير الأرشيف JSON</button>
          <a class="btn small ghost" href="#closing">رجوع</a>
        </div></div>
      <div class="period-banner"><b>الفترة ${k} · نسخة اللقطة ${arch.SnapshotVersion}${arch.Superseded ? ' (مستبدلة بنسخة احدث)' : ''}</b>
        <span>${fmtDate(arch.StartDate)} — ${fmtDate(arch.EndDate)} · اغلق ${fmtTs(arch.ClosedAt.replace('Z', '').slice(0, 19))} بواسطة ${esc(arch.ClosedBy)} · الحالة الحالية: ${STATUS_AR[(period && period.Status) || 'Open']}</span></div>
      <div class="alert ${valid ? 'ok' : 'err'}">${valid ? ICO.check : ICO.lock}<div><b>${valid ? 'اللقطة سليمة' : 'تحذير: بصمة اللقطة لا تطابق محتواها!'}</b>
        <span class="tiny ltr-inline"> SHA-256 ${esc(arch.SnapshotHash)}</span></div></div>
      ${versions.length > 1 ? `<div class="card row"><span>النسخ:</span>${versions.map(v => `<a class="btn small ${v.ArchiveID === arch.ArchiveID ? '' : 'ghost'}" href="#archive/${k}@${v.SnapshotVersion}">v${v.SnapshotVersion} — ${fmtDate(v.ClosedAt.slice(0, 10))}</a>`).join('')}</div>` : ''}
      ${diff.changed.length || diff.missing.length || diff.added.length ? `<div class="alert warn"><div><b>السجلات الحالية تختلف عن اللقطة المؤرشفة</b> (بعد اعادة فتح او تصحيح):
        ${diff.changed.length ? `معدلة ${diff.changed.length} [${diff.changed.slice(0, 8).map(c => `${c.PID}: ${c.fields.join('/')}`).join('، ')}]` : ''} ${diff.missing.length ? ` · محذوفة ${diff.missing.length}` : ''} ${diff.added.length ? ` · مضافة ${diff.added.length}` : ''}
        <br><span class="tiny">الأرقام المالية ادناه هي ارقام اللقطة الاصلية ولا تتغير.</span></div></div>` : ''}
      ${summaryCards(arch)}
      ${breakdowns(arch)}
      <div class="card"><h2>المرضى المؤرشفون (${rows.length}) <span class="badge">للقراءة فقط</span></h2>
        <div class="table-wrap"><table class="list"><thead><tr><th>الرقم الشهري</th><th>التسلسل</th><th>اسم المريض</th><th>التاريخ</th><th>الفحص</th><th>السعر</th><th>الحالة</th><th></th></tr></thead><tbody>
        ${rows.map(p => `<tr><td class="num"><b>${p.MonthlyNumber ?? ''}</b></td><td class="num">${p.PID}</td><td>${esc(p.PName)}</td><td class="num">${fmtDate(p.DT)}</td>
          <td>${esc(p.TestType)} ${esc(p.Contrast)}</td><td class="num">${money(p.PRICE)}</td><td><span class="pill ${esc(p.State)}">${p.State === 'Completed' ? 'مكتمل' : 'انتظار'}</span></td>
          <td class="actions-cell"><a class="btn small ghost" href="#write/${p.PID}">التقرير</a>${hasText(p.RTXT) ? `<button class="btn small green" data-print="${p.PID}">طباعة</button>` : ''}<button class="btn small ghost" data-receipt="${p.PID}">وصل</button></td></tr>`).join('')}
        </tbody></table></div></div>
      <div class="card"><h2>سجل عمليات هذه الفترة</h2>${activityTable(log.slice(0, 100))}</div>`;
    bindPrintButtons();
    const title = `كشف الاغلاق الشهري — ${arch.PeriodName}`;
    $('#ar-print').onclick = () => printStatement({ title, range: `${fmtDate(arch.StartDate)} — ${fmtDate(arch.EndDate)} · نسخة ${arch.SnapshotVersion}`, sum: arch, kind: 'closing', arch });
    $('#ar-list').onclick = () => printList(rows, PATIENT_COLS(admin), { from: arch.StartDate, to: arch.EndDate });
    $('#ar-receipts').onclick = () => printAllReceipts(rows);
    $('#ar-csv').onclick = async () => {
      const idx = arch.SnapshotFields;
      const snapRows = arch.Snapshot.map(r => Object.fromEntries(idx.map((f, i) => [f, r[i]])));
      exportCSV(snapRows, PATIENT_COLS(true).filter(c => idx.includes(c[0])), `archive_${k}_v${arch.SnapshotVersion}.csv`);
      await Acct.log({ user: S.user.UserName, action: 'Archive exported', period: k, recordId: arch.ArchiveID, description: 'CSV' });
    };
    $('#ar-json').onclick = async () => {
      const data = { app: 'report-writer-archive', version: 1, exported: new Date().toISOString(), archive: arch, versions: versions.map(v => v.ArchiveID), period, patients: rows, activityLog: log };
      download(`archive_${k}_v${arch.SnapshotVersion}.json`, JSON.stringify(data, null, 1), 'application/json');
      await Acct.log({ user: S.user.UserName, action: 'Archive exported', period: k, recordId: arch.ArchiveID, description: 'JSON' });
    };
  };

  const ACTION_AR = {
    'Month opened': 'فتح شهر', 'Month closed': 'اغلاق شهر', 'Month reopened': 'اعادة فتح شهر', 'Closing snapshot generated': 'توليد لقطة الاغلاق',
    'Financial correction': 'تصحيح مالي', 'Patient added to historical period': 'اضافة مريض لفترة سابقة', 'Patient record changed': 'تعديل سجل مريض',
    'Sync conflict': 'تعارض مزامنة', 'Sync enabled': 'تفعيل المزامنة', 'User changed': 'تعديل المستخدمين', 'Template changed': 'تعديل قوالب الطباعة',
    'Report sent': 'ارسال تقرير', 'Library updated': 'تحديث المكتبة المرجعية', 'Report PDF saved': 'حفظ تقرير PDF', 'Report signed': 'توقيع تقرير',
    'Archive exported': 'تصدير أرشيف', 'Archive restored': 'استرجاع أرشيف', 'Patient deleted': 'حذف مريض', 'Database migrated': 'ترقية قاعدة البيانات',
    'Report changed in closed period': 'تعديل تقرير في شهر مغلق', 'Backup restored': 'استرجاع نسخة احتياطية', 'Dictionary changed': 'تعديل القاموس',
  };
  function activityTable(rows) {
    return rows.length ? `<div class="table-wrap"><table class="list"><thead><tr><th>الوقت</th><th>المستخدم</th><th>العملية</th><th>الفترة</th><th>السجل</th><th>الوصف</th></tr></thead><tbody>
      ${rows.map(l => `<tr><td class="num tiny">${fmtTs(l.Timestamp.replace('Z', '').slice(0, 19))}</td><td>${esc(l.User)}</td><td><span class="badge act-${esc(l.Action.split(' ')[0])}">${esc(ACTION_AR[l.Action] || l.Action)}</span></td>
        <td class="num">${esc(l.Period)}</td><td class="num">${esc(l.RecordID)}</td><td class="tiny">${esc(l.Description)}</td></tr>`).join('')}
    </tbody></table></div>` : '<p class="muted">لا توجد عمليات مسجلة</p>';
  }

  /* ================= Template designer (قوالب الطباعة) ================= */
  const getPath = (o, path) => path.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
  const setPath = (o, path, v) => { const ks = path.split('.'); let x = o; ks.slice(0, -1).forEach(k => { if (x[k] == null || typeof x[k] !== 'object') x[k] = {}; x = x[k]; }); x[ks[ks.length - 1]] = v; };
  const SIGN_MODES = [['user', 'توقيع الطبيب كاتب التقرير (من صفحة توقيعي) او التوقيع المباشر'], ['template', 'صورة توقيع ثابتة في القالب'], ['text', 'نص فقط (بدون صورة)']];
  async function saveTemplate(t) {
    const clean = JSON.parse(JSON.stringify(t)); delete clean.modified;
    await saveSetting('tpl:' + t.id, clean);
    Acct.log({ user: S.user.UserName, action: 'Template changed', description: `حفظ قالب «${t.name}»` }).catch(() => {});
  }
  async function deleteTemplate(id) { await DB.del('settings', 'tpl:' + id); delete S.settings['tpl:' + id]; }

  routes.templates = async function (arg) {
    const all = tplList();
    const act = { ...DEFAULT_TPL, ...(S.settings.activeTemplates || {}) };
    const cur = all.find(t => t.id === arg) || all.find(t => t.id === act.report);
    let t = JSON.parse(JSON.stringify(cur));
    let dirty = false;
    const sample = (await DB.all('patients')).filter(x => hasText(x.RTXT)).sort((a, b) => String(b._updatedAt || b.DT).localeCompare(String(a._updatedAt || a.DT)))[0]
      || { PID: 2612001, MonthlyNumber: 1, PeriodKey: curPeriod(), PName: 'اسم المريض (مثال)', PAGE: '45', PSEX: 'ذكر', DT: today(), Dname: 'د. الطبيب المحول', TestType: 'MRI', Contrast: 'Native', PRICE: 75, PAID: 75, PHONE: '07700000000', NUSER: S.user.UserName, Testeer: 'الفاحص', Notess: '', CreatedAt: new Date().toISOString(),
        RTXT: '<div><font color="#0072BC"><b>BRAIN MRI native</b></font></div><div>&nbsp;</div><div>Normal gray and white matter signal. No mid line shift. No hydrocephalus.</div><div>&nbsp;</div><div><b><u>IMPRESSION:</u></b> Normal study.</div>' };
    const samplePhotos = sample.PID ? (await photosFor(sample.PID)).filter(x => x.Print !== false) : [];
    const demoPhotos = samplePhotos.length ? samplePhotos : [{ dataUrl: IMG.logo, caption: 'صورة توضيحية 1' }, { dataUrl: IMG.logo, caption: 'صورة توضيحية 2' }];
    const isRep = t.type === 'report';
    const sel = (path, opts) => `<select data-p="${path}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(getPath(t, path)) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    const inp = (path, type = 'text', attrs = '') => type === 'checkbox'
      ? `<input type="checkbox" data-p="${path}" ${getPath(t, path) ? 'checked' : ''} ${attrs}>`
      : `<input type="${type}" data-p="${path}" value="${esc(getPath(t, path) ?? '')}" ${attrs}>`;
    const fld = (label, html, cls = '') => `<div class="field ${cls}"><label>${label}</label>${html}</div>`;
    const imgCtl = (path, defLabel) => `<div class="img-ctl"><img src="${getPath(t, path) || ''}" alt="" class="${getPath(t, path) ? '' : 'hidden'}">
      <span class="muted tiny">${getPath(t, path) ? 'صورة مخصصة' : defLabel}</span>
      <label class="btn tiny ghost">رفع صورة<input type="file" accept="image/*" data-img="${path}" hidden></label>
      ${path === 'signature.image' ? '<button type="button" class="btn tiny ghost" data-draw="signature.image">✍ رسم</button>' : ''}
      ${getPath(t, path) ? `<button type="button" class="btn tiny ghost" data-imgclear="${path}">${path === 'signature.image' ? 'ازالة' : 'استخدام الافتراضية'}</button>` : ''}</div>`;
    const usedKeys = new Set((t.info.fields || []).map(x => x.key));
    view().innerHTML = `
      <div class="page-head"><h1>${ICO.print} قوالب الطباعة</h1>
        <div class="row">
          <button class="btn small" id="t-new-r">＋ قالب تقرير جديد</button>
          <button class="btn small" id="t-new-i">＋ قالب وصل / فاتورة جديد</button>
          <label class="btn small ghost">استيراد قالب<input type="file" id="t-imp" accept=".json" hidden></label>
        </div></div>
      <div class="tpl-layout">
        <aside class="tpl-list card">
          ${[['report', 'قوالب التقرير'], ['invoice', 'قوالب الوصل / الفاتورة']].map(([type, title]) => `<h2>${title}</h2>
            ${all.filter(x => x.type === type).map(x => `<a href="#templates/${esc(x.id)}" class="tpl-item ${x.id === t.id ? 'active' : ''}">
              <b>${esc(x.name)}</b>
              <span>${x.id === act[type] ? '<span class="badge sync-ok">الافتراضي</span>' : ''}${x.builtin ? `<span class="badge">${x.modified ? 'مدمج · معدل' : 'مدمج'}</span>` : '<span class="badge local">مخصص</span>'}
              <small class="muted">${esc(x.page.size)}</small></span></a>`).join('')}`).join('')}
        </aside>
        <section class="tpl-editor">
          <div class="card tpl-bar">
            <input id="t-name" value="${esc(t.name)}" class="tpl-name" aria-label="اسم القالب">
            <span class="badge">${isRep ? 'تقرير' : 'وصل / فاتورة'}</span>
            <span id="t-dirty" class="tiny muted"></span><span class="spacer"></span>
            <button class="btn small" id="t-save">${ICO.check} حفظ</button>
            ${t.id === act[t.type] ? '' : '<button class="btn small soft" id="t-default">جعله الافتراضي</button>'}
            <button class="btn small ghost" id="t-dup">نسخ كقالب جديد</button>
            <button class="btn small ghost" id="t-test">طباعة تجريبية</button>
            <button class="btn small ghost" id="t-exp">تصدير</button>
            ${t.builtin && t.modified ? '<button class="btn small ghost" id="t-restore">استعادة الاصل</button>' : ''}
            ${!t.builtin ? '<button class="btn small red" id="t-del">حذف</button>' : ''}
          </div>
          <div class="tpl-cols">
            <form id="tf" class="tpl-form" autocomplete="off">
              <details open class="card"><summary>الورق والهوامش</summary><div class="grid g3">
                ${fld('حجم الورق', sel('page.size', [['A4', 'A4'], ['A5', 'A5'], ['Letter', 'Letter'], ['80mm', 'طابعة حرارية 80mm']]))}
                ${fld('الاتجاه', sel('page.orientation', [['portrait', 'عمودي'], ['landscape', 'افقي']]))}
                ${fld('ترقيم الصفحات', inp('pageNumbers', 'checkbox'))}
                ${fld('الهامش العلوي mm', inp('page.margin.top', 'number', 'min="0" max="80" step="1"'))}
                ${fld('الهامش السفلي mm', inp('page.margin.bottom', 'number', 'min="0" max="80"'))}
                ${fld('الهامش الايمن mm', inp('page.margin.right', 'number', 'min="0" max="50"'))}
                ${fld('الهامش الايسر mm', inp('page.margin.left', 'number', 'min="0" max="50"'))}
              </div></details>
              <details open class="card"><summary>الترويسة (اعلى الورقة)</summary><div class="grid g3">
                ${fld('النوع', sel('header.mode', [['image', 'صورة ترويسة'], ['text', 'نص + شعار'], ['none', 'بدون (ورق مطبوع مسبقاً)']]))}
                ${fld('ارتفاع الصورة mm (0 = تلقائي)', inp('header.heightMm', 'number', 'min="0" max="120"'))}
                ${fld('صورة الترويسة', imgCtl('header.image', 'صورة المستشفى الافتراضية'), 'wide')}
                ${fld('السطر الاول', inp('header.line1'))}${fld('السطر الثاني', inp('header.line2'))}${fld('السطر الثالث', inp('header.line3'))}
                ${fld('اظهار الشعار', inp('header.logo', 'checkbox'))}
                ${fld('المحاذاة', sel('header.align', [['center', 'وسط'], ['right', 'يمين'], ['left', 'يسار']]))}
              </div><p class="muted tiny">يمكن استخدام {hospital} و {unit} في النصوص.</p></details>
              <details open class="card"><summary>العنوان</summary><div class="grid g3">
                ${fld('اظهار العنوان', inp('title.show', 'checkbox'))}${fld('النص', inp('title.text'))}
                ${fld('الحجم px', inp('title.size', 'number', 'min="8" max="40"'))}${fld('المحاذاة', sel('title.align', [['center', 'وسط'], ['right', 'يمين'], ['left', 'يسار']]))}
              </div></details>
              <details open class="card"><summary>بيانات المريض — الحقول وترتيبها</summary>
                <div class="grid g3">${fld('اظهار', inp('info.show', 'checkbox'))}${fld('الشكل', sel('info.style', [['table', 'جدول'], ['lines', 'اسطر']]))}${fld('عدد الاعمدة', inp('info.columns', 'number', 'min="1" max="4"'))}</div>
                <table class="list fields-tbl"><thead><tr><th>اظهار</th><th>الحقل</th><th>العنوان المطبوع</th><th>الترتيب</th></tr></thead><tbody>
                ${(t.info.fields || []).map((x, i) => `<tr data-i="${i}"><td><input type="checkbox" class="f-show" ${x.show ? 'checked' : ''}></td><td class="muted tiny">${esc(RW_Templates.FIELDS[x.key] || x.key)}</td>
                  <td><input class="f-label" value="${esc(x.label)}"></td><td class="actions-cell"><button type="button" class="btn tiny ghost f-up" ${i ? '' : 'disabled'}>▲</button><button type="button" class="btn tiny ghost f-down">▼</button><button type="button" class="btn tiny ghost f-rm" title="ازالة">✕</button></td></tr>`).join('')}
                </tbody></table>
                <div class="row" style="margin-top:6px"><select id="f-add"><option value="">＋ اضافة حقل…</option>${Object.entries(RW_Templates.FIELDS).filter(([k]) => !usedKeys.has(k)).map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select></div>
              </details>
              ${isRep ? `<details open class="card"><summary>نص التقرير</summary><div class="grid g3">
                ${fld('الخط', sel('body.font', RW_Templates.FONTS.map(x => [x, x])))}${fld('الحجم px', inp('body.size', 'number', 'min="8" max="30" step="0.5"'))}${fld('تباعد الاسطر', inp('body.lineHeight', 'number', 'min="1" max="3" step="0.05"'))}
              </div></details>
              <details open class="card"><summary>صور الفحص</summary><div class="grid g3">
                ${fld('طباعة الصور مع التقرير', inp('images.show', 'checkbox'))}${fld('عدد الصور في السطر', inp('images.perRow', 'number', 'min="1" max="4"'))}${fld('اقصى ارتفاع للصورة mm', inp('images.maxHeightMm', 'number', 'min="20" max="250"'))}
                ${fld('اظهار وصف الصورة', inp('images.captions', 'checkbox'))}${fld('عنوان قسم الصور', inp('images.title'))}
              </div></details>` : `<details open class="card"><summary>عبارة اسفل الوصل</summary><div class="grid g3">
                ${fld('اظهار', inp('thanks.show', 'checkbox'))}${fld('النص ({thanks} = العبارة من الاعدادات)', inp('thanks.text'), 'wide')}</div></details>`}
              <details open class="card"><summary>التوقيع</summary><div class="grid g3">
                ${fld('اظهار التوقيع', inp('signature.show', 'checkbox'))}
                ${fld('مصدر التوقيع', sel('signature.mode', SIGN_MODES), 'wide')}
                ${fld('عنوان فوق التوقيع', inp('signature.label'))}
                ${fld('الاسم (عند عدم وجود توقيع للطبيب)', inp('signature.name'))}${fld('الصفة', inp('signature.title'))}
                ${fld('صورة التوقيع الثابتة', imgCtl('signature.image', 'لا توجد'), 'wide')}
                ${fld('اظهار تاريخ ووقت التوقيع', inp('signature.showDate', 'checkbox'))}${fld('المحاذاة', sel('signature.align', [['right', 'يمين'], ['center', 'وسط'], ['left', 'يسار']]))}
              </div></details>
              <details class="card"><summary>الالوان والخط العام</summary><div class="grid g3">
                ${fld('اللون الرئيسي', inp('theme.accent', 'color'))}${fld('خلفية العناوين', inp('theme.labelBg', 'color'))}${fld('لون الحدود', inp('theme.border', 'color'))}
                ${fld('لون النص', inp('theme.text', 'color'))}${fld('الخط', sel('theme.font', RW_Templates.FONTS.map(x => [x, x])))}${fld('الحجم px', inp('theme.size', 'number', 'min="8" max="24" step="0.5"'))}
              </div></details>
              <details class="card"><summary>التذييل (اسفل الورقة)</summary><div class="grid g3">
                ${fld('النوع', sel('footer.mode', [['image', 'صورة تذييل'], ['text', 'نص'], ['none', 'بدون']]))}${fld('ارتفاع التذييل mm', inp('footer.heightMm', 'number', 'min="0" max="60"'))}
                ${fld('صورة التذييل', imgCtl('footer.image', 'صورة المستشفى الافتراضية'), 'wide')}${fld('نص التذييل', inp('footer.text'), 'wide')}
              </div></details>
              <details class="card"><summary>علامة مائية و CSS متقدم</summary><div class="grid g3">
                ${fld('نص العلامة المائية', inp('watermark.text'))}${fld('الشفافية', inp('watermark.opacity', 'number', 'min="0" max="0.5" step="0.01"'))}
                ${fld('CSS متقدم (اختياري) — مثال: .doc .rtxt { color: #222 }', `<textarea data-p="customCss" class="code" rows="5">${esc(t.customCss || '')}</textarea>`, 'wide')}
              </div></details>
            </form>
            <div class="tpl-preview card"><div class="row"><b>معاينة مباشرة</b><span class="spacer"></span><span class="muted tiny">${sample.PName ? esc(sample.PName) : ''}</span></div><div id="t-pv"></div></div>
          </div>
        </section>
      </div>`;

    const markDirty = () => { dirty = true; $('#t-dirty').textContent = 'تغييرات غير محفوظة'; S.dirtyGuard = () => dirty; };
    let pvT = null;
    const preview = () => { clearTimeout(pvT); pvT = setTimeout(async () => {
      const r = RW_Templates.render(t, sample, await tplCtx(sample, { preview: true, attachments: isRep ? demoPhotos : [] }));
      $('#t-pv').innerHTML = sheetHTML(r); fitSheet($('#t-pv'));
    }, 150); };
    const rerender = () => { S.dirtyGuard = null; const keep = JSON.parse(JSON.stringify(t)); const wasDirty = dirty; routes.templates._draft = { id: t.id, t: keep, dirty: wasDirty }; routes.templates(t.id); };
    if (routes.templates._draft && routes.templates._draft.id === t.id) { t = routes.templates._draft.t; if (routes.templates._draft.dirty) markDirty(); routes.templates._draft = null; $('#t-name').value = t.name; }
    else routes.templates._draft = null;

    $('#tf').addEventListener('input', e => {
      const el = e.target; if (!el.dataset.p) return;
      const v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? (el.value === '' ? 0 : +el.value) : el.value;
      setPath(t, el.dataset.p, v); markDirty(); preview();
    });
    $('#tf').addEventListener('change', e => { if (e.target.tagName === 'SELECT' && e.target.dataset.p) { setPath(t, e.target.dataset.p, e.target.value); markDirty(); preview(); } });
    $('#t-name').oninput = e => { t.name = e.target.value; markDirty(); };
    // fields table
    const ft = $('.fields-tbl');
    ft.addEventListener('input', e => { const tr = e.target.closest('tr[data-i]'); if (!tr) return; const x = t.info.fields[+tr.dataset.i]; if (e.target.classList.contains('f-label')) x.label = e.target.value; if (e.target.classList.contains('f-show')) x.show = e.target.checked; markDirty(); preview(); });
    ft.addEventListener('click', e => {
      const tr = e.target.closest('tr[data-i]'); if (!tr) return; const i = +tr.dataset.i; const L = t.info.fields;
      if (e.target.closest('.f-up') && i > 0) [L[i - 1], L[i]] = [L[i], L[i - 1]];
      else if (e.target.closest('.f-down') && i < L.length - 1) [L[i + 1], L[i]] = [L[i], L[i + 1]];
      else if (e.target.closest('.f-rm')) L.splice(i, 1); else return;
      markDirty(); rerender();
    });
    $('#f-add').onchange = e => { if (!e.target.value) return; t.info.fields.push({ key: e.target.value, label: RW_Templates.FIELDS[e.target.value], show: true }); markDirty(); rerender(); };
    // images
    $$('[data-img]').forEach(inpEl => { inpEl.onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      const isSig = inpEl.dataset.img === 'signature.image';
      const { dataUrl } = await fileToDataUrl(file, isSig ? { max: 700, type: 'image/png', limit: 300000 } : { max: 2000, quality: 0.85, limit: 450000 });
      setPath(t, inpEl.dataset.img, dataUrl); markDirty(); rerender();
    }; });
    $$('[data-imgclear]').forEach(b => { b.onclick = () => { setPath(t, b.dataset.imgclear, ''); markDirty(); rerender(); }; });
    $$('[data-draw]').forEach(b => { b.onclick = async () => { const img = await signaturePad({ title: 'رسم توقيع ثابت للقالب' }); if (img) { setPath(t, b.dataset.draw, img); if (t.signature.mode === 'text') t.signature.mode = 'template'; markDirty(); rerender(); } }; });
    // actions
    $('#t-save').onclick = async () => { await saveTemplate(t); dirty = false; S.dirtyGuard = null; toast('تم حفظ القالب'); routes.templates(t.id); };
    const tdef = $('#t-default'); if (tdef) tdef.onclick = async () => { if (dirty) await saveTemplate(t); await saveSetting('activeTemplates', { ...act, [t.type]: t.id }); dirty = false; S.dirtyGuard = null; toast('صار هذا القالب الافتراضي للطباعة'); routes.templates(t.id); };
    $('#t-dup').onclick = async () => { const n = { ...JSON.parse(JSON.stringify(t)), id: 'u' + Date.now().toString(36), name: t.name + ' (نسخة)', builtin: false }; delete n.modified; await saveTemplate(n); S.dirtyGuard = null; toast('تم انشاء نسخة جديدة'); go('templates/' + n.id); };
    const newTpl = async type => { const n = { ...RW_Templates.base(type), ...JSON.parse(JSON.stringify(activeTpl(type))), id: 'u' + Date.now().toString(36), name: type === 'report' ? 'قالب تقرير جديد' : 'قالب وصل جديد', builtin: false }; delete n.modified; await saveTemplate(n); S.dirtyGuard = null; go('templates/' + n.id); };
    $('#t-new-r').onclick = () => newTpl('report'); $('#t-new-i').onclick = () => newTpl('invoice');
    const tdel = $('#t-del'); if (tdel) tdel.onclick = async () => {
      const ok = await showModal({ title: 'حذف القالب', message: `حذف «${t.name}» نهائياً؟`, confirmText: 'حذف', danger: true }); if (!ok) return;
      await deleteTemplate(t.id);
      if (act[t.type] === t.id) await saveSetting('activeTemplates', { ...act, [t.type]: DEFAULT_TPL[t.type] });
      S.dirtyGuard = null; toast('تم حذف القالب'); go('templates');
    };
    const tres = $('#t-restore'); if (tres) tres.onclick = async () => { const ok = await showModal({ title: 'استعادة القالب الاصلي', message: 'سيتم الغاء كل التعديلات على هذا القالب المدمج.', confirmText: 'استعادة', danger: true }); if (!ok) return; await deleteTemplate(t.id); S.dirtyGuard = null; toast('تمت الاستعادة'); routes.templates(t.id); };
    $('#t-exp').onclick = () => { const x = JSON.parse(JSON.stringify(t)); delete x.modified; download(`template_${RW_PDF.safeName(t.name)}.json`, JSON.stringify({ app: 'report-writer-template', version: 1, template: x }, null, 1), 'application/json'); };
    $('#t-imp').onchange = async e => {
      const file = e.target.files[0]; e.target.value = ''; if (!file) return;
      try {
        const data = JSON.parse(await file.text()); const x = data.template || data;
        if (!x || !['report', 'invoice'].includes(x.type)) throw new Error('ملف قالب غير صالح');
        const n = RW_Templates.normalize({ ...x, id: 'u' + Date.now().toString(36), builtin: false, name: (x.name || 'قالب') + ' (مستورد)' });
        await saveTemplate(n); toast('تم استيراد القالب'); go('templates/' + n.id);
      } catch (err) { toast(errMsg(err), 'err'); }
    };
    $('#t-test').onclick = async () => {
      const r = RW_Templates.render(t, sample, await tplCtx(sample, { attachments: isRep ? demoPhotos : [] }));
      printDoc(r.html, pageCssOf(t));
    };
    preview();
  };

  /* ================= Reference library page ================= */
  routes.library = async function (arg) {
    const admin = isAdmin();
    if (arg && (arg === 'new' || arg.startsWith('edit:'))) return admin ? libraryEditor(arg === 'new' ? null : arg.slice(5)) : go('library');
    const all = await DB.all('referenceReports');
    const F = routes.library._f || (routes.library._f = { mod: '', reg: '', src: '', q: '', fav: false });
    const cnt = m => all.filter(e => e.Modality === m).length;
    view().innerHTML = `
      <div class="page-head"><h1>${ICO.book} المكتبة المرجعية للتقارير</h1>
        <div class="row">${admin ? `<a class="btn small" href="#library/new">＋ مرجع جديد</a>
          <button class="btn small ghost" id="lb-export">تصدير</button><label class="btn small ghost">استيراد<input type="file" id="lb-import" accept=".json" hidden></label>
          <button class="btn small ghost" id="lb-backfill">اضافة كل التقارير المحفوظة</button>` : ''}</div></div>
      <div class="stats">
        ${RW_Library.MODALITIES.map(([m, l]) => `<div class="stat lb-stat" data-m="${m}"><div class="stat-ico">${ICO.book}</div><div class="stat-body"><div class="stat-label">${esc(l)}</div><div class="stat-val num">${cnt(m)}</div></div></div>`).join('')}
        <div class="stat"><div class="stat-ico teal">${ICO.all}</div><div class="stat-body"><div class="stat-label">من تقاريرنا المحفوظة</div><div class="stat-val num">${all.filter(e => e.Source === 'report').length}</div></div></div>
      </div>
      <p class="muted tiny">كل تقرير يحفظ يضاف تلقائياً هنا بدون اسم او رقم هاتف المريض${DB.cloud ? '، ويتزامن مع كل الاجهزة عبر Firebase' : ''}. استخدم المكتبة من تبويب «📚 المرجع» في شاشة كتابة التقرير.</p>
      <div class="card row lib-filters">
        <select id="f-mod"><option value="">كل الفحوصات</option>${modOptions(F.mod)}</select>
        <select id="f-reg">${regOptions(F.reg)}</select>
        <select id="f-src"><option value="">كل المصادر</option>${Object.entries(SRC_AR).map(([k, v]) => `<option value="${k}" ${F.src === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <input id="f-q" class="ltr" placeholder="بحث في العناوين والنصوص…" value="${esc(F.q)}" style="flex:1;min-width:180px">
        <label class="chk"><input type="checkbox" id="f-fav" ${F.fav ? 'checked' : ''}> ⭐ المفضلة</label>
      </div>
      <div id="lb-list" class="lb-grid"></div>`;
    let rows = [];
    const draw = () => {
      rows = RW_Library.search(all, { modality: F.mod, region: F.reg, source: F.src, q: F.q, favorites: F.fav });
      $('#lb-list').innerHTML = `<div class="tiny muted lb-count">${rows.length} تقرير</div>` + rows.slice(0, 300).map((e, i) => `<div class="card lb-card" data-i="${i}">
          <div class="lb-head"><b class="ltr-inline">${esc(e.Title || '(بدون عنوان)')}</b></div>
          <div class="lb-badges">${libBadges(e)}${e.Uses ? `<span class="tiny muted">استخدم ${e.Uses} مرة</span>` : ''}${e.AgeGroup ? `<span class="tiny muted">${esc(e.AgeGroup)}</span>` : ''}</div>
          <div class="lb-snip ltr-inline">${esc(RW_Library.plain(e.Html).replace(/\n/g, ' · ').slice(0, 230))}…</div>
          <div class="lb-actions"><button class="btn tiny ghost" data-a="view">عرض</button><button class="btn tiny ghost" data-a="copy">نسخ النص</button><button class="btn tiny ghost" data-a="fav">${e.Favorite ? '★' : '☆'}</button>
            ${admin ? `<a class="btn tiny ghost" href="#library/edit:${encodeURIComponent(e.id)}">تعديل</a><button class="btn tiny red" data-a="del">حذف</button>` : ''}
            ${admin && e.PID ? `<a class="btn tiny ghost" href="#write/${e.PID}">التقرير الاصلي</a>` : ''}</div>
          <div class="lb-full hidden" dir="ltr"></div></div>`).join('');
    };
    const sync = () => { F.mod = $('#f-mod').value; F.reg = $('#f-reg').value; F.src = $('#f-src').value; F.q = $('#f-q').value.trim(); F.fav = $('#f-fav').checked; draw(); };
    ['#f-mod', '#f-reg', '#f-src', '#f-fav'].forEach(x => { $(x).onchange = sync; });
    let t = null; $('#f-q').oninput = () => { clearTimeout(t); t = setTimeout(sync, 250); };
    $$('.lb-stat').forEach(st => { st.style.cursor = 'pointer'; st.onclick = () => { $('#f-mod').value = st.dataset.m; sync(); }; });
    $('#lb-list').addEventListener('click', async e => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const card = b.closest('.lb-card'); const entry = rows[+card.dataset.i]; if (!entry) return;
      if (b.dataset.a === 'view') { const f = $('.lb-full', card); f.innerHTML = f.classList.contains('hidden') ? sanitize(entry.Html) : ''; f.classList.toggle('hidden'); }
      else if (b.dataset.a === 'copy') { try { await navigator.clipboard.writeText(RW_Library.plain(entry.Html)); toast('تم نسخ النص'); } catch (er) { toast('تعذر النسخ', 'err'); } }
      else if (b.dataset.a === 'fav') { entry.Favorite = !entry.Favorite; await DB.put('referenceReports', { ...entry }); draw(); }
      else if (b.dataset.a === 'del') {
        const ok = await showModal({ title: 'حذف من المكتبة', message: `حذف «${entry.Title}» من المكتبة؟ (لا يحذف تقرير المريض)`, confirmText: 'حذف', danger: true }); if (!ok) return;
        await DB.del('referenceReports', entry.id);
        if (entry.Source === 'builtin') await saveSetting('libraryRemoved', [...(S.settings.libraryRemoved || []), entry.id]);
        all.splice(all.indexOf(entry), 1); draw(); toast('تم الحذف');
      }
    });
    if (admin) {
      $('#lb-export').onclick = () => download(`library_${today()}.json`, JSON.stringify({ app: 'report-writer-library', version: 1, exported: new Date().toISOString(), entries: rows }), 'application/json');
      $('#lb-import').onchange = async e => {
        const file = e.target.files[0]; e.target.value = ''; if (!file) return;
        try { await importLibraryFile(file, all); } catch (er) { toast(errMsg(er), 'err'); }
      };
      $('#lb-backfill').onclick = async () => {
        const pts = (await DB.all('patients')).filter(x => hasText(x.RTXT));
        let n = 0; for (const x of pts) { const before = await DB.get('referenceReports', `rep-${x.PID}`); await libraryFromReport(x); if (!before) n++; }
        toast(`تمت مراجعة ${pts.length} تقرير، واضيف ${n} جديد`); routes.library();
      };
    }
    draw();
  };

  /**
   * Import into the library:
   *  - a library export / prepared file  {entries:[{Html, Modality, ...}]}
   *  - a raw report collection           [{PID, date, TestType, RTXT}]  (e.g. RTXT_all.json)
   * Raw reports are cleaned (spacing, punctuation, certain spelling fixes), de-duplicated (exact + near)
   * and never duplicate what is already in the library. The dictionary then learns from them.
   */
  async function importLibraryFile(file, existing) {
    toast('جاري قراءة الملف…', 'info');
    const data = JSON.parse(await file.text());
    const arr = Array.isArray(data) ? data : (data.entries || data.reports || data.rows || []);
    if (!arr.length) throw new Error('الملف لا يحتوي تقارير');
    const have = new Set(existing.map(x => x.Hash || RW_Library.textHash(x.Html)));
    const raw = arr.some(x => x && (x.RTXT != null) && !x.Html);
    let add, stats;
    if (raw) {
      const r = RW_Library.importRaw(arr, { corrections: RW_LEXICON.corrections, safe: RW_LEXICON.safeCorrections, existingHashes: have, user: S.user.UserName });
      add = r.entries; stats = r.stats;
    } else {
      const list = arr.filter(x => x && x.Html && x.Modality);
      add = list.filter(x => !have.has(x.Hash || RW_Library.textHash(x.Html))).map(x => ({ ...x,
        id: x.Source === 'builtin' || /^imp-/.test(x.id || '') ? x.id : 'imp-' + RW_Library.textHash(x.Html),
        Source: x.Source === 'builtin' ? 'builtin' : 'import', PID: undefined, Hash: x.Hash || RW_Library.textHash(x.Html), UpdatedAt: new Date().toISOString() }));
      stats = { total: arr.length, added: add.length, alreadyInLibrary: list.length - add.length, exactDup: 0, nearDup: 0, empty: arr.length - list.length, changes: new Map() };
    }
    const topFix = [...(stats.changes || new Map())].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${k} (${n})`).join('، ');
    const ok = await showModal({ title: `استيراد ${file.name}`,
      message: `${stats.total} تقرير في الملف ← ${add.length} تقرير جديد سيضاف للمكتبة.\n`
        + (raw ? `تكرار مطابق: ${stats.exactDup} · شبه مطابق: ${stats.nearDup} · فارغ/غير صالح: ${stats.empty} · موجود مسبقاً: ${stats.alreadyInLibrary}\nتصحيحات تلقائية: ${topFix || 'لا شيء'}\n` : `موجود مسبقاً: ${stats.alreadyInLibrary}\n`)
        + 'لا يتم استيراد اسماء او هواتف المرضى. تصحيح الاملاء التلقائي يشمل الاخطاء المؤكدة فقط؛ الباقي يظهر كاقتراح عند الكتابة.',
      confirmText: `اضافة ${add.length} تقرير`, cancelText: 'الغاء' });
    if (!ok || !add.length) return;
    for (let i = 0; i < add.length; i += 300) { await DB.bulkPut('referenceReports', add.slice(i, i + 300)); toast(`جاري الحفظ… ${Math.min(i + 300, add.length)}/${add.length}`, 'info'); }
    // learn the vocabulary of the department from patients + the whole library
    const lib = await DB.all('referenceReports');
    await Dict.learnFromReports([...(await DB.all('patients')), ...lib.map(x => ({ RTXT: x.Html }))], Spell);
    await reloadDictionary();
    await Acct.log({ user: S.user.UserName, action: 'Library updated', description: `استيراد ${add.length} تقرير من ${file.name} (تكرار ${stats.exactDup + stats.nearDup})` });
    toast(`تمت اضافة ${add.length} تقرير الى المكتبة المرجعية`);
    if (/^#library(\/|$)/.test(location.hash)) routes.library();   // never redraw a screen the user moved on to
  }

  async function libraryEditor(id) {
    const old = id ? await DB.get('referenceReports', decodeURIComponent(id)) : null;
    const e = old || { id: 'usr-' + Date.now().toString(36), Source: 'user', Modality: 'MRI', Region: 'brain', Contrast: '', Title: '', Keywords: '', Html: '', Favorite: false, Uses: 0, CreatedBy: S.user.UserName, CreatedAt: new Date().toISOString() };
    view().innerHTML = `
      <div class="page-head"><h1>${ICO.book} ${old ? 'تعديل مرجع' : 'مرجع جديد'}</h1><a class="btn small ghost" href="#library">رجوع</a></div>
      <div class="card"><div class="grid">
        <div class="field"><label>نوع الفحص</label><select id="le-mod">${modOptions(e.Modality)}</select></div>
        <div class="field"><label>المنطقة</label><select id="le-reg">${regOptions(e.Region, '— اختر —')}</select></div>
        <div class="field"><label>الصبغة</label><select id="le-con"><option value="">غير محدد</option>${['Native', 'Contrast'].map(c => `<option ${c === e.Contrast ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
        <div class="field wide"><label>العنوان</label><input id="le-title" class="ltr" value="${esc(e.Title)}" placeholder="مثال: KNEE MRI — ACL tear"></div>
        <div class="field wide"><label>كلمات للبحث (اختياري)</label><input id="le-kw" class="ltr" value="${esc(e.Keywords || '')}" placeholder="acl, sport, trauma"></div>
      </div>
      <label>نص التقرير المرجعي</label>
      <div id="le-ed" class="editor lib-editor" contenteditable="true" dir="ltr" spellcheck="true"></div>
      <div class="actions"><button class="btn" id="le-save">${ICO.check} حفظ في المكتبة</button><a class="btn ghost" href="#library">الغاء</a></div></div>`;
    $('#le-ed').innerHTML = sanitize(e.Html || '');
    $('#le-ed').addEventListener('paste', ev => { const h = ev.clipboardData && ev.clipboardData.getData('text/html'); if (h) { ev.preventDefault(); document.execCommand('insertHTML', false, cleanPastedHtml(h)); } });
    $('#le-save').onclick = async () => {
      const html = sanitize($('#le-ed').innerHTML);
      if (!hasText(html)) return toast('اكتب نص التقرير', 'err');
      const title = $('#le-title').value.trim() || RW_Library.titleOf(html);
      const rec = { ...e, Modality: $('#le-mod').value, Region: $('#le-reg').value || RW_Library.detectRegion(html), Contrast: $('#le-con').value, Title: title, Keywords: $('#le-kw').value.trim(),
        Html: html, Hash: RW_Library.textHash(html), UpdatedAt: new Date().toISOString(), UpdatedBy: S.user.UserName };
      if (old && old.Source === 'report') { rec.RegionManual = rec.Region !== old.Region || old.RegionManual; rec.TitleManual = rec.Title !== old.Title || old.TitleManual; }
      await DB.put('referenceReports', rec);
      Acct.log({ user: S.user.UserName, action: 'Library updated', description: `${old ? 'تعديل' : 'اضافة'} «${title}»` }).catch(() => {});
      if (routes.library._f) Object.assign(routes.library._f, { mod: rec.Modality, reg: '', src: '', q: '', fav: false });
      toast('تم الحفظ في المكتبة'); go('library');
    };
  }

  /* ================= My signature (every role) ================= */
  routes.signature = async function () {
    const u = await DB.get('users', S.user.UserName);
    let img = u.SignatureImg || '';
    const folder = await DB.get('localFiles', 'pdfFolder');
    view().innerHTML = `
      <div class="page-head"><h1>${ICO.pen} توقيعي واعدادات PDF</h1></div>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))">
        <div class="card">
          <h2>توقيعي على التقارير</h2>
          <div class="field"><label>الاسم كما يظهر في التقرير</label><input id="sg-name" class="ltr" value="${esc(u.DisplayName || '')}" placeholder="Dr. ..."></div>
          <div class="field"><label>الصفة (سطر او اكثر)</label><textarea id="sg-title" class="ltr" rows="2" placeholder="Specialist Radiologist">${esc(u.SignTitle || '')}</textarea></div>
          <label>صورة التوقيع</label>
          <div class="sig-box" id="sg-img">${img ? `<img src="${img}" alt="التوقيع">` : '<span class="muted">لا يوجد توقيع محفوظ</span>'}</div>
          <div class="actions">
            <button class="btn ghost" id="sg-draw">✍ رسم التوقيع</button>
            <label class="btn ghost">📁 رفع صورة توقيع<input type="file" id="sg-up" accept="image/*" hidden></label>
            <button class="btn ghost" id="sg-clear">ازالة الصورة</button>
            <span class="spacer"></span><button class="btn" id="sg-save">${ICO.check} حفظ</button>
          </div>
          <p class="muted tiny">يظهر هذا التوقيع تلقائياً على التقارير التي تكتبها (في القوالب التي مصدر توقيعها «توقيع الطبيب»). ويمكن ايضاً التوقيع المباشر على اي تقرير من زر «✍ توقيع مباشر» في شاشة التقرير.</p>
        </div>
        <div class="card">
          <h2>حفظ التقارير PDF على هذا الحاسوب</h2>
          <div class="kv"><span>مجلد الحفظ الحالي</span><b>${folder ? esc(folder.name) : 'غير محدد (تحفظ في مجلد التنزيلات)'}</b></div>
          <div class="actions"><button class="btn ghost" id="pf-pick" ${RW_PDF.canPickFolder() ? '' : 'disabled'}>📁 اختيار / تغيير المجلد</button>${folder ? '<button class="btn ghost" id="pf-clear">الغاء المجلد</button>' : ''}</div>
          <p class="muted tiny">${RW_PDF.canPickFolder() ? 'تحفظ التقارير داخل المجلد في مجلد فرعي لكل شهر (مثل 2026-12). اختيار المجلد خاص بهذا الحاسوب.' : 'هذا المتصفح لا يدعم اختيار مجلد؛ استخدم Chrome او Edge على Windows لحفظ مباشر في مجلد. ستنزل الملفات في مجلد التنزيلات.'}</p>
        </div>
      </div>`;
    const show = () => { $('#sg-img').innerHTML = img ? `<img src="${img}" alt="التوقيع">` : '<span class="muted">لا يوجد توقيع محفوظ</span>'; };
    $('#sg-draw').onclick = async () => { const d = await signaturePad({ title: 'ارسم توقيعك', hint: 'استخدم الفأرة او القلم او الاصبع' }); if (d) { img = d; show(); } };
    $('#sg-up').onchange = async e => { const f = e.target.files[0]; if (!f) return; img = (await fileToDataUrl(f, { max: 700, type: 'image/png', limit: 300000 })).dataUrl; show(); };
    $('#sg-clear').onclick = () => { img = ''; show(); };
    $('#sg-save').onclick = async () => {
      const rec = await DB.get('users', S.user.UserName);
      rec.DisplayName = $('#sg-name').value.trim(); rec.SignTitle = $('#sg-title').value.trim(); rec.SignatureImg = img;
      await DB.put('users', rec); toast('تم حفظ التوقيع');
    };
    const pk = $('#pf-pick'); if (pk) pk.onclick = async () => { if (await chooseFolder()) routes.signature(); };
    const pc = $('#pf-clear'); if (pc) pc.onclick = async () => { await DB.del('localFiles', 'pdfFolder'); routes.signature(); };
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
      if (!(await verifyPw(u, f.o.value))) return toast('كلمة السر الحالية غير صحيحة', 'err');
      if (f.n.value !== f.c.value) return toast('كلمتا السر غير متطابقتين', 'err');
      if (pwProblem(f.n.value)) return toast(pwProblem(f.n.value), 'err');
      u.PassHash = await hashPw(u.UserName, f.n.value); await DB.put('users', u);
      toast('تم تغيير كلمة السر بنجاح'); go('home');
    };
  };

  /* ================= Admin Tools ================= */
  routes.admin = async function (arg) {
    const [tab0, sub] = String(arg || 'users').split(':');
    const tab = tab0 || 'users';
    const tabs = [
      ['users', 'المستخدمين'],
      ['audit', 'سجل عمليات الدخول'],
      ['activity', 'سجل التدقيق'],
      ['dictionary', 'القاموس الطبي'],
      ['settings', 'الاعدادات والقوائم'],
      ...(canSeeServer() ? [['firebase', 'Firebase والمزامنة']] : []),
      ['backup', 'النسخ الاحتياطي'],
    ];
    if (tab === 'firebase' && !canSeeServer()) { toast('اعدادات الخادم متاحة لحساب خدمة النظام فقط', 'err'); location.replace('#admin/users'); return; }
    view().innerHTML = `
      <div class="page-head"><h1>ادوات النظام</h1></div>
      <div class="tabs">${tabs.map(([k, t]) => `<a href="#admin/${k}" class="${k === tab ? 'active' : ''}">${t}</a>`).join('')}</div>
      <div id="tab"></div>`;
    await (adminTabs[tab] || adminTabs.users)($('#tab'), sub);
  };

  routes.maintenance = async function () {
    if (!isService()) { location.replace('#home'); return; }
    const errs = ErrLog.all().slice().reverse();
    const KIND = { js: 'خطأ برمجي', promise: 'عملية لم تكتمل', page: 'خطأ في صفحة', sync: 'المزامنة', message: 'رسالة خطأ للمستخدم' };
    const counts = {}; for (const st of ['patients', 'users', 'referenceReports', 'attachments', 'activityLog', 'backups', 'outbox']) { try { counts[st] = (await DB.all(st)).length; } catch (e) { counts[st] = '—'; } }
    let est = null; try { est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; } catch (e) { /* ignore */ }
    let persisted = false; try { persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : false; } catch (e) { /* ignore */ }
    const sw = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration().catch(() => null) : null;
    const st = DB.sync || {};
    const mb = n => (n / 1048576).toFixed(1) + ' MB';
    const lock = Throttle.state();
    view().innerHTML = `
      <div class="page-head"><h1>الصيانة واشعارات الاخطاء</h1><span class="badge fb">حساب خدمة النظام فقط — مخفي عن باقي المستخدمين</span></div>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px">
        <div class="card"><h2>حالة النظام على هذا الجهاز</h2>
          <table class="list kv"><tbody>
            <tr><td>نسخة البرنامج</td><td class="ltr-inline">${esc(document.documentElement.dataset.build || '—')}</td></tr>
            <tr><td>قاعدة البيانات</td><td>IndexedDB — ${DB.cloud ? 'مربوطة بـ Firebase' : 'محلية فقط'}</td></tr>
            <tr><td>المزامنة</td><td>${!DB.cloud ? '—' : st.connected ? 'متصلة' : 'غير متصلة'}${st.pending ? ` · ${st.pending} بانتظار الرفع` : ''}${st.conflicts ? ` · ${st.conflicts} تعارض` : ''}${st.error ? `<br><small class="muted ltr-inline">${esc(st.error)}</small>` : ''}</td></tr>
            <tr><td>الانترنت</td><td>${navigator.onLine ? 'متصل' : 'غير متصل'}</td></tr>
            <tr><td>العمل بدون انترنت (Service Worker)</td><td>${sw ? 'مفعّل' : location.protocol === 'file:' ? 'غير متاح عند فتح الملف مباشرة' : 'غير مفعّل'}</td></tr>
            <tr><td>مساحة التخزين</td><td>${est ? `${mb(est.usage || 0)} من ${mb(est.quota || 0)}` : '—'} · ${persisted ? 'محمية من الحذف التلقائي' : '<span style="color:var(--amber)">غير محمية</span>'}</td></tr>
            <tr><td>السجلات</td><td class="num">مرضى ${counts.patients} · مستخدمين ${counts.users} · مكتبة ${counts.referenceReports} · صور ${counts.attachments} · نسخ احتياطية ${counts.backups} · صندوق الرفع ${counts.outbox}</td></tr>
            <tr><td>قفل الدخول على هذا الجهاز</td><td>${lock.n ? `${lock.n} محاولة خاطئة${lock.until > Date.now() ? ' — مقفل الآن' : ''}` : 'لا يوجد'}</td></tr>
          </tbody></table>
        </div>
        <div class="card"><h2>اعدادات وادوات الصيانة</h2>
          <div class="maint-actions">
            <button class="btn ghost" id="m-persist" ${persisted ? 'disabled' : ''}>حماية التخزين من الحذف التلقائي</button>
            <button class="btn ghost" id="m-sync" ${DB.cloud ? '' : 'disabled'}>مزامنة الآن</button>
            <button class="btn ghost" id="m-unlock" ${lock.n ? '' : 'disabled'}>فك قفل الدخول على هذا الجهاز</button>
            <button class="btn ghost" id="m-relearn">اعادة تعلم القاموس من كل التقارير</button>
            <button class="btn ghost" id="m-update" ${sw ? '' : 'disabled'}>تحديث البرنامج (تنزيل آخر نسخة)</button>
            <a class="btn ghost" href="#admin/firebase">اعدادات Firebase والخادم</a>
            <a class="btn ghost" href="#admin/backup">النسخ الاحتياطي والاستعادة</a>
            <a class="btn ghost" href="#admin/users">المستخدمين وكلمات السر</a>
          </div>
        </div>
      </div>
      <div class="card" style="margin-top:14px">
        <div class="row"><h2 style="margin:0">اشعارات الاخطاء <span class="badge num">${errs.length}</span></h2><span class="spacer"></span>
          <button class="btn small ghost" id="m-export" ${errs.length ? '' : 'disabled'}>تصدير</button>
          <button class="btn small red" id="m-clear" ${errs.length ? '' : 'disabled'}>مسح السجل</button></div>
        <p class="muted tiny">تسجل على هذا الجهاز فقط (آخر 300). الجديد مميز بلون.</p>
        <div class="table-wrap"><table class="list"><thead><tr><th>الوقت</th><th>النوع</th><th>الرسالة</th><th>الصفحة</th><th>المستخدم</th></tr></thead><tbody>
          ${errs.map((x, i) => `<tr class="${x.seen ? '' : 'err-new'}">
            <td class="num">${fmtTs(x.t)}${x.n > 1 ? ` <span class="badge">×${x.n}</span>` : ''}</td><td>${esc(KIND[x.kind] || x.kind)}</td>
            <td><div dir="auto">${esc(x.msg)}</div>${x.stack ? `<details><summary class="tiny">التفاصيل</summary><pre class="ltr tiny" style="white-space:pre-wrap">${esc(x.stack)}</pre></details>` : ''}</td>
            <td class="ltr-inline tiny">${esc(x.route)}</td><td>${esc(x.user)}</td></tr>`).join('') || `<tr><td colspan="5" class="empty-state">${ICO.check}<p>لا توجد اخطاء مسجلة</p></td></tr>`}
        </tbody></table></div>
      </div>`;
    ErrLog.markSeen();
    $('#m-persist').onclick = async () => { const ok = navigator.storage && navigator.storage.persist ? await navigator.storage.persist() : false; toast(ok ? 'تمت حماية التخزين' : 'المتصفح لم يسمح — ثبّت البرنامج كتطبيق ثم اعد المحاولة', ok ? 'ok' : 'err'); routes.maintenance(); };
    $('#m-sync').onclick = async () => { await DB.syncNow(); toast('تمت المزامنة'); routes.maintenance(); };
    $('#m-unlock').onclick = () => { Throttle.ok(); toast('تم فك القفل'); routes.maintenance(); };
    $('#m-relearn').onclick = async e => { e.target.disabled = true; const lib = await DB.all('referenceReports'); const r = await Dict.learnFromReports([...(await DB.all('patients')), ...lib.map(x => ({ RTXT: x.Html }))], Spell); await reloadDictionary(); toast(`تم: ${r.scanned} تقرير، ${r.candidates} كلمة جديدة للمراجعة`); e.target.disabled = false; };
    $('#m-update').onclick = async () => { try { await sw.update(); toast('تم فحص التحديث — اعد فتح البرنامج لتطبيق النسخة الجديدة'); } catch (er) { toast(errMsg(er), 'err'); } };
    $('#m-export').onclick = () => download(`errors-${today()}.json`, JSON.stringify(ErrLog.all(), null, 2), 'application/json');
    $('#m-clear').onclick = async () => { if (await showModal({ title: 'مسح سجل الاخطاء', message: 'مسح كل الاخطاء المسجلة على هذا الجهاز؟', confirmText: 'مسح', danger: true })) { ErrLog.clear(); routes.maintenance(); } };
  };

  const adminTabs = {
    async users(el) {
      const svc = isService();
      const users = (await DB.all('users')).filter(u => svc || u.Role !== 'Service');   // service accounts stay hidden
      const roleOpts = sel => ['Member', 'Admin', ...(sel === 'Service' ? ['Service'] : [])].map(r => `<option value="${r}" ${r === sel ? 'selected' : ''}>${ROLE_AR[r]}</option>`).join('');
      const locked = u => u.Role === 'Service' && !svc;   // managers cannot touch service accounts
      el.innerHTML = `
        ${!S.hasService ? `<div class="alert warn"><div><b>لا يوجد حساب «خدمة النظام» بعد.</b> لأسباب أمنية لا يُنشأ من داخل البرنامج، بل من Firebase Console:
          <ol class="tiny" style="margin:6px 0 0;padding-inline-start:18px">
            <li>Authentication ← Users ← Add user: بريد وكلمة سر، ثم انسخ الـ UID.</li>
            <li>Firestore ← المجموعة <b class="ltr-inline">users</b> ← مستند معرّفه الـ UID، بالحقول:
              <span class="ltr-inline">name</span> (string)، <span class="ltr-inline">email</span> (string)، <span class="ltr-inline">role = service</span>، <span class="ltr-inline">active = true</span> (boolean)، <span class="ltr-inline">status = active</span>.</li>
            <li>سجّل الدخول بالبريد في خانة اسم المستخدم. بعد اول دخول له لن يظهر للمدير اعدادات Firebase والخادم.</li>
          </ol></div></div>` : ''}
        <form id="add" class="card">
          <h2>اضافة مستخدم جديد</h2>
          <div class="grid">
            <div class="field"><label>اسم المستخدم</label><input name="u" required maxlength="20"></div>
            <div class="field"><label>كلمة السر</label>
              <div class="pw-wrap"><input name="p" type="password" required autocomplete="new-password">
              <button type="button" class="pw-toggle">${ICO.eye}</button></div>
            </div>
            <div class="field"><label>الصلاحية</label><select name="r">${roleOpts('Member')}</select></div>
            <div class="field"><label>الاسم في التوقيع (اختياري)</label><input name="dn" class="ltr" placeholder="Dr. ..."></div>
            <div class="field"><label>الصفة في التوقيع (اختياري)</label><input name="tt" class="ltr" placeholder="Specialist Radiologist"></div>
          </div>
          <p class="muted tiny"><b>خدمة النظام</b>: كل شيء بما فيه Firebase والخادم. <b>مدير</b>: كل شيء عدا اعدادات الخادم. <b>مستخدم</b>: تسجيل المرضى، البحث في التقارير وكتابتها فقط.</p>
          <div class="actions"><button class="btn">اضافة مستخدم</button></div>
        </form>
        <div class="table-wrap"><table class="list"><thead><tr><th>اسم المستخدم</th><th>الاسم في التوقيع</th><th>الصلاحية</th><th>التوقيع</th><th>الاجراءات</th></tr></thead><tbody>
        ${users.map(u => `<tr>
          <td><b>${esc(u.UserName)}</b></td>
          <td class="ltr-inline">${esc(u.DisplayName || '')}<br><small class="muted">${esc(u.SignTitle || '')}</small></td>
          <td>${locked(u) ? `<span class="badge fb">${ROLE_AR[u.Role]}</span>` : `<select data-role="${esc(u.UserName)}" ${u.UserName === S.user.UserName ? 'disabled' : ''}>${roleOpts(u.Role)}</select>`}</td>
          <td>${u.SignatureImg ? `<img src="${u.SignatureImg}" alt="" style="max-height:28px;background:#fff">` : '<span class="muted tiny">—</span>'}</td>
          <td class="actions-cell">${locked(u) ? '<span class="muted tiny">حساب خدمة — للقراءة فقط</span>' : `
            <button class="btn small ghost" data-reset="${esc(u.UserName)}">تعيين كلمة سر</button>
            <button class="btn small ghost" data-name="${esc(u.UserName)}">الاسم والصفة</button>
            ${u.UserName !== S.user.UserName ? `<button class="btn small red" data-del="${esc(u.UserName)}">حذف</button>` : ''}`}
          </td>
        </tr>`).join('')}
        </tbody></table></div>`;
      $('#add', el).onsubmit = async e => {
        e.preventDefault(); const f = e.target; const u = f.u.value.trim();
        if (await DB.get('users', u)) return toast('المستخدم موجود مسبقا', 'err');
        if (f.r.value === 'Service') return toast('حساب الخدمة يُنشأ من Firebase Console فقط', 'err');
        if (u.includes('@')) return toast('اسم المستخدم لا يحتوي @', 'err');
        if (pwProblem(f.p.value)) return toast(pwProblem(f.p.value), 'err');
        await DB.put('users', { UserName: u, PassHash: await hashPw(u, f.p.value), Role: f.r.value, DisplayName: f.dn.value.trim(), SignTitle: f.tt.value.trim() });
        await Acct.log({ user: S.user.UserName, action: 'User changed', description: `اضافة ${u} (${ROLE_AR[f.r.value]})` });
        toast('تمت اضافة المستخدم'); routes.admin('users');
      };
      const guard = async name => { const u = await DB.get('users', name); if (!u || locked(u)) { toast('غير مسموح', 'err'); return null; } return u; };
      $$('[data-reset]', el).forEach(b => {
        b.onclick = async () => {
          const p = await showModal({ title: `تعيين كلمة سر لـ ${b.dataset.reset}`, input: { label: 'كلمة السر الجديدة', type: 'password' }, confirmText: 'حفظ' });
          if (!p) return;
          if (pwProblem(p)) return toast(pwProblem(p), 'err');
          const u = await guard(b.dataset.reset); if (!u) return;
          u.PassHash = await hashPw(u.UserName, p);
          await DB.put('users', u);
          toast('تم تحديث كلمة السر');
        };
      });
      $$('[data-name]', el).forEach(b => {
        b.onclick = async () => {
          const u = await guard(b.dataset.name); if (!u) return;
          const dn = await showModal({ title: 'الاسم الذي يظهر في التوقيع', input: { label: 'الاسم', value: u.DisplayName || '' }, confirmText: 'التالي' });
          if (dn == null) return;
          const tt = await showModal({ title: 'الصفة تحت الاسم', input: { label: 'الصفة', value: u.SignTitle || '' }, confirmText: 'حفظ' });
          if (tt == null) return;
          u.DisplayName = dn.trim(); u.SignTitle = tt.trim(); await DB.put('users', u); toast('تم الحفظ'); routes.admin('users');
        };
      });
      $$('select[data-role]', el).forEach(sel => {
        sel.onchange = async () => {
          const u = await guard(sel.dataset.role); if (!u) return;
          if (sel.value === 'Service' && !svc) return toast('غير مسموح', 'err');
          const old = u.Role; u.Role = sel.value;
          await DB.put('users', u);
          await Acct.log({ user: S.user.UserName, action: 'User changed', description: `${u.UserName}: ${ROLE_AR[old]} ← ${ROLE_AR[u.Role]}` });
          toast('تم تحديث الصلاحية'); routes.admin('users');
        };
      });
      $$('[data-del]', el).forEach(b => {
        b.onclick = async () => {
          const ok = await showModal({ title: 'حذف مستخدم', message: `هل تريد حذف المستخدم "${b.dataset.del}"؟`, confirmText: 'حذف', danger: true });
          if (!ok) return;
          const u = await guard(b.dataset.del); if (!u) return;
          if (u.Role === 'Service' && (await DB.all('users')).filter(x => x.Role === 'Service').length === 1) return toast('لا يمكن حذف آخر حساب خدمة نظام', 'err');
          await DB.del('users', b.dataset.del);
          await Acct.log({ user: S.user.UserName, action: 'User changed', description: `حذف ${u.UserName}` });
          toast('تم حذف المستخدم'); routes.admin('users');
        };
      });
    },

    async audit(el) {
      const hidden = isService() ? new Set() : await serviceNames();
      const rows = (await DB.all('audit')).filter(r => !hidden.has(r.UserName) && (isService() || !String(r.UserName || '').includes('@'))).sort((a, b) => String(b.Timestamp).localeCompare(String(a.Timestamp)));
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

    async activity(el) {
      const hidden = isService() ? new Set() : await serviceNames();
      const rows = (await DB.all('activityLog')).filter(r => !hidden.has(r.User)).sort((a, b) => b.Timestamp.localeCompare(a.Timestamp));
      const actions = [...new Set(rows.map(r => r.Action))];
      el.innerHTML = `<div class="card row">
          <select id="ac-a"><option value="">كل العمليات</option>${actions.map(a => `<option value="${esc(a)}">${esc(ACTION_AR[a] || a)}</option>`).join('')}</select>
          <input id="ac-u" placeholder="المستخدم"><input id="ac-p" placeholder="الفترة YYYY-MM" class="ltr" style="width:130px"><input id="ac-d" type="date">
          <span class="spacer"></span><span class="badge num" id="ac-n"></span><button class="btn small ghost" id="ac-csv">تصدير CSV</button></div>
        <div id="ac-t"></div>`;
      let cur = rows;
      const draw = () => {
        const a = $('#ac-a').value, u = $('#ac-u').value.trim(), pp = $('#ac-p').value.trim(), d = $('#ac-d').value;
        cur = rows.filter(r => (!a || r.Action === a) && (!u || (r.User || '').includes(u)) && (!pp || (r.Period || '').startsWith(pp)) && (!d || r.Timestamp.startsWith(d)));
        $('#ac-n').textContent = `العدد: ${cur.length}`;
        $('#ac-t').innerHTML = activityTable(cur.slice(0, 1000));
      };
      ['#ac-a', '#ac-u', '#ac-p', '#ac-d'].forEach(s => { $(s).oninput = draw; $(s).onchange = draw; });
      $('#ac-csv').onclick = () => exportCSV(cur.map(r => ({ ...r, Action: ACTION_AR[r.Action] || r.Action })), [['Timestamp', 'الوقت'], ['User', 'المستخدم'], ['Action', 'العملية'], ['Period', 'الفترة'], ['RecordID', 'السجل'], ['Description', 'الوصف']], `activity_${today()}.csv`);
      draw();
    },

    async dictionary(el, sub) {
      sub = sub || 'review';
      const [words, terms, corrs, userDict, stats] = await Promise.all([DB.all('dictionaryWords'), DB.all('medicalTerms'), DB.all('dictionaryCorrections'), DB.all('userDictionary'), DB.all('learningStatistics')]);
      const meta = stats.find(x => x.key === '__meta');
      const pending = words.filter(w => !w.Approved && !w.Rejected).sort((a, b) => (b.Frequency || 0) - (a.Frequency || 0));
      const subs = [['review', `مراجعة المتعلَّم (${pending.length})`], ['search', 'بحث وتعديل'], ['add', 'اضافة كلمة / مصطلح'], ['frequent', 'الاكثر استخداماً'], ['corrections', `سجل التصحيحات (${corrs.length})`], ['users', 'قواميس المستخدمين'], ['io', 'استيراد / تصدير / التعلم']];
      const logDict = d => Acct.log({ user: S.user.UserName, action: 'Dictionary changed', description: d }).catch(() => {});
      const after = async () => { await reloadDictionary(); routes.admin('dictionary:' + sub); };
      el.innerHTML = `
        <div class="stats">
          ${statBox('book', '', 'كلمات معتمدة', words.filter(w => w.Approved).length)}
          ${statBox('book', 'teal', 'مصطلحات طبية', terms.length)}
          ${statBox('clock', 'amber', 'بانتظار المراجعة', pending.length)}
          ${statBox('check', 'green', 'تصحيحات محفوظة', corrs.length)}
        </div>
        <p class="muted tiny">${meta ? `آخر تعلم كامل: ${fmtTs(meta.lastFullLearn.replace('Z', '').slice(0, 19))} — ${meta.reportsScanned} تقرير، ${meta.distinctWords} كلمة مختلفة.` : 'لم يتم التعلم من التقارير بعد.'}
          الكلمات المتعلمة لا تعتبر صحيحة لمجرد تكرارها — تحتاج موافقة المدير.</p>
        <div class="tabs sub-tabs">${subs.map(([k, t]) => `<a href="#admin/dictionary:${k}" class="${k === sub ? 'active' : ''}">${t}</a>`).join('')}</div>
        <div id="dict-body"></div>`;
      const body = $('#dict-body');

      if (sub === 'review') {
        const min = 2;
        body.innerHTML = `<div class="card row"><span>اعتماد كل الكلمات التي ظهرت في</span><input id="bulk-n" type="number" min="2" value="5" style="width:80px"><span>تقارير او اكثر</span><button class="btn small" id="bulk-ok">اعتماد جماعي</button></div>
          <div class="table-wrap"><table class="list"><thead><tr><th>الكلمة</th><th>عدد التقارير</th><th>اقرب كلمة معروفة</th><th>الاجراءات</th></tr></thead><tbody>
          ${pending.slice(0, 300).map(w => { const sg = Spell.suggest(w.Word, 2).map(x => x.word); return `<tr>
            <td class="ltr-inline"><b>${esc(w.Word)}</b></td><td class="num">${w.Frequency || 0}</td><td class="ltr-inline muted">${esc(sg.join('، ') || '—')}</td>
            <td class="actions-cell"><button class="btn small green" data-ok="${esc(w.WordID)}">اعتماد</button>
              ${sg[0] ? `<button class="btn small soft" data-corr="${esc(w.WordID)}" data-to="${esc(sg[0])}">خطأ ← ${esc(sg[0])}</button>` : ''}
              <button class="btn small ghost" data-no="${esc(w.WordID)}">رفض</button></td></tr>`; }).join('') || `<tr><td colspan="4" class="empty-state">لا توجد كلمات بانتظار المراجعة (الحد الادنى ${min} تقارير)</td></tr>`}
          </tbody></table></div>`;
        $$('[data-ok]', body).forEach(b => { b.onclick = async () => { await Dict.approveWord(b.dataset.ok, S.user.UserName, true); logDict(`اعتماد ${b.dataset.ok}`); after(); }; });
        $$('[data-no]', body).forEach(b => { b.onclick = async () => { await Dict.approveWord(b.dataset.no, S.user.UserName, false); logDict(`رفض ${b.dataset.no}`); after(); }; });
        $$('[data-corr]', body).forEach(b => { b.onclick = async () => {
          const w = words.find(x => x.WordID === b.dataset.corr);
          await Dict.recordCorrection(w.Word, b.dataset.to, S.user.UserName); await Dict.approveWord(w.WordID, S.user.UserName, false);
          logDict(`تصحيح ${w.Word} ← ${b.dataset.to}`); after(); }; });
        $('#bulk-ok').onclick = async () => {
          const n = +$('#bulk-n').value || 5; const list = pending.filter(w => (w.Frequency || 0) >= n);
          const ok = await showModal({ title: 'اعتماد جماعي', message: `سيتم اعتماد ${list.length} كلمة كصحيحة. راجع القائمة اولاً للتأكد من عدم وجود اخطاء املائية متكررة.`, confirmText: 'اعتماد' });
          if (!ok) return; for (const w of list) await Dict.approveWord(w.WordID, S.user.UserName, true); logDict(`اعتماد جماعي ${list.length} كلمة (>= ${n})`); after();
        };
      } else if (sub === 'search' || sub === 'add') {
        body.innerHTML = sub === 'add' ? `<form id="dw" class="card"><div class="grid">
            <div class="field"><label>الكلمة / المصطلح</label><input name="w" required></div>
            <div class="field"><label>النوع</label><select name="kind"><option value="word">كلمة قاموس</option><option value="term">مصطلح طبي</option></select></div>
            <div class="field"><label>التصنيف</label><select name="cat">${['medical', 'anatomy', 'pathology', 'imaging', 'descriptors', 'abbreviations', 'general', 'arabic'].map(c => `<option>${c}</option>`).join('')}</select></div>
            <div class="field"><label>صيغ بديلة (للمصطلح، مفصولة بفاصلة)</label><input name="alt" class="ltr"></div>
            <div class="field wide"><label>وصف (اختياري)</label><input name="desc"></div>
            <label class="chk"><input type="checkbox" name="ok" checked> معتمد</label></div>
            <div class="actions"><button class="btn">اضافة</button></div></form>`
          : `<div class="card row"><input id="ds-q" placeholder="ابحث في القاموس والمصطلحات..." style="flex:1" class="ltr"><select id="ds-src"><option value="">الكل</option><option value="word">كلمات</option><option value="term">مصطلحات طبية</option></select></div><div id="ds-res"></div>`;
        if (sub === 'add') {
          $('#dw').onsubmit = async e => {
            e.preventDefault(); const f = e.target; const w = f.w.value.trim(); if (!w) return;
            if (f.kind.value === 'term') {
              const n = RW_Spell.normalizeWord(w);
              await DB.put('medicalTerms', { TermID: `${RW_Spell.langOf(n)}:${n}`, Term: n, AlternativeTerms: f.alt.value.split(',').map(x => RW_Spell.normalizeWord(x)).filter(Boolean), Language: RW_Spell.langOf(n), MedicalCategory: f.cat.value, Description: f.desc.value, Approved: f.ok.checked, Source: 'manual', CreatedAt: new Date().toISOString() });
            } else await Dict.addWord({ word: w, category: f.cat.value, approved: f.ok.checked, user: S.user.UserName });
            logDict(`اضافة ${w}`); toast('تمت الاضافة'); f.reset(); await reloadDictionary();
          };
        } else {
          const draw = () => {
            const q = RW_Spell.normalizeWord($('#ds-q').value), src = $('#ds-src').value;
            const res = [
              ...(src !== 'term' ? words.filter(w => !q || w.NormalizedWord.includes(q)).map(w => ({ t: 'word', id: w.WordID, w: w.Word, cat: w.Category, f: w.Frequency, ok: w.Approved, rej: w.Rejected })) : []),
              ...(src !== 'word' ? terms.filter(t => !q || t.Term.includes(q)).map(t => ({ t: 'term', id: t.TermID, w: t.Term, cat: t.MedicalCategory, f: '', ok: t.Approved !== false, alt: (t.AlternativeTerms || []).join(', '), src: t.Source })) : []),
            ].slice(0, 300);
            $('#ds-res').innerHTML = `<div class="table-wrap"><table class="list"><thead><tr><th>الكلمة</th><th>النوع</th><th>التصنيف</th><th>التكرار</th><th>الحالة</th><th></th></tr></thead><tbody>
              ${res.map(r => `<tr><td class="ltr-inline"><b>${esc(r.w)}</b>${r.alt ? ` <small class="muted">(${esc(r.alt)})</small>` : ''}</td><td>${r.t === 'term' ? 'مصطلح' : 'كلمة'}</td><td>${esc(r.cat || '')}</td><td class="num">${r.f ?? ''}</td>
                <td>${r.ok ? '<span class="pill Completed">معتمد</span>' : r.rej ? '<span class="pill st-Closed">مرفوض</span>' : '<span class="pill Pending">بانتظار</span>'}</td>
                <td class="actions-cell"><button class="btn small ghost" data-tog="${esc(r.t + '|' + r.id)}">${r.ok ? 'الغاء الاعتماد' : 'اعتماد'}</button>
                  <button class="btn small ghost" data-ed="${esc(r.t + '|' + r.id)}">تعديل</button><button class="btn small red" data-del="${esc(r.t + '|' + r.id)}">حذف</button></td></tr>`).join('') || '<tr><td colspan="6" class="empty-state">لا نتائج</td></tr>'}
              </tbody></table></div>`;
            const split = v => { const i = v.indexOf('|'); return [v.slice(0, i), v.slice(i + 1)]; };
            $$('[data-tog]', body).forEach(b => { b.onclick = async () => { const [t, id] = split(b.dataset.tog);
              if (t === 'word') { const w = words.find(x => x.WordID === id); await Dict.approveWord(id, S.user.UserName, !w.Approved); }
              else { const x = terms.find(y => y.TermID === id); await DB.put('medicalTerms', { ...x, Approved: x.Approved === false }); }
              logDict(`تغيير اعتماد ${id}`); after(); }; });
            $$('[data-del]', body).forEach(b => { b.onclick = async () => { const [t, id] = split(b.dataset.del);
              const ok = await showModal({ title: 'حذف من القاموس', message: `حذف "${id}"؟`, confirmText: 'حذف', danger: true }); if (!ok) return;
              await DB.del(t === 'word' ? 'dictionaryWords' : 'medicalTerms', id); logDict(`حذف ${id}`); after(); }; });
            $$('[data-ed]', body).forEach(b => { b.onclick = async () => { const [t, id] = split(b.dataset.ed);
              const rec = t === 'word' ? words.find(x => x.WordID === id) : terms.find(x => x.TermID === id);
              const v = await showModal({ title: 'تعديل التصنيف', input: { label: 'التصنيف', value: t === 'word' ? rec.Category : rec.MedicalCategory }, confirmText: 'حفظ' });
              if (v == null) return;
              if (t === 'word') await DB.put('dictionaryWords', { ...rec, Category: v, UpdatedAt: new Date().toISOString() }); else await DB.put('medicalTerms', { ...rec, MedicalCategory: v });
              logDict(`تعديل ${id}`); after(); }; });
          };
          $('#ds-q').oninput = draw; $('#ds-src').onchange = draw; draw();
        }
      } else if (sub === 'frequent') {
        const top = stats.filter(x => x.key !== '__meta').sort((a, b) => (b.docs || 0) - (a.docs || 0)).slice(0, 150);
        body.innerHTML = `<div class="card"><div class="word-cloud">${top.map(x => `<span title="${x.docs} تقرير" class="${Spell.isKnown(x.word) ? '' : 'unk'}">${esc(x.word)} <small>${x.docs}</small></span>`).join('') || '<p class="muted">لا توجد احصائيات بعد — شغل التعلم من التقارير.</p>'}</div>
          <p class="muted tiny">الكلمات المظللة غير معروفة للقاموس العام او الطبي.</p></div>`;
      } else if (sub === 'corrections') {
        const list = corrs.slice().sort((a, b) => (b.Occurrences || 0) - (a.Occurrences || 0) || String(b.UpdatedAt || '').localeCompare(String(a.UpdatedAt || '')));
        body.innerHTML = `<div class="table-wrap"><table class="list"><thead><tr><th>الخطأ</th><th>التصحيح</th><th>مرات الاستخدام</th><th>المصدر</th><th>بواسطة</th><th>الحالة</th><th></th></tr></thead><tbody>
          ${list.map(c => `<tr><td class="ltr-inline warn-txt">${esc(c.IncorrectWord)}</td><td class="ltr-inline ok-txt"><b>${esc(c.CorrectWord)}</b></td><td class="num">${c.Occurrences || 0}</td><td>${esc(c.Source || '')}</td><td>${esc(c.ApprovedBy || c.LastUsedBy || '')}</td>
            <td>${c.Approved !== false ? 'فعال' : 'موقوف'}</td><td class="actions-cell"><button class="btn small ghost" data-ct="${esc(c.CorrectionID)}">${c.Approved !== false ? 'ايقاف' : 'تفعيل'}</button><button class="btn small red" data-cd="${esc(c.CorrectionID)}">حذف</button></td></tr>`).join('')}
          </tbody></table></div>`;
        $$('[data-ct]', body).forEach(b => { b.onclick = async () => { const c = corrs.find(x => x.CorrectionID === b.dataset.ct); await DB.put('dictionaryCorrections', { ...c, Approved: c.Approved === false }); logDict(`تبديل تصحيح ${c.CorrectionID}`); after(); }; });
        $$('[data-cd]', body).forEach(b => { b.onclick = async () => { await DB.del('dictionaryCorrections', b.dataset.cd); logDict(`حذف تصحيح ${b.dataset.cd}`); after(); }; });
      } else if (sub === 'users') {
        body.innerHTML = `<div class="table-wrap"><table class="list"><thead><tr><th>المستخدم</th><th>الكلمة</th><th>اضيفت</th><th></th></tr></thead><tbody>
          ${userDict.map(u => `<tr><td>${esc(u.UserID)}</td><td class="ltr-inline"><b>${esc(u.Word)}</b></td><td class="num tiny">${fmtDate((u.AddedAt || '').slice(0, 10))}</td>
            <td class="actions-cell">${isAdmin() ? `<button class="btn small soft" data-pr="${esc(u.id)}">ترقية الى القاموس العام</button>` : ''}<button class="btn small red" data-ud="${esc(u.id)}">حذف</button></td></tr>`).join('') || '<tr><td colspan="4" class="empty-state">لا توجد كلمات شخصية</td></tr>'}
          </tbody></table></div>`;
        $$('[data-ud]', body).forEach(b => { b.onclick = async () => { await DB.del('userDictionary', b.dataset.ud); after(); }; });
        $$('[data-pr]', body).forEach(b => { b.onclick = async () => { const u = userDict.find(x => x.id === b.dataset.pr); await Dict.addWord({ word: u.Word, approved: true, user: S.user.UserName, source: 'user' }); logDict(`ترقية ${u.Word}`); after(); }; });
      } else if (sub === 'io') {
        body.innerHTML = `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">
          <div class="card"><h2>التعلم من التقارير</h2><p class="muted">قراءة كل التقارير المحفوظة واستخراج المفردات وتكرارها. المفردات الجديدة تبقى بانتظار المراجعة.</p><button class="btn" id="relearn">التعلم من التقارير الان</button></div>
          <div class="card"><h2>اعادة ضبط احصائيات التعلم</h2><p class="muted">يحذف الاحصائيات والكلمات المتعلمة غير المعتمدة فقط. الكلمات والمصطلحات المعتمدة والتصحيحات لا تتأثر.</p><button class="btn red" id="reset-learn">اعادة الضبط</button></div>
          <div class="card"><h2>تصدير / استيراد القاموس</h2><div class="actions"><button class="btn ghost" id="dict-exp">تصدير القاموس (JSON)</button>
            <label class="btn ghost">استيراد قاموس<input type="file" id="dict-imp" accept=".json" hidden></label></div>
            <p class="muted tiny">يمكن استيراد قواميس اضافية بنفس الصيغة (dictionaryWords / medicalTerms / dictionaryCorrections).</p></div></div>`;
        $('#relearn').onclick = async () => { const b = $('#relearn'); b.disabled = true; const r = await Dict.learnFromReports(await DB.all('patients'), Spell); logDict(`تعلم: ${r.scanned} تقرير`); toast(`تم: ${r.scanned} تقرير، ${r.distinct} كلمة، ${r.candidates} كلمة جديدة للمراجعة`); after(); };
        $('#reset-learn').onclick = async () => {
          const ok = await showModal({ title: 'اعادة ضبط التعلم', message: 'حذف احصائيات التعلم والكلمات المتعلمة غير المعتمدة؟', confirmText: 'اعادة الضبط', danger: true }); if (!ok) return;
          const r = await Dict.resetLearning(); logDict(`اعادة ضبط التعلم (${r.removed} كلمة)`); toast(`تم حذف ${r.stats} احصائية و ${r.removed} كلمة غير معتمدة`); after();
        };
        $('#dict-exp').onclick = async () => download(`dictionary_${today()}.json`, JSON.stringify(await Dict.exportAll()), 'application/json');
        $('#dict-imp').onchange = async e => {
          const file = e.target.files[0]; if (!file) return;
          try { const data = JSON.parse(await file.text()); const c = await Dict.importAll(data); logDict(`استيراد قاموس ${JSON.stringify(c)}`); toast('تم الاستيراد: ' + Object.entries(c).map(([k, v]) => `${k}: ${v}`).join('، ')); after(); }
          catch (err) { toast('ملف غير صالح: ' + errMsg(err), 'err'); }
        };
      }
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
      </div>
      <form id="sf2" class="settings-sections">
        <div class="card"><h2>هوية المستشفى</h2><div class="grid">
          <div class="field"><label>اسم المستشفى</label><input name="hospitalName" value="${esc(st.hospitalName)}"></div>
          <div class="field"><label>القسم</label><input name="hospitalUnit" value="${esc(st.hospitalUnit)}"></div></div>
          <p class="muted tiny">صورة الترويسة والتذييل في التقرير المطبوع هي صور المستشفى الاصلية.</p></div>
        <div class="card"><h2>كتابة التقارير</h2><div class="grid">
          <div class="field"><label>الخط الافتراضي</label><select name="editorFont">${FONTS.map(f => `<option ${f === st.editorFont ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
          <div class="field"><label>حجم الخط (px)</label><input name="editorFontSize" type="number" min="11" max="28" value="${esc(st.editorFontSize)}"></div>
          <div class="field"><label>لغة/اتجاه التقرير الافتراضي</label><select name="editorLang"><option value="en" ${st.editorLang !== 'ar' ? 'selected' : ''}>انكليزي (LTR)</option><option value="ar" ${st.editorLang === 'ar' ? 'selected' : ''}>عربي (RTL)</option></select></div>
          <div class="field"><label>الحفظ التلقائي كل (ثانية، 0 = ايقاف)</label><input name="autosaveSec" type="number" min="0" max="600" value="${esc(st.autosaveSec)}"></div>
          <div class="field"><label>الحد الادنى لكلمات التقرير</label><input name="minReportWords" type="number" min="0" value="${esc(st.minReportWords)}"></div>
          <div class="field"><label>تخطيط المحرر</label><select name="editorLayout"><option value="3col" ${st.editorLayout === '3col' ? 'selected' : ''}>ثلاثة اقسام</option><option value="2col" ${st.editorLayout === '2col' ? 'selected' : ''}>المحرر + المساعد</option><option value="1col" ${st.editorLayout === '1col' ? 'selected' : ''}>المحرر فقط</option></select></div>
          <label class="chk"><input type="checkbox" name="spellcheck" ${st.spellcheck !== false ? 'checked' : ''}> المدقق الاملائي الطبي</label>
          <label class="chk"><input type="checkbox" name="browserSpellcheck" ${st.browserSpellcheck ? 'checked' : ''}> تفعيل مدقق المتصفح ايضاً</label>
          <label class="chk"><input type="checkbox" name="qualityBeforePrint" ${st.qualityBeforePrint !== false ? 'checked' : ''}> مراجعة الجودة قبل الطباعة</label>
          <label class="chk"><input type="checkbox" name="pageNumbers" ${st.pageNumbers !== false ? 'checked' : ''}> ترقيم الصفحات عند الطباعة</label>
        </div></div>
        <div class="card"><h2>المحاسبة</h2><div class="grid">
          <div class="field"><label>الفترة المحاسبية الحالية</label><input readonly value="${esc(Acct.periodName(curPeriod()))} (${curPeriod()})"></div>
          <div class="field"><label>الترقيم الشهري</label><input readonly value="يبدأ من 1 لكل شهر — PID دائم بصيغة YYMMnnn"></div>
          <div class="field"><label>صلاحية الاغلاق واعادة الفتح</label><input readonly value="المدير (Admin) فقط، مع تسجيل في سجل التدقيق"></div>
          <label class="chk"><input type="checkbox" name="trackPayments" ${st.trackPayments ? 'checked' : ''}> تسجيل المبالغ المستلمة فعلياً (الدفعات والمتبقي)</label>
          <label class="chk"><input type="checkbox" name="allowReportsInClosedPeriod" ${st.allowReportsInClosedPeriod !== false ? 'checked' : ''}> السماح باكمال نص التقارير في الاشهر المغلقة</label>
        </div></div>
        <div class="card"><h2>PDF والارسال للمريض</h2><div class="grid">
          <div class="field wide"><label>نص رسالة الارسال ({name} {exam} {date} {doctor} {signer} {hospital} {number})</label><textarea name="waMessage" rows="5">${esc(st.waMessage)}</textarea></div>
          <label class="chk"><input type="checkbox" name="autoPdfOnPrint" ${st.autoPdfOnPrint ? 'checked' : ''}> حفظ نسخة PDF تلقائياً في مجلد الحاسوب عند طباعة كل تقرير</label>
          <label class="chk"><input type="checkbox" name="autoLibrary" ${st.autoLibrary !== false ? 'checked' : ''}> حفظ كل تقرير تلقائياً في المكتبة المرجعية (بدون اسم او هاتف المريض)</label>
          <a class="btn small ghost" href="#signature">اختيار مجلد الحفظ وتوقيعي</a>
        </div></div>
        <div class="card"><h2>الأرشيف والنسخ الاحتياطي</h2><div class="grid">
          <div class="field"><label>عدد النسخ الاحتياطية المحفوظة داخل المتصفح</label><input name="keepBackups" type="number" min="3" max="200" value="${esc(st.keepBackups)}"></div>
          <div class="field"><label>فاصل ملفات CSV</label><select name="csvDelimiter"><option value="," ${st.csvDelimiter !== ';' ? 'selected' : ''}>فاصلة ,</option><option value=";" ${st.csvDelimiter === ';' ? 'selected' : ''}>فاصلة منقوطة ;</option></select></div>
          <label class="chk"><input type="checkbox" name="autoDownloadBackupOnClose" ${st.autoDownloadBackupOnClose !== false ? 'checked' : ''}> تنزيل ملف النسخة الاحتياطية تلقائياً عند اغلاق الشهر</label>
          <p class="muted tiny">الأرشيفات الشهرية لا تحذف تلقائياً ابداً. نسخ الاغلاق والترحيل مثبتة ولا تحذف عند تدوير النسخ.</p>
        </div></div>
        <div class="actions"><button class="btn">حفظ الاعدادات</button></div>
      </form>`;
      $('#sf2').onsubmit = async e => {
        e.preventDefault(); const f = e.target;
        for (const k of ['hospitalName', 'hospitalUnit', 'editorFont', 'editorLang', 'editorLayout', 'csvDelimiter', 'waMessage']) await saveSetting(k, f[k].value);
        for (const k of ['editorFontSize', 'autosaveSec', 'minReportWords', 'keepBackups']) await saveSetting(k, Number(f[k].value) || 0);
        for (const k of ['spellcheck', 'browserSpellcheck', 'qualityBeforePrint', 'pageNumbers', 'trackPayments', 'allowReportsInClosedPeriod', 'autoDownloadBackupOnClose', 'autoPdfOnPrint', 'autoLibrary']) await saveSetting(k, f[k].checked);
        toast('تم حفظ الاعدادات بنجاح');
      };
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
      const st = DB.sync;
      const conflicts = (await DB.all('syncConflicts')).sort((x, y) => y.at.localeCompare(x.at));
      const prov = (await DB.all('patients')).filter(p => p.SeqProvisional);
      el.innerHTML = `
        <div class="card">
          <div class="row" style="margin-bottom:10px"><h2 style="margin:0">حالة المزامنة</h2><span class="spacer"></span>
            ${DB.cloud ? '<button class="btn small" id="fb-sync">مزامنة الان</button>' : ''}</div>
          ${DB.cloud ? `
            <div class="kv"><span>الوضع</span><b>محلي اولاً + مزامنة Firebase (${esc((cfg.config && cfg.config.projectId) || '')})</b></div>
            <div class="kv"><span>الانترنت</span><b class="${st.online ? 'ok-txt' : 'warn-txt'}">${st.online ? 'متوفر' : 'مقطوع — العمل مستمر محلياً'}</b></div>
            <div class="kv"><span>الاتصال بـ Firebase</span><b class="${st.connected ? 'ok-txt' : 'warn-txt'}">${st.connected ? 'متصل' : st.needsLogin ? 'يلزم تسجيل الدخول' : 'غير متصل'}</b></div>
            <div class="kv"><span>حساب المزامنة</span><b class="ltr-inline">${esc(st.user || '—')}</b></div>
            <div class="kv"><span>تغييرات بانتظار الرفع</span><b>${st.pending}</b></div>
            <div class="kv"><span>آخر مزامنة ناجحة</span><b>${st.lastSync ? fmtTs(toLocalTs(st.lastSync)) : '—'}</b></div>
            <div class="kv"><span>سجلات بأرقام مؤقتة (سجلت بدون انترنت)</span><b>${prov.length}</b></div>
            ${st.error ? `<div class="alert ${st.needsLogin ? 'warn' : 'err'}" style="margin-top:8px"><div>${esc(st.error)}</div></div>` : ''}
            <div class="actions">
              <button class="btn ghost small" id="fb-upall">اعادة رفع كل بيانات هذا الجهاز</button>
              <button class="btn ghost small" id="fb-resync">مزامنة كاملة (دمج من جديد)</button>
              <button class="btn red small" id="fb-off">ايقاف المزامنة على هذا الجهاز</button>
            </div>` : '<p>الوضع الحالي: <span class="badge local">محلي فقط</span> — البيانات على هذا الجهاز فقط. فعّل Firebase لمشاركة البيانات بين عدة اجهزة مع الاستمرار بالعمل عند انقطاع الانترنت.</p>'}
        </div>

        <div class="card" id="fb-connect"></div>

        ${conflicts.length ? `<div class="card"><h2>تعارضات المزامنة (${conflicts.length})</h2>
          <p class="muted tiny">عندما يعدل جهازان نفس السجل بدون اتصال، تعتمد النسخة الاحدث تلقائياً وتحفظ النسخة الاخرى هنا حتى لا تضيع.</p>
          <div class="table-wrap"><table class="list"><thead><tr><th>الوقت</th><th>السجل</th><th>نسخة هذا الجهاز</th><th>النسخة المعتمدة</th><th></th></tr></thead><tbody>
          ${conflicts.map(c => `<tr><td class="num tiny">${fmtTs(toLocalTs(c.at))}</td><td>${esc(c.store)} / ${esc(c.key)}</td>
            <td class="tiny">${esc((c.mine && (c.mine.PName || '')) + ' ' + plainText(c.mine && c.mine.RTXT).slice(0, 80))}<br><span class="muted">${esc(c.mine && c.mine._updatedAt)}</span></td>
            <td class="tiny">${esc((c.theirs && (c.theirs.PName || '')) + ' ' + plainText(c.theirs && c.theirs.RTXT).slice(0, 80))}<br><span class="muted">${esc(c.theirs && c.theirs._updatedAt)}</span></td>
            <td class="actions-cell"><button class="btn small soft" data-keep="${esc(c.id)}">اعتماد نسختي</button><button class="btn small ghost" data-drop="${esc(c.id)}">تجاهل</button></td></tr>`).join('')}
          </tbody></table></div></div>` : ''}

        <details class="card guide" ${DB.cloud ? '' : 'open'}>
          <summary><b>خطوات فتح مشروع Firebase (مرة واحدة فقط)</b></summary>
          <ol>
            <li>افتح <span class="ltr-inline">console.firebase.google.com</span> بحساب Google الخاص بالمستشفى ← <b>Add project / انشاء مشروع</b> ← اكتب اسماً مثل <span class="ltr-inline">shifaa-reports</span> ← يمكن ايقاف Google Analytics ← <b>Create</b>.</li>
            <li>من القائمة: <b>Build ← Firestore Database ← Create database</b> ← اختر موقعاً قريباً (مثل <span class="ltr-inline">europe-west3</span> فرانكفورت، او منطقة الشرق الاوسط ان ظهرت) — <b>لا يمكن تغييره لاحقاً</b> ← اختر <b>Production mode</b>.</li>
            <li><b>Build ← Authentication ← Get started ← Sign-in method</b> ← فعّل <b>Email/Password</b>. ثم من تبويب <b>Users ← Add user</b> انشئ حساب المزامنة، مثل <span class="ltr-inline">reports@shifaa-hospital.iq</span> مع كلمة سر قوية. (هذا الحساب للمزامنة فقط وهو غير حسابات مستخدمي البرنامج).</li>
            <li>رمز الترس ⚙ <b>Project settings ← General ← Your apps</b> ← اضغط ايقونة الويب <b>&lt;/&gt;</b> ← اكتب اسماً (report-writer) ← <b>Register app</b> (بدون Hosting) ← انسخ كتلة <span class="ltr-inline">firebaseConfig</span>.</li>
            <li><b>Firestore Database ← Rules</b> ← امسح المحتوى والصق القواعد التي يولدها البرنامج ادناه (بعد كتابة بريد حساب المزامنة) ← <b>Publish</b>. هذه القواعد تمنع اي شخص غير حساب المزامنة من قراءة بيانات المرضى.</li>
            <li>هنا في البرنامج: الصق <span class="ltr-inline">firebaseConfig</span> واكتب البريد وكلمة السر ← <b>ربط وتفعيل المزامنة</b>. سيتم رفع كل البيانات الموجودة على هذا الجهاز.</li>
            <li>على كل جهاز آخر: افتح نفس الملف <span class="ltr-inline">report_writing.html</span> ← في شاشة البداية اختر <b>ربط هذا الجهاز بمشروع Firebase موجود</b> ← نفس الاعدادات والبريد ← تنزل البيانات تلقائياً ثم ادخل بحسابك المعتاد.</li>
          </ol>
          <div class="alert info"><div><b>عند انقطاع الانترنت:</b> استمر بالعمل بشكل طبيعي (تسجيل، كتابة تقارير، طباعة، بحث، اغلاق…). كل شيء يحفظ على الجهاز فوراً ويظهر في الشريط «غير متصل · N بانتظار الرفع»، ويرفع تلقائياً عند عودة الاتصال.
            المرضى المسجلون بدون انترنت يأخذون رقماً شهرياً مؤقتاً؛ اذا تكرر رقم بين جهازين يطلب البرنامج اعادة ترقيمه قبل اغلاق الشهر.</div></div>
          <p class="muted tiny">الخطة المجانية (Spark) تكفي عادة لعيادة واحدة: 50 الف قراءة و 20 الف كتابة يومياً و 1GB تخزين. استمر باخذ نسخ احتياطية دورية.</p>
        </details>`;

      firebaseConnectForm($('#fb-connect'), () => routes.admin('firebase'));
      const on = (id, fn) => { const x = $(id); if (x) x.onclick = fn; };
      on('#fb-sync', async () => { $('#fb-sync').disabled = true; const r = await DB.syncNow(); toast(r.error ? 'تعذرت المزامنة: ' + r.error : 'تمت المزامنة', r.error ? 'err' : 'ok'); routes.admin('firebase'); });
      on('#fb-upall', async () => { const n = await DB.Sync.queueAll(); toast(`تمت جدولة ${n} سجل للرفع`); await DB.syncNow(); routes.admin('firebase'); });
      on('#fb-resync', async () => {
        const ok = await showModal({ title: 'مزامنة كاملة', message: 'سيتم مقارنة كل السجلات بين هذا الجهاز و Firebase من جديد (السجل الاحدث يبقى). قد تستهلك قراءات اكثر.', confirmText: 'ابدأ' });
        if (!ok) return; await DB.Sync.resetCursors(); await DB.syncNow(); toast('تمت المزامنة الكاملة'); routes.admin('firebase');
      });
      on('#fb-off', async () => {
        const ok = await showModal({ title: 'ايقاف المزامنة', message: 'سيبقى هذا الجهاز يعمل محلياً بكل بياناته الحالية، ولن يرسل او يستقبل تغييرات. يمكن اعادة التفعيل لاحقاً.', confirmText: 'ايقاف', danger: true });
        if (!ok) return; await DB.disableFirebase(); toast('تم ايقاف المزامنة'); routes.admin('firebase');
      });
      $$('[data-keep]', el).forEach(b => { b.onclick = async () => {
        const c = await DB.get('syncConflicts', b.dataset.keep);
        const cur = await DB.get(c.store, c.store === 'patients' ? Number(c.key) : c.key);
        await DB.put(c.store, { ...c.mine, _rev: cur ? cur._rev : c.mine._rev });
        await DB.del('syncConflicts', c.id);
        await Acct.log({ user: S.user.UserName, action: 'Sync conflict', recordId: c.key, description: 'اعتماد نسخة هذا الجهاز يدوياً' });
        toast('تم اعتماد نسختك وسترفع'); routes.admin('firebase');
      }; });
      $$('[data-drop]', el).forEach(b => { b.onclick = async () => { await DB.del('syncConflicts', b.dataset.drop); routes.admin('firebase'); }; });
    },

    async backup(el) {
      const list = (await DB.all('backups')).sort((x, y) => y.CreatedAt.localeCompare(x.CreatedAt));
      const kb = n => `${Math.round(n / 1024).toLocaleString()} KB`;
      el.innerHTML = `
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
          <div class="card">
            <h2>نسخة احتياطية جديدة</h2>
            <p class="muted">نسخة كاملة لكل البيانات (المرضى، التقارير، المستخدمين، الاعدادات، الاشهر والأرشيف، القاموس). تحفظ في سجل النسخ وتنزل كملف. النسخة المطابقة لآخر نسخة لا تكرر.</p>
            <div class="actions"><button class="btn" id="exp">انشاء وتنزيل نسخة احتياطية (JSON)</button></div>
          </div>
          <div class="card">
            <h2>استرجاع / استيراد</h2>
            <p class="muted">يقبل النسخة الاحتياطية، ملف Access المحول، او ملف أرشيف شهري. ستظهر معاينة قبل تطبيق اي تغيير.</p>
            <div class="actions"><label class="btn ghost">اختيار ملف…<input type="file" id="imp-file" accept=".json" hidden></label></div>
          </div>
        </div>
        <div id="imp-preview"></div>
        <div class="card"><h2>سجل النسخ الاحتياطية (${list.length}) <span class="muted tiny">— محفوظة داخل هذا المتصفح</span></h2>
          <div class="table-wrap"><table class="list"><thead><tr><th>التاريخ</th><th>السبب</th><th>بواسطة</th><th>المحتوى</th><th>الحجم</th><th></th></tr></thead><tbody>
          ${list.map(b => `<tr><td class="num tiny">${fmtTs(b.CreatedAt.replace('Z', '').slice(0, 19))}</td><td>${esc(b.Reason)} ${b.Pinned ? '<span class="badge">مثبتة</span>' : ''}</td><td>${esc(b.CreatedBy)}</td>
            <td class="tiny">${(b.Counts && b.Counts.patients) || 0} مريض · ${(b.Counts && b.Counts.monthlyArchives) || 0} أرشيف</td><td class="num tiny">${kb(b.Size)}</td>
            <td class="actions-cell"><button class="btn small ghost" data-bdl="${b.id}">تنزيل</button><button class="btn small soft" data-brs="${b.id}">استرجاع…</button>
            ${b.Pinned ? '' : `<button class="btn small red" data-bdel="${b.id}">حذف</button>`}</td></tr>`).join('') || '<tr><td colspan="6" class="empty-state">لا توجد نسخ بعد</td></tr>'}
          </tbody></table></div></div>`;
      $('#exp').onclick = async () => {
        const r = await createBackup('نسخة يدوية', { download: true });
        toast(r.duplicate ? 'لا توجد تغييرات منذ آخر نسخة — تم تنزيل النسخة الموجودة' : 'تم انشاء وتنزيل النسخة الاحتياطية');
        routes.admin('backup');
      };
      $('#imp-file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) previewImport(f.name, await f.text()); };
      $$('[data-bdl]', el).forEach(b => { b.onclick = async () => { const r = await DB.get('backups', b.dataset.bdl); download(`report-writer-backup_${r.CreatedAt.slice(0, 19).replace(/[:T]/g, '-')}.json`, r.Data, 'application/json'); }; });
      $$('[data-brs]', el).forEach(b => { b.onclick = async () => { const r = await DB.get('backups', b.dataset.brs); previewImport(`نسخة ${fmtTs(r.CreatedAt.replace('Z', '').slice(0, 19))}`, r.Data); }; });
      $$('[data-bdel]', el).forEach(b => { b.onclick = async () => {
        const ok = await showModal({ title: 'حذف نسخة احتياطية', message: 'حذف هذه النسخة من سجل النسخ؟', confirmText: 'حذف', danger: true });
        if (ok) { await DB.del('backups', b.dataset.bdel); routes.admin('backup'); } }; });
    },
  };

  /* ================= Import with preview, validation and newer-wins merge ================= */
  function validateBackup(data) {
    if (!data || typeof data !== 'object') throw new Error('الملف ليس JSON صالحاً');
    if (data.app === 'report-writer-archive') return 'archive';
    if (!Array.isArray(data.patients)) throw new Error('لا يحتوي الملف على قائمة مرضى (patients)');
    for (const [s, k] of Object.entries(DB.STORES)) {
      if (data[s] === undefined) continue;
      if (!Array.isArray(data[s])) throw new Error(`الجزء ${s} ليس قائمة`);
      const bad = data[s].filter(r => !r || r[k] === undefined || r[k] === null || r[k] === '');
      if (bad.length) throw new Error(`${bad.length} سجل في ${s} بدون مفتاح ${k}`);
    }
    return 'backup';
  }
  async function analyseImport(data) {
    const res = [];
    for (const [s, k] of Object.entries(DB.STORES)) {
      if (DB.LOCAL_ONLY.has(s) || !Array.isArray(data[s])) continue;
      const cur = new Map((await DB.all(s)).map(r => [String(r[k]), r]));
      const st = { store: s, total: data[s].length, added: 0, same: 0, newer: 0, older: 0 };
      for (const r of data[s]) {
        const c = cur.get(String(r[k]));
        if (!c) st.added++;
        else if (JSON.stringify(c) === JSON.stringify(r)) st.same++;
        else if ((r._updatedAt || '') > (c._updatedAt || '') || (!r._updatedAt && !c._updatedAt)) st.newer++;
        else st.older++;
      }
      st.existing = cur.size;
      res.push(st);
    }
    return res;
  }
  const STORE_AR = { patients: 'المرضى', users: 'المستخدمين', audit: 'سجل الدخول', settings: 'الاعدادات', monthlyArchives: 'الأرشيف الشهري', accountingPeriods: 'الفترات المحاسبية', sequenceCounters: 'عدادات الترقيم', activityLog: 'سجل التدقيق', dictionaryWords: 'كلمات القاموس', dictionaryCorrections: 'التصحيحات', medicalTerms: 'المصطلحات الطبية', userDictionary: 'قواميس المستخدمين', learningStatistics: 'احصائيات التعلم', reportQualityHistory: 'سجل جودة التقارير' };

  async function applyImport(data, mode) {
    const counts = {};
    for (const [s, k] of Object.entries(DB.STORES)) {
      if (DB.LOCAL_ONLY.has(s) || !Array.isArray(data[s])) continue;
      let rows = s === 'patients' ? data[s].map(p => ({ ...p, PID: Number(p.PID), RTXT: sanitize(p.RTXT || '') })) : data[s];
      if (mode === 'replace') { await DB.clear(s); }
      else {
        const cur = new Map((await DB.all(s)).map(r => [String(r[k]), r]));
        rows = rows.filter(r => { const c = cur.get(String(r[k])); return !c || ((r._updatedAt || '') > (c._updatedAt || '') || (!r._updatedAt && !c._updatedAt)) && JSON.stringify(c) !== JSON.stringify(r); });
      }
      if (rows.length) await DB.bulkPut(s, rows);
      counts[s] = rows.length;
    }
    await loadSettings();
    if ((S.settings.schemaVersion || 1) < 2) { try { await runMigrations(); } catch (e) { toast(errMsg(e), 'err'); } }
    else await Acct.migratePatients(S.user ? S.user.UserName : 'import');  // number any legacy records that came in
    await reloadDictionary().catch(() => {});
    await refreshNavBadge();
    return counts;
  }

  async function restoreArchive(data) {
    const arch = data.archive;
    if (!arch || !arch.ArchiveID || !Array.isArray(arch.Snapshot)) throw new Error('ملف أرشيف غير صالح');
    if (!(await Acct.verifyArchive(arch))) throw new Error('بصمة الأرشيف لا تطابق محتواه — الملف معدل او تالف');
    let addedPatients = 0;
    if (!(await DB.get('monthlyArchives', arch.ArchiveID))) await DB.put('monthlyArchives', arch);
    for (const p of data.patients || []) if (!(await DB.get('patients', Number(p.PID)))) { await DB.put('patients', { ...p, PID: Number(p.PID), RTXT: sanitize(p.RTXT || '') }); addedPatients++; }
    if (!(await Acct.getPeriod(arch.PeriodKey)) && data.period) await DB.put('accountingPeriods', data.period);
    await Acct.log({ user: S.user.UserName, action: 'Archive restored', period: arch.PeriodKey, recordId: arch.ArchiveID, description: `اضيف ${addedPatients} مريض غير موجود (لم يستبدل اي سجل)` });
    return addedPatients;
  }

  async function previewImport(name, text) {
    const box = $('#imp-preview');
    let data, kind;
    try { data = JSON.parse(text); kind = validateBackup(data); }
    catch (e) { box.innerHTML = `<div class="alert err">${ICO.lock}<div><b>تعذر قراءة الملف</b><br>${esc(errMsg(e))}</div></div>`; return; }
    if (kind === 'archive') {
      const a = data.archive;
      box.innerHTML = `<div class="card"><h2>معاينة أرشيف: ${esc(a.PeriodName)} (نسخة ${a.SnapshotVersion})</h2>
        <p>${a.RecordCount} سجل · المفوتر ${money(a.TotalRevenue)} · اغلق ${fmtDate(String(a.ClosedAt).slice(0, 10))} بواسطة ${esc(a.ClosedBy)}</p>
        <p class="muted tiny">سيضاف الأرشيف والمرضى غير الموجودين فقط. لن يستبدل اي سجل حالي.</p>
        <div class="actions"><button class="btn" id="imp-arch">استرجاع الأرشيف</button><button class="btn ghost" id="imp-cancel">الغاء</button></div></div>`;
      $('#imp-cancel').onclick = () => { box.innerHTML = ''; };
      $('#imp-arch').onclick = async () => { try { const n = await restoreArchive(data); toast(`تم استرجاع الأرشيف (+${n} مريض)`); routes.admin('backup'); } catch (e) { toast(errMsg(e), 'err'); } };
      return;
    }
    const stats = await analyseImport(data);
    box.innerHTML = `<div class="card"><h2>معاينة الاستيراد: ${esc(name)}</h2>
      <p class="tiny muted">${data.exported ? `تاريخ التصدير ${esc(String(data.exported).slice(0, 19).replace('T', ' '))} · ` : ''}نسخة المخطط ${esc(data.schemaVersion || data.version || 1)}</p>
      <div class="table-wrap"><table class="list"><thead><tr><th>البيانات</th><th>في الملف</th><th>حالياً</th><th>جديدة</th><th>مطابقة</th><th>احدث في الملف</th><th>اقدم في الملف</th></tr></thead><tbody>
      ${stats.map(x => `<tr><td>${STORE_AR[x.store] || x.store}</td><td class="num">${x.total}</td><td class="num">${x.existing}</td><td class="num ok-txt">${x.added}</td><td class="num muted">${x.same}</td><td class="num">${x.newer}</td><td class="num warn-txt">${x.older}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="tiny">الدمج: يضيف السجلات الجديدة ويحدث الاقدم فقط؛ السجلات الاحدث على هذا الجهاز لا تستبدل. الاستبدال الكامل: يحذف البيانات الحالية (بعد اخذ نسخة احتياطية تلقائية) ويضع محتوى الملف.</p>
      <div class="actions"><button class="btn" id="imp-merge">دمج (الاحدث يبقى)</button><button class="btn red" id="imp-replace">استبدال كامل…</button><button class="btn ghost" id="imp-cancel">الغاء</button></div></div>`;
    $('#imp-cancel').onclick = () => { box.innerHTML = ''; };
    const run = async mode => {
      try {
        const bk = await createBackup(`تلقائية قبل ${mode === 'replace' ? 'الاستبدال' : 'الدمج'} من ${name}`, { pinned: mode === 'replace' });
        const c = await applyImport(data, mode);
        await Acct.log({ user: S.user ? S.user.UserName : 'setup', action: 'Backup restored', description: `${mode === 'replace' ? 'استبدال كامل' : 'دمج'} من ${name} — مرضى ${c.patients || 0} — نسخة قبلها ${bk.id}` });
        toast(`تم ${mode === 'replace' ? 'الاستبدال' : 'الدمج'}: ${c.patients || 0} مريض`);
        if (S.user) routes.admin('backup'); else render();
      } catch (e) { toast('فشل الاستيراد: ' + errMsg(e), 'err'); }
    };
    $('#imp-merge').onclick = () => run('merge');
    $('#imp-replace').onclick = async () => {
      const ok = await showModal({ title: 'استبدال كل البيانات', message: 'سيتم حذف كل البيانات الحالية ووضع محتوى الملف مكانها. ستؤخذ نسخة احتياطية مثبتة قبل ذلك. متابعة؟', confirmText: 'نعم، استبدال الكل', danger: true });
      if (ok) run('replace');
    };
    box.scrollIntoView({ behavior: 'smooth' });
  }

  const rulesFor = email => `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    // the clinic's sync account(s): every device syncs with it
    function isSync() { return signedIn() && request.auth.token.email in ['${(email || 'reports@example.com').trim().toLowerCase()}']; }
    function svcDoc() { return get(/databases/$(database)/documents/users/$(request.auth.uid)).data; }
    // service (maintenance) accounts: Authentication user + users/{UID} {role:'service', active:true, status:'active'}
    function isService() {
      return signedIn() && exists(/databases/$(database)/documents/users/$(request.auth.uid))
        && svcDoc().role == 'service' && svcDoc().active == true && svcDoc().status == 'active';
    }
    // service accounts are created and changed from the Firebase Console only
    match /users/{uid} {
      allow read: if signedIn() && request.auth.uid == uid;
      allow write: if false;
    }
    // all clinic data (employee accounts are synced in 'appUsers')
    match /{collection}/{doc=**} {
      allow read, write: if collection != 'users' && (isSync() || isService());
    }
  }
}`;
  /** Firebase connection form (admin page and first-run "join" screen) */
  function firebaseConnectForm(box, onDone, { compact = false } = {}) {
    const cfg = DB.getBackendConfig();
    box.innerHTML = `
      ${compact ? '' : `<h2>${DB.cloud ? 'تعديل الربط / اعادة تسجيل الدخول' : 'ربط وتفعيل المزامنة'}</h2>`}
      <div class="field"><label>firebaseConfig (انسخه من Project settings)</label>
        <textarea id="fbc" class="code" rows="${compact ? 5 : 7}" placeholder='const firebaseConfig = { apiKey: "...", authDomain: "...", projectId: "...", appId: "..." };'>${cfg.config ? esc(JSON.stringify(cfg.config, null, 2)) : ''}</textarea></div>
      <div class="grid" style="margin-top:8px">
        <div class="field"><label>بريد حساب المزامنة</label><input id="fbe" class="ltr" type="email" autocomplete="username" value="${esc(cfg.email || '')}" placeholder="reports@..."></div>
        <div class="field"><label>كلمة السر (لا تحفظ في البرنامج)</label><input id="fbw" class="ltr" type="password" autocomplete="current-password"></div>
        ${compact ? '' : `<div class="field"><label>بادئة المجموعات (اختياري، لعدة عيادات في مشروع واحد)</label><input id="fbp" class="ltr" value="${esc(cfg.prefix || '')}" placeholder="clinic1_"></div>`}
      </div>
      ${compact ? '' : `<details style="margin-top:8px"><summary class="tiny">قواعد الحماية (Firestore Rules) لهذا البريد — انسخها الى Firebase</summary>
        <textarea id="fbrules" class="code" rows="10" readonly></textarea><button type="button" class="btn small ghost" id="fbcopy">نسخ القواعد</button></details>`}
      <div class="actions"><button class="btn" id="fb-go">${DB.cloud ? 'حفظ وتسجيل الدخول' : 'ربط وتفعيل المزامنة'}</button><span id="fb-msg" class="tiny"></span></div>`;
    const rules = () => { const r = $('#fbrules', box); if (r) r.value = rulesFor($('#fbe', box).value); };
    $('#fbe', box).oninput = rules; rules();
    // opened from Firebase Hosting: the project's config is served at /__/firebase/init.json — fill it in
    if (!cfg.config && /^https?:$/.test(location.protocol)) {
      fetch('/__/firebase/init.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(c => {
        const t = $('#fbc', box);
        if (c && c.apiKey && c.projectId && t && !t.value.trim()) { t.value = JSON.stringify(c, null, 2); const m = $('#fb-msg', box); if (m) m.textContent = `تم تعبئة اعدادات المشروع ${c.projectId} تلقائياً — اكتب البريد وكلمة السر فقط`; }
      }).catch(() => {});
    }
    const cp = $('#fbcopy', box); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText($('#fbrules', box).value); toast('تم نسخ القواعد'); } catch (e) { $('#fbrules', box).select(); } };
    $('#fb-go', box).onclick = async () => {
      const conf = parseConfig($('#fbc', box).value);
      if (!conf || !conf.projectId || !conf.apiKey) return toast('الصق firebaseConfig كاملاً (يحتوي apiKey و projectId)', 'err');
      const email = $('#fbe', box).value.trim(), password = $('#fbw', box).value;
      if (!email || !password) return toast('اكتب بريد وكلمة سر حساب المزامنة', 'err');
      if (!navigator.onLine) return toast('الربط لاول مرة يحتاج انترنت. بعد ذلك يعمل البرنامج بدونه.', 'err');
      const weak = [];
      for (const usr of await DB.all('users')) if (await verifyPw(usr, '1234') || await verifyPw(usr, '123456')) weak.push(usr.UserName);
      if (weak.length) return toast(`غيّر كلمة سر هذه الحسابات قبل الربط (كلمة سر افتراضية): ${weak.join('، ')}`, 'err');
      const btn = $('#fb-go', box); btn.disabled = true; $('#fb-msg', box).textContent = 'جاري الاتصال…';
      const st = await DB.enableFirebase({ config: conf, prefix: $('#fbp', box) ? $('#fbp', box).value.trim() : (cfg.prefix || ''), email, authMode: 'email' }, { email, password });
      btn.disabled = false;
      if (st.connected) { toast(`تم الربط بـ Firebase (${conf.projectId}) والمزامنة تعمل`); if (S.user) Acct.log({ user: S.user.UserName, action: 'Sync enabled', description: `Firebase ${conf.projectId} — ${email}` }).catch(() => {}); }
      else { $('#fb-msg', box).textContent = ''; toast('تعذر الربط: ' + friendlyFbError(st.error), 'err'); }
      onDone && onDone(st);
    };
  }
  const friendlyFbError = msg => {
    const m = String(msg || '');
    if (/wrong-password|invalid-credential|invalid-login/i.test(m)) return 'البريد او كلمة السر غير صحيحة';
    if (/user-not-found/i.test(m)) return 'الحساب غير موجود — انشئه في Authentication ← Users';
    if (/operation-not-allowed/i.test(m)) return 'فعّل Email/Password في Authentication ← Sign-in method';
    if (/permission|insufficient/i.test(m)) return 'قواعد Firestore ترفض هذا الحساب — انشر القواعد الصحيحة';
    if (/api-key|invalid-api/i.test(m)) return 'firebaseConfig غير صحيح';
    if (/network-request-failed|network|timeout|unavailable|failed to fetch|تعذر تحميل/i.test(m)) return 'لا يوجد اتصال بالانترنت — اعد المحاولة عند عودة الاتصال. البرنامج يعمل بدون انترنت.';
    return m;
  };

  function parseConfig(text) {
    // the full snippet from the Firebase console also has "import { initializeApp } …": take the object that holds apiKey
    const src = String(text || '').replace(/^\s*\/\/.*$/gm, '');
    const body = (src.match(/\{[^{}]*apiKey[^{}]*\}/) || src.match(/\{[\s\S]*\}/) || [''])[0];
    try { return JSON.parse(body); } catch (e) { /* try JS object literal */ }
    try { return JSON.parse(body.replace(/'/g, '"').replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":').replace(/,\s*}/g, '}')); }
    catch (e) { return null; }
  }

  async function importBackup(file) {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (validateBackup(data) !== 'backup') throw new Error('اختر ملف نسخة احتياطية كاملة');
      const c = await applyImport(data, 'merge');
      await Acct.log({ user: 'setup', action: 'Backup restored', description: `استيراد اولي: ${c.patients || 0} مريض` });
      toast(`تم الاستيراد: ${c.patients || 0} مريض، ${c.users || 0} مستخدم`);
    } catch (e) { toast('فشل الاستيراد: ' + errMsg(e), 'err'); }
  }

  /* ================= Printing (Preserved Official Layouts) ================= */
  async function printDoc(html, pageCss) {
    const area = $('#print-area');
    area.innerHTML = html;
    $('#page-style').textContent = pageCss;
    await Promise.all($$('img', area).map(img => img.complete ? Promise.resolve() : new Promise(r => { img.onload = img.onerror = r; })));
    window.print();
  }

  /* ================= Print templates (designer: #templates) ================= */
  const pageNumberCss = () => (S.settings.pageNumbers !== false ? '@bottom-center { content: counter(page) " / " counter(pages); font: 9pt Tahoma, Arial, sans-serif; color: #555; }' : '');
  const storedTemplates = () => Object.keys(S.settings).filter(k => k.startsWith('tpl:') && S.settings[k]).map(k => S.settings[k]);
  const tplList = () => RW_Templates.list(storedTemplates());
  const DEFAULT_TPL = { report: 'rpt-shifa', invoice: 'inv-a5' };
  function activeTpl(type, id) {
    const l = tplList().filter(t => t.type === type);
    const want = id || (S.settings.activeTemplates || {})[type] || DEFAULT_TPL[type];
    return l.find(t => t.id === want) || l.find(t => t.id === DEFAULT_TPL[type]) || l[0];
  }
  const tplOptions = (type, sel) => tplList().filter(t => t.type === type).map(t => `<option value="${esc(t.id)}" ${t.id === sel ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
  const photosFor = async pid => (await DB.byPrefix('attachments', `${pid}-`)).sort((a, b) => String(a.CreatedAt).localeCompare(String(b.CreatedAt)));
  /** who signs this report: live signature on the record, else the writing doctor's saved signature, else the default text */
  async function signCtx(p) {
    const at = p.SignedAt || (p.PRINTDATE ? `${fmtDate(p.PRINTDATE)} ${(p.PRINTTIME || '').slice(0, 5)}` : `${fmtDate(today())} ${nowTime().slice(0, 5)}`);
    if (p.SignatureImg) return { name: p.SignerName || '', title: p.SignerTitle || '', image: p.SignatureImg, at };
    const who = p.SignedBy || p.ReportBy || p.UpdatedBy || (S.user && S.user.UserName);
    const u = who ? await DB.get('users', who) : null;
    const def = String(S.settings.signature || '').split('\n');
    const own = !!(u && u.DisplayName);
    return { name: own ? u.DisplayName : (def[0] || ''), title: own ? (u.SignTitle || '') : def.slice(1).join('\n'), image: (u && u.SignatureImg) || '', at };
  }
  async function tplCtx(p, extra = {}) {
    return {
      esc, sanitize, fmtDate, money, currency: S.settings.currency, periodName: Acct.periodName, contrastLabel, images: IMG,
      vars: { hospital: S.settings.hospitalName, unit: S.settings.hospitalUnit, thanks: S.settings.receiptThanks },
      sign: extra.sign || await signCtx(p),
      attachments: (extra.noPhotos ? [] : (extra.attachments || (await photosFor(p.PID)).filter(x => x.Print !== false)))
        .map(a => ({ dataUrl: a.dataUrl, caption: a.Caption != null ? a.Caption : a.caption })),
      now: `${fmtDate(today())} ${nowTime().slice(0, 5)}`, ...extra,
    };
  }
  async function reportDoc(p, opts = {}) { return RW_Templates.render(opts.tpl || activeTpl('report', opts.tplId), p, await tplCtx(p, opts)); }
  async function invoiceDoc(p, opts = {}) { return RW_Templates.render(opts.tpl || activeTpl('invoice', opts.tplId), p, await tplCtx(p, { ...opts, noPhotos: true })); }
  const pageCssOf = tpl => RW_Templates.pageCss(tpl, { pageNumbers: S.settings.pageNumbers !== false });
  async function printReport(p, tplId) { const r = await reportDoc(p, { tplId }); return printDoc(r.html, pageCssOf(r.tpl)); }
  async function printReceipt(p, tplId) { const r = await invoiceDoc(p, { tplId }); return printDoc(r.html, pageCssOf(r.tpl)); }
  async function printAllReceipts(rows) {
    if (!rows.length) return toast('لا توجد سجلات', 'err');
    const docs = []; let tpl;
    for (const p of rows) { const r = await invoiceDoc(p); tpl = r.tpl; docs.push(r.html); }
    return printDoc(docs.join('<div class="page-break"></div>'), pageCssOf(tpl));
  }
  /** on-screen sheet with the template's paper size and margins, scaled to its box */
  function sheetHTML(r) {
    const { w, h } = r.paper, m = r.tpl.page.margin;
    return `<div class="sheet tpl-sheet" style="width:${w}mm;min-height:${r.tpl.page.size === '80mm' ? 100 : h}mm;padding:${m.top}mm ${m.right}mm ${m.bottom}mm ${m.left}mm">${r.html}</div>`;
  }
  const fitSheet = box => { const sh = $('.sheet', box); if (!sh || !box.clientWidth) return; sh.style.zoom = 1; sh.style.zoom = Math.min(1, (box.clientWidth - 4) / sh.offsetWidth).toFixed(3); };

  /* ================= PDF, folder on the computer, sending to the patient ================= */
  async function pdfFolder() { const r = await DB.get('localFiles', 'pdfFolder'); return r && r.handle; }
  async function chooseFolder() {
    if (!RW_PDF.canPickFolder()) { toast('هذا المتصفح لا يدعم اختيار مجلد — ستحفظ الملفات في مجلد التنزيلات. استخدم Chrome او Edge على الحاسوب.', 'err'); return null; }
    try {
      const h = await window.showDirectoryPicker({ id: 'rw-reports', mode: 'readwrite' });
      await DB.put('localFiles', { key: 'pdfFolder', handle: h, name: h.name, at: new Date().toISOString() });
      toast(`مجلد حفظ التقارير: ${h.name}`); return h;
    } catch (e) { if (e.name !== 'AbortError') toast(errMsg(e), 'err'); return null; }
  }
  const pdfName = p => RW_PDF.safeName(`${p.MonthlyNumber ?? ''}_${p.PName}_${p.TestType || ''}_${p.DT}`) + '.pdf';
  async function reportPdf(p, opts = {}) {
    const r = await reportDoc(p, { ...opts, forPdf: true });
    const t = r.tpl;
    const out = await RW_PDF.htmlToPdf(r.html, { paper: r.paper, margin: t.page.margin, footerHtml: r.footerHtml, pageNumbers: t.pageNumbers && S.settings.pageNumbers !== false, title: `Report ${p.PID}` });
    return { ...out, name: pdfName(p) };
  }
  async function saveReportPdf(p, { tplId, silent } = {}) {
    let handle = await pdfFolder();
    if (handle && !(await RW_PDF.ensurePermission(handle).catch(() => false))) handle = null;
    if (!handle && silent) return null;
    if (!handle && RW_PDF.canPickFolder()) {
      const res = await showModal({ title: 'مجلد حفظ التقارير', message: 'اختر مجلداً على الحاسوب (مثلاً D:\\تقارير الاشعة) ليحفظ فيه كل تقرير PDF تلقائياً، مرتباً في مجلد لكل شهر.', confirmText: 'اختيار مجلد', extraText: 'تنزيل عادي هذه المرة' });
      if (res === true) handle = await chooseFolder(); else if (!res) return null;
    }
    if (!silent) toast('جاري انشاء ملف PDF…', 'info');
    const doc = await reportPdf(p, { tplId });
    const sub = p.PeriodKey || String(p.DT || '').slice(0, 7);
    const where = await RW_PDF.save(doc.blob, doc.name, { handle, sub });
    Acct.log({ user: S.user.UserName, action: 'Report PDF saved', period: sub, recordId: p.PID, description: where === 'folder' ? `${handle.name}/${sub}/${doc.name}` : `تنزيل: ${doc.name}` }).catch(() => {});
    toast(where === 'folder' ? `تم حفظ PDF في المجلد ${handle.name}/${sub}` : `تم تنزيل ${doc.name}`);
    return doc;
  }
  const fillMsg = (text, p, sign) => String(text || '').replace(/\{(\w+)\}/g, (m, k) => {
    const v = { name: p.PName, exam: `${p.TestType || ''} ${p.Contrast || ''}`.trim(), date: fmtDate(p.DT), doctor: p.Dname || '', signer: (sign && sign.name) || '', hospital: S.settings.hospitalName, number: p.MonthlyNumber ?? p.PID }[k];
    return v == null ? m : v;
  });
  async function sendReport(p, { tplId } = {}) {
    if (RW_PDF.intlPhone(p.PHONE).length < 12) return toast('لا يوجد رقم هاتف صحيح للمريض — اضف الرقم من بيانات المريض', 'err');
    if (!hasText(p.RTXT)) return toast('التقرير فارغ', 'err');
    toast('جاري تجهيز ملف PDF…', 'info');
    const doc = await reportPdf(p, { tplId });
    const sign = await signCtx(p);
    const text = fillMsg(S.settings.waMessage, p, sign);
    const res = await showModal({ title: `ارسال التقرير الى ${p.PName}`,
      message: `الرقم ${RW_PDF.intlPhone(p.PHONE)} — ملف PDF (${doc.pages} صفحة) باسم الطبيب ${sign.name || ''}.\n«مشاركة الملف» يرفق الـ PDF مباشرة في واتساب/تيليجرام/البريد. «واتساب» يفتح محادثة المريض بالرسالة جاهزة وينزل الملف لترفقه.`,
      confirmText: 'مشاركة الملف', extraText: 'واتساب: فتح المحادثة + تنزيل الملف', cancelText: 'الغاء' });
    if (!res) return;
    let how = '';
    if (res === true) {
      const r = await RW_PDF.shareFile(doc.blob, doc.name, text);
      if (r === 'cancelled') return;
      if (r === 'shared') how = 'مشاركة الملف'; else toast('المشاركة المباشرة غير مدعومة هنا — سيفتح واتساب وينزل الملف', 'info');
    }
    if (!how) { RW_PDF.download(doc.blob, doc.name); window.open(RW_PDF.whatsappUrl(p.PHONE, text), '_blank', 'noopener'); how = 'واتساب + تنزيل'; }
    Acct.log({ user: S.user.UserName, action: 'Report sent', period: p.PeriodKey || '', recordId: p.PID, description: `${how} → ${p.PHONE} (${sign.name || ''})` }).catch(() => {});
    toast('تم تجهيز الارسال');
  }

  /* ================= Signature pad (mouse, pen or finger) ================= */
  function trimCanvas(c) {
    const g = c.getContext('2d'); const d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < x0) return null;
    const pad = 8, o = document.createElement('canvas');
    o.width = x1 - x0 + pad * 2; o.height = y1 - y0 + pad * 2;
    o.getContext('2d').drawImage(c, x0 - pad, y0 - pad, o.width, o.height, 0, 0, o.width, o.height);
    return o.toDataURL('image/png');
  }
  function signaturePad({ title = 'التوقيع', hint = '' } = {}) {
    return new Promise(resolve => {
      const root = document.createElement('div');
      root.className = 'sigpad-root no-print';
      root.innerHTML = `<div class="sigpad-box" role="dialog" aria-label="${esc(title)}"><h3>${esc(title)}</h3>${hint ? `<p class="muted tiny">${esc(hint)}</p>` : ''}
        <canvas width="900" height="320" aria-label="مساحة التوقيع"></canvas>
        <div class="row"><label class="tiny chk">لون الحبر <input type="color" id="sp-ink" value="${esc(Store.get('rw.ink', '#0b2a6b'))}"></label>
          <label class="tiny chk">السمك <input type="range" id="sp-w" min="1.5" max="8" step="0.5" value="${esc(Store.get('rw.inkW', '3.5'))}"></label>
          <span class="spacer"></span><button class="btn small ghost" data-s="clear">مسح</button><button class="btn small ghost" data-s="cancel">الغاء</button><button class="btn small" data-s="ok">اعتماد التوقيع</button></div></div>`;
      document.body.appendChild(root);
      const cv = $('canvas', root), g = cv.getContext('2d');
      let drawing = false, empty = true, last = null;
      const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
      const style = e => { g.strokeStyle = g.fillStyle = $('#sp-ink', root).value; g.lineWidth = (+$('#sp-w', root).value) * (e.pressure && e.pointerType === 'pen' ? 0.5 + e.pressure : 1); g.lineCap = g.lineJoin = 'round'; };
      cv.addEventListener('pointerdown', e => { e.preventDefault(); drawing = true; cv.setPointerCapture(e.pointerId); last = pos(e); empty = false; style(e); g.beginPath(); g.arc(last[0], last[1], g.lineWidth / 2, 0, Math.PI * 2); g.fill(); });
      cv.addEventListener('pointermove', e => { if (!drawing) return; const q = pos(e); style(e); g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(q[0], q[1]); g.stroke(); last = q; });
      const stop = () => { drawing = false; };
      cv.addEventListener('pointerup', stop); cv.addEventListener('pointercancel', stop);
      const close = v => { Store.set('rw.ink', $('#sp-ink', root).value); Store.set('rw.inkW', $('#sp-w', root).value); root.remove(); document.removeEventListener('keydown', onKey); resolve(v); };
      const onKey = e => { if (e.key === 'Escape') close(null); };
      document.addEventListener('keydown', onKey);
      root.addEventListener('click', e => {
        const b = e.target.closest('button[data-s]'); if (!b) return;
        if (b.dataset.s === 'clear') { g.clearRect(0, 0, cv.width, cv.height); empty = true; }
        else if (b.dataset.s === 'cancel') close(null);
        else { if (empty) return toast('ارسم التوقيع اولاً', 'err'); close(trimCanvas(cv)); }
      });
    });
  }
  /** image file -> compressed data URL (photos: JPEG; signatures: PNG keeps transparency) */
  function fileToDataUrl(file, { max = 1600, type = 'image/jpeg', quality = 0.82, limit = 900000 } = {}) {
    return new Promise((resolve, reject) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let m = max, q = quality, out = '';
        for (let i = 0; i < 5; i++) {
          const k = Math.min(1, m / Math.max(img.width, img.height));
          const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          const g = c.getContext('2d'); if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
          g.drawImage(img, 0, 0, c.width, c.height);
          out = c.toDataURL(type, q);
          if (out.length <= limit) break;
          m = Math.round(m * 0.8); q = Math.max(0.6, q - 0.08);
        }
        resolve({ dataUrl: out, width: img.width, height: img.height });
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('ملف صورة غير صالح')); };
      img.src = url;
    });
  }

  /* Financial statement / monthly closing statement (A4) */
  function printStatement({ title, range, sum, kind, arch }) {
    const st = S.settings;
    const tbl = (t, m) => {
      const e = Object.entries(m || {}).sort((a, b) => b[1].s - a[1].s);
      return `<h4>${t}</h4><table><thead><tr><th>البند</th><th>العدد</th><th>المبلغ (${esc(st.currency)})</th></tr></thead><tbody>
        ${e.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v.n}</td><td>${money(v.s)}</td></tr>`).join('') || '<tr><td colspan="3">—</td></tr>'}</tbody></table>`;
    };
    const html = `<div class="doc listing statement">
      <img class="hdr" src="${IMG.header}" alt="" style="max-height:30mm;object-fit:contain">
      <h2 class="st-title">${esc(title)}</h2>
      <table class="st-meta"><tbody>
        <tr><td class="k">الجهة</td><td>${esc(st.hospitalName)} — ${esc(st.hospitalUnit)}</td><td class="k">الفترة / المدى</td><td>${esc(range)}</td></tr>
        ${kind === 'closing' && arch ? `<tr><td class="k">تاريخ الاغلاق</td><td>${fmtTs(arch.ClosedAt.replace('Z', '').slice(0, 19))}</td><td class="k">اغلق بواسطة</td><td>${esc(arch.ClosedBy)}</td></tr>
        <tr><td class="k">نسخة اللقطة</td><td>${arch.SnapshotVersion} (${arch.RecordCount} سجل)</td><td class="k">البصمة SHA-256</td><td class="hash">${esc(arch.SnapshotHash)}</td></tr>` : ''}
        <tr><td class="k">تاريخ الطباعة</td><td>${fmtDate(today())} ${nowTime()}</td><td class="k">طبع بواسطة</td><td>${esc(S.user.UserName)}</td></tr>
      </tbody></table>
      <h4>المجاميع</h4>
      <table><tbody>
        <tr><td class="k">عدد الفحوصات</td><td>${sum.TotalExaminations}</td><td class="k">عدد المرضى</td><td>${sum.TotalPatients}</td></tr>
        <tr><td class="k">تقارير مكتملة</td><td>${sum.CompletedReports}</td><td class="k">تقارير معلقة</td><td>${sum.PendingReports}</td></tr>
        <tr><td class="k">مبلغ MRI</td><td>${money(sum.TotalMRI)}</td><td class="k">مبلغ CT</td><td>${money(sum.TotalCT)}</td></tr>
        <tr><td class="k">اجمالي المبلغ المفوتر</td><td><b>${money(sum.TotalRevenue)} ${esc(st.currency)}</b></td><td class="k">معدل الفحص</td><td>${money(sum.AverageRevenue)}</td></tr>
        ${sum.TotalCollected != null ? `<tr><td class="k">المستلم فعلياً</td><td>${money(sum.TotalCollected)}</td><td class="k">المتبقي</td><td>${money(sum.OutstandingBalance)}</td></tr>`
          : '<tr><td colspan="4" class="note">المبالغ اعلاه مبالغ مفوترة حسب اسعار الفحوصات؛ المبالغ المستلمة نقداً غير مسجلة في النظام.</td></tr>'}
      </tbody></table>
      <div class="st-grid">
        <div>${tbl('حسب نوع الفحص والصبغة', sum.RevenueBreakdown.byTypeContrast)}</div>
        <div>${tbl('حسب الصبغة', sum.RevenueBreakdown.byContrast)}</div>
        <div>${tbl('حسب الفاحص', sum.OperatorBreakdown)}</div>
        <div>${tbl('حسب الطبيب المحول', sum.DoctorBreakdown)}</div>
      </div>
      <div class="st-sign"><div>توقيع المدير<br><br>..............................<br>${kind === 'closing' && arch ? esc(arch.ClosedBy) : ''}</div><div>توقيع المحاسب<br><br>..............................</div><div>الختم</div></div>
    </div>`;
    return printDoc(html, `@page { size: A4; margin: 10mm; ${pageNumberCss()} }`);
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
    if (!S.settings.modalitiesV2) {
      const tt = [...(S.settings.testTypes || [])];
      for (const m of ['US', 'X-RAY']) if (!tt.some(x => RW_Library.normalizeModality(x) === m)) tt.push(m);
      await saveSetting('testTypes', tt); await saveSetting('modalitiesV2', true);
    }
    try {
      const mig = await runMigrations();
      if (mig) setTimeout(() => toast(`تمت ترقية قاعدة البيانات بنجاح (${mig.patientsAfter} مريض) مع نسخة استرداد احتياطية`), 600);
    } catch (e) {
      console.error(e);
      S.migrationError = errMsg(e);
    }
    try {
      const u = JSON.parse(Store.sget('rw.user', 'null'));
      if (u && !u.Remote) { const rec = await DB.get('users', u.UserName); if (rec) S.user = { UserName: rec.UserName, Role: rec.Role }; }
      else if (u && u.Remote) Store.sset('rw.user', 'null');
    } catch (e) { /* ignore */ }
    await render();
    initSpell();
    initLibrary();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(console.warn);
  }
  boot();
})();
