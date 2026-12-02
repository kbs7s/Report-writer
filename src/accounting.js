
/* ==================== Accounting periods, monthly numbering & closing ====================
 * Stores used: accountingPeriods (PeriodKey), sequenceCounters (PeriodKey), monthlyArchives (ArchiveID),
 *              activityLog (id), backups (id, local only)
 *
 * Model
 *  - Every patient belongs to the calendar month of its examination date: PeriodKey = 'YYYY-MM'.
 *  - MonthlyNumber restarts at 1 in every period; PID stays the permanent unique key.
 *    New PIDs keep the original Access format YYMM + 3-digit number (e.g. 2512003) while the monthly
 *    number is <= 999, then switch to YYMM + 5 digits (251201000) which cannot collide.
 *  - Closing a month never deletes or rewrites patient records: it stores an immutable, hashed
 *    snapshot in monthlyArchives and marks the period Closed (read-only). Totals for the new month
 *    start from zero simply because reports filter by period.
 *  - Re-opening is an audited admin action; closing again creates a NEW snapshot version and keeps
 *    the old one (marked superseded) — snapshots are never overwritten.
 */
(function () {
  'use strict';
  const pad = n => String(n).padStart(2, '0');
  const nowIso = () => new Date().toISOString();
  const MONTHS_AR = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];

  const periodKeyOf = dateStr => String(dateStr || '').slice(0, 7);
  const periodName = key => { const [y, m] = key.split('-'); return `${MONTHS_AR[+m - 1] || m} ${y}`; };
  const periodBounds = key => {
    const [y, m] = key.split('-').map(Number);
    const last = new Date(y, m, 0).getDate();
    return { StartDate: `${key}-01`, EndDate: `${key}-${pad(last)}` };
  };
  const nextPeriod = key => { let [y, m] = key.split('-').map(Number); m++; if (m > 12) { m = 1; y++; } return `${y}-${pad(m)}`; };
  const prevPeriod = key => { let [y, m] = key.split('-').map(Number); m--; if (m < 1) { m = 12; y--; } return `${y}-${pad(m)}`; };
  const pidFor = (key, n) => {
    const yymm = Number(key.slice(2, 4) + key.slice(5, 7));
    return n <= 999 ? yymm * 1000 + n : yymm * 100000 + n;
  };
  /** For legacy PIDs (YYMMnnn) the last 3 digits already are the monthly number */
  const legacyMonthlyNumber = (pid, key) => {
    const yymm = Number(key.slice(2, 4) + key.slice(5, 7));
    if (Math.floor(pid / 1000) === yymm) return pid % 1000;
    if (Math.floor(pid / 100000) === yymm) return pid % 100000;
    return null;
  };

  function createAccounting(db, deps) {
    const { hash, settings = () => ({}) } = deps || {};
    const A = { periodKeyOf, periodName, periodBounds, nextPeriod, prevPeriod, pidFor, legacyMonthlyNumber, MONTHS_AR };

    /* ---------- activity / audit log ---------- */
    A.log = async function ({ user, action, period = '', description = '', recordId = '' }) {
      const ts = nowIso();
      const rec = { id: 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), User: user || '', Timestamp: ts, Action: action, Period: period, Description: description, RecordID: String(recordId || '') };
      await db.put('activityLog', rec);
      return rec;
    };

    /* ---------- periods ---------- */
    A.getPeriod = async key => (await db.get('accountingPeriods', key)) || null;
    A.statusOf = async key => { const p = await A.getPeriod(key); return p ? p.Status : 'Open'; };
    A.isClosed = async key => (await A.statusOf(key)) === 'Closed';
    A.ensurePeriod = async function (key, user, why = '') {
      let p = await A.getPeriod(key);
      if (p) return p;
      p = { PeriodKey: key, PeriodName: periodName(key), ...periodBounds(key), Status: 'Open', OpenedAt: nowIso(), OpenedBy: user || 'system', History: [] };
      await db.put('accountingPeriods', p);
      await A.log({ user, action: 'Month opened', period: key, description: why || `فتح الفترة المحاسبية ${periodName(key)}` });
      return p;
    };
    A.listPeriods = async function (patients) {
      const map = new Map((await db.all('accountingPeriods')).map(p => [p.PeriodKey, p]));
      (patients || []).forEach(p => { const k = p.PeriodKey || periodKeyOf(p.DT); if (k && !map.has(k)) map.set(k, { PeriodKey: k, PeriodName: periodName(k), ...periodBounds(k), Status: 'Open', virtual: true }); });
      return [...map.values()].sort((a, b) => b.PeriodKey.localeCompare(a.PeriodKey));
    };

    /* ---------- patient numbering ---------- */
    /** Allocate the next monthly number atomically and create the patient in the same transaction. */
    A.registerPatient = async function (rec, user, { today } = {}) {
      const key = periodKeyOf(rec.DT);
      if (!/^\d{4}-\d{2}$/.test(key)) throw new Error('تاريخ الفحص غير صالح');
      const period = await A.getPeriod(key);
      if (period && period.Status === 'Closed') throw new Error(`الشهر ${periodName(key)} مغلق محاسبياً — لا يمكن تسجيل مرضى فيه الا بعد اعادة فتحه من قبل المدير`);
      await A.ensurePeriod(key, user);
      const stamp = nowIso();
      const created = await db.allocatePatient(key, n => ({
        ...rec, PID: pidFor(key, n), PeriodKey: key, MonthlyNumber: n, CreatedAt: stamp, CreatedBy: user,
      }));
      const curKey = periodKeyOf(today || new Date().toISOString().slice(0, 10));
      if (key < curKey) {
        await A.log({ user, action: 'Patient added to historical period', period: key, recordId: created.PID, description: `تسجيل مريض بتاريخ سابق (${rec.DT}) رقم شهري ${created.MonthlyNumber}` });
      }
      return created;
    };

    /** Validate an edit of an existing patient (never allocates a new number). Returns list of changed fields. */
    // fields of the medical report itself (allowed in a closed month when settings permit)
    const REPORT_FIELDS = ['RTXT', 'State', 'PRINTDATE', 'PRINTTIME', 'SignatureImg', 'SignerName', 'SignerTitle', 'SignedBy', 'SignedAt', 'ReportBy', 'PdfSavedAt', 'SentAt'];
    const FIN_FIELDS = ['PRICE', 'PAID', 'TestType', 'Contrast', 'DT', 'Testeer', 'Dname'];
    A.checkEdit = async function (oldRec, newRec, { reportOnly = false } = {}) {
      const key = oldRec.PeriodKey || periodKeyOf(oldRec.DT);
      if (periodKeyOf(newRec.DT) !== key) throw new Error('لا يمكن نقل المريض الى شهر آخر بعد التسجيل (للحفاظ على الترقيم الشهري). يمكن تغيير اليوم ضمن نفس الشهر فقط.');
      if (newRec.PID !== oldRec.PID || (oldRec.MonthlyNumber != null && newRec.MonthlyNumber !== oldRec.MonthlyNumber)) throw new Error('لا يمكن تغيير رقم المريض');
      const period = await A.getPeriod(key);
      const changed = Object.keys({ ...oldRec, ...newRec }).filter(k => !k.startsWith('_') && !['UpdatedAt', 'UpdatedBy'].includes(k) && JSON.stringify(oldRec[k]) !== JSON.stringify(newRec[k]));
      if (period && period.Status === 'Closed') {
        const s = settings();
        const allowed = reportOnly && s.allowReportsInClosedPeriod !== false && changed.every(k => REPORT_FIELDS.includes(k));
        if (!allowed) throw new Error(`سجل هذا المريض ضمن شهر مغلق (${periodName(key)}) وهو للقراءة فقط. يجب اعادة فتح الشهر من قبل المدير لتعديله.`);
      }
      return { changed, financial: changed.filter(k => FIN_FIELDS.includes(k)), period };
    };
    A.logEdit = async function (oldRec, newRec, user, info) {
      if (!info.changed.length) return;
      const key = oldRec.PeriodKey || periodKeyOf(oldRec.DT);
      const onlyReport = info.changed.every(k => REPORT_FIELDS.includes(k));
      if (onlyReport && !(info.period && info.period.Status === 'Closed')) return; // routine report saves are not audit noise
      await A.log({ user, action: onlyReport ? 'Report changed in closed period' : 'Patient record changed', period: key, recordId: oldRec.PID, description: `الحقول: ${info.changed.join(', ')}` });
      if (info.financial.length && info.period && (info.period.Status === 'Reopened' || info.period.ArchiveID)) {
        await A.log({ user, action: 'Financial correction', period: key, recordId: oldRec.PID,
          description: info.financial.map(k => `${k}: ${oldRec[k] ?? ''} ← ${newRec[k] ?? ''}`).join(' | ') });
      }
    };

    /* ---------- summaries ---------- */
    A.inPeriod = (patients, key) => patients.filter(p => (p.PeriodKey || periodKeyOf(p.DT)) === key);
    A.inRange = (patients, from, to) => patients.filter(p => (!from || p.DT >= from) && (!to || p.DT <= to));

    A.summarize = function (rows, { trackPayments = false } = {}) {
      const add = (m, k, p) => { k = k || '-'; m[k] = m[k] || { n: 0, s: 0 }; m[k].n++; m[k].s += +p.PRICE || 0; };
      const byType = {}, byContrast = {}, byTypeContrast = {}, byOperator = {}, byDoctor = {}, byDay = {};
      let total = 0, completed = 0, collected = 0, outstanding = 0, paidRecorded = 0;
      for (const p of rows) {
        const price = +p.PRICE || 0; total += price;
        if (p.State === 'Completed') completed++;
        add(byType, (p.TestType || '').toUpperCase(), p); add(byContrast, p.Contrast, p); add(byTypeContrast, `${(p.TestType || '').toUpperCase()} ${p.Contrast || ''}`.trim(), p);
        add(byOperator, p.Testeer, p); add(byDoctor, (p.Dname || '').trim(), p); add(byDay, p.DT, p);
        if (trackPayments && p.PAID !== '' && p.PAID != null) { paidRecorded++; collected += +p.PAID || 0; outstanding += Math.max(0, price - (+p.PAID || 0)); }
      }
      return {
        TotalPatients: new Set(rows.map(p => (p.PName || '').trim() + '|' + (p.PHONE || '').trim())).size,
        TotalExaminations: rows.length,
        CompletedReports: completed,
        PendingReports: rows.length - completed,
        TotalMRI: (byType.MRI || { s: 0 }).s,
        TotalCT: (byType.CT || { s: 0 }).s,
        TotalRevenue: total,
        AverageRevenue: rows.length ? Math.round((total / rows.length) * 100) / 100 : 0,
        TotalCollected: trackPayments ? collected : null,
        OutstandingBalance: trackPayments ? outstanding : null,
        PaymentsRecorded: trackPayments ? paidRecorded : null,
        RevenueBreakdown: { byType, byContrast, byTypeContrast },
        ExaminationBreakdown: Object.fromEntries(Object.entries(byTypeContrast).map(([k, v]) => [k, v.n])),
        OperatorBreakdown: byOperator,
        DoctorBreakdown: byDoctor,
        DailyBreakdown: byDay,
      };
    };

    A.compare = function (a, b) {
      const keys = ['TotalExaminations', 'TotalPatients', 'CompletedReports', 'PendingReports', 'TotalMRI', 'TotalCT', 'TotalRevenue', 'AverageRevenue'];
      return keys.map(k => ({ key: k, a: a[k] || 0, b: b[k] || 0, diff: (b[k] || 0) - (a[k] || 0), pct: a[k] ? Math.round((((b[k] || 0) - a[k]) / a[k]) * 1000) / 10 : null }));
    };

    /* ---------- pre-closing checks ---------- */
    A.preCloseChecks = async function (key, allPatients, today) {
      const out = [];
      const add = (level, code, message, items = []) => out.push({ level, code, message, items });
      const period = await A.getPeriod(key);
      if (period && period.Status === 'Closed') add('critical', 'already-closed', 'هذا الشهر مغلق مسبقاً');
      const rows = A.inPeriod(allPatients, key);
      if (!rows.length) add('warning', 'empty', 'لا يوجد مرضى مسجلون في هذا الشهر');
      const pidCount = new Map(); allPatients.forEach(p => pidCount.set(p.PID, (pidCount.get(p.PID) || 0) + 1));
      const dupPid = [...pidCount].filter(([, c]) => c > 1).map(([pid]) => pid);
      if (dupPid.length) add('critical', 'dup-pid', 'تسلسلات مرضى (PID) مكررة', dupPid);
      const mn = new Map(); rows.forEach(p => { if (p.MonthlyNumber != null) mn.set(p.MonthlyNumber, [...(mn.get(p.MonthlyNumber) || []), p.PID]); });
      const dupMn = [...mn].filter(([, l]) => l.length > 1);
      if (dupMn.length) add('critical', 'dup-monthly', 'ارقام شهرية مكررة داخل الشهر', dupMn.map(([n, l]) => `${n}: ${l.join(', ')}`));
      const mismatch = allPatients.filter(p => p.PeriodKey && p.DT && p.PeriodKey !== periodKeyOf(p.DT) && (p.PeriodKey === key || periodKeyOf(p.DT) === key));
      if (mismatch.length) add('critical', 'period-mismatch', 'مرضى تاريخ فحصهم لا يطابق الفترة المحاسبية المسجلة', mismatch.map(p => p.PID));
      const noNum = rows.filter(p => p.MonthlyNumber == null || !p.PeriodKey);
      if (noNum.length) add('critical', 'no-number', 'مرضى بدون رقم شهري او فترة (يجب تشغيل الترحيل)', noNum.map(p => p.PID));
      const noPrice = rows.filter(p => p.PRICE === '' || p.PRICE == null || isNaN(+p.PRICE));
      if (noPrice.length) add('warning', 'missing-price', 'مرضى بدون سعر', noPrice.map(p => p.PID));
      const zero = rows.filter(p => +p.PRICE === 0);
      if (zero.length) add('info', 'zero-price', 'مرضى بسعر صفر (مجاني؟)', zero.map(p => p.PID));
      const incomplete = rows.filter(p => !String(p.PName || '').trim() || !p.TestType);
      if (incomplete.length) add('warning', 'incomplete', 'سجلات ناقصة (اسم او نوع فحص)', incomplete.map(p => p.PID));
      const pending = rows.filter(p => p.State !== 'Completed');
      if (pending.length) add('warning', 'pending', `${pending.length} تقرير بانتظار الكتابة`, pending.map(p => p.PID));
      if (today && today <= periodBounds(key).EndDate) add('warning', 'month-not-ended', 'الشهر لم ينته بعد — بعد الاغلاق لن يمكن تسجيل مرضى بتاريخ ضمن هذا الشهر الا باعادة فتحه');
      return out;
    };

    /* ---------- snapshot ---------- */
    const SNAP_FIELDS = ['PID', 'MonthlyNumber', 'DT', 'PName', 'PAGE', 'PHONE', 'Dname', 'TestType', 'Contrast', 'PRICE', 'PAID', 'Testeer', 'NUSER', 'State', 'Notess'];
    A.snapshotRows = rows => rows.slice().sort((a, b) => a.PID - b.PID).map(p => SNAP_FIELDS.map(f => (p[f] == null ? '' : p[f])));
    A.SNAP_FIELDS = SNAP_FIELDS;
    const canonical = (summary, rows) => JSON.stringify({ fields: SNAP_FIELDS, rows, summary: {
      TotalExaminations: summary.TotalExaminations, TotalRevenue: summary.TotalRevenue, TotalMRI: summary.TotalMRI, TotalCT: summary.TotalCT,
      CompletedReports: summary.CompletedReports, PendingReports: summary.PendingReports } });
    A.verifyArchive = async function (arch) {
      const h = await hash(canonical(arch, arch.Snapshot));
      return h === arch.SnapshotHash && arch.Snapshot.length === arch.RecordCount;
    };

    /* ---------- closing ---------- */
    A.closeMonth = async function (key, user, { today, backup, trackPayments = false, onStep = () => {} } = {}) {
      onStep('checks');
      const all = await db.all('patients');
      const checks = await A.preCloseChecks(key, all, today);
      const critical = checks.filter(c => c.level === 'critical');
      if (critical.length) throw Object.assign(new Error('فشلت فحوصات ما قبل الاغلاق: ' + critical.map(c => c.message).join('، ')), { checks });
      await A.ensurePeriod(key, user);

      onStep('backup');
      let backupId = null;
      if (backup) { backupId = await backup(`قبل اغلاق ${periodName(key)}`); if (!backupId) throw new Error('فشل انشاء النسخة الاحتياطية — لم يتم الاغلاق'); }

      onStep('snapshot');
      const rows = A.inPeriod(all, key);
      const summary = A.summarize(rows, { trackPayments });
      const snap = A.snapshotRows(rows);
      const prev = (await db.all('monthlyArchives')).filter(a => a.PeriodKey === key);
      const version = prev.reduce((m, a) => Math.max(m, a.SnapshotVersion || 0), 0) + 1;
      const arch = {
        ArchiveID: `${key}-v${version}`, PeriodKey: key, PeriodName: periodName(key), ...periodBounds(key),
        ClosedAt: nowIso(), ClosedBy: user, ...summary, RecordCount: rows.length, SnapshotVersion: version,
        Snapshot: snap, SnapshotFields: SNAP_FIELDS, BackupID: backupId, Status: 'Writing', Superseded: false,
      };
      arch.SnapshotHash = await hash(canonical(summary, snap));
      await db.put('monthlyArchives', arch);

      onStep('verify');
      const reread = await db.get('monthlyArchives', arch.ArchiveID);
      const ok = reread && await A.verifyArchive(reread);
      const periodNow = await A.getPeriod(key);
      if (!ok || (periodNow && periodNow.Status === 'Closed')) {
        await db.del('monthlyArchives', arch.ArchiveID);
        throw new Error(!ok ? 'فشل التحقق من سلامة لقطة الاغلاق — لم يتم الاغلاق' : 'تم اغلاق هذا الشهر من جهاز آخر');
      }
      reread.Status = 'Final';
      await db.put('monthlyArchives', reread);
      for (const old of prev) if (!old.Superseded) await db.put('monthlyArchives', { ...old, Superseded: true, SupersededBy: arch.ArchiveID });
      await A.log({ user, action: 'Closing snapshot generated', period: key, recordId: arch.ArchiveID, description: `نسخة ${version}، ${rows.length} سجل، بصمة ${arch.SnapshotHash.slice(0, 12)}…` });

      onStep('close');
      const p = await A.getPeriod(key);
      p.Status = 'Closed'; p.ClosedAt = arch.ClosedAt; p.ClosedBy = user; p.ArchiveID = arch.ArchiveID;
      p.History = [...(p.History || []), { action: 'Closed', at: arch.ClosedAt, by: user, archive: arch.ArchiveID }];
      await db.put('accountingPeriods', p);
      await A.log({ user, action: 'Month closed', period: key, recordId: arch.ArchiveID, description: `المبلغ المفوتر ${summary.TotalRevenue}، الفحوصات ${summary.TotalExaminations}` });
      await A.ensurePeriod(nextPeriod(key), user, `بدء فترة جديدة بعد اغلاق ${periodName(key)}`);
      return { archive: reread, checks };
    };

    A.reopenMonth = async function (key, user, reason) {
      if (!reason || !reason.trim()) throw new Error('يجب ذكر سبب اعادة الفتح');
      const p = await A.getPeriod(key);
      if (!p || p.Status !== 'Closed') throw new Error('الشهر غير مغلق');
      const at = nowIso();
      p.Status = 'Reopened'; p.ReopenedAt = at; p.ReopenedBy = user; p.ReopenReason = reason;
      p.History = [...(p.History || []), { action: 'Reopened', at, by: user, reason }];
      await db.put('accountingPeriods', p);
      await A.log({ user, action: 'Month reopened', period: key, recordId: p.ArchiveID, description: `السبب: ${reason}` });
      return p;
    };

    /** Compare live records against the archived snapshot (detect changes after closing) */
    A.diffWithSnapshot = function (arch, livePatients) {
      const live = new Map(A.inPeriod(livePatients, arch.PeriodKey).map(p => [p.PID, p]));
      const out = { changed: [], missing: [], added: [] };
      const idx = arch.SnapshotFields.indexOf('PID');
      const seen = new Set();
      for (const row of arch.Snapshot) {
        const pid = row[idx]; seen.add(pid);
        const p = live.get(pid);
        if (!p) { out.missing.push(pid); continue; }
        const diffs = arch.SnapshotFields.filter((f, i) => String(p[f] == null ? '' : p[f]) !== String(row[i]) && f !== 'State');
        if (diffs.length) out.changed.push({ PID: pid, fields: diffs });
      }
      for (const pid of live.keys()) if (!seen.has(pid)) out.added.push(pid);
      return out;
    };

    /* ---------- migration of legacy records (idempotent) ---------- */
    A.migratePatients = async function (user) {
      const all = await db.all('patients');
      const byPeriod = new Map();
      all.forEach(p => { const k = p.PeriodKey || periodKeyOf(p.DT) || ''; if (!byPeriod.has(k)) byPeriod.set(k, []); byPeriod.get(k).push(p); });
      const updates = []; const counters = [];
      for (const [key, rows] of byPeriod) {
        if (!/^\d{4}-\d{2}$/.test(key)) continue;
        rows.sort((a, b) => a.PID - b.PID);
        const used = new Set(rows.filter(p => p.MonthlyNumber != null).map(p => p.MonthlyNumber));
        let max = Math.max(0, ...used);
        for (const p of rows) {
          if (p.PeriodKey && p.MonthlyNumber != null) continue;
          let n = p.MonthlyNumber;
          if (n == null) { n = legacyMonthlyNumber(p.PID, key); if (n == null || used.has(n)) n = max + 1; }
          used.add(n); max = Math.max(max, n);
          updates.push({ ...p, PeriodKey: key, MonthlyNumber: n });
        }
        const cur = await db.get('sequenceCounters', key);
        if (!cur || (cur.Last || 0) < max) counters.push({ PeriodKey: key, Last: max, UpdatedAt: nowIso() });
      }
      if (updates.length) await db.bulkPut('patients', updates);
      if (counters.length) await db.bulkPut('sequenceCounters', counters);
      for (const key of byPeriod.keys()) if (/^\d{4}-\d{2}$/.test(key)) await A.ensurePeriod(key, user || 'migration', 'انشاء الفترة اثناء ترحيل البيانات القديمة');
      return { updated: updates.length, periods: byPeriod.size, total: all.length };
    };

    return A;
  }

  window.RW_Accounting = { createAccounting, periodKeyOf, periodName, periodBounds, nextPeriod, prevPeriod, pidFor, MONTHS_AR };
})();
