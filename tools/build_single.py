#!/usr/bin/env python3
"""Bundle the PWA into ONE self-contained HTML file (CSS, JS and images inlined).

    python3 tools/build_single.py            -> dist/ReportWriter.html

The single file works by double-clicking it (file://). Data is saved in the browser (IndexedDB).
It has no service worker; for the installable/offline PWA, host the folder instead.
"""
import base64
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "dist" / "ReportWriter.html"


def data_uri(rel):
    p = ROOT / rel
    mime = "image/png" if p.suffix == ".png" else "image/jpeg"
    return f"data:{mime};base64," + base64.b64encode(p.read_bytes()).decode()


def inline_assets(text):
    for rel in ["assets/header.jpg", "assets/footer.jpg", "assets/icons/icon-192.png"]:
        text = text.replace(rel, data_uri(rel))
    return text


def main():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "css/style.css").read_text(encoding="utf-8")
    js = "\n".join((ROOT / f).read_text(encoding="utf-8") for f in ["js/db.js", "js/app.js"])
    js = js.replace("</script", "<\\/script")

    html = re.sub(r'\s*<link rel="manifest"[^>]*>', "", html)
    html = re.sub(r'\s*<link rel="apple-touch-icon"[^>]*>', "", html)
    html = html.replace('<link rel="stylesheet" href="css/style.css">', f"<style>\n{css}\n</style>")
    html = html.replace('<script src="js/db.js"></script>\n  <script src="js/app.js"></script>',
                        f"<script>\n{js}\n</script>")
    html = inline_assets(html)
    assert "js/app.js" not in html and "css/style.css" not in html, "inlining failed"

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(html, encoding="utf-8")
    print(f"{OUT} ({OUT.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
