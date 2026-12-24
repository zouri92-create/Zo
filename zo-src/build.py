#!/usr/bin/env python3
"""Assemble zo.html (one self-contained file that works offline) from zo-src/."""
from pathlib import Path
src = Path(__file__).parent
data = "\n".join(p.read_text() for p in sorted((src / "data").glob("*.js"), key=lambda p: (int(p.name.split("-")[0]), p.name)))
extra = "".join(p.read_text() + "\n" for p in sorted(src.glob("atlas-*.js")) + sorted(src.glob("sim-*.js")) + sorted(src.glob("gym*.js")) + sorted(src.glob("reticolo*.js")) + sorted(src.glob("obiettivi*.js")) + sorted(src.glob("tutor*.js")))
js = "const LIB = [];\n" + data + "\n" + (src / "models.js").read_text() + "\n" + (src / "app.js").read_text() + "\n" + extra + (src / "session.js").read_text()
inizio = '<!DOCTYPE html>\n<html lang="it">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n'
html = inizio + (src / "head.html").read_text() + "<script>\n" + js.replace("</script", "<\\/script") + "</script>\n"
(src.parent / "zo.html").write_text(html)
print("zo.html", len(html.encode()) // 1024, "KB")
