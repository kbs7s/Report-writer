# نظام كتابة التقارير — Shifaa Medical Report Writer

This is the radiology reporting and patient accounting system for Al-Shifa Private Hospital. It replaced `ReportWriting.accdb`.

**The app is a single file, [`report_writing.html`](report_writing.html).** Open it by double-clicking it in Chrome or Edge, or host it to get the installable PWA. It works offline. Data is stored in the browser's IndexedDB, and Firebase/Firestore sync is optional.

## What it does

| Area | Features |
|---|---|
| Roles | **Admin**: everything. **Member (مستخدم)**: only register patients (and print the receipt), write/print reports (today's list), search old reports (including report text), and change their own password. Members can't open the patient list, edit patient data, see accounting, the archive or admin tools — blocked in the menu, the links and the router |
| Patients | Registration with automatic pricing, validation, duplicate-patient warning, and a monthly number (restarts at 1 every month) next to the permanent PID |
| Report editor | Three-panel workspace (each side panel can be hidden, or both with "⇔ توسيع مساحة الكتابة"; the editor fills the screen height); highlighter with 6 preset colours plus any custom colour, (patient, editor, assistant/A4 preview), fonts and sizes, colours, highlighter, bold/italic/underline/strikethrough, superscript/subscript, paragraph styles (headings, highlighted note), line spacing, UPPER/lower/Title case, alignment, indent, lists, per-paragraph RTL/LTR, insert menu (tables with add/delete row and column, divider, page break, date/time, measurement, report section headings such as FINDINGS / IMPRESSION), special symbols (° ± × µ ≤ ≥ → …), editor zoom, clear all, undo/redo, find and replace, clean paste, word/character/paragraph counts, autosave, full-screen mode, keyboard shortcuts (Ctrl+S/P/F/H/Y, Ctrl+. opens the correction menu) |
| Writing assistant | Offline medical spell-checking with red/orange/dotted underlines and a right-click correction menu. Also checks spacing and punctuation, repeated words and sentences, empty sections, `**` placeholders, unfinished sentences, short reports, inconsistent terminology and possibly contradictory statements. Nothing is changed without a click, and there is a final review before printing |
| Medical dictionary | Bundled SCOWL English list (73k words), a radiology lexicon (~1,400 terms) and known misspellings. Learns from saved reports and from accepted corrections. Learned words wait for admin approval and frequency alone never approves a word. Admins can search, add, edit, delete, approve and reject entries, import/export, see the most frequent words, view correction history, review personal dictionaries, re-learn and reset |
| Accounting | Daily, monthly and annual summaries, plus comparison of two months. Breakdowns by exam, contrast, operator and doctor. Printable statements and CSV export. Amounts are **billed** amounts; payments received are recorded only if you turn on "تسجيل المبالغ المستلمة" |
| Month closing & archive | Manual closure with pre-close checks and a summary to confirm. An automatic backup is taken first, then a SHA-256-sealed snapshot is saved and verified. The month becomes read-only and the next month starts. Reopening is audited and requires a reason; closing again creates a new snapshot version. Archive pages show the summary, patients, reports and receipts, a "changed since closing" diff, a printable statement, and CSV/JSON export |
| Audit & backups | Activity log (month opened/closed/reopened, snapshots, financial corrections, record edits, exports and restores). Backup history inside the browser that skips identical backups. Import shows a preview and validates the file; merging keeps the newer record; full replace takes an automatic backup first |
| Firebase | Every store syncs. Monthly numbers are allocated in a Firestore transaction. Saves check record revisions so a stale copy can't overwrite a newer one. Uploads and downloads skip records that are newer on the target. A badge shows connected / offline / syncing |

## Roles

| Role | Can do |
|---|---|
| **خدمة النظام (Service)** | Everything, including Firebase/sync and server settings, plus the maintenance page. **Created only in Firebase Console**, never inside the app (see below). |
| **مدير (Admin / manager)** | Everything except Firebase and server settings, and cannot see service accounts. The first account on a fresh install is a manager. Until a service account has logged in once, the manager keeps the Firebase page so the first link can be made. |
| **مستخدم (Member)** | Register patients and print receipts, write/sign/print/PDF/send reports, search old reports, manage own signature, change password. |

## Print templates (ادوات ← قوالب الطباعة)

Report and invoice/receipt layouts are fully editable:
- paper size (A4/A5/Letter/80 mm thermal), orientation, margins and page numbers
- header (hospital image, text + logo, or none for pre-printed paper) and footer (image, text or none)
- title, and which patient fields appear (labels and order editable; table or line layout, 1–4 columns)
- report font/size/spacing, signature (source, label, name, title, fixed image, date), photo grid, receipt closing text
- colours, fonts, watermark and advanced CSS

There are 7 built-in templates (4 report, 3 invoice), which can be edited and restored to the original. You can add new templates at any time (new, duplicate, import/export JSON) and choose a default per type. The report editor also lets you pick a template per print. Templates are stored as `settings` rows `tpl:<id>` and sync like other data.

## Photos, PDF, signatures and sending

- **Photos:** add from file or paste into the editor. They are compressed to under about 900 KB each and stored in `attachments`. Each photo has a caption and a "print" switch, and prints in the template's grid.
- **PDF:** the page is rendered by the browser itself (HTML → SVG → canvas), so Arabic and mixed text match the preview exactly. Pages break at blank lines, the footer and page numbers repeat, and the PDF is written by an included writer with no library and no internet. It is saved into a chosen folder on the computer (one sub-folder per month; Chrome/Edge desktop) or downloaded. It can also be saved automatically on every print.
- **Signatures:** each user can draw or upload a signature and set the name and title shown in the signature ("توقيعي"). A live signature (mouse/pen/finger) can be drawn on any report; it is stored on that report with the signer's name and time.
- **Sending to the patient:** the system share sheet attaches the PDF directly (WhatsApp/Telegram/e-mail, where the browser supports file sharing). Otherwise WhatsApp opens on the patient's number (Iraqi numbers → 964…) with an editable message containing the patient, the exam, the referring doctor and the signing doctor, and the PDF is downloaded so you can attach it.

## Reference library (MRI · CT · US · X-RAY)

- **Exam types:** MRI, CT, US and X-RAY. US and X-RAY are added once to existing installations; set their prices in Settings.
- **Built-in references:** 52 editable reports (MRI 20, CT 11, US 11, X-RAY 10), covering normal studies and common findings, written as TECHNIQUE / FINDINGS / IMPRESSION. They are starting points to adapt, not diagnoses.
- **Every saved report is added automatically:** one entry per report, updated when the report changes, **without patient name or phone**. Each entry keeps the modality, contrast, auto-detected body region and age group. All earlier reports are added once on first start. This can be switched off in Settings.
- **In the report editor:** the **📚 المرجع** tab opens on the patient's modality and region. It offers search, favourites, frequently used sentences (insert at the cursor), and whole reports (replace or append). Usage counts push the most useful references up.
- **Library page (المكتبة المرجعية):** filter by modality, region and source, and view, copy or favourite entries. Managers can also add, edit, delete, import/export, and re-scan saved reports. Members can read only.
- **Sync:** stored in the synced `referenceReports` store, so with Firebase connected every device shares one growing library.

### Writing by sentences (the default way to write)

Instead of starting from a whole draft report, the report is built sentence by sentence:
- **Side panel "✍ الجمل والمرجع"**: every sentence from the library and from saved reports appears once, with how often it was used. The panel filters by exam type and region, and by section: technique / findings / impression. Ranking uses frequency plus your own use, so the sentences you pick most move to the top. Click a sentence to add it as a new line; Shift+click inserts it at the cursor.
- **Completion while typing**: type a few letters of a sentence (e.g. `mild disc deh`) and matching sentences appear. **Tab** inserts the highlighted one, ↑↓ choose, Esc closes. It only shows at the end of a line, and it can be switched off in the panel.
- **Region**: the region follows the title line (`MRI LUMBOSACRAL SPINE` → spine) until you pick one yourself.
- **Whole reports** are still available under **"📄 تقارير كاملة"**. "عرض الجمل" opens a report as separate sentences, so you can take just one.

Engine: `RW_Library.sentencesOf / sentenceBank / rankSentences / completeSentence`. Patient history lines (Clinical information, Examination, Age) are not turned into sentences. With the department's 3,280 reports the MRI bank holds 9,065 sentences; the panel opens in about 0.35 s and completion is immediate.

### Importing a large collection of earlier reports

On the library page, **استيراد** accepts a raw collection (`[{PID, date, TestType, RTXT}]`, e.g. `RTXT_all.json`) or a library export. Before anything is saved, a preview shows the counts.

The import works in four steps:
1. **Cleaning:** fixes spaces before punctuation, missing spaces after it, `,,`/`..`, repeated words (`fluid-fluid level` is kept), and `&` spacing. Only misspellings listed as *certain* are corrected (`RW_LEXICON.safeCorrections`); ambiguous ones (e.g. `abd`) stay suggestions.
2. **De-duplication:** exact copies are removed, and near copies (MinHash, ≥90 % word-trigram similarity) are merged. Each entry keeps how many times it occurred and the PIDs.
3. **Classification:** the modality is inferred from the text when the label is wrong, and the region from the title line.
4. **Learning:** the dictionary learns from the result. Re-importing the same file adds nothing.

Tested with the department's 3,928 reports: 3,280 entries, about 2 s in the browser. The patient reports themselves are never modified.

## Database (IndexedDB `report-writer`, version 5)

The upgrade from v1 only **adds** stores, so existing records are never cleared:
`monthlyArchives, accountingPeriods, sequenceCounters, activityLog, dictionaryWords, dictionaryCorrections, medicalTerms, userDictionary, learningStatistics, reportQualityHistory, backups` (v2) and `outbox, syncState, syncConflicts` (v3, for sync), `attachments, localFiles` (v4), `referenceReports` (v5). `backups`, `learningStatistics` and the sync stores stay on the device.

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
src/templates.js  pdf.js  sync.js               print templates, PDF export/sharing, Firebase sync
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
node tests/sync.test.js
```
```bash
node tests/templates.test.js
```
```bash
node tests/library.test.js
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

## Firebase: multi-device sync with full offline work

Sync is **local-first**. Each computer always works on its own database (IndexedDB), with or without internet. Every change is saved locally together with an *outbox* entry, in the same transaction. When internet is available the app:
1. uploads the outbox
2. downloads changes made on other devices (server-timestamp cursor), including deletions (tombstones in `_deleted`)
3. resolves edits made on two devices by keeping the newer one. The other version is saved in **ادوات النظام ← Firebase ← تعارضات المزامنة**, where it can be restored, so nothing is lost silently.

Monthly numbers are allocated in a Firestore transaction when online. A patient registered during an outage gets a provisional number and a unique 15-digit provisional PID; duplicates are flagged before the month can be closed. The status badge shows `Firebase ✓ متزامن`, `جاري المزامنة`, or `غير متصل · N بانتظار الرفع`.

### خطوات فتح المشروع (مرة واحدة)
1. افتح console.firebase.google.com ← **Add project** ← اسم مثل `shifaa-reports` ← (يمكن ايقاف Analytics) ← Create.
2. **Build ← Firestore Database ← Create database** ← اختر موقعاً قريباً (لا يتغير لاحقاً) ← Production mode.
3. **Build ← Authentication ← Sign-in method** ← فعّل **Email/Password** ← تبويب **Users ← Add user**: حساب المزامنة (مثل `reports@...`) مع كلمة سر قوية.
4. ⚙ **Project settings ← Your apps ← Web `</>`** ← Register app ← انسخ `firebaseConfig`.
5. **Firestore ← Rules** ← الصق القواعد التي يولدها البرنامج (او `firebase/firestore.rules` بعد وضع بريدك) ← Publish.
6. في البرنامج: **ادوات النظام ← Firebase** ← الصق الاعدادات + البريد + كلمة السر ← **ربط وتفعيل المزامنة**.
7. على كل جهاز آخر: افتح `report_writing.html` ← **ربط هذا الجهاز بمشروع Firebase موجود** ← تنزل البيانات ← ادخل بحسابك المعتاد.

### Publishing on Firebase Hosting (optional, recommended)

```bash
python3 tools/make_deploy.py <project-id> <sync-email>
```

This builds `deploy/` and `deploy.zip`, which contain:
- `public/`: the app, the PWA manifest and the service worker. The service worker version is derived from the build, so devices update.
- `firebase.json`, `.firebaserc` and `firestore.rules`, the rules limited to the sync e-mail.

To publish, run these from inside `deploy/`:

```bash
npm i -g firebase-tools
```

```bash
firebase login
```

```bash
firebase deploy
```

The app is then served at `https://<project-id>.web.app` and can be installed. When opened from Hosting, the connection form fills in `firebaseConfig` from `/__/firebase/init.json`, so each device only needs the sync e-mail and password.

The sync password is never stored by the app; Firebase keeps the signed-in session on the device. The free Spark plan (50k reads, 20k writes per day, 1 GB) is normally enough for one clinic. Per-device data (backups, learning statistics, the outbox) is never uploaded.

## Login, hidden maintenance account, error notifications

- **Login:** the user name is typed; no list of accounts is shown and the last user is not remembered.
- **Maintenance (Service) account:** invisible to everyone else. It does not appear in the users list or in the login and audit logs of managers and members. The URL `#maintenance` redirects other roles home without any hint that the page exists.
- **«الصيانة والاخطاء» page:** for the Service account only. It shows:
  - device status: build stamp, database, sync, offline mode, storage use and protection, record counts, login lockout
  - maintenance tools: protect storage, sync now, unlock login, re-learn the dictionary, update the app, and links to Firebase, backup and users
  - **error notifications:** JS errors, failed promises, page errors, sync errors and error messages shown to users. They are kept per device (last 300) and can be exported or cleared. A menu badge shows new errors, and the Service account is alerted on login.

## Creating the service account (Firebase Console only)

For security, the service account cannot be created inside the app.
1. **Authentication → Users → Add user:** enter an e-mail and a password, then copy the **UID**.
2. **Firestore → collection `users`:** add a document whose ID is that UID, with these fields:

| Field | Type | Value |
|---|---|---|
| name | string | الدعم الفني |
| email | string | the e-mail from step 1 |
| role | string | service |
| active | boolean | true |
| status | string | active |

3. **Log in** by typing the e-mail in the user-name box. This needs internet.
   - The app signs in through a separate Firebase app instance, so the device's sync session is untouched, and checks the document.
   - It then opens with full permissions plus the maintenance page.
   - The service session is not restored after a reload.
   - Setting `active` to false or `status` to anything else blocks the account immediately, both in the app and in the Firestore rules.

The Firestore rules (`tools/make_deploy.py` and the in-app generator) work as follows:
- `users/{uid}`: an account may read only its own document. Nobody can write to it except from the Console.
- Every other collection is open to the sync e-mail and to active service accounts. Employee accounts sync in `appUsers`, not `users`.
- Tested on the Firestore emulator with `tests/firestore-rules.emulator.js`: 17 checks, including that a stranger, an inactive or suspended account, and the sync account itself cannot create a service account.

## Security

Tested with attack payloads in Chromium (`tests/templates.test.js` plus the browser suite).

| Area | Protection |
|---|---|
| Report HTML (typed, pasted, synced, imported) | Allowlist sanitizer: only formatting tags and attributes pass. No event handlers. Links must be http(s), mailto or tel; images must be `data:image` or http(s); `style` may not contain `url()` or `expression`. 27 XSS/mXSS payloads were tested and all were blocked, including `java&#9;script:`, SVG/MathML, `<base>`, `<noscript>` mXSS and `srcdoc`. |
| Print templates (editable, importable, synced) | Every value that ends up in CSS or an attribute is coerced to its expected type: number, colour, font, alignment, or image (`data:image` only). Custom CSS can no longer close `<style>`. |
| Passwords | PBKDF2-SHA256, 150,000 iterations, random 16-byte salt, constant-time comparison. Old SHA-256 hashes are upgraded on the next login. New passwords need at least 6 characters and cannot be a common password. |
| Login | Per-device lockout: 5 wrong passwords lock the login for 30 s, doubling every 5 more failures up to 15 min. Every attempt is written to the audit log. |
| Firebase | Sync is refused while any account still uses a default password (1234 / 123456). Firestore rules allow only the sync e-mail. The sync password is never stored. |
| Hosting (`tools/make_deploy.py`) | CSP (`object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'`, scripts only from self and gstatic), `X-Frame-Options: DENY`, `nosniff`, `no-referrer`, and a Permissions-Policy. |

What still depends on the clinic:
- **Firebase console, Authentication → Settings → User actions:** turn off *Enable create (sign-up)*, so nobody can register new accounts with the public API key. Also turn on *Email enumeration protection*.
- **Device security:** roles are enforced by the app on each device, not by the server, because one shared sync account is used. Someone with full access to a synced device and the browser developer tools can read the local data. Protect each computer with a Windows password, a screen lock and BitLocker.
- **Backup files:** these contain patient data, so keep them in a protected place.

## Known limitations

- **PDF text:** PDF pages are images (exact look, Arabic included), so text in the PDF is not selectable or searchable. The printed report itself is normal text.
- **Sending:** a WhatsApp link cannot attach a file, so on browsers without file sharing the PDF is downloaded and attached by hand. Fully automatic sending would need the WhatsApp Business API with a server and a paid account.
- **Saving to a folder:** this needs Chrome or Edge on a computer. Other browsers download the file instead.

- **Firebase numbering:** guaranteed-unique numbering needs a connection. A patient registered **offline in Firebase mode** gets a provisional monthly number. If two devices took the same number, pre-close checks block closing until the admin re-numbers the provisional records (one click). In local mode numbering is always atomic.
- **Firebase conflicts:** "newer wins" uses each device's clock, so keep device clocks correct.
- **Arabic spelling:** there is no full Arabic dictionary. Arabic words are only flagged when a differently-spelled variant (ة/ه, ى/ي, hamza forms) exists in the approved vocabulary; other Arabic words are never marked wrong.
- **Inline underlines** use the CSS Custom Highlight API (Chrome/Edge 105+, Safari 17.2+, Firefox 140+). Older browsers still get the full assistant list, just without underlines. The English word list needs `DecompressionStream` (all current browsers); without it, only the medical lexicon is used.
- **Page numbers** on the printed report use CSS `@page` margin boxes (Chrome/Edge 131+).
- **Contradiction detection** is a simple rule ("no X" and an affirmative "X" in the same report). It is a prompt to review, never a diagnosis.
- **Firebase testing:** the sync engine is tested in Node with two simulated devices (`tests/sync.test.js`) and in the browser against an in-page fake Firestore. It has not yet been run against a live Firebase project. The first connection on each device needs internet to load the Firebase library and sign in.

Word list: SCOWL (Spell Checker Oriented Word Lists), Copyright 2000-2011 Kevin Atkinson — permission to use, copy, modify, distribute and sell is granted provided the copyright and permission notice appear in supporting documentation.

### حساب الخدمة بدون انترنت
- بعد اول دخول ناجح بالانترنت على الجهاز، يحفظ الجهاز نسخة مشفّرة (PBKDF2) من كلمة السر، لا كلمة السر نفسها، لمدة 30 يوماً، فيعمل حساب الخدمة بعدها بدون انترنت.
- اذا لم يسبق للحساب دخول بالانترنت على الجهاز تظهر رسالة عربية واضحة بدل خطأ Firebase.
- ايقاف الحساب من Firebase (active=false) يسري على الجهاز عند اول دخول له بالانترنت، او بعد انتهاء الـ 30 يوماً.
- انقطاع الانترنت أثناء المزامنة يظهر كحالة «غير متصل» وليس كخطأ.
