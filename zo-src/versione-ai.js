/* Crea zo-codice-per-ai.html: ZO in versione leggera (una parte delle schede, tutto il resto del codice)
   con le istruzioni in cima, da dare a un'altra AI perché crei un'app simile. Uso: node zo-src/versione-ai.js */
const fs = require("fs"), path = require("path"), vm = require("vm");
const S = __dirname, leggi = (f) => fs.readFileSync(path.join(S, f), "utf8");
const dati = fs.readdirSync(path.join(S, "data")).filter((f) => f.endsWith(".js")).sort((a, b) => parseInt(a) - parseInt(b) || (a < b ? -1 : 1));
const app = leggi("app.js"), models = leggi("models.js"), O = {};
vm.runInNewContext("const LIB=[];\n" + dati.map((f) => leggi("data/" + f)).join("\n") + "\n" + models + "\n" + app.slice(0, app.indexOf("/* «Ho una decisione da prendere»")) +
  "\nObject.assign(O,{LIB,PLUS,LIVELLI,USI,CASI,PERCORSI,DIAG,RAW,ESS:ESSENTIAL.map(m=>m.title),TIT:MODELS.map(m=>m.title)});", { O });
const SIM = ["sim-1.js", "sim-2.js"];
const tieni = new Set(O.ESS), titoli = new Set(O.TIT);
for (const f of [...SIM, "obiettivi.js"]) for (const [, t] of leggi(f).matchAll(/"([^"\n]+)"/g)) if (titoli.has(t)) tieni.add(t);
const perc = O.PERCORSI.slice(0, 2); for (const p of perc) for (const s of p.s) tieni.add(s.m);
const casi = O.CASI.filter((c) => c.m.every((t) => tieni.has(t))).slice(0, 6);
const fil = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.filter((t) => tieni.has(t))]));
const righe = (a) => "[\n" + a.map((x) => JSON.stringify(x)).join(",\n") + "\n]";
const plus = Object.entries(O.PLUS).filter(([t]) => tieni.has(t)).map(([t, p]) => JSON.stringify(t) + ": " + JSON.stringify({ ...p, l: (p.l || []).filter(([x]) => tieni.has(x)) }));
const js = [
  `/* ===== DATI: ${tieni.size} schede su ${O.TIT.length} ===== */`,
  `const LIB = ${righe(O.LIB.filter((x) => tieni.has(x.t)))};`, `const PLUS = {\n${plus.join(",\n")}\n};`,
  `const LIVELLI = ${JSON.stringify(fil(O.LIVELLI))};`, `const USI = ${JSON.stringify(fil(O.USI))};`,
  `const CASI = ${righe(casi)};`, `const PERCORSI = ${righe(perc)};`, `const DIAG = ${righe(O.DIAG.filter((d) => tieni.has(d[0])))};`,
  models.slice(0, models.indexOf("const RAW")) + `const RAW = ${righe(O.RAW.filter((r) => tieni.has(r[1])))};`,
  ...["app.js", "atlas-1.js", "atlas-2.js", "atlas-3.js", ...SIM, "gym.js", "gym-laboratori.js", "gym-sistemi.js", "reticolo.js", "obiettivi.js", "tutor.js", "session.js"].map((f) => `/* ===== ${f} ===== */\n${leggi(f)}`),
].join("\n");
const n = (s) => s.replaceAll("465", String(tieni.size));
const intro = leggi("versione-ai.txt").replaceAll("{N}", tieni.size).replaceAll("{D}", O.DIAG.filter((d) => tieni.has(d[0])).length);
const html = `<!DOCTYPE html>\n${intro}<html lang="it">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n${n(leggi("head.html"))}<script>\n${n(js).replaceAll("</script", "<\\/script")}</script>\n</html>\n`;
fs.writeFileSync(path.join(S, "..", "zo-codice-per-ai.html"), html);
console.log("zo-codice-per-ai.html", Math.round(Buffer.byteLength(html) / 1024), "KB,", tieni.size, "schede,", casi.length, "casi");
