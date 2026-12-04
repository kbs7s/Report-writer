#!/usr/bin/env python3
"""Build a ready-to-deploy Firebase Hosting folder (+ zip).

    python3 tools/make_deploy.py <firebase-project-id> <sync-email> [more sync emails...]

Output: deploy/ (firebase.json, .firebaserc, firestore.rules, public/) and deploy.zip
Then on a computer with Node.js:  npm i -g firebase-tools && firebase login && firebase deploy
"""
import hashlib, json, os, shutil, subprocess, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if len(sys.argv) < 3:
    sys.exit(__doc__)
project, emails = sys.argv[1], [e.strip().lower() for e in sys.argv[2:]]

subprocess.check_call([sys.executable, os.path.join(ROOT, 'tools', 'build.py')])
out = os.path.join(ROOT, 'deploy'); pub = os.path.join(out, 'public')
shutil.rmtree(out, ignore_errors=True); os.makedirs(os.path.join(pub, 'assets', 'icons'))

app = open(os.path.join(ROOT, 'report_writing.html'), 'rb').read()
ver = 'rw-' + hashlib.sha1(app).hexdigest()[:10]
for f in ['report_writing.html', 'index.html', 'manifest.webmanifest']:
    shutil.copy(os.path.join(ROOT, f), os.path.join(pub, f))
for f in os.listdir(os.path.join(ROOT, 'assets', 'icons')):
    shutil.copy(os.path.join(ROOT, 'assets', 'icons', f), os.path.join(pub, 'assets', 'icons', f))
sw = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()
sw = __import__('re').sub(r"const VERSION = '[^']*';", f"const VERSION = '{ver}';", sw, count=1)
open(os.path.join(pub, 'sw.js'), 'w', encoding='utf-8').write(sw)

RULES = r'''rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    // the clinic's sync account(s): every device syncs with it
    function isSync() { return signedIn() && request.auth.token.email in [@@EMAILS@@]; }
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
}
'''
open(os.path.join(out, 'firestore.rules'), 'w').write(RULES.replace('@@EMAILS@@', ', '.join("'%s'" % e for e in emails)))
# The app is one self-contained file (inline scripts/styles/images), Firebase SDK from gstatic, data to googleapis.
CSP = "; ".join([
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://www.gstatic.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://www.gstatic.com wss://*.firebaseio.com",
    "frame-src 'self' blob: https://*.firebaseapp.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
])
no_cache = [{"key": "Cache-Control", "value": "no-cache"}]
json.dump({
    "hosting": {
        "public": "public",
        "ignore": ["firebase.json", "**/.*"],
        "headers": [
            {"source": "**/*.@(html|js|webmanifest)", "headers": no_cache},
            {"source": "/", "headers": no_cache},
            {"source": "**", "headers": [
                {"key": "X-Content-Type-Options", "value": "nosniff"},
                {"key": "Referrer-Policy", "value": "no-referrer"},
                {"key": "X-Frame-Options", "value": "DENY"},
                {"key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=(), payment=(), usb=()"},
                {"key": "Cross-Origin-Opener-Policy", "value": "same-origin-allow-popups"},
                {"key": "Content-Security-Policy", "value": CSP},
            ]},
        ],
    },
    "firestore": {"rules": "firestore.rules"},
}, open(os.path.join(out, 'firebase.json'), 'w'), indent=2)
json.dump({"projects": {"default": project}}, open(os.path.join(out, '.firebaserc'), 'w'), indent=2)
open(os.path.join(out, 'README-DEPLOY.txt'), 'w', encoding='utf-8').write(f"""رفع البرنامج الى Firebase Hosting — المشروع: {project}

1) ثبّت Node.js (LTS) من nodejs.org
2) افتح موجه الاوامر (CMD) داخل هذا المجلد ونفّذ:
     npm install -g firebase-tools
     firebase login
     firebase deploy
3) الرابط بعد الرفع:  https://{project}.web.app
   افتحه بـ Chrome ← ثبّت التطبيق (ايقونة التثبيت في شريط العنوان) ليعمل بدون انترنت.

قواعد Firestore ترفع مع الامر نفسه وتسمح فقط لـ: {', '.join(emails)}
النسخة: {ver}
""")
z = os.path.join(ROOT, 'deploy.zip')
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
    for d, _, files in os.walk(out):
        for f in files:
            p = os.path.join(d, f); zf.write(p, os.path.join('shifaa-firebase', os.path.relpath(p, out)))
print('deploy ready:', out, '| zip:', z, '| version', ver)
