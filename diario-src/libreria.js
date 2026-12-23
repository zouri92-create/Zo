/* Prepara la biblioteca del Diario partendo dalle schede di ZO (zo-src).
   Uso: node diario-src/libreria.js  → scrive diario-src/libreria.json, una scheda per riga.
   Campi: s slug, t titolo, c area, g idea in una riga, sp spiegazione, ap approfondimento,
   ri quando usarlo, es esempi, er errore comune, q domande, ex missioni, qz quiz, st storia,
   l collegamenti [slug, relazione], e ordine fra gli essenziali, f uso frequente. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const src = path.join(__dirname, "..", "zo-src");
const files = fs.readdirSync(path.join(src, "data")).filter((f) => f.endsWith(".js"))
  .sort((a, b) => parseInt(a) - parseInt(b) || (a < b ? -1 : 1));
const app = fs.readFileSync(path.join(src, "app.js"), "utf8");
const taglio = app.slice(0, app.indexOf("/* «Ho una decisione da prendere»"));
const code = "const LIB=[];\n" + files.map((f) => fs.readFileSync(path.join(src, "data", f), "utf8")).join("\n") +
  "\n" + fs.readFileSync(path.join(src, "models.js"), "utf8") + "\n" + taglio +
  "\n;OUT.m = MODELS; OUT.e = ESSENTIAL; OUT.p = PLUS; OUT.b = BY_T;";
const OUT = {};
vm.runInNewContext(code, { OUT, console });
const links = {};
const add = (a, b, r) => { const L = links[a] ||= new Map(); if (a !== b && !L.has(b)) L.set(b, r); };
for (const m of OUT.m) for (const [t, r] of (OUT.p[m.title]?.l || [])) {
  const o = OUT.b[t]; if (!o) throw new Error("Collegamento sconosciuto: " + t);
  add(m.slug, o.slug, r); add(o.slug, m.slug, r);
}
const ess = OUT.e.map((m) => m.slug);
const righe = OUT.m.map((m) => JSON.stringify({
  s: m.slug, t: m.title, c: m.cat, g: m.tag, sp: m.sp, ap: m.ap, ri: m.ri, es: m.es, er: m.er, q: m.q, ex: m.ex, qz: m.qz, st: m.st,
  l: [...(links[m.slug] || [])], e: ess.indexOf(m.slug) + 1, f: m.lv === "f" ? 1 : 0,
}));
fs.writeFileSync(path.join(__dirname, "libreria.json"), "[\n" + righe.join(",\n") + "\n]\n");
const n = OUT.m.map((m) => (links[m.slug] || new Map()).size).sort((a, b) => a - b);
console.log(OUT.m.length, "schede; collegamenti per scheda: min", n[0], "mediana", n[n.length >> 1], "max", n[n.length - 1]);
