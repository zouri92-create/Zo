#!/usr/bin/env python3
"""Crea diario.html (un solo file, funziona anche senza internet) da diario-src/."""
import json
import subprocess
from pathlib import Path
src = Path(__file__).parent
subprocess.run(["node", str(src / "libreria.js")], check=True)
css = (src / "stile.css").read_text()
scuro = css.split("/*SCURO*/")[1]
css = css.replace("/*SCURO-QUI*/", scuro)
html = (src / "pagina.html").read_text()
js = "\n".join((src / f).read_text() for f in ("dati.js", "app.js", "mappa.js", "tutor.js", "avvio.js"))
html = html.replace("/*CSS*/", css)
html = html.replace("/*JS*/", js.replace("</script", "<\\/script"))
base, lib = html, (src / "libreria.json").read_text()
html = base.replace("<!--LIBRERIA-->", lib.replace("<", "\\u003c"))
# Versione leggera da dare a un'altra AI: 30 schede e le istruzioni in cima
ess = [m for m in json.loads(lib) if m["e"]]
nomi = {m["s"] for m in ess}
for m in ess:
    m["l"] = [x for x in m["l"] if x[0] in nomi]
righe = "[\n" + ",\n".join(json.dumps(m, ensure_ascii=False, separators=(",", ":")) for m in ess) + "\n]"
corto = base.replace("<!--LIBRERIA-->", righe.replace("<", "\\u003c")).replace("465 modelli", "30 modelli")
corto = corto.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n" + (src / "istruzioni.txt").read_text(), 1)
(src.parent / "diario-codice-per-ai.html").write_text(corto)
print("diario-codice-per-ai.html", len(corto.encode()) // 1024, "KB")
(src.parent / "diario.html").write_text(html)
print("diario.html", len(html.encode()) // 1024, "KB")
