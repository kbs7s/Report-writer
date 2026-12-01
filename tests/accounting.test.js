const { load, memDBWithAlloc, check, summary } = require('./helpers');
const crypto = require('crypto');
const w = load(['accounting.js']);
const KEYS = { patients: 'PID', accountingPeriods: 'PeriodKey', sequenceCounters: 'PeriodKey', monthlyArchives: 'ArchiveID', activityLog: 'id', backups: 'id' };
const hash = async s => crypto.createHash('sha256').update(s).digest('hex');
(async () => {
  const db = memDBWithAlloc(KEYS);
  const A = w.RW_Accounting.createAccounting(db, { hash });
  const base = { PName: 'x', TestType: 'MRI', Contrast: 'Native', PRICE: 75, State: 'Pending', RTXT: '' };

  console.log('Legacy migration');
  await db.bulkPut('patients', [
    { ...base, PID: 2511005, DT: '2025-11-03' }, { ...base, PID: 2511007, DT: '2025-11-04' },
    { ...base, PID: 2511009, DT: '2025-12-01' }, // PID prefix != date month -> gets next free number in Dec
  ]);
  const m1 = await A.migratePatients('admin');
  const p5 = await db.get('patients', 2511005);
  check('legacy monthly number = last 3 digits of PID', p5.MonthlyNumber === 5 && p5.PeriodKey === '2025-11', p5);
  check('PID unchanged by migration', !!(await db.get('patients', 2511009)));
  const m2 = await A.migratePatients('admin');
  check('migration is idempotent', m2.updated === 0, m2);
  check('counter = max legacy number', (await db.get('sequenceCounters', '2025-11')).Last === 7);

  console.log('Test C — monthly sequence');
  const dec = [];
  for (const name of ['A', 'B', 'C']) dec.push(await A.registerPatient({ ...base, PName: name, DT: '2026-12-0' + (dec.length + 1) }, 'u', { today: '2026-12-15' }));
  check('December numbering 1,2,3', dec.map(p => p.MonthlyNumber).join() === '1,2,3', dec.map(p => p.MonthlyNumber));
  check('PIDs keep Access format YYMMnnn', dec.map(p => p.PID).join() === '2612001,2612002,2612003', dec.map(p => p.PID));
  await A.closeMonth('2026-12', 'admin', { today: '2027-01-01', backup: async () => 'bk1' });
  const jan = [];
  for (const name of ['D', 'E', 'F']) jan.push(await A.registerPatient({ ...base, PName: name, DT: '2027-01-0' + (jan.length + 1) }, 'u', { today: '2027-01-05' }));
  check('January restarts at 1,2,3', jan.map(p => p.MonthlyNumber).join() === '1,2,3', jan.map(p => p.MonthlyNumber));
  check('December numbers unchanged', (await A.inPeriod(await db.all('patients'), '2026-12')).map(p => p.MonthlyNumber).sort().join() === '1,2,3');
  const many = memDBWithAlloc(KEYS); const A2 = w.RW_Accounting.createAccounting(many, { hash });
  many.data.sequenceCounters.set('2026-05', { PeriodKey: '2026-05', Last: 999 });
  const big = await A2.registerPatient({ ...base, DT: '2026-05-02' }, 'u');
  check('number 1000 uses non-colliding long PID', big.MonthlyNumber === 1000 && big.PID === 260501000, big.PID);
  const ids = new Set(); const par = await Promise.all(Array.from({ length: 20 }, () => A2.registerPatient({ ...base, DT: '2026-06-01' }, 'u')));
  par.forEach(p => ids.add(p.MonthlyNumber));
  check('20 concurrent registrations -> 20 unique numbers', ids.size === 20);

  console.log('Test D — financial archive');
  const db3 = memDBWithAlloc(KEYS); const A3 = w.RW_Accounting.createAccounting(db3, { hash });
  const items = [['MRI', 'Native', 75], ['MRI', 'Contrast', 125], ['CT', 'Native', 60], ['CT', 'Contrast', 125], ['MRI', 'Native', 75]];
  for (const [t, c, pr] of items) await A3.registerPatient({ ...base, TestType: t, Contrast: c, PRICE: pr, DT: '2026-12-10', Testeer: 'هيثم', Dname: 'د. س' }, 'u');
  const live = A3.summarize(A3.inPeriod(await db3.all('patients'), '2026-12'));
  check('total billed = 460', live.TotalRevenue === 460, live.TotalRevenue);
  check('MRI = 275, CT = 185', live.TotalMRI === 275 && live.TotalCT === 185, [live.TotalMRI, live.TotalCT]);
  check('collected is null when payments are not tracked (no invented cash)', live.TotalCollected === null);
  const { archive } = await A3.closeMonth('2026-12', 'admin', { today: '2027-01-02', backup: async () => 'bk' });
  check('archive totals match live records', archive.TotalRevenue === 460 && archive.RecordCount === 5 && archive.TotalExaminations === 5);
  check('archive hash verifies', await A3.verifyArchive(archive));
  check('patients NOT deleted after closing', (await db3.all('patients')).length === 5);
  const janSum = A3.summarize(A3.inPeriod(await db3.all('patients'), '2027-01'));
  check('new month totals start at zero', janSum.TotalRevenue === 0 && janSum.TotalExaminations === 0);
  check('next period opened automatically', (await A3.getPeriod('2027-01')).Status === 'Open');
  const tampered = { ...archive, TotalRevenue: 1 };
  check('tampered archive fails verification', !(await A3.verifyArchive(tampered)));

  console.log('Test E — closure protection');
  let err = null; try { await A3.closeMonth('2026-12', 'admin', { today: '2027-01-02' }); } catch (e) { err = e; }
  check('closing the same month twice is refused', err && /مغلق/.test(err.message), err && err.message);
  const old = (await db3.all('patients'))[0];
  err = null; try { await A3.checkEdit(old, { ...old, PRICE: 10 }); } catch (e) { err = e; }
  check('editing archived financial record refused', !!err);
  err = null; try { await A3.registerPatient({ ...base, DT: '2026-12-20' }, 'u'); } catch (e) { err = e; }
  check('registration into closed month refused', !!err);
  const okReport = await A3.checkEdit(old, { ...old, RTXT: '<div>x</div>', State: 'Completed' }, { reportOnly: true });
  check('writing a pending report in a closed month is allowed', okReport.changed.includes('RTXT'));
  err = null; try { await A3.reopenMonth('2026-12', 'admin', ''); } catch (e) { err = e; }
  check('reopen requires a reason', !!err);
  await A3.reopenMonth('2026-12', 'admin', 'تصحيح سعر');
  const info = await A3.checkEdit(old, { ...old, PRICE: 80 });
  await A3.logEdit(old, { ...old, PRICE: 80 }, 'admin', info);
  const log = await db3.all('activityLog');
  const acts = log.map(l => l.Action);
  for (const a of ['Month opened', 'Closing snapshot generated', 'Month closed', 'Month reopened', 'Patient record changed', 'Financial correction']) check(`audited: ${a}`, acts.includes(a), acts);
  await db3.put('patients', { ...old, PRICE: 80 });
  const { archive: v2 } = await A3.closeMonth('2026-12', 'admin', { today: '2027-01-03', backup: async () => 'bk2' });
  const v1 = await db3.get('monthlyArchives', '2026-12-v1');
  check('re-close creates version 2 and keeps version 1 (superseded)', v2.SnapshotVersion === 2 && v1 && v1.Superseded && v1.TotalRevenue === 460 && v2.TotalRevenue === 465);
  check('diff detects changed record vs v1 snapshot', A3.diffWithSnapshot(v1, await db3.all('patients')).changed.length === 1);
  err = null; try { await A3.closeMonth('2027-01', 'admin', { today: '2027-01-03', backup: async () => null }); } catch (e) { err = e; }
  check('failed backup aborts closing (month stays open)', err && (await A3.statusOf('2027-01')) !== 'Closed');
  const chk = await A3.preCloseChecks('2027-01', [{ ...base, PID: 1, DT: '2027-01-01', PeriodKey: '2027-01', MonthlyNumber: 1 }, { ...base, PID: 2, DT: '2027-01-02', PeriodKey: '2027-01', MonthlyNumber: 1, PRICE: '' }], '2027-01-03');
  check('pre-close detects duplicate monthly numbers', chk.some(c => c.code === 'dup-monthly' && c.level === 'critical'));
  check('pre-close warns missing price & month not ended', chk.some(c => c.code === 'missing-price') && chk.some(c => c.code === 'month-not-ended'));
  const cmp = A3.compare({ TotalRevenue: 100 }, { TotalRevenue: 150 });
  check('compare months', cmp.find(x => x.key === 'TotalRevenue').diff === 50);
  summary();
})();
