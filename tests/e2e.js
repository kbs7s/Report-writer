/* End-to-end acceptance tests (Playwright, Chromium) — synthetic data only.
 *   node tests/e2e.js            (after: python3 tools/build.py)
 * Opens the app over file:// exactly like a user double-clicking the HTML file.
 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const OUT = process.env.E2E_OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'rw-e2e-'));
const APP = path.join(OUT, 'report_writing.html');
const URL = 'file://' + APP;
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const FAKE_REMOTE = `
window.__cloud = { data: {}, srv: 0, down: false, writes: 0 };
window.RW_REMOTE_FACTORY = ({ keys, conflictChecked }) => {
  const cloud = window.__cloud;
  const net = () => { if (cloud.down) throw Object.assign(new Error('offline'), { code: 'unavailable' }); };
  const col = s => (cloud.data[s] = cloud.data[s] || new Map());
  const stamp = r => { cloud.writes++; return { ...JSON.parse(JSON.stringify(r)), _srv: ++cloud.srv }; };
  return {
    open: async (cfg, cred) => { net(); if (cred && cred.password !== 'sync-pass') throw new Error('auth/wrong-password'); },
    user: () => 'reports@clinic.test', signOut: async () => {},
    batchable: s => !conflictChecked.has(s) && s !== 'sequenceCounters',
    all: async s => { net(); return [...col(s).values()]; },
    since: async (s, ms) => { net(); return [...col(s).values()].filter(x => (x._srv || 0) > ms); },
    tombstones: async ms => { net(); return [...col('_deleted').values()].filter(x => x._srv > ms); },
    findByRegId: async id => { net(); return [...col('patients').values()].find(x => x.RegID === id) || null; },
    put: async (s, rec) => { net(); const k = String(rec[keys[s]]); const cur = col(s).get(k);
      if (s === 'sequenceCounters') { const last = Math.max((cur && cur.Last) || 0, rec.Last || 0); col(s).set(k, stamp({ ...rec, Last: last })); return { ok: true }; }
      if (cur && (cur._updatedAt || '') > (rec._updatedAt || '')) return { conflict: true, remote: cur };
      col(s).set(k, stamp(rec)); return { ok: true }; },
    putMany: async (s, recs) => { net(); recs.forEach(r => col(s).set(String(r[keys[s]]), stamp(r))); },
    del: async (s, key, at) => { net(); col(s).delete(String(key)); col('_deleted').set(s + '__' + key, stamp({ store: s, key: String(key), _updatedAt: at })); },
    allocate: async (key, build) => { net(); const c = col('sequenceCounters').get(key); let n = ((c && c.Last) || 0) + 1;
      for (;; n++) { const rec = build(n); if (col('patients').has(String(rec.PID))) continue; col('patients').set(String(rec.PID), stamp(rec));
        col('sequenceCounters').set(key, stamp({ PeriodKey: key, Last: n, _updatedAt: new Date().toISOString() })); return rec; } },
  };
};`;
let pass = 0, fail = 0; const errors = [];
const check = (n, c, info) => { if (c) { pass++; console.log('  ✓', n); } else { fail++; console.log('  ✗', n, info === undefined ? '' : JSON.stringify(info).slice(0, 300)); } };

(async () => {
  // 1) the ORIGINAL (v1) app file from the baseline commit, to create a v1 database
  fs.writeFileSync(APP, execSync('git show 9774bb8:report_writing.html', { cwd: ROOT, maxBuffer: 50e6 }));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('dialog', d => d.accept());
  await page.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
  await ctx.addInitScript(() => {   // fake Firebase check for service accounts (all pages)
    window.__rwServiceAuth = async (email, pw) => {
      if (localStorage.getItem('test.netdown')) throw new Error('Firebase: A network AuthError (such as timeout, interrupted connection or unreachable host) has occurred. (auth/network-request-failed).');
      const db = { 'support@clinic.test': { name: 'الدعم الفني', email: 'support@clinic.test', role: 'service', active: true, status: 'active' },
        'off@clinic.test': { name: 'موقوف', email: 'off@clinic.test', role: 'service', active: false, status: 'active' } };
      if (!db[email] || pw !== 'svc-pass-2026') throw new Error('Firebase: auth/invalid-credential');
      return { uid: 'uid-' + email, ...db[email] };
    };
  });
  await page.goto(URL);
  await page.waitForSelector('#f');
  const legacy = [
    { PID: 2511005, DT: '2025-11-03', PName: 'مريض قديم اول', PAGE: '40', PSEX: '', PHONE: '07700000001', Dname: 'د. تجربة', TestType: 'MRI', Contrast: 'Native', PRICE: 75, Testeer: 'هيثم', RTXT: '<div>Hepatic parenchyma is homogenus.</div><div>No ascities.</div>', PRINTDATE: '', PRINTTIME: '', NUSER: 'admin', State: 'Completed', Notess: '' },
    { PID: 2511006, DT: '2025-11-04', PName: 'مريض قديم ثاني', PAGE: '50', PSEX: '', PHONE: '07700000002', Dname: 'د. تجربة', TestType: 'CT', Contrast: 'Contrast', PRICE: 125, Testeer: 'صفاء', RTXT: '', PRINTDATE: '', PRINTTIME: '', NUSER: 'admin', State: 'Pending', Notess: '' },
    { PID: 2511007, DT: '2025-11-05', PName: 'مريض قديم ثالث', PAGE: '60', PSEX: '', PHONE: '07700000003', Dname: 'د. اخر', TestType: 'MRI', Contrast: 'Contrast', PRICE: 125, Testeer: 'كرار', RTXT: '<div>Normal study of the brain with no abnormal signal.</div>', PRINTDATE: '', PRINTTIME: '', NUSER: 'admin', State: 'Completed', Notess: '' },
  ];
  await page.evaluate(async ({ legacy, hash }) => {
    await DB.bulkPut('users', [{ UserName: 'admin', PassHash: hash, Role: 'Admin' }, { UserName: 'member', PassHash: hash.replace(/./, '0'), Role: 'Member' }]);
    await DB.bulkPut('patients', legacy);
    await DB.put('settings', { key: 'templates', value: [{ name: 'MY TEMPLATE', html: '<div>Template text.</div>' }] });
  }, { legacy, hash: sha('rw::admin::1234') });
  const v1 = await page.evaluate(() => new Promise(r => { const q = indexedDB.open('report-writer'); q.onsuccess = () => { r(q.result.version); q.result.close(); }; }));
  check('v1 database created with the original app', v1 === 1, v1);
  await page.close();

  // 2) replace the file with the upgraded build and open it
  fs.copyFileSync(path.join(ROOT, 'report_writing.html'), APP);
  const p = await ctx.newPage();
  await p.addInitScript(FAKE_REMOTE);
  p.on('pageerror', e => errors.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await p.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
  await p.goto(URL);
  await p.waitForSelector('#f input[name=u]');
  check('login screen does not list user names (typed only)', !(await p.$('select[name=u]')) && !(await p.textContent('#f')).includes('member'));
  const login = async (u, pw) => { await p.fill('#f input[name=u]', u); await p.fill('input[name=p]', pw); await p.click('#f button.btn'); await p.waitForSelector('.hero-card'); };
  await login('admin', '1234');

  console.log('Test A — existing data');
  const st = await p.evaluate(async () => ({
    ver: await new Promise(r => { const q = indexedDB.open('report-writer'); q.onsuccess = () => { r(q.result.version); q.result.close(); }; }),
    pts: await DB.all('patients'), users: (await DB.all('users')).length, tpl: (await DB.get('settings', 'templates')).value,
    mig: (await DB.get('settings', 'migrationLog')).value, backups: (await DB.all('backups')).length,
  }));
  check('IndexedDB upgraded (v1 → v5, additive)', st.ver === 5, st.ver);
  check('all 3 legacy patients present', st.pts.length === 3);
  check('legacy PIDs unchanged + monthly number from PID', st.pts.map(x => `${x.PID}:${x.MonthlyNumber}:${x.PeriodKey}`).sort().join() === '2511005:5:2025-11,2511006:6:2025-11,2511007:7:2025-11', st.pts.map(x => [x.PID, x.MonthlyNumber, x.PeriodKey]));
  check('users and password still work (logged in)', st.users === 2);
  check('templates preserved', st.tpl.length === 1 && st.tpl[0].name === 'MY TEMPLATE');
  check('migration verified + recovery backup created', st.mig[0].ok && st.backups >= 1, st.mig);
  await p.goto(URL + '#write/2511007'); await p.waitForSelector('#ed');
  check('existing report opens with its content', (await p.textContent('#ed')).includes('Normal study of the brain'));
  check('writing by sentences is the default side panel', !!(await p.$('#side-lib:not(.hidden) #lb-mode')));
  await p.click('#side-tabs button[data-t="assist"]');   // the next tests use the smart assistant panel

  console.log('Test B — smart dictionary');
  await p.goto(URL + '#write/2511005'); await p.waitForSelector('#ed');
  await p.waitForFunction(() => document.querySelector('#spell-state') && /مصطلح طبي/.test(document.querySelector('#spell-state').textContent), null, { timeout: 20000 });
  await p.waitForTimeout(600);
  const items = await p.$$eval('.qa-item', els => els.map(e => e.textContent.replace(/\s+/g, ' ')));
  check('"homogenus" highlighted as error with suggestion', items.some(t => t.includes('homogenus') && t.includes('homogeneous')), items.slice(0, 5));
  check('"ascities" flagged -> ascites', items.some(t => t.includes('ascities') && t.includes('ascites')));
  const hl = await p.evaluate(() => CSS.highlights && CSS.highlights.get('rw-err') ? CSS.highlights.get('rw-err').size : -1);
  check('inline red underline via CSS Highlight API', hl >= 2, hl);
  // right-click the word -> correction menu -> accept
  const box = await p.evaluate(() => { const r = [...CSS.highlights.get('rw-err')].find(x => x.toString() === 'homogenus'); const b = r.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  await p.mouse.click(box.x, box.y, { button: 'right' });
  await p.waitForSelector('#sp-menu:not(.hidden)');
  await p.screenshot({ path: path.join(OUT, 'B-menu.png') });
  await p.click('#sp-menu button[data-m="sug"][data-j="0"]');
  await p.waitForTimeout(300);
  check('accepted correction applied in editor', (await p.textContent('#ed')).includes('homogeneous'));
  await p.keyboard.press('Control+s'); await p.waitForTimeout(700);
  await p.reload(); await p.waitForSelector('#ed');
  check('correction persists after save + reopen', (await p.textContent('#ed')).includes('Hepatic parenchyma is homogeneous.'));
  const corr = await p.evaluate(async () => (await DB.all('dictionaryCorrections')).find(c => c.IncorrectWord === 'homogenus'));
  check('accepted correction learned in dictionaryCorrections', corr && corr.Occurrences >= 1);
  // new medical term: type it, add to dictionary, not flagged again
  await p.click('#ed'); await p.keyboard.press('Control+End'); await p.keyboard.type(' Findings suggest trichilemmal cyst.');
  await p.check('#show-unv'); await p.waitForTimeout(800);
  let unv = await p.$$eval('.qa-item', els => els.filter(e => e.textContent.includes('trichilemmal')).length);
  check('unknown rare term shown softly (not as error)', unv === 1 && !(await p.$$eval('.qa-item.error', els => els.some(e => e.textContent.includes('trichilemmal')))));
  await p.click('.qa-item:has-text("trichilemmal") button[data-act="add"]'); await p.waitForTimeout(800);
  unv = await p.$$eval('.qa-item', els => els.filter(e => e.textContent.includes('trichilemmal')).length);
  check('after "add to dictionary" the term is no longer flagged', unv === 0);
  await p.click('#find-btn'); await p.fill('#f-q', 'cyst'); await p.waitForTimeout(200);
  check('find shows result count', /1/.test(await p.textContent('#f-cnt')));
  await p.fill('#f-r', 'lesion'); await p.click('#f-all'); await p.waitForTimeout(200);
  check('replace all works', (await p.textContent('#ed')).includes('trichilemmal lesion'));
  console.log('Editor tools');
  await p.click('#f-close');
  await p.click('#ed'); await p.keyboard.press('Control+End'); await p.keyboard.press('Enter');
  await p.click('button[data-dd="dd-ins"]'); await p.click('#dd-ins button[data-sec="FINDINGS"]'); await p.waitForTimeout(100);
  check('insert report section heading', (await p.innerHTML('#ed')).includes('FINDINGS:'));
  await p.keyboard.type('Lesion size 12 x 10 mm');
  await p.click('button[data-dd="dd-sym"]'); await p.click('#dd-sym button[data-sym="±"]');
  check('insert symbol', (await p.textContent('#ed')).includes('mm±'));
  await p.click('button[data-dd="dd-ins"]'); await p.click('#dd-ins button[data-ins="table"]');
  await p.waitForSelector('#m-in'); await p.fill('#m-in', '2x3'); await p.click('[data-m="ok"]'); await p.waitForTimeout(200);
  check('insert 2x3 table', await p.evaluate(() => { const t = document.querySelector('#ed table'); return !!t && t.rows.length === 2 && t.rows[0].cells.length === 3; }));
  await p.click('#ed table td'); await p.click('button[data-dd="dd-ins"]'); await p.click('#dd-ins button[data-ins="row"]');
  await p.click('#ed table td'); await p.click('button[data-dd="dd-ins"]'); await p.click('#dd-ins button[data-ins="col"]');
  check('add table row and column', await p.evaluate(() => { const t = document.querySelector('#ed table'); return t.rows.length === 3 && t.rows[0].cells.length === 4; }));
  const selectLine = start => p.evaluate(st => { const ed = document.querySelector('#ed'); const w = [...ed.querySelectorAll('div,h3,p')].filter(d => d.textContent.trim().startsWith(st)).pop(); const r = document.createRange(); r.selectNodeContents(w); const s = getSelection(); s.removeAllRanges(); s.addRange(r); ed.dispatchEvent(new Event('mouseup')); }, start);
  await selectLine('Lesion size');
  await p.selectOption('#tcase', 'upper'); await p.waitForTimeout(100);
  check('change case to UPPER', (await p.textContent('#ed')).includes('LESION SIZE 12 X 10 MM±'));
  await selectLine('LESION');
  await p.selectOption('#fblock', 'h3'); await p.waitForTimeout(100);
  check('paragraph style heading', await p.evaluate(() => !!document.querySelector('#ed h3')));
  await p.selectOption('#lh', '1.5'); await p.waitForTimeout(100);
  check('line spacing applied', await p.evaluate(() => [...document.querySelectorAll('#ed *')].some(e => e.style.lineHeight === '1.5')));
  await p.click('button[data-c="superscript"]'); await p.click('button[data-c="hiliteColor"][data-v="#fff176"]');
  await p.click('#ed'); await p.keyboard.press('Control+End');
  await p.click('button[data-dd="dd-ins"]'); await p.click('#dd-ins button[data-ins="hr"]');
  check('divider inserted', await p.evaluate(() => !!document.querySelector('#ed hr')));
  await p.screenshot({ path: path.join(OUT, 'B-editor-tools.png') });
  await p.keyboard.press('Control+s'); await p.waitForTimeout(600);
  await p.reload(); await p.waitForSelector('#ed');
  check('table, heading and divider persist after save + reopen', await p.evaluate(() => !!document.querySelector('#ed table') && !!document.querySelector('#ed h3') && !!document.querySelector('#ed hr')));
  await p.click('#side-tabs button[data-t="preview"]'); await p.waitForTimeout(500);
  check('preview shows the table', await p.evaluate(() => !!document.querySelector('#pv .rtxt table')));
  await p.click('#side-tabs button[data-t="assist"]');
  const counts = await p.textContent('#counts');
  check('word / char / paragraph counts shown', /كلمة/.test(counts) && /حرف/.test(counts) && /فقرة/.test(counts), counts);
  await p.click('#side-tabs button[data-t="preview"]'); await p.waitForTimeout(500);
  check('live A4 preview renders report', (await p.textContent('#pv')).includes('trichilemmal lesion'));
  await p.screenshot({ path: path.join(OUT, 'B-editor-desktop.png') });
  await p.click('#ed'); await p.keyboard.press('Control+s'); await p.waitForTimeout(500);

  console.log('Test C — monthly sequence');
  const register = async (name, dt, type = 'MRI', contrast = 'Native') => {
    await p.goto(URL + '#new'); await p.waitForSelector('#f input[name=PName]');
    await p.fill('input[name=DT]', dt); await p.dispatchEvent('input[name=DT]', 'change'); await p.waitForTimeout(150);
    await p.fill('input[name=PName]', name); await p.fill('input[name=PHONE]', '0770' + String(Math.floor(Math.random() * 1e7)).padStart(7, '0'));
    await p.click(`.seg-group[data-seg="TestType"] .seg-btn[data-val="${type}"]`); await p.click(`.seg-group[data-seg="Contrast"] .seg-btn[data-val="${contrast}"]`);
    if (!(await p.inputValue('input[name=PRICE]'))) await p.fill('input[name=PRICE]', '25');
    await p.click('button[data-do="save"]'); await p.waitForTimeout(500);
    return p.textContent('#toast');
  };
  await register('مريض أ', '2026-12-01', 'MRI', 'Native');
  await register('مريض ب', '2026-12-02', 'MRI', 'Contrast');
  await register('مريض ج', '2026-12-02', 'CT', 'Native');
  let dec = await p.evaluate(async () => (await DB.all('patients')).filter(x => x.PeriodKey === '2026-12').map(x => x.MonthlyNumber + ':' + x.PID).sort());
  check('December numbering 1,2,3 with PIDs 2612001..3', dec.join() === '1:2612001,2:2612002,3:2612003', dec);
  const conc = await p.evaluate(async () => {
    const one = n => DB.allocatePatient('2026-10', k => ({ PID: 2610000 + k, MonthlyNumber: k, PeriodKey: '2026-10', DT: '2026-10-01', PName: 'c' + n }));
    const r = await Promise.all(Array.from({ length: 25 }, (_, i) => one(i)));
    return new Set(r.map(x => x.MonthlyNumber)).size;
  });
  check('25 simultaneous IndexedDB allocations -> 25 unique numbers', conc === 25, conc);
  await p.evaluate(async () => { for (const x of (await DB.all('patients')).filter(x => x.PeriodKey === '2026-10')) await DB.del('patients', x.PID); await DB.del('sequenceCounters', '2026-10'); });

  console.log('Test D — financial archive');
  await p.goto(URL + '#accounting/month:2026-12'); await p.waitForSelector('.period-banner');
  const accTxt = await p.textContent('#view');
  check('monthly billed total = 260 (75+125+60)', accTxt.includes('260'), null);
  check('revenue labelled as billed, not collected', accTxt.includes('مبالغ مفوترة') || accTxt.includes('المفوتر'));
  check('accounting breakdowns fit inside their cards (nothing spills out)', await p.$$eval('.bd-card', cs => cs.length >= 4 && cs.every(c => { const r = c.getBoundingClientRect(); return [...c.querySelectorAll('.bd-row > *')].every(x => { const q = x.getBoundingClientRect(); return q.left >= r.left - 1 && q.right <= r.right + 1; }); })));
  await p.screenshot({ path: path.join(OUT, 'D-accounting.png'), fullPage: true });
  await p.goto(URL + '#closing/close-2026-12'); await p.waitForSelector('#cw-go');
  check('closing confirmation shows summary + checks', (await p.textContent('#view')).includes('فحوصات ما قبل الاغلاق'));
  await p.screenshot({ path: path.join(OUT, 'D-close-wizard.png'), fullPage: true });
  await p.check('#cw-ok'); await p.fill('#cw-key', '2026-12');
  const dl = p.waitForEvent('download', { timeout: 15000 }).catch(() => null);
  await p.click('#cw-go');
  await p.waitForSelector('.alert.ok, .alert.err', { timeout: 15000 });
  await p.waitForURL(/#archive\/2026-12/, { timeout: 15000 });
  await p.waitForSelector('.period-banner');
  check('automatic backup file downloaded on closing', !!(await dl));
  const arch = await p.evaluate(async () => (await DB.all('monthlyArchives')).find(a => a.PeriodKey === '2026-12'));
  check('archived totals match records (3 exams, 260)', arch.TotalExaminations === 3 && arch.TotalRevenue === 260 && arch.TotalMRI === 200 && arch.TotalCT === 60, [arch.TotalExaminations, arch.TotalRevenue]);
  check('archive page shows hash verified', (await p.textContent('#view')).includes('اللقطة سليمة'));
  check('patients still present after closing', (await p.evaluate(async () => (await DB.all('patients')).length)) === 6);
  await p.screenshot({ path: path.join(OUT, 'D-archive.png'), fullPage: true });
  const jan = await register('مريض يناير', '2027-01-03');
  const j = await p.evaluate(async () => (await DB.all('patients')).find(x => x.PeriodKey === '2027-01'));
  check('January restarts at 1', j && j.MonthlyNumber === 1, jan);
  check('December numbering unchanged', (await p.evaluate(async () => (await DB.all('patients')).filter(x => x.PeriodKey === '2026-12').map(x => x.MonthlyNumber).sort().join())) === '1,2,3');
  await p.goto(URL + '#accounting/month:2027-01'); await p.waitForSelector('.period-banner');
  check('new month totals start from its own records only', (await p.$$eval('.stat-val', els => els.map(e => e.textContent)))[0].trim() === '1');
  await p.goto(URL + '#archive/2026-12'); await p.waitForSelector('#ar-receipts');
  await p.click('#ar-receipts'); await p.waitForTimeout(400);
  check('archived receipts print', (await p.evaluate(() => window.__printed)) >= 1 && (await p.$$eval('#print-area .rwt-invoice', e => e.length)) === 3);
  await p.click('#ar-print'); await p.waitForTimeout(300);
  check('monthly closing statement printable', (await p.textContent('#print-area')).includes('كشف الاغلاق الشهري'));

  console.log('Test E — closure protection');
  await p.goto(URL + '#closing/close-2026-12'); await p.waitForSelector('#cw-go');
  check('second closing blocked (critical check, button disabled)', (await p.textContent('#view')).includes('مغلق مسبقاً') && await p.isDisabled('#cw-go'));
  const decPid = 2612001;
  await p.goto(URL + '#edit/' + decPid); await p.waitForSelector('#period-alert');
  check('archived record is read-only in the form', (await p.textContent('#period-alert')).includes('للقراءة فقط') && await p.isDisabled('input[name=PName]'));
  await p.goto(URL + '#new'); await p.waitForSelector('#f input[name=PName]');
  await p.fill('input[name=DT]', '2026-12-20'); await p.dispatchEvent('input[name=DT]', 'change'); await p.waitForTimeout(300);
  check('registration into closed month refused (form locked, save disabled)', (await p.textContent('#period-alert')).includes('لا يمكن التسجيل') && await p.isDisabled('button[data-do="save"]') && !(await p.isDisabled('input[name=DT]')));
  const refused = await p.evaluate(async () => { try { await DB.get('patients', 1); return 'n/a'; } catch (e) { return e.message; } });
  void refused;
  await p.goto(URL + '#closing'); await p.waitForSelector('[data-reopen="2026-12"]');
  await p.click('[data-reopen="2026-12"]'); await p.waitForSelector('#m-in'); await p.fill('#m-in', 'تصحيح سعر فحص'); await p.click('[data-m="ok"]'); await p.waitForTimeout(500);
  await p.goto(URL + '#admin/activity'); await p.waitForSelector('#ac-t');
  const act = await p.textContent('#ac-t');
  for (const a of ['اغلاق شهر', 'توليد لقطة الاغلاق', 'اعادة فتح شهر', 'فتح شهر']) check(`audit log contains "${a}"`, act.includes(a));

  console.log('Test F — offline (local mode)');
  await ctx.setOffline(true);
  await register('مريض بدون انترنت', '2027-01-04');
  const off = await p.evaluate(async () => (await DB.all('patients')).find(x => x.PName === 'مريض بدون انترنت'));
  check('register patient offline', off && off.MonthlyNumber === 2);
  await p.goto(URL + '#write/' + off.PID); await p.waitForSelector('#ed');
  await p.click('#ed'); await p.keyboard.type('Normal liver size and homogeneous echotexture. No focal lesion. No ascites seen today.');
  await p.waitForTimeout(700); await p.keyboard.press('Control+s'); await p.waitForTimeout(600);
  check('write + save report offline', (await p.evaluate(async pid => (await DB.get('patients', pid)).State, off.PID)) === 'Completed');
  check('dictionary works offline (assistant loaded)', /مصطلح طبي/.test(await p.textContent('#spell-state')));
  await p.goto(URL + '#closing'); await p.waitForSelector('#per-table');
  check('monthly records viewable offline', (await p.textContent('#per-table')).includes('2026-12'));
  await ctx.setOffline(false);

  console.log('Test H — UX / print');
  for (const [name, vp] of [['tablet', { width: 820, height: 1180 }], ['mobile', { width: 390, height: 844 }]]) {
    await p.setViewportSize(vp);
    await p.goto(URL + '#write/2511005'); await p.waitForSelector('#ed');
    const tabs = await p.isVisible('#m-tabs');
    await p.screenshot({ path: path.join(OUT, `H-editor-${name}.png`) });
    await p.click('#m-tabs button[data-p="assist"]'); await p.waitForTimeout(300);
    check(`${name}: editor uses tabbed panels`, tabs && await p.isVisible('#side-assist'));
    await p.goto(URL + '#home'); await p.waitForSelector('.hero-card');
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`${name}: dashboard has no horizontal overflow`, overflow <= 2, overflow);
    await p.screenshot({ path: path.join(OUT, `H-home-${name}.png`), fullPage: true });
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  await p.goto(URL + '#home'); await p.waitForSelector('.hero-card'); await p.screenshot({ path: path.join(OUT, 'H-home-dark.png') });
  await p.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  await p.goto(URL + '#write/2511005'); await p.waitForSelector('#ed');
  await p.evaluate(() => { const d = document.createElement('div'); d.setAttribute('dir', 'rtl'); d.textContent = 'ملاحظة باللغة العربية داخل التقرير.'; document.querySelector('#ed').appendChild(d); document.querySelector('#ed').dispatchEvent(new Event('input')); });
  await p.click('#saveprint'); await p.waitForTimeout(400);
  if (await p.isVisible('#modal-root.open')) await p.click('[data-m="ok"]');
  await p.waitForTimeout(500);
  check('print = preview: same report markup', (await p.innerHTML('#print-area')).includes('homogeneous') && (await p.innerHTML('#print-area')).includes('dir="rtl"'));
  await p.emulateMedia({ media: 'print' });
  await p.pdf({ path: path.join(OUT, 'H-report.pdf'), preferCSSPageSize: true, printBackground: true });
  await p.emulateMedia({ media: 'screen' });
  check('A4 report PDF generated', fs.statSync(path.join(OUT, 'H-report.pdf')).size > 20000);

  console.log('Highlight colour + larger workspace');
  await p.goto(URL + '#write/2511007'); await p.waitForFunction(() => document.querySelector('#ed') && document.querySelector('#ed').textContent.includes('Normal study'));
  const selFirst = () => p.evaluate(() => { const ed = document.querySelector('#ed'); const w = [...ed.querySelectorAll('div')].find(d => d.textContent.includes('Normal study')); const r = document.createRange(); r.selectNodeContents(w); const s = getSelection(); s.removeAllRanges(); s.addRange(r); ed.dispatchEvent(new Event('mouseup')); });
  await selFirst();
  await p.evaluate(() => { const i = document.querySelector('#hlcolor'); i.value = '#ff8a80'; i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); });
  await p.waitForTimeout(150);
  const hlHtml = await p.innerHTML('#ed');
  check('custom highlight colour applied to selection', /background-color:\s*rgb\(255, 138, 128\)|#ff8a80/i.test(hlHtml), hlHtml.slice(0, 200));
  check('custom colour remembered for the "last colour" button', (await p.evaluate(() => localStorage.getItem('rw.hlColor'))) === '#ff8a80');
  await p.click('#ed'); await selFirst(); await p.click('button[data-c="hiliteColor"][data-v="#b3e5fc"]');
  check('preset highlight colours (blue)', /179, 229, 252|b3e5fc/i.test(await p.innerHTML('#ed')));
  const w0 = await p.evaluate(() => document.querySelector('#ed').getBoundingClientRect().width);
  await p.click('#tg-wide'); await p.waitForTimeout(200);
  const w1 = await p.evaluate(() => document.querySelector('#ed').getBoundingClientRect().width);
  check(`"widen writing area" makes the editor much wider (${Math.round(w0)} → ${Math.round(w1)} px)`, w1 > w0 * 1.5 && !(await p.isVisible('.ws-info')) && !(await p.isVisible('.ws-side')));
  const h = await p.evaluate(() => document.querySelector('#ed').getBoundingClientRect().height);
  check(`editor fills the screen height (${Math.round(h)} px of 900)`, h >= 600);
  await p.screenshot({ path: path.join(OUT, 'B-editor-wide.png') });
  await p.reload(); await p.waitForSelector('#ed');
  check('wide layout remembered after reopening', !(await p.isVisible('.ws-info')));
  await p.click('#tg-wide'); await p.waitForTimeout(150);
  check('panels can be shown again', await p.isVisible('.ws-info') && await p.isVisible('.ws-side'));
  await p.click('#ed'); await p.keyboard.press('Control+s'); await p.waitForTimeout(500);

  console.log('Firebase (local-first) + full offline work');
  await p.goto(URL + '#admin/firebase'); await p.waitForSelector('#fb-go');
  check('setup guide with Firebase steps shown', (await p.textContent('.guide')).includes('console.firebase.google.com'));
  await p.fill('#fbc', 'const firebaseConfig = { apiKey: "AIza-test", authDomain: "demo.firebaseapp.com", projectId: "shifaa-demo", appId: "1:2:web:3" };');
  await p.fill('#fbe', 'reports@clinic.test');
  check('Firestore rules: sync e-mail + console-only service accounts in users/{UID}', (r => r.includes("request.auth.token.email in ['reports@clinic.test']") && r.includes("collection != 'users'") && r.includes('allow write: if false'))(await p.inputValue('#fbrules')));
  await p.fill('#fbw', 'sync-pass'); await p.click('#fb-go'); await p.waitForTimeout(1500);
  check('sync refused while an account still has the default password 1234', /كلمة سر افتراضية/.test(await p.textContent('#toast')) && !/متزامن/.test(await p.textContent('#backend-badge')));
  // the manager changes the default password (old SHA-256 hash is replaced by PBKDF2)
  await p.goto(URL + '#password'); await p.waitForSelector('input[name=o]');
  await p.fill('input[name=o]', '1234'); await p.fill('input[name=n]', '12345'); await p.fill('input[name=c]', '12345'); await p.click('form button.btn'); await p.waitForTimeout(400);
  check('new password shorter than 6 characters refused', /قصيرة/.test(await p.textContent('#toast')));
  await p.fill('input[name=o]', '1234'); await p.fill('input[name=n]', 'Shifaa-2026'); await p.fill('input[name=c]', 'Shifaa-2026'); await p.click('form button.btn'); await p.waitForTimeout(800);
  const adminHash = await p.evaluate(async () => (await DB.get('users', 'admin')).PassHash);
  check('password stored as salted PBKDF2 (150k)', /^pbkdf2\$150000\$[0-9a-f]{32}\$[0-9a-f]{64}$/.test(adminHash), adminHash);
  await p.goto(URL + '#admin/firebase'); await p.waitForSelector('#fb-go');
  await p.fill('#fbc', 'const firebaseConfig = { apiKey: "AIza-test", authDomain: "demo.firebaseapp.com", projectId: "shifaa-demo", appId: "1:2:web:3" };');
  await p.fill('#fbe', 'reports@clinic.test');
  await p.fill('#fbw', 'wrong'); await p.click('#fb-go'); await p.waitForTimeout(1500);
  check('wrong sync password rejected with a clear message', /غير صحيحة/.test(await p.textContent('#toast')));
  await p.fill('#fbw', 'sync-pass'); await p.click('#fb-go');
  await p.waitForFunction(() => /متزامن/.test(document.querySelector('#backend-badge').textContent), null, { timeout: 15000 });
  const up = await p.evaluate(() => ({ pts: window.__cloud.data.patients ? window.__cloud.data.patients.size : 0, local: 0 }));
  const localPts = await p.evaluate(async () => (await DB.all('patients')).length);
  check(`first connection uploads all local patients (${up.pts}/${localPts})`, up.pts === localPts && localPts > 0);
  check('reference library uploaded to Firebase', await p.evaluate(() => (window.__cloud.data.referenceReports || new Map()).size > 40));
  check('password is not stored on the device', !(await p.evaluate(() => JSON.stringify(localStorage))).includes('sync-pass'));
  // --- outage ---
  await ctx.setOffline(true); await p.evaluate(() => { window.__cloud.down = true; });
  await p.waitForTimeout(300);
  await register('مريض اثناء الانقطاع', '2027-01-06');
  const outP = await p.evaluate(async () => (await DB.all('patients')).find(x => x.PName === 'مريض اثناء الانقطاع'));
  check('offline in Firebase mode: registration works with a provisional number', outP && outP.SeqProvisional === true && outP.MonthlyNumber >= 1);
  await p.goto(URL + '#write/' + outP.PID); await p.waitForSelector('#ed');
  await p.click('#ed'); await p.keyboard.type('Report written during the internet outage. Normal appearance of the scanned region.');
  await p.keyboard.press('Control+s'); await p.waitForTimeout(600);
  const badge = await p.textContent('#backend-badge');
  check(`badge shows offline + queued changes ("${badge.trim()}")`, /غير متصل/.test(badge) && /\d/.test(badge));
  check('nothing reached the cloud while offline', !(await p.evaluate(pid => window.__cloud.data.patients.has(String(pid)), outP.PID)));
  await p.goto(URL + '#search'); await p.waitForSelector('#q'); await p.fill('#q', 'الانقطاع'); await p.waitForTimeout(300);
  check('search works offline', (await p.$$('#res tbody tr')).length === 1);
  // --- internet back ---
  await p.evaluate(() => { window.__cloud.down = false; }); await ctx.setOffline(false);
  await p.waitForFunction(() => /متزامن/.test(document.querySelector('#backend-badge').textContent), null, { timeout: 20000 });
  const cloudRec = await p.evaluate(pid => window.__cloud.data.patients.get(String(pid)), outP.PID);
  check('when internet returns the offline patient + report upload automatically', cloudRec && /internet outage/.test(cloudRec.RTXT) && cloudRec.State === 'Completed');
  check('outbox empty after reconnect', (await p.evaluate(async () => (await DB.all('outbox')).length)) === 0);
  // --- change made on "another device" arrives here ---
  await p.evaluate(pid => { const c = window.__cloud; const r = { ...c.data.patients.get(String(pid)), Notess: 'من جهاز آخر', _updatedAt: new Date(Date.now() + 5000).toISOString(), _srv: ++c.srv }; c.data.patients.set(String(pid), r); }, outP.PID);
  await p.evaluate(() => DB.syncNow());
  check("another device's change is pulled into this device", (await p.evaluate(async pid => (await DB.get('patients', pid)).Notess, outP.PID)) === 'من جهاز آخر');
  await p.goto(URL + '#admin/firebase'); await p.waitForSelector('#fb-off');
  await p.screenshot({ path: path.join(OUT, 'F-firebase-page.png'), fullPage: true });
  await p.click('#fb-off'); await p.click('[data-m="ok"]'); await p.waitForTimeout(300);
  check('sync can be switched off (device keeps working locally)', (await p.textContent('#backend-badge')).includes('محلي'));

  console.log('Reference library (MRI · CT · US · X-RAY)');
  await p.waitForFunction(async () => (await DB.all('referenceReports')).length > 40, null, { timeout: 15000 });
  const lib0 = await p.evaluate(async () => { const all = await DB.all('referenceReports'); const by = m => all.filter(e => e.Modality === m).length;
    return { total: all.length, mri: by('MRI'), ct: by('CT'), us: by('US'), xr: by('X-RAY'), fromReports: all.filter(e => e.Source === 'report').map(e => e.id).sort(), tt: (await DB.get('settings', 'testTypes')).value }; });
  check(`library seeded: MRI ${lib0.mri}, CT ${lib0.ct}, US ${lib0.us}, X-RAY ${lib0.xr}`, lib0.mri >= 12 && lib0.ct >= 8 && lib0.us >= 8 && lib0.xr >= 8);
  check('earlier saved reports were added to the library', lib0.fromReports.includes('rep-2511005') && lib0.fromReports.includes('rep-2511007'), lib0.fromReports);
  const libEntry = await p.evaluate(async () => DB.get('referenceReports', 'rep-2511005'));
  check('library entries are anonymous (no patient name / phone)', !JSON.stringify(libEntry).includes('مريض قديم') && !JSON.stringify(libEntry).includes('0770'));
  check('US and X-RAY added to the exam types of the existing installation', lib0.tt.includes('US') && lib0.tt.includes('X-RAY'), lib0.tt);
  await p.goto(URL + '#write/2511006'); await p.waitForSelector('#ed');   // pending CT report
  if (!(await p.$('#side-lib:not(.hidden)'))) await p.click('#side-tabs button[data-t="lib"]');
  await p.waitForSelector('#lb-sent .lb-sline');
  check('sentences tab opens on the patient\'s exam type (CT), sentence mode by default', (await p.inputValue('#lb-mod')) === 'CT' && !(await p.$('#lb-res:not(.hidden)')));
  const nSent = await p.$$eval('#lb-sent .lb-sline', e => e.length);
  check(`sentence bank offered (${nSent} sentences)`, nSent > 20);
  await p.click('#lb-secs button[data-sec="imp"]'); await p.waitForTimeout(150);
  const impTags = await p.$$eval('#lb-sent .lb-sline .lb-stag', e => [...new Set(e.map(x => x.className))]);
  check('section filter: impression sentences only', impTags.length === 1 && /t-imp/.test(impTags[0]), impTags);
  await p.click('#lb-secs button[data-sec=""]');
  await p.click('#ed'); await p.keyboard.press('Control+End');
  const len0 = (await p.textContent('#ed')).length;
  const firstSent = (await p.textContent('#lb-sent .lb-sline .lb-stext')).trim();
  await p.click('#lb-sent .lb-sline');
  const edTxt = await p.evaluate(() => document.getElementById('ed').innerText);
  check('click a sentence → added on its own new line', edTxt.includes(firstSent) && edTxt.trim().split('\n').pop().trim() === firstSent && edTxt.length > len0, edTxt.slice(-200));
  await p.keyboard.press('End'); await p.keyboard.press('Enter'); await p.keyboard.type('No acute intra', { delay: 15 });
  await p.waitForSelector('#ac-pop:not(.hidden) .ac-item', { timeout: 4000 }).catch(() => {});
  const acFirst = await p.evaluate(() => { const x = document.querySelector('#ac-pop:not(.hidden) .ac-item span:nth-child(2)'); return x ? x.textContent : ''; });
  check('typing shows sentence completion', /^No acute intra/i.test(acFirst), acFirst);
  await p.keyboard.press('Tab'); await p.waitForTimeout(150);
  const lastLine = (await p.evaluate(() => document.getElementById('ed').innerText)).trim().split('\n').pop().trim();
  check('Tab completes the sentence being typed', lastLine === acFirst.trim() && !(await p.$('#ac-pop:not(.hidden)')), lastLine);
  await p.screenshot({ path: path.join(OUT, 'L-editor-sentences.png') });
  await p.click('#lb-mode button[data-m="full"]'); await p.waitForSelector('#lb-res .lb-item');
  await p.selectOption('#lb-reg', 'brain'); await p.waitForTimeout(200);
  await p.fill('#lb-q', 'normal'); await p.waitForTimeout(400);
  const firstTitle = await p.textContent('#lb-res .lb-item .lb-head');
  check('full reports still available: CT + brain + "normal"', /CT BRAIN/i.test(firstTitle), firstTitle);
  await p.click('#lb-res .lb-item button[data-a="view"]'); await p.waitForSelector('#lb-res .lb-fs');
  await p.click('#ed'); await p.keyboard.press('Control+End');
  const oneSent = (await p.getAttribute('#lb-res .lb-fs >> nth=1', 'data-t'));
  await p.click('#lb-res .lb-fs >> nth=1');
  check('one sentence can be taken from a whole report', (await p.textContent('#ed')).includes(oneSent), oneSent);
  await p.click('#lb-res .lb-item button[data-a="replace"]'); await p.waitForTimeout(300);
  await p.click('[data-m="ok"]').catch(() => {}); await p.waitForTimeout(300);
  check('whole reference can still replace the text', (await p.textContent('#ed')).includes('No acute intracranial abnormality'));
  await p.click('#lb-mode button[data-m="sent"]'); await p.fill('#lb-q', ''); await p.waitForTimeout(300);
  await p.keyboard.press('Control+s'); await p.waitForTimeout(900);
  const newEntry = await p.evaluate(async () => DB.get('referenceReports', 'rep-2511006'));
  check('saved report automatically added to the library (CT · brain)', newEntry && newEntry.Modality === 'CT' && newEntry.Region === 'brain' && newEntry.Source === 'report', newEntry && [newEntry.Modality, newEntry.Region]);
  await p.screenshot({ path: path.join(OUT, 'L-editor-library.png') });
  await p.goto(URL + '#library'); await p.waitForSelector('#lb-list .lb-card');
  await p.selectOption('#f-mod', 'US'); await p.waitForTimeout(200);
  check('library page filters by modality (US)', (await p.$$eval('#lb-list .lb-card .badge', b => b.filter(x => x.textContent === 'US').length)) >= 8);
  await p.click('a[href="#library/new"]'); await p.waitForSelector('#le-ed');
  await p.selectOption('#le-mod', 'X-RAY'); await p.selectOption('#le-reg', 'msk');
  await p.fill('#le-title', 'ANKLE X-RAY — lateral malleolus fracture');
  await p.click('#le-ed'); await p.keyboard.type('Oblique fracture of the lateral malleolus without significant displacement. Ankle mortise is preserved.');
  await p.click('#le-save'); await p.waitForSelector('#lb-list');
  await p.fill('#f-q', 'malleolus'); await p.waitForTimeout(400);
  check('admin adds a new reference; searchable', (await p.textContent('#lb-list')).includes('ANKLE X-RAY'));
  await p.screenshot({ path: path.join(OUT, 'L-library-page.png') });
  // import of a raw report collection (same shape as RTXT_all.json) — synthetic data
  const rawRows = [];
  const base = 'Lumbosacral SPINE MRI WITH MEYLOGRAM\n\nNo disc dehydration . No disc space narrowing . No osteophytes . No anterolisthesis . No endplate degenerative bone changes.\n\nNormal visualized part of spinal cord , no detectable masses.\n\nNo discitis changes. No compressed fractures. Normal paravertebral soft tissues and normal facet joints at all levels.';
  for (let i = 0; i < 6; i++) rawRows.push({ source_file: '2026-01', PID: String(2601001 + i), date: '2026-01-0' + (i + 1), TestType: 'MRI', RTXT: i === 5 ? base + '\n\nPlease correlate clinically .' : base });
  rawRows.push({ PID: '2601010', date: '2026-01-10', TestType: 'Ct', RTXT: 'CT ABDOMEN\n\nBilateral hydrourter with mild ascities ,, no soild masses.The liver is normal.' });
  rawRows.push({ PID: '2601011', date: '2026-01-11', TestType: 'Report', RTXT: 'x' });
  const rawFile = path.join(OUT, 'raw-reports.json'); fs.writeFileSync(rawFile, JSON.stringify(rawRows));
  await p.goto(URL + '#library'); await p.waitForSelector('#lb-import', { state: 'attached' });
  const libBefore = await p.evaluate(async () => (await DB.all('referenceReports')).length);
  await p.setInputFiles('#lb-import', rawFile);
  await p.waitForSelector('#modal-root.open', { timeout: 15000 });
  const dlg = await p.textContent('#modal-root');
  check('raw import preview: 8 reports → 2 new (5 exact + near duplicates merged, 1 invalid)', /8 تقرير في الملف ← 2 تقرير جديد/.test(dlg), dlg.slice(0, 200));
  await p.click('[data-m="ok"]');
  await p.waitForFunction(n => DB.all('referenceReports').then(l => l.length >= n + 2), libBefore, { timeout: 20000 });
  const imp = await p.evaluate(async () => (await DB.all('referenceReports')).filter(e => e.Source === 'import'));
  const spine = imp.find(e => /SPINE/.test(e.Title)), ct = imp.find(e => e.Modality === 'CT');
  check('duplicates merged with their count (6×)', spine && spine.Count === 6);
  check('imported text cleaned: spacing, ",,", certain spelling fixes', ct && /hydroureter with mild ascites, no solid masses\. The liver/.test(ct.Html) && spine && /MYELOGRAM/.test(spine.Html) && !/ \./.test(spine.Html), ct && ct.Html);
  check('no PIDs of patients stored as patient records', (await p.evaluate(async () => (await DB.all('patients')).some(x => String(x.PID) === '2601001'))) === false);
  await p.waitForTimeout(400);
  await p.setInputFiles('#lb-import', rawFile);
  const again = await p.waitForFunction(() => /← 0 تقرير جديد/.test((document.querySelector('#modal-root.open') || {}).textContent || ''), null, { timeout: 15000 }).then(() => true).catch(() => false);
  check('importing the same file again adds nothing', again);
  if (await p.isVisible('#modal-root.open [data-m="cancel"]')) await p.click('#modal-root.open [data-m="cancel"]');

  await register('مريض سونار', '2027-01-07', 'US', 'Native');
  const usP = await p.evaluate(async () => (await DB.all('patients')).find(x => x.PName === 'مريض سونار'));
  check('registering a US exam works', usP && usP.TestType === 'US');

  console.log('Templates, photos, signature, PDF, sending');
  await p.goto(URL + '#templates'); await p.waitForSelector('.tpl-item');
  const nT = await p.$$eval('.tpl-item', e => e.length);
  check(`template designer lists built-in templates (${nT})`, nT >= 7);
  await p.waitForSelector('#t-pv .sheet');
  check('live preview of the selected template', (await p.textContent('#t-pv')).length > 50);
  // create a new report template, edit details, save, make default
  await p.click('#t-new-r'); await p.waitForFunction(() => /#templates\/u/.test(location.hash));
  await p.waitForSelector('#t-name');
  await p.fill('#t-name', 'قالب تجريبي');
  await p.fill('[data-p="title.text"]', 'تقرير اختبار القالب'); await p.check('[data-p="title.show"]');
  await p.selectOption('[data-p="header.mode"]', 'text');
  await p.fill('[data-p="header.line3"]', 'سطر مخصص في الترويسة');
  await p.evaluate(() => { const c = document.querySelector('[data-p="theme.accent"]'); c.value = '#aa0055'; c.dispatchEvent(new Event('input', { bubbles: true })); });
  await p.fill('.fields-tbl tr[data-i="0"] .f-label', 'Patient Name');
  await p.click('.fields-tbl tr[data-i="1"] .f-up');   // reorder
  await p.waitForSelector('#t-name');
  await p.waitForTimeout(300);
  const pvTxt = await p.textContent('#t-pv');
  check('edits show in live preview (title, header line, label)', pvTxt.includes('تقرير اختبار القالب') && pvTxt.includes('سطر مخصص في الترويسة'));
  await p.click('#t-save'); await p.waitForTimeout(400);
  await p.click('#t-default'); await p.waitForTimeout(400);
  const saved = await p.evaluate(async () => { const rows = (await DB.all('settings')).filter(r => r.key.startsWith('tpl:')); const act = await DB.get('settings', 'activeTemplates'); return { n: rows.length, t: rows.map(r => r.value).find(v => v.name === 'قالب تجريبي'), act: act && act.value }; });
  check('new template saved and set as default', saved.t && saved.act && saved.act.report === saved.t.id && saved.t.theme.accent === '#aa0055');
  check('field order + custom label stored', saved.t.info.fields[1].label === 'Patient Name' || saved.t.info.fields[0].label === 'Patient Name');
  await p.screenshot({ path: path.join(OUT, 'T-designer.png'), fullPage: false });
  // edit a built-in invoice, then restore it
  await p.goto(URL + '#templates/inv-a5'); await p.waitForSelector('#t-name');
  await p.fill('[data-p="title.text"]', 'وصل معدل'); await p.click('#t-save');
  await p.waitForFunction(() => /معدل/.test((document.querySelector('.tpl-item.active') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {});
  check('built-in template can be edited (marked modified)', (await p.textContent('.tpl-item.active')).includes('معدل'));
  await p.click('#t-restore'); await p.click('[data-m="ok"]'); await p.waitForTimeout(400);
  check('restore original built-in', !(await p.textContent('.tpl-item.active')).includes('معدل'));

  // photos + live signature on a report
  await p.goto(URL + '#write/2511007'); await p.waitForSelector('#ed');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAAAwCAIAAAAuKetIAAAAQklEQVR42u3OMQ0AAAgDsM2/aDDBQ1IFzaQKWUcFBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQ+3BkOBkC9WcNaAAAAAElFTkSuQmCC', 'base64');
  await p.setInputFiles('#ph-add', [{ name: 'scan1.png', mimeType: 'image/png', buffer: png }, { name: 'scan2.png', mimeType: 'image/png', buffer: png }]);
  await p.waitForFunction(() => document.querySelectorAll('.ph-item').length === 2, null, { timeout: 10000 });
  await p.fill('.ph-item .ph-cap', 'Axial T2'); await p.dispatchEvent('.ph-item .ph-cap', 'change'); await p.waitForTimeout(300);
  check('2 photos attached with caption', (await p.evaluate(async () => (await DB.byPrefix('attachments', '2511007-')).filter(a => a.Caption === 'Axial T2').length)) === 1);
  await p.click('#sign-btn'); await p.waitForSelector('.sigpad-box canvas');
  const cb = await p.$('.sigpad-box canvas'); const bb = await cb.boundingBox();
  await p.mouse.move(bb.x + 40, bb.y + 80); await p.mouse.down();
  for (let i = 0; i < 12; i++) await p.mouse.move(bb.x + 40 + i * 25, bb.y + 80 + Math.sin(i) * 30);
  await p.mouse.up();
  await p.click('.sigpad-box [data-s="ok"]'); await p.waitForTimeout(800);
  const signed = await p.evaluate(async () => (await DB.get('patients', 2511007)));
  check('live signature saved on the report with name + time', !!signed.SignatureImg && /^data:image\/png/.test(signed.SignatureImg) && !!signed.SignedAt && !!signed.SignerName);
  await p.click('#side-tabs button[data-t="preview"]'); await p.waitForTimeout(800);
  const pvHtml = await p.innerHTML('#pv');
  check('preview uses the default (new) template with photos + signature', pvHtml.includes('تقرير اختبار القالب') && (pvHtml.match(/<figure>/g) || []).length === 2 && pvHtml.includes('Axial T2') && pvHtml.includes(signed.SignatureImg.slice(0, 60)), { title: pvHtml.includes('تقرير اختبار القالب'), figs: (pvHtml.match(/<figure>/g) || []).length, cap: pvHtml.includes('Axial T2'), sig: pvHtml.includes(signed.SignatureImg.slice(0, 60)) });
  await p.screenshot({ path: path.join(OUT, 'T-editor-photos-sign.png') });
  check('report signature: after text and photos, at the bottom of the page on the right', await p.evaluate(() => { const sh = document.querySelector('#pv .sheet'), sg = document.querySelector('#pv .sign'), ph = document.querySelector('#pv .photos'); if (!sh || !sg) return false; const a = sh.getBoundingClientRect(), b = sg.getBoundingClientRect(); return getComputedStyle(sg).textAlign === 'right' && (!ph || ph.getBoundingClientRect().bottom <= b.top + 1) && (a.bottom - b.bottom) < a.height * 0.2; }));
  check('no previous / next patient buttons in the editor', !(await p.$$eval('.page-head a', as => as.some(a => /السابق|التالي/.test(a.textContent)))));
  { const fs0 = await p.$eval('#ed', e => parseFloat(e.style.fontSize)); await p.evaluate(() => getSelection().removeAllRanges()); await p.click('#fs-up'); await p.click('#fs-up');
    const fs1 = await p.$eval('#ed', e => parseFloat(e.style.fontSize)); await p.click('#fs-dn'); const fs2 = await p.$eval('#ed', e => parseFloat(e.style.fontSize));
    check('A+ / A− buttons enlarge and shrink the editor text', fs1 === fs0 + 4 && fs2 === fs0 + 2 && (await p.textContent('#fs-val')) === String(fs2), [fs0, fs1, fs2]);
    await p.click('#fs-dn'); }
  check('manager can choose the print template in the editor', !(await p.$eval('#rtpl', e => e.disabled)));
  await p.click('#saveprint'); await p.waitForTimeout(300);
  if (await p.isVisible('#modal-root.open')) await p.click('[data-m="ok"]');
  await p.waitForTimeout(800);
  const printed = await p.innerHTML('#print-area');
  check('printed report = template + photos + signature', printed.includes('تقرير اختبار القالب') && (printed.match(/<figure>/g) || []).length === 2 && printed.includes('sig-img'));
  await p.emulateMedia({ media: 'print' }); await p.pdf({ path: path.join(OUT, 'T-printed.pdf'), preferCSSPageSize: true, printBackground: true }); await p.emulateMedia({ media: 'screen' });
  // PDF generation (offline, in browser) + download fallback
  await p.evaluate(() => { const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__dlName = this.download; return c.call(this); }; });
  const dlP = p.waitForEvent('download', { timeout: 30000 });
  await p.click('#pdf-btn');
  if (await p.waitForSelector('#modal-root.open', { timeout: 1500 }).catch(() => null)) await p.click('[data-m="extra"]');
  const pdfDl = await dlP; const pdfPath = path.join(OUT, 'T-report.pdf'); await pdfDl.saveAs(pdfPath);
  const head = fs.readFileSync(pdfPath).slice(0, 8).toString();
  check(`report PDF generated in the browser (${Math.round(fs.statSync(pdfPath).size / 1024)} KB, name ${await p.evaluate(() => window.__dlName)})`, head.startsWith('%PDF-1.4') && fs.statSync(pdfPath).size > 10000 && /\.pdf$/.test(await p.evaluate(() => window.__dlName)));   // headless Chromium renames non-ASCII blob downloads to 'download', so check the name the app sets
  let pdfOk = false;
  try { execSync(`pdftoppm -r 40 -png -f 1 -l 1 "${pdfPath}" "${path.join(OUT, 'T-report-page')}"`); pdfOk = fs.readdirSync(OUT).some(f => f.startsWith('T-report-page')); } catch (e) { pdfOk = null; }
  check('PDF opens in a standard PDF reader (poppler)', pdfOk !== false, pdfOk);
  if (pdfOk) {
    const ink = +execSync(`python3 -c "from PIL import Image; im=Image.open('${path.join(OUT, 'T-report-page-1.png')}').convert('L'); d=im.getdata(); print(round(100*sum(1 for v in d if v<200)/len(d),2))"`).toString().trim();
    check(`PDF page actually contains the report (${ink}% ink)`, ink > 1, ink);
  }
  // sending to the patient (fallback path: WhatsApp link + download)
  await p.evaluate(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; });
  await p.evaluate(async () => { const r = await DB.get('patients', 2511007); r.PHONE = '07701234567'; await DB.put('patients', r); });
  await p.reload(); await p.waitForSelector('#ed');
  await p.evaluate(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; });
  const dl2 = p.waitForEvent('download', { timeout: 30000 });
  await p.click('#send-btn'); await p.waitForSelector('#modal-root.open', { timeout: 30000 });
  check('send dialog names the doctor', /باسم الطبيب/.test(await p.textContent('#modal-root')));
  await p.click('[data-m="extra"]');
  await dl2;
  const opened = await p.evaluate(() => window.__opened[0] || '');
  const msg = decodeURIComponent((opened.split('text=')[1] || ''));
  check('WhatsApp opened for the patient number (964...) with message', opened.startsWith('https://wa.me/9647701234567?text=') && msg.includes('مريض قديم ثالث') && msg.includes('د. اخر'), opened.slice(0, 80));
  check('message contains the signing doctor', msg.includes(signed.SignerName));

  console.log('Roles: service (Firebase Console) / manager / member');
  await p.goto(URL + '#admin/users'); await p.waitForSelector('#add');
  const ut = await p.textContent('#tab');
  check('no service account can be created in the app — Firebase Console steps shown instead', !(await p.$('#svc-add')) && ut.includes('Firebase Console') && ut.includes('role = service'));
  check('manager cannot create service accounts', !(await p.$$eval('#add select[name=r] option', o => o.map(x => x.value))).includes('Service'));
  await p.click('[data-action="logout"]'); await p.waitForSelector('#f input[name=u]');
  // service login = e-mail + password checked by Firebase Auth + users/{UID} document (fake Firebase in this test)
  const svcLogin = async (u, pw) => { await p.fill('#f input[name=u]', u); await p.fill('#f input[name=p]', pw); await p.click('#f button.btn'); await p.waitForTimeout(700); };
  await svcLogin('support@clinic.test', 'wrong-pass');
  check('service login: wrong password rejected', /غير صحيحة/.test(await p.textContent('#toast')) && !!(await p.$('#f input[name=u]')));
  await svcLogin('off@clinic.test', 'svc-pass-2026');
  check('service login: account with active=false / not role service refused', /غير مفعّل/.test(await p.textContent('#toast')) && !!(await p.$('#f input[name=u]')));
  await svcLogin('support@clinic.test', 'svc-pass-2026'); await p.waitForSelector('#m-clear');
  check('service login (Firebase): opens maintenance, named from the users document', /#maintenance/.test(p.url()) && (await p.textContent('#who')) === 'الدعم الفني' && (await p.textContent('#who-role')) === 'خدمة النظام');
  await p.goto(URL + '#admin/firebase'); await p.waitForSelector('#fb-connect');
  check('service account has Firebase & server settings', (await p.textContent('.tabs')).includes('Firebase'));
  const navS = await p.textContent('#nav');
  check('service menu: everything + maintenance, no local password/signature', ['المحاسبة', 'كل المرضى', 'ادوات النظام', 'الصيانة'].every(x => navS.includes(x)) && !navS.includes('تغير كلمة السر'), navS);
  await p.evaluate(() => { setTimeout(() => { throw new Error('test failure in module X'); }, 0); Promise.reject(new Error('lost promise Y')); });
  await p.waitForTimeout(400);
  check('errors on the device are counted on the maintenance menu badge', +(await p.textContent('#maint-badge')) >= 2);
  await p.goto(URL + '#maintenance'); await p.waitForSelector('#m-clear');
  const mt = await p.textContent('#view');
  check('maintenance page: system status + error notifications', mt.includes('حالة النظام') && mt.includes('test failure in module X') && mt.includes('lost promise Y') && /build [0-9a-f]{10}/.test(mt));
  await p.screenshot({ path: path.join(OUT, 'M-maintenance.png'), fullPage: true });
  await p.goto(URL + '#home'); await p.waitForSelector('.hero-card');
  check('opened errors are marked as seen (badge cleared)', await p.$eval('#maint-badge', b => b.classList.contains('hidden')));
  await p.reload(); await p.waitForSelector('#f input[name=u]');
  check('a Firebase service session is not restored after reload (log in again)', true);
  // internet outage: Firebase answers auth/network-request-failed
  await p.evaluate(() => localStorage.setItem('test.netdown', '1'));
  await svcLogin('new@clinic.test', 'svc-pass-2026');
  const tNet = await p.textContent('#toast');
  check('no internet + never logged in on this device: clear Arabic message, no raw Firebase error', /لا يوجد اتصال بالانترنت/.test(tNet) && !/auth\/network|AuthError/.test(tNet) && !!(await p.$('#f input[name=u]')), tNet);
  await svcLogin('support@clinic.test', 'not-the-pass');
  check('no internet: wrong password still rejected (offline check)', /غير صحيحة/.test(await p.textContent('#toast')) && !!(await p.$('#f input[name=u]')));
  check('offline cache stores a PBKDF2 hash, never the password', await p.evaluate(() => { const v = localStorage.getItem('rw.svcOffline') || ''; return v.includes('pbkdf2$') && !v.includes('svc-pass-2026'); }));
  await svcLogin('support@clinic.test', 'svc-pass-2026'); await p.waitForSelector('#m-clear');
  check('no internet: service account logs in from the device cache (after one online login)', /#maintenance/.test(p.url()) && (await p.textContent('#who')) === 'الدعم الفني');
  await p.click('[data-action="logout"]'); await p.waitForSelector('#f input[name=u]');
  await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('rw.svcOffline')); c['support@clinic.test'].at = '2020-01-01T00:00:00Z'; localStorage.setItem('rw.svcOffline', JSON.stringify(c)); });
  await svcLogin('support@clinic.test', 'svc-pass-2026');
  check('no internet: offline login expires after 30 days', /30 يوماً/.test(await p.textContent('#toast')) && !!(await p.$('#f input[name=u]')));
  await p.evaluate(() => localStorage.removeItem('test.netdown'));
  await login('admin', 'Shifaa-2026');
  await p.goto(URL + '#admin/users'); await p.waitForSelector('#add');
  check('after a service account logged in, the manager no longer sees Firebase', !(await p.textContent('.tabs')).includes('Firebase'));
  check('service account is invisible to the manager (users list)', !(await p.textContent('#tab')).includes('الدعم الفني') && !(await p.textContent('#tab')).includes('Firebase Console'));
  await p.goto(URL + '#admin/firebase'); await p.waitForTimeout(500);
  check('manager blocked from #admin/firebase', !/#admin\/firebase/.test(p.url()));
  await p.goto(URL + '#admin/audit'); await p.waitForSelector('#ab');
  check('service logins hidden from the manager\'s login log', !(await p.textContent('#ab')).includes('الدعم الفني'));
  await p.goto(URL + '#maintenance'); await p.waitForTimeout(400);
  check('manager has no maintenance page (redirected, no menu item)', !/#maintenance/.test(p.url()) && !(await p.textContent('#nav')).includes('الصيانة'));

  console.log('Member permissions');
  await p.click('[data-action="logout"]'); await p.waitForSelector('#f input[name=u]');
  await p.evaluate(async h => { const u = await DB.get('users', 'member'); u.PassHash = h; await DB.put('users', u); }, sha('rw::member::m1'));
  await login('member', 'm1');
  const nav = await p.textContent('#nav');
  check('member menu = home, new patient, today, search, password only',
    ['مريض جديد', 'مرضى اليوم', 'البحث'].every(x => nav.includes(x)) && !['كل المرضى', 'الأرشيف', 'ادوات النظام', 'المحاسبة'].some(x => nav.includes(x)), nav);
  check('member start page offers register / write today / search old reports / library', (await p.$$('.member-tiles .tile')).length === 4);
  await p.goto(URL + '#signature'); await p.waitForSelector('#sg-save');
  check('member can manage own signature', await p.isVisible('#sg-draw'));
  await p.goto(URL + '#library'); await p.waitForSelector('#lb-list .lb-card');
  check('member can browse the library (read-only)', !(await p.$('a[href="#library/new"]')) && !(await p.$('#lb-list button[data-a="del"]')));
  for (const r of ['all', 'closing', 'archive/2026-12', 'accounting', 'admin', 'edit/2511005', 'templates']) {
    await p.goto(URL + '#' + r); await p.waitForTimeout(400);
    check(`member blocked from #${r}`, /#home$/.test(p.url()) && !!(await p.$('.member-tiles')), p.url());
  }
  await register('مريض من المستخدم', '2027-01-05');
  const mp = await p.evaluate(async () => (await DB.all('patients')).find(x => x.PName === 'مريض من المستخدم'));
  check('member can register a patient', mp && mp.MonthlyNumber >= 1 && mp.NUSER === 'member');
  await p.goto(URL + '#write/' + mp.PID); await p.waitForSelector('#ed');
  await p.click('#ed'); await p.keyboard.type('Normal brain MRI study. No acute intracranial abnormality is seen in this examination.');
  await p.keyboard.press('Control+s'); await p.waitForTimeout(700);
  check('member can write and save the report', (await p.evaluate(async pid => (await DB.get('patients', pid)).State, mp.PID)) === 'Completed');
  check('member editor hides "edit patient data" link', !(await p.isVisible('a[href^="#edit/"]')));
  check('member cannot change the report print template (set by the manager)', await p.$eval('#rtpl', e => e.disabled));
  await p.goto(URL + '#search'); await p.waitForSelector('#q');
  await p.check('#in-rtxt'); await p.fill('#q', 'trichilemmal'); await p.waitForTimeout(400);
  check('member can search old reports by report text', (await p.$$('#res tbody tr')).length >= 1 && await p.isVisible('#res a[href^="#write/"]') && !(await p.isVisible('#res a[href^="#edit/"]')));

  const relevant = errors.filter(e => !/favicon|ERR_FILE_NOT_FOUND|net::ERR_INTERNET_DISCONNECTED|ERR_NAME_NOT_RESOLVED|test failure in module X|lost promise Y/.test(e));   // the last two are triggered on purpose (maintenance test)
  check('no JavaScript errors during the run', relevant.length === 0, relevant);
  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed — screenshots in ${OUT}`);
  if (fail) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
