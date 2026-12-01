#!/usr/bin/env python3
"""Convert the original ReportWriting.accdb into a JSON backup that the PWA can import.

Requires mdbtools (sudo apt install mdbtools).

    python3 tools/accdb_to_json.py ReportWriting.accdb reportwriting-backup.json

Then open the app -> ادوات النظام -> النسخ الاحتياطي -> استيراد, and pick the JSON file.
Passwords are stored as salted SHA-256 hashes (same scheme the app uses), never as plain text.
"""
import csv
import hashlib
import io
import json
import re
import subprocess
import sys
from datetime import datetime

csv.field_size_limit(10**9)


def export(db, table):
    out = subprocess.run(["mdb-export", db, table], check=True, capture_output=True).stdout
    return list(csv.DictReader(io.StringIO(out.decode("utf-8"))))


def parse_dt(v):
    """mdb-export gives MM/DD/YY HH:MM:SS."""
    if not v:
        return None
    return datetime.strptime(v, "%m/%d/%y %H:%M:%S")


def has_text(html):
    return bool(re.sub(r"<[^>]+>|&nbsp;|\*|\s", "", html or ""))


def hash_pw(user, pw):
    return hashlib.sha256(f"rw::{user}::{pw}".encode("utf-8")).hexdigest()


def main(db, out_path):
    patients = []
    for r in export(db, "PDATA"):
        dt = parse_dt(r["DT"])
        pd = parse_dt(r["PRINTDATE"])
        pt = parse_dt(r["PRINTTINE"])
        patients.append({
            "PID": int(r["PID"]),
            "PName": r["PName"].strip(),
            "Dname": r["Dname"].strip(),
            "DT": dt.strftime("%Y-%m-%d") if dt else "",
            "PSEX": r["PSEX"],
            "PAGE": r["PAGE"].strip(),
            "PHONE": r["PHONE"].strip(),
            "TestType": r["TestType"].strip().upper(),
            "Contrast": r["Contrast"].strip(),
            "PRICE": int(r["PRICE"] or 0),
            "Testeer": r["Testeer"].strip(),
            "RTXT": r["RTXT"],
            "PRINTDATE": pd.strftime("%Y-%m-%d") if pd else "",
            "PRINTTIME": pt.strftime("%H:%M:%S") if pt else "",
            "NUSER": r["NUSER"],
            "State": "Completed" if has_text(r["RTXT"]) else (r["State"] or "Pending"),
            "Notess": r["Notess"].strip(),
        })

    users = [{
        "UserName": r["UserName"],
        "PassHash": hash_pw(r["UserName"], r["Password"]),
        "Role": r["Role"],
    } for r in export(db, "USERS")]

    audit = []
    for r in export(db, "LoginAudit"):
        ts = parse_dt(r["Timestamp"])
        audit.append({
            "id": f"a{int(r['AuditID']):08d}",
            "UserName": r["UserName"],
            "Timestamp": ts.isoformat() if ts else "",
            "Status": r["Status"],
        })

    data = {"app": "report-writer", "version": 1, "exported": datetime.now().isoformat(),
            "patients": patients, "users": users, "audit": audit}
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False)
    print(f"patients={len(patients)} users={len(users)} audit={len(audit)} -> {out_path}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
