# كتابة التقارير — Report Writer (PWA)

This is a rebuild of `ReportWriting.accdb` (Al-Shifa Private Hospital radiology report system) as an offline-first
Progressive Web App. It is plain HTML, CSS and JS, with no build step.

- **Local saving:** data is kept in the browser's IndexedDB on the device and works with no internet.
- **Installable:** you can install it as an app on Windows, Android or iOS (manifest + service worker).
- **Firebase ready:** you can switch to Cloud Firestore at any time from *ادوات النظام → Firebase* to sync several devices. Firestore's offline cache keeps it working when the connection drops.

## Access → PWA mapping

| Access object | PWA |
|---|---|
| Table `PDATA` (patients + report) | store `patients` (key `PID`) |
| Table `USERS` | store `users` (passwords are kept as salted SHA-256, not plain text) |
| Table `LoginAudit` | store `audit` |
| Forms `SysLogin` / `SysLoginCheck` | `#login` (logs successful and failed logins) |
| Form `SysHOME` | `#home` |
| Form `DATAIN` (new patient) | `#new`: PID is auto-generated as `YYMM` + sequence (e.g. `2503184`), and the price fills in automatically |
| Form `EDITE` | `#edit/PID` |
| Form `WriteReport` | `#write/PID`: rich-text editor, templates, copy from a previous report |
| Form `TodayReview` / `TodayQuery` | `#today` |
| Forms `All` / `AllMember` | `#all`: filters, date range, totals, Excel (CSV) and PDF. Members don't see the الفاحص column |
| Form `SysSEARCH` | `#search`: by name, phone or PID |
| Forms `SysUserAdd` / `SysUserChange` / `Admin` | `#admin` (users, login log, lists/prices/templates, Firebase, backup) and `#password` |
| Report `ONCEA4` | A4 report with the hospital header and footer |
| Reports `REGISTER` / `RegEdite` | A5 patient receipt (وصل تسجيل المريض) |
| Reports `ALL` / `AllMember` | landscape list printout |

## Running it

- **As an installable PWA (recommended):** host the folder on any HTTPS static host, such as Firebase Hosting, GitHub Pages or Netlify, or run it on `localhost`. Then open it and choose "Install app".
  ```bash
  python3 -m http.server 8080
  ```
- **As a local HTML file:** open `index.html` directly. Everything works except the offline install, because service workers need http(s).

On first run, the app asks you to create an admin account, or you can import a backup.

## Moving the existing Access data

```bash
sudo apt install mdbtools
python3 tools/accdb_to_json.py ReportWriting.accdb reportwriting-backup.json
```

Then go to *ادوات النظام → النسخ الاحتياطي → دمج* and choose the JSON file. All patients, reports, users (with their existing passwords) and the login history are imported.
Don't commit that JSON file; `.gitignore` already excludes `migration/`.

## Enabling Firebase

1. Create a project at console.firebase.google.com and add a **Web app**.
2. Turn on **Firestore Database** and **Authentication → Anonymous**.
3. Publish `firebase/firestore.rules`.
4. In the app, open *ادوات النظام → Firebase*, paste the `firebaseConfig` and click **حفظ وتفعيل Firebase**.
5. Click **رفع البيانات المحلية الى Firebase** once to upload the existing local data.

Collections: `patients`, `users`, `audit`, `settings`. An optional prefix lets several clinics share one project.
Optional hosting:
```bash
npm i -g firebase-tools
```
```bash
firebase init hosting
```
```bash
firebase deploy
```

## Backups

When the app runs in local mode, the data lives only in this browser on this device. Download a regular backup from *ادوات النظام → النسخ الاحتياطي*.
