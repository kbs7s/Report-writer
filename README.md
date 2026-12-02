# نظام كتابة التقارير — Shifaa Medical Report Writer

This is the radiology reporting and patient accounting system for Al-Shifa Private Hospital. It replaced `ReportWriting.accdb`.

**The app is a single file, [`report_writing.html`](report_writing.html).** Open it by double-clicking it in Chrome or Edge, or host it to get the installable PWA. It works offline. Data is stored in the browser's IndexedDB, and Firebase/Firestore sync is optional.

## What it does

| Area | Features |
|---|---|
| Roles | **Admin**: everything. **Member (مستخدم)**: only register patients (and print the receipt), write/print reports (today's list), search old reports (including report text), and change their own password. Members can't open the patient list, edit patient data, see accounting, the archive or admin tools — blocked in the menu, the links and the router |
| Patients | Registration with automatic pricing, validation, duplicate-patient warning, and a monthly number (restarts at 1 every month) next to the permanent PID |
| Report editor | Three-panel workspace (patient, editor, assistant/A4 preview), fonts and sizes, colours, highlighter, bold/italic/underline/strikethrough, superscript/subscript, paragraph styles (headings, highlighted note), line spacing, UPPER/lower/Title case, alignment, indent, lists, per-paragraph RTL/LTR, insert menu (tables with add/delete row and column, divider, page break, date/time, measurement, report section headings such as FINDINGS / IMPRESSION), special symbols (° ± × µ ≤ ≥ → …), editor zoom, clear all, undo/redo, find and replace, clean paste, word/character/paragraph counts, autosave, full-screen mode, keyboard shortcuts (Ctrl+S/P/F/H/Y, Ctrl+. opens the correction menu) |
| Writing assistant | Offline medical spell-checking with red/orange/dotted underlines and a right-click correction menu. Also checks spacing and punctuation, repeated words and sentences, empty sections, `**` placeholders, unfinished sentences, short reports, inconsistent terminology and possibly contradictory statements. Nothing is changed without a click, and there is a final review before printing |
| Medical dictionary | Bundled SCOWL English list (73k words), a radiology lexicon (~1,400 terms) and known misspellings. Learns from saved reports and from accepted corrections. Learned words wait for admin approval and frequency alone never approves a word. Admins can search, add, edit, delete, approve and reject entries, import/export, see the most frequent words, view correction history, review personal dictionaries, re-learn and reset |
| Accounting | Daily, monthly and annual summaries, plus comparison of two months. Breakdowns by exam, contrast, operator and doctor. Printable statements and CSV export. Amounts are **billed** amounts; payments received are recorded only if you turn on "تسجيل المبالغ المستلمة" |
| Month closing & archive | Manual closure with pre-close checks and a summary to confirm. An automatic backup is taken first, then a SHA-256-sealed snapshot is saved and verified. The month becomes read-only and the next month starts. Reopening is audited and requires a reason; closing again creates a new snapshot version. Archive pages show the summary, patients, reports and receipts, a "changed since closing" diff, a printable statement, and CSV/JSON export |
| Audit & backups | Activity log (month opened/closed/reopened, snapshots, financial corrections, record edits, exports and restores). Backup history inside the browser that skips identical backups. Import shows a preview and validates the file; merging keeps the newer record; full replace takes an automatic backup first |
| Firebase | Every store syncs. Monthly numbers are allocated in a Firestore transaction. Saves check record revisions so a stale copy can't overwrite a newer one. Uploads and downloads skip records that are newer on the target. A badge shows connected / offline / syncing |

## Database (IndexedDB `report-writer`, version 2)

The upgrade from v1 only **adds** stores, so existing records are never cleared:
`monthlyArchives, accountingPeriods, sequenceCounters, activityLog, dictionaryWords, dictionaryCorrections, medicalTerms, userDictionary, learningStatistics, reportQualityHistory, backups (local only)`.

On first start with old data, the migration:
1. takes a pinned recovery backup (shown under ادوات النظام ← النسخ الاحتياطي)
2. sets `PeriodKey` from the exam date, and `MonthlyNumber` from the last 3 digits of the old `YYMMnnn` PID, so old numbers are kept
3. seeds the medical terms and learns from the existing reports
4. checks that the record counts match, records the result in `settings.migrationLog`, and runs only once

If the check fails, the app keeps working on the untouched data and shows the error.

## Development

```
src/shell.html  styles.css  styles-v2.css      layout & styles
src/db.js                                       storage layer (IndexedDB / Firestore)
src/lexicon.js  spell.js                        medical vocabulary, spelling & quality engine, dictionary/learning
src/accounting.js                               periods, numbering, closing, snapshots, summaries
src/app.js                                      screens
src/assets/  src/data/en-words.txt.gz          images, compressed word list
```

Rebuild the single file:
```bash
python3 tools/build.py
```

Unit tests:
```bash
node tests/spell.test.js
```
```bash
node tests/accounting.test.js
```

Browser acceptance tests (Playwright; they create a v1 database with the original file and then upgrade it):
```bash
node tests/e2e.js
```

Convert the original Access database to an importable backup:
```bash
python3 tools/accdb_to_json.py ReportWriting.accdb backup.json
```

## Firebase setup

1. Create a Firebase project and enable Firestore and Anonymous sign-in.
2. Publish `firebase/firestore.rules`.
3. In the app, go to ادوات النظام ← Firebase and paste the web app's `firebaseConfig`.
4. Upload the local data once.

## Known limitations

- **Firebase:** guaranteed-unique numbering needs a connection. A patient registered **offline in Firebase mode** gets a unique provisional PID and a provisional monthly number. If two devices took the same number, pre-close checks block closing until the admin re-numbers the provisional records (one click). In local mode numbering is always atomic.
- **Arabic spelling:** there is no full Arabic dictionary. Arabic words are only flagged when a differently-spelled variant (ة/ه, ى/ي, hamza forms) exists in the approved vocabulary; other Arabic words are never marked wrong.
- **Inline underlines** use the CSS Custom Highlight API (Chrome/Edge 105+, Safari 17.2+, Firefox 140+). Older browsers still get the full assistant list, just without underlines. The English word list needs `DecompressionStream` (all current browsers); without it, only the medical lexicon is used.
- **Page numbers** on the printed report use CSS `@page` margin boxes (Chrome/Edge 131+).
- **Contradiction detection** is a simple rule ("no X" and an affirmative "X" in the same report). It is a prompt to review, never a diagnosis.
- **Firebase sync** is implemented, but it has not been tested against a live Firebase project.

Word list: SCOWL (Spell Checker Oriented Word Lists), Copyright 2000-2011 Kevin Atkinson — permission to use, copy, modify, distribute and sell is granted provided the copyright and permission notice appear in supporting documentation.
