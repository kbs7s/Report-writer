const { load, check, summary } = require('./helpers');
const w = load(['templates.js']);
const T = w.RW_Templates;
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ctx = { esc, sanitize: h => h, fmtDate: d => d.split('-').reverse().join('/'), money: n => String(n), currency: 'الف دينار', periodName: k => k, contrastLabel: c => c,
  images: { header: 'data:image/png;base64,SEVBRA==', footer: 'data:image/png;base64,Rk9PVA==', logo: 'data:image/png;base64,TE9HTw==' }, vars: { hospital: 'مستشفى الشفاء', unit: 'قسم الاشعة', thanks: 'شكرا' }, sign: { name: 'Dr. N', title: 'Radiologist', image: 'data:image/png;base64,U0lHTg==', at: '02/12/2026 10:00' },
  attachments: [{ dataUrl: 'data:image/jpeg;base64,SU1HMQ==', caption: 'Axial T2' }, { dataUrl: 'data:image/jpeg;base64,SU1HMg==', caption: '' }] };
const p = { PID: 2612001, MonthlyNumber: 1, PeriodKey: '2026-12', PName: 'علي <b>', PAGE: '40', DT: '2026-12-02', Dname: 'د. س', TestType: 'MRI', Contrast: 'Native', PRICE: 75, PAID: 50, RTXT: '<div>Normal</div>', NUSER: 'u', PHONE: '0770' };

const all = T.list([]);
check('7 built-in templates (4 report, 3 invoice)', all.filter(t => t.type === 'report').length === 4 && all.filter(t => t.type === 'invoice').length === 3);
for (const t of all) {
  const r = T.render(t, p, ctx);
  check(`${t.id}: renders patient name escaped`, r.html.includes('علي &lt;b&gt;') && !r.html.includes('علي <b>'));
  check(`${t.id}: valid @page css`, /@page \{ size: \d+mm (\d+mm|auto); margin:/.test(T.pageCss(t)));
}
const rep = T.render(all.find(t => t.id === 'rpt-shifa'), p, ctx);
check('report: body, signature image + name + date, photos with caption', rep.html.includes('<div class="rtxt"><div>Normal</div></div>') && rep.html.includes('data:image/png;base64,U0lHTg==') && rep.html.includes('Dr. N') && rep.html.includes('02/12/2026 10:00') && rep.html.includes('data:image/jpeg;base64,SU1HMQ==') && rep.html.includes('Axial T2'));
check('report: default header + footer images', rep.html.includes('src="data:image/png;base64,SEVBRA=="') && rep.html.includes('src="data:image/png;base64,Rk9PVA=="'));
const inv = T.render(all.find(t => t.id === 'inv-a4'), p, ctx);
check('invoice A4: price, paid and remaining', inv.html.includes('75 الف دينار') && inv.html.includes('50 الف دينار') && inv.html.includes('25 الف دينار'));
check('invoice: no report photos', !inv.html.includes('data:image/jpeg;base64,SU1HMQ=='));
const th = T.render(all.find(t => t.id === 'inv-thermal'), p, ctx);
check('thermal: text header with placeholders filled + logo', th.html.includes('مستشفى الشفاء') && th.html.includes('data:image/png;base64,TE9HTw=='));
// editing: override builtin + new template + hidden field + custom label + order
const edited = { ...all.find(t => t.id === 'rpt-shifa'), header: { mode: 'none' } };
edited.info.fields = [{ key: 'PHONE', label: 'الموبايل', show: true }, { key: 'PName', label: 'Patient', show: true }, { key: 'PAGE', label: 'Age', show: false }];
const custom = { ...JSON.parse(JSON.stringify(all.find(t => t.id === 'inv-a5'))), id: 'u1', name: 'وصلي', builtin: false };
const l2 = T.list([edited, custom]);
const e2 = l2.find(t => t.id === 'rpt-shifa');
check('edited built-in is used and marked modified', e2.modified && e2.header.mode === 'none');
const h2 = T.render(e2, p, ctx).html;
check('field order, custom labels and hidden fields respected', h2.indexOf('الموبايل') < h2.indexOf('Patient') && !h2.includes('>Age<'));
check('user template listed', l2.some(t => t.id === 'u1' && t.name === 'وصلي'));
check('restore original available', T.original('rpt-shifa').header.mode === 'image');
const bad = T.render({ ...all[0], customCss: '.doc .rtxt{color:red}</style><script>alert(1)</script>' }, p, ctx).html;
check('custom CSS cannot break out of <style>', !/<script>alert/.test(bad) && bad.includes('color:red'));
const land = { ...all[0], page: { ...all[0].page, orientation: 'landscape' } };
check('landscape swaps paper size', T.paperMm(land).w === 297);
// hostile template (imported file / other device)
const evil = T.normalize({ type: 'report', customCss: '</sty</stylele><img src=x onerror=alert(1)>', theme: { accent: 'red;}</style><script>alert(1)</script>', font: "x'}</style>" },
  header: { mode: 'image', image: 'javascript:alert(1)', align: 'center" onmouseover="alert(1)' }, title: { size: '18px;}</style><b>' } });
const er = T.render(evil, p, ctx).html;
check('hostile template: no way out of <style>, no script, no js image, no attribute break-out',
  !/<script|<img src=x|onmouseover|javascript:/i.test(er) && (er.match(/<\/style>/g) || []).length === 1 && evil.title.size === 18 && evil.theme.accent === '#0072bc', er.slice(0, 300));
check('hostile photo / signature sources dropped', !T.render(T.normalize({ type: 'report', signature: { show: true, mode: 'template', image: '" onerror="alert(1)' } }), p, { ...ctx, attachments: [{ dataUrl: 'x" onerror="alert(2)', caption: '' }] }).html.includes('onerror'));
check('hardening keeps normal text (title/footer) and valid colours', (t => t.title.text === 'X' && t.footer.text === 'F' && t.theme.accent === '#aa0055')(T.normalize({ type: 'report', title: { text: 'X' }, footer: { text: 'F' }, theme: { accent: '#aa0055' } })));
summary();
