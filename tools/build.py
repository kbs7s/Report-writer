#!/usr/bin/env python3
"""Assemble the single-file app  report_writing.html  from src/.

    python3 tools/build.py              -> report_writing.html (repo root)

src/shell.html      HTML skeleton with /*@@CSS@@*/ and /*@@JS@@*/ slots
src/*.css           styles (concatenated in CSS_FILES order)
src/*.js            scripts (concatenated in JS_FILES order, one <script>)
src/assets/*        images, inlined as data: URIs wherever @@IMG:name@@ appears
src/data/*.gz       compressed word lists, inlined as base64 strings (@@DATA:name@@)
"""
import base64
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
CSS_FILES = ["styles.css", "styles-v2.css"]
JS_FILES = ["db.js", "sync.js", "lexicon.js", "spell.js", "accounting.js", "templates.js", "pdf.js", "library.js", "app.js"]
IMAGES = {"header": "header.jpg", "footer": "footer.jpg", "logo": "logo.png"}
DATA = {"enwords": "data/en-words.txt.gz"}


def build(out_path, css_files=CSS_FILES, js_files=JS_FILES):
    shell = (SRC / "shell.html").read_text(encoding="utf-8")
    css = "".join((SRC / f).read_text(encoding="utf-8") for f in css_files if (SRC / f).exists())
    js = "".join((SRC / f).read_text(encoding="utf-8") for f in js_files if (SRC / f).exists())
    for name, rel in DATA.items():
        p = SRC / rel
        if p.exists():
            js = js.replace(f"@@DATA:{name}@@", base64.b64encode(p.read_bytes()).decode())
    js = js.replace("</script", "<\\/script")
    html = shell.replace("/*@@CSS@@*/\n", css).replace("/*@@JS@@*/\n", js)
    for name, rel in IMAGES.items():
        p = SRC / "assets" / rel
        mime = "image/png" if rel.endswith(".png") else "image/jpeg"
        html = html.replace(f"@@IMG:{name}@@", f"data:{mime};base64," + base64.b64encode(p.read_bytes()).decode())
    assert "@@" not in html.replace("@@ ", ""), "unresolved placeholder"
    import hashlib  # build stamp shown on the maintenance page (content hash: same sources -> same stamp)
    stamp = hashlib.sha1(html.encode("utf-8")).hexdigest()[:10]
    html = html.replace('<html lang="ar" dir="rtl" data-theme="light">', f'<html lang="ar" dir="rtl" data-theme="light" data-build="build {stamp}">', 1)
    pathlib.Path(out_path).write_text(html, encoding="utf-8")
    return html


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else ROOT / "report_writing.html"
    html = build(out)
    print(f"{out}  {len(html.encode()) // 1024} KB")
