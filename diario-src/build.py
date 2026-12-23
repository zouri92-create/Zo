#!/usr/bin/env python3
"""Crea diario.html (un solo file, funziona anche senza internet) da diario-src/."""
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
html = html.replace("<!--LIBRERIA-->", (src / "libreria.json").read_text().replace("<", "\\u003c"))
html = html.replace("/*JS*/", js.replace("</script", "<\\/script"))
(src.parent / "diario.html").write_text(html)
print("diario.html", len(html.encode()) // 1024, "KB")
