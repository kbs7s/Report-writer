
/* ==================== Print templates (report + invoice/receipt) ====================
 * A template is plain data (editable in ادوات ← قوالب الطباعة) and is rendered to self-contained
 * HTML with scoped CSS, so the same output is used for printing, on-screen preview and PDF.
 * Built-in templates live in code; editing one stores an override with the same id
 * ("restore original" deletes the override). New templates are stored in settings.printTemplates.
 */
(function () {
  'use strict';
  const PAPER = { A4: [210, 297], A5: [148, 210], Letter: [216, 279], '80mm': [80, 200] };
  const FONTS = ['Tahoma', 'Arial', 'Times New Roman', 'Georgia', 'Calibri', 'Segoe UI', 'Cairo', 'Traditional Arabic', 'Courier New'];

  /* every field that can appear in the patient information block */
  const FIELDS = {
    PName: 'اسم المريض', PAGE: 'العمر', PSEX: 'الجنس', DT: 'تاريخ الفحص', Dname: 'الطبيب المحول', Exam: 'الفحص',
    TestType: 'نوع الفحص', Contrast: 'الصبغة', PID: 'التسلسل', MonthlyNumber: 'الرقم الشهري', Period: 'الفترة',
    PHONE: 'رقم الهاتف', PRICE: 'المبلغ', PAID: 'المبلغ المستلم', Remaining: 'المتبقي', NUSER: 'المستخدم',
    Testeer: 'الفاحص', Notess: 'الملاحظات', Time: 'وقت التسجيل', PrintDate: 'تاريخ الطباعة',
  };
  const f = (key, show = true, label) => ({ key, label: label || FIELDS[key], show });

  const base = (type, over) => deepMerge({
    type, version: 1,
    page: { size: type === 'invoice' ? 'A5' : 'A4', orientation: 'portrait', margin: { top: 8, right: 8, bottom: type === 'invoice' ? 6 : 10, left: 8 } },
    theme: { accent: '#0072bc', labelBg: '#eaf3fc', border: '#9bb8d6', text: '#000000', font: 'Tahoma', size: 12.5 },
    header: { mode: 'image', image: '', heightMm: 0, logo: true, line1: '{hospital}', line2: '{unit}', line3: '', align: 'center' },
    footer: { mode: 'image', image: '', text: '', heightMm: 14 },
    title: { show: type === 'invoice', text: type === 'invoice' ? 'وصل تسجيل المريض' : 'RADIOLOGY REPORT', size: 18, align: 'center' },
    info: { show: true, columns: type === 'invoice' ? 2 : 3, style: 'table', fields: [] },
    body: { font: 'Times New Roman', size: 14.5, lineHeight: 1.45 },
    signature: { show: type === 'report', mode: 'text', name: '', title: '', image: '', showDate: true, align: 'right', label: '' },
    images: { show: true, perRow: 2, maxHeightMm: 75, captions: true, title: '' },
    thanks: { show: type === 'invoice', text: '{thanks}' },
    watermark: { text: '', opacity: 0.06 },
    pageNumbers: type === 'report',
    customCss: '',
  }, over || {});

  const BUILTIN = [
    base('report', { id: 'rpt-shifa', name: 'التقرير الافتراضي — مستشفى الشفاء', builtin: true,
      info: { fields: [f('PName'), f('PAGE'), f('DT', true, 'التاريخ'), f('Dname', true, 'اسم الطبيب'), f('Exam', true, 'نوع الفحص'), f('PID')] },
      signature: { mode: 'user', name: '', title: '' } }),
    base('report', { id: 'rpt-modern', name: 'تقرير حديث بشريط ملون', builtin: true,
      theme: { accent: '#0f766e', labelBg: '#e6f6f4', border: '#99d5cc', font: 'Segoe UI' },
      header: { mode: 'text', logo: true, line1: '{hospital}', line2: '{unit}', line3: 'MRI · CT · Digital X-Ray · Doppler', align: 'right' },
      footer: { mode: 'text', text: 'ديالى — بعقوبة — شارع المحافظة · 07716000115 · 07722280215' },
      title: { show: true, text: 'تقرير الفحص الشعاعي', size: 16, align: 'right' },
      info: { columns: 2, style: 'lines', fields: [f('PName'), f('PAGE'), f('PSEX'), f('DT'), f('Dname'), f('Exam'), f('MonthlyNumber'), f('PID')] },
      body: { font: 'Calibri', size: 14 }, signature: { mode: 'user', label: 'الطبيب المختص' }, images: { perRow: 3, maxHeightMm: 60 } }),
    base('report', { id: 'rpt-letterhead', name: 'لورق مطبوع مسبقاً (بدون ترويسة)', builtin: true,
      page: { margin: { top: 45, right: 15, bottom: 30, left: 15 } },
      header: { mode: 'none' }, footer: { mode: 'none' }, pageNumbers: false,
      info: { columns: 3, fields: [f('PName'), f('PAGE'), f('DT'), f('Dname'), f('Exam'), f('PID')] },
      signature: { mode: 'user' }, images: { perRow: 2 } }),
    base('report', { id: 'rpt-bilingual', name: 'ثنائي اللغة مضغوط', builtin: true,
      theme: { size: 11, font: 'Arial' },
      title: { show: true, text: 'Radiology Report — تقرير الاشعة', size: 15 },
      info: { columns: 3, fields: [f('PName', true, 'Name / الاسم'), f('PAGE', true, 'Age / العمر'), f('PSEX', true, 'Sex / الجنس'), f('DT', true, 'Date / التاريخ'), f('Dname', true, 'Ref. Dr / الطبيب'), f('Exam', true, 'Exam / الفحص'), f('PID', true, 'ID / التسلسل')] },
      body: { font: 'Arial', size: 12.5, lineHeight: 1.35 }, signature: { mode: 'user', align: 'left' }, images: { perRow: 3, maxHeightMm: 55 } }),

    base('invoice', { id: 'inv-a5', name: 'وصل A5 الافتراضي', builtin: true,
      info: { columns: 2, fields: [f('MonthlyNumber'), f('PID'), f('DT', true, 'التاريخ'), f('Time'), f('PName'), f('PAGE'), f('Dname', true, 'اسم الطبيب'), f('PHONE'), f('TestType'), f('Contrast'), f('PRICE'), f('NUSER'), f('Notess')] } }),
    base('invoice', { id: 'inv-thermal', name: 'وصل طابعة حرارية 80mm', builtin: true,
      page: { size: '80mm', margin: { top: 3, right: 3, bottom: 3, left: 3 } },
      theme: { size: 11, labelBg: '#ffffff', border: '#ffffff' },
      header: { mode: 'text', logo: true, line1: '{hospital}', line2: '{unit}', align: 'center' }, footer: { mode: 'text', text: '07716000115 · 07722280215' },
      title: { text: 'وصل تسجيل', size: 14 },
      info: { columns: 1, style: 'lines', fields: [f('MonthlyNumber'), f('DT', true, 'التاريخ'), f('Time'), f('PName'), f('Exam'), f('Dname'), f('PRICE')] } }),
    base('invoice', { id: 'inv-a4', name: 'فاتورة A4 مفصلة', builtin: true,
      page: { size: 'A4' }, title: { text: 'فاتورة فحص', size: 20 },
      info: { columns: 2, fields: [f('MonthlyNumber', true, 'رقم الفاتورة الشهري'), f('PID'), f('DT', true, 'التاريخ'), f('Time'), f('PName'), f('PAGE'), f('PHONE'), f('Dname'), f('TestType'), f('Contrast'), f('PRICE', true, 'المبلغ المطلوب'), f('PAID'), f('Remaining'), f('NUSER', true, 'امين الصندوق')] },
      signature: { show: true, mode: 'text', name: 'توقيع امين الصندوق ................', title: 'توقيع المريض ................', showDate: false, align: 'center' } }),
  ];

  function deepMerge(a, b) {
    if (Array.isArray(b)) return b.map(x => (x && typeof x === 'object' ? deepMerge(Array.isArray(x) ? [] : {}, x) : x));
    if (!b || typeof b !== 'object') return b === undefined ? a : b;
    const out = Array.isArray(a) ? [] : { ...(a || {}) };
    for (const k of Object.keys(b)) out[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a && typeof a[k] === 'object' && !Array.isArray(a[k])) ? deepMerge(a[k], b[k]) : deepMerge(undefined, b[k]);
    return out;
  }
  const clone = o => JSON.parse(JSON.stringify(o));
  /* Templates can arrive from imported files and other devices: every value that ends up inside CSS or an
   * HTML attribute is coerced to its expected type (number / boolean / colour / font / alignment / image). */
  const safeImg = v => (/^data:image\/(png|jpe?g|gif|webp|bmp);base64,[a-z0-9+/=]+$/i.test(String(v || '').replace(/\s+/g, '')) || /^https:\/\/[^"'<>\s]+$/i.test(String(v || '')) ? String(v).replace(/\s+/g, '') : '');
  const COLOR = /^(#[0-9a-f]{3,8}|[a-z]{3,20}|rgba?\([\d\s.,%]+\))$/i;
  const FONT = /^[\p{L}\p{N} ._-]{1,40}$/u;
  function harden(t, def, key) {
    if (Array.isArray(def)) return Array.isArray(t) ? t.map(x => (x && typeof x === 'object' ? harden(x, {}, '') : x)) : def;
    if (def && typeof def === 'object') {
      const out = {}; const src = t && typeof t === 'object' ? t : {};
      for (const k of new Set([...Object.keys(def), ...Object.keys(src)])) { const pk = key ? key + '.' + k : k; out[k] = k in def ? harden(src[k], def[k], pk) : (src[k] && typeof src[k] === 'object' ? harden(src[k], {}, pk) : clean(pk, src[k])); }
      return out;
    }
    if (typeof def === 'number') { const n = +t; return Number.isFinite(n) ? n : def; }
    if (typeof def === 'boolean') return t == null ? def : !!t;
    return clean(key, t == null ? def : t, def);
  }
  function clean(path, v, def = '') {
    if (v == null) return v;
    const k = String(path).split('.').pop();
    if (typeof v !== 'string') return typeof v === 'number' || typeof v === 'boolean' ? v : def;
    if (k === 'customCss') return v.replace(/</g, '');                                   // no way out of <style>
    if (k === 'image') return safeImg(v);
    if (k === 'align') return ['left', 'right', 'center', 'justify'].includes(v) ? v : (def || 'right');
    if (/^theme\./.test(path) && ['accent', 'labelBg', 'border', 'text'].includes(k)) return COLOR.test(v.trim()) ? v.trim() : def;
    if (k === 'font') return FONT.test(v) ? v : (def || 'Tahoma');
    if (['mode', 'style', 'size', 'orientation', 'type', 'key', 'id'].includes(k)) return /^[\w-]{0,40}$/.test(v) ? v : def;
    return v;  // free text: always passed through esc() when rendered
  }
  const normalize = t => { const b = base((t && t.type) === 'invoice' ? 'invoice' : 'report'); return harden(deepMerge(b, t || {}), b, ''); };

  /** built-ins (with stored overrides applied) + user templates */
  function list(stored) {
    const byId = new Map((stored || []).map(t => [t.id, t]));
    const out = BUILTIN.map(b => (byId.has(b.id) ? normalize({ ...byId.get(b.id), builtin: true, modified: true }) : clone(b)));
    (stored || []).filter(t => !BUILTIN.some(b => b.id === t.id)).forEach(t => out.push(normalize(t)));
    return out;
  }
  const original = id => { const b = BUILTIN.find(x => x.id === id); return b ? clone(b) : null; };

  function paperMm(tpl) {
    let [w, h] = PAPER[tpl.page.size] || PAPER.A4;
    if (tpl.page.orientation === 'landscape') [w, h] = [h, w];
    return { w, h };
  }
  function pageCss(tpl, { pageNumbers } = {}) {
    const { w, h } = paperMm(tpl); const m = tpl.page.margin;
    const num = (pageNumbers !== false && tpl.pageNumbers) ? '@bottom-center { content: counter(page) " / " counter(pages); font: 9pt Tahoma, Arial, sans-serif; color: #555; }' : '';
    return `@page { size: ${w}mm ${tpl.page.size === '80mm' ? 'auto' : h + 'mm'}; margin: ${m.top}mm ${m.right}mm ${m.bottom}mm ${m.left}mm; ${num} }`;
  }

  /* fill {placeholders} in template texts */
  const fill = (s, vars) => String(s || '').replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));

  /**
   * ctx: { esc, sanitize, fmtDate, money, currency, periodName, contrastLabel, images: {header, footer, logo},
   *        vars: {hospital, unit, thanks, ...}, sign: {name, title, image, at}, attachments: [{dataUrl, caption}],
   *        forPdf, preview, now }
   */
  function render(tpl, p, ctx) {
    tpl = normalize(tpl);
    const { esc } = ctx;
    const th = tpl.theme;
    const id = 'rwt' + Math.random().toString(36).slice(2, 8);
    const vars = { ...(ctx.vars || {}), name: p.PName || '', doctor: p.Dname || '' };
    const value = key => {
      switch (key) {
        case 'DT': return ctx.fmtDate(p.DT);
        case 'Exam': return `${p.TestType || ''} - ${ctx.contrastLabel ? ctx.contrastLabel(p.Contrast) : (p.Contrast || '')}`;
        case 'Contrast': return ctx.contrastLabel ? ctx.contrastLabel(p.Contrast) : p.Contrast;
        case 'Period': return p.PeriodKey && ctx.periodName ? ctx.periodName(p.PeriodKey) : '';
        case 'PRICE': return `${ctx.money(p.PRICE)} ${ctx.currency || ''}`;
        case 'PAID': return p.PAID === '' || p.PAID == null ? '—' : `${ctx.money(p.PAID)} ${ctx.currency || ''}`;
        case 'Remaining': return p.PAID === '' || p.PAID == null ? '—' : `${ctx.money(Math.max(0, (+p.PRICE || 0) - (+p.PAID || 0)))} ${ctx.currency || ''}`;
        case 'Time': return p.CreatedAt ? new Date(p.CreatedAt).toTimeString().slice(0, 5) : '';
        case 'PrintDate': return ctx.now || '';
        default: return p[key] == null ? '' : String(p[key]);
      }
    };
    const fields = (tpl.info.fields || []).filter(x => x.show && (x.key !== 'Notess' || p.Notess) && (x.key !== 'PSEX' || p.PSEX));
    const big = k => (k === 'MonthlyNumber' && tpl.type === 'invoice' ? ' class="big"' : '');
    let info = '';
    if (tpl.info.show && fields.length) {
      if (tpl.info.style === 'lines') {
        info = `<div class="info-lines" style="grid-template-columns:repeat(${tpl.info.columns},1fr)">${fields.map(x => `<div><span>${esc(x.label)}:</span> <b${big(x.key)} dir="auto">${esc(value(x.key))}</b></div>`).join('')}</div>`;
      } else {
        const cols = Math.max(1, +tpl.info.columns || 2); const rows = [];
        for (let i = 0; i < fields.length; i += cols) rows.push(fields.slice(i, i + cols));
        info = `<table class="info"><tbody>${rows.map(r => `<tr>${r.map(x => `<td class="k">${esc(x.label)}</td><td${big(x.key)} dir="auto">${esc(value(x.key))}</td>`).join('')}${'<td class="k"></td><td></td>'.repeat(cols - r.length)}</tr>`).join('')}</tbody></table>`;
      }
    }
    const img = (src, fallback) => safeImg(src) || safeImg(fallback) || '';
    let header = '';
    if (tpl.header.mode === 'image') header = `<img class="hdr" src="${img(tpl.header.image, ctx.images.header)}" alt=""${tpl.header.heightMm ? ` style="height:${tpl.header.heightMm}mm;object-fit:contain"` : ''}>`;
    else if (tpl.header.mode === 'text') header = `<div class="hdr-text" style="text-align:${tpl.header.align}">${tpl.header.logo ? `<img class="logo" src="${img('', ctx.images.logo)}" alt="">` : ''}
      <div class="hdr-lines">${[tpl.header.line1, tpl.header.line2, tpl.header.line3].filter(Boolean).map((l, i) => `<div class="l${i + 1}">${esc(fill(l, vars))}</div>`).join('')}</div></div>`;
    let footer = '';
    if (tpl.footer.mode === 'image') footer = `<img class="ftr-img" src="${img(tpl.footer.image, ctx.images.footer)}" alt="">`;
    else if (tpl.footer.mode === 'text' && tpl.footer.text) footer = `<div class="ftr-text">${esc(fill(tpl.footer.text, vars))}</div>`;

    const sg = tpl.signature, s = ctx.sign || {};
    const signName = sg.mode === 'text' || sg.mode === 'template' ? (sg.name || s.name) : (s.name || sg.name);
    const signTitle = sg.mode === 'text' || sg.mode === 'template' ? (sg.title || s.title) : (s.title || sg.title);
    const signImg = safeImg(sg.mode === 'template' ? sg.image : sg.mode === 'text' ? '' : (s.image || ''));
    const isRep = tpl.type === 'report';
    const signature = sg.show ? `<div class="sign" style="text-align:${isRep ? 'right' : sg.align}">
        ${sg.label ? `<div class="sl">${esc(sg.label)}</div>` : ''}
        ${signImg ? `<img class="sig-img" src="${signImg}" alt="">` : ''}
        ${(signName || '').split('\n').map(x => `<div class="sn">${esc(x)}</div>`).join('')}
        ${(signTitle || '').split('\n').map(x => `<div class="st">${esc(x)}</div>`).join('')}
        ${sg.showDate && s.at ? `<div class="sd">${esc(s.at)}</div>` : ''}
      </div>` : '';
    const atts = (ctx.attachments || []).filter(a => a.dataUrl);
    const photos = tpl.type === 'report' && tpl.images.show && atts.length ? `<div class="photos">
        ${tpl.images.title ? `<div class="ph-title">${esc(tpl.images.title)}</div>` : ''}
        <div class="ph-grid" style="grid-template-columns:repeat(${Math.max(1, +tpl.images.perRow || 2)},1fr)">${atts.filter(a => safeImg(a.dataUrl)).map(a => `<figure><img src="${safeImg(a.dataUrl)}" alt="" style="max-height:${+tpl.images.maxHeightMm || 75}mm">${tpl.images.captions && a.caption ? `<figcaption dir="auto">${esc(a.caption)}</figcaption>` : ''}</figure>`).join('')}</div></div>` : '';
    const footH = tpl.footer.mode === 'none' ? 0 : (+tpl.footer.heightMm || 14);
    // reports: the doctor's name + signature sit at the bottom of the page (right side), after the text and photos
    const pm = tpl.page.margin, fillH = isRep && tpl.page.size !== '80mm' ? Math.max(0, paperMm(tpl).h - pm.top - pm.bottom - (footH ? footH + 2 : 0) - 5) : 0;
    const css = `
      #${id}{color:${th.text};font-family:'${th.font}',Tahoma,Arial,sans-serif;font-size:${th.size}px;direction:rtl;background:#fff;position:relative}
      #${id} .hdr{width:100%;display:block}
      #${id} .hdr-text{display:flex;align-items:center;gap:12px;border-bottom:3px solid ${th.accent};padding-bottom:6px;margin-bottom:6px;justify-content:${tpl.header.align === 'center' ? 'center' : 'flex-start'}}
      #${id} .hdr-text .logo{width:${tpl.page.size === '80mm' ? 34 : 64}px;height:auto}
      #${id} .hdr-text .l1{font-size:1.75em;font-weight:700;color:${th.accent}} #${id} .hdr-text .l2{font-size:1.1em;font-weight:600} #${id} .hdr-text .l3{font-size:.95em;color:#444}
      #${id} .doc-title{font-weight:700;font-size:${tpl.title.size}px;text-align:${tpl.title.align};margin:8px 0;color:${th.accent}}
      #${id} table.info{width:100%;border-collapse:collapse;margin:6px 0 10px;table-layout:auto;break-inside:avoid}
      #${id} table.info td{border:1px solid ${th.border};padding:4px 8px;vertical-align:top}
      #${id} table.info td.k{background:${th.labelBg};font-weight:700;white-space:nowrap;width:1%}
      #${id} .info-lines{display:grid;gap:3px 18px;margin:6px 0 10px;padding:6px 0;border-bottom:1px solid ${th.border}}
      #${id} .info-lines span{color:#555}
      #${id} .big{font-size:1.6em;color:${th.accent}}
      #${id} .rtxt{direction:ltr;text-align:left;font-family:'${tpl.body.font}',serif;font-size:${tpl.body.size}px;line-height:${tpl.body.lineHeight};padding:0 10px}
      #${id} .rtxt div,#${id} .rtxt p{margin:0} #${id} .rtxt [dir=rtl]{direction:rtl;text-align:right} #${id} .rtxt [dir=auto]{unicode-bidi:plaintext;text-align:start}
      #${id} .rtxt table{border-collapse:collapse} #${id} .rtxt hr{border:0;border-top:1px solid #888}
      #${id} .rtxt blockquote{margin:6px 0;padding:6px 12px;border-inline-start:4px solid ${th.accent};background:${th.labelBg}}
      #${id} .rtxt .pb{break-after:page;page-break-after:always;height:0}
      #${id} .sign{margin-top:22px;padding:0 24px;break-inside:avoid;direction:ltr;font-family:'${tpl.body.font}',serif}
      #${id} .sign .sl{font-weight:700;margin-bottom:2px} #${id} .sign .sn{font-weight:700} #${id} .sign .st{font-size:.95em}
      #${id} .sign .sd{font-size:.8em;color:#555;margin-top:2px} #${id} .sig-img{max-height:22mm;max-width:60mm;display:inline-block;margin-bottom:2px}
      #${id} .fill{display:flex;flex-direction:column;${fillH ? `min-height:${fillH}mm` : ''}} #${id} .fill>.main{flex:0 0 auto} #${id} .fill>.sign{margin-top:auto;padding-top:22px}
      #${id} .photos{margin-top:12px;break-inside:auto} #${id} .ph-title{font-weight:700;margin-bottom:4px;color:${th.accent}}
      #${id} .ph-grid{display:grid;gap:6px} #${id} figure{margin:0;text-align:center;break-inside:avoid;border:1px solid ${th.border};padding:3px;background:#fafafa}
      #${id} figure img{max-width:100%;object-fit:contain;display:block;margin:0 auto} #${id} figcaption{font-size:.85em;color:#333;margin-top:2px}
      #${id} .thanks{text-align:center;font-weight:600;margin:12px 0}
      #${id} .ftr-img{width:100%;display:block} #${id} .ftr-text{text-align:center;font-size:.9em;border-top:2px solid ${th.accent};padding-top:4px;color:#333}
      #${id} .ftr{${ctx.preview ? 'margin-top:14px' : `position:fixed;bottom:0;left:0;right:0`}}
      #${id} .content{${!ctx.preview && !ctx.forPdf && footH ? `padding-bottom:${footH + 2}mm` : ''}}
      #${id} .wm{position:${ctx.preview ? 'absolute' : 'fixed'};top:45%;left:0;right:0;text-align:center;font-size:64px;font-weight:700;color:${th.accent};opacity:${tpl.watermark.opacity};transform:rotate(-25deg);pointer-events:none}
      ${tpl.page.size === '80mm' ? `#${id}{font-size:${th.size}px} #${id} table.info td{padding:2px 3px}` : ''}
      ${String(tpl.customCss || '').replace(/<\/?(style|script)/gi, '').replace(/\.doc\b/g, `#${id}`)}`;
    const html = `<div class="rwt rwt-${tpl.type}" id="${id}"><style>${css}</style>
      ${tpl.watermark.text ? `<div class="wm">${esc(tpl.watermark.text)}</div>` : ''}
      <div class="content">
        ${isRep ? `<div class="fill"><div class="main">` : ''}
        ${header}
        ${tpl.title.show && tpl.title.text ? `<div class="doc-title">${esc(fill(tpl.title.text, vars))}</div>` : ''}
        ${info}
        ${isRep ? `<div class="rtxt">${ctx.sanitize(p.RTXT || '')}</div>${photos}</div>${signature}</div>` : `${tpl.thanks.show ? `<div class="thanks">${esc(fill(tpl.thanks.text, vars))}</div>` : ''}${signature}`}
      </div>
      ${ctx.forPdf ? '' : footer ? `<div class="ftr">${footer}</div>` : ''}
    </div>`;
    return { html, footerHtml: footer ? `<div class="rwt" id="${id}f"><style>${css.replace(new RegExp('#' + id, 'g'), '#' + id + 'f')}</style>${footer}</div>` : '', paper: paperMm(tpl), tpl };
  }

  window.RW_Templates = { BUILTIN, FIELDS, FONTS, PAPER, list, original, normalize, render, pageCss, paperMm, deepMerge, base };
})();
