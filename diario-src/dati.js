"use strict";
/* ---------- biblioteca ---------- */
const LIB = JSON.parse(document.getElementById("libreria").textContent);
const AREE = { rag: "Ragionamento", fis: "Fisica", evo: "Evoluzione", sis: "Sistemi", qua: "Matematica e probabilità", eco: "Economia", com: "Comunicazione", lav: "Lavoro", app: "Apprendimento" };
const L = Object.assign(Object.create(null), Object.fromEntries(LIB.map((m) => [m.s, m])));
const ESS = LIB.filter((m) => m.e).sort((a, b) => a.e - b.e);
/* «Il limite: …» sta in fondo all'approfondimento di ogni scheda */
for (const m of LIB) {
  m.lim = "";
  m.ap = m.ap.map((p) => { const i = p.search(/Il limite\b/); if (i < 0) return p; m.lim = p.slice(i).replace(/^Il limite( è che|:)?\s*/, ""); return p.slice(0, i).trim(); }).filter(Boolean);
  m.lim = m.lim.charAt(0).toUpperCase() + m.lim.slice(1);
}

/* ---------- utilità ---------- */
const $ = (q, el = document) => el.querySelector(q);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const p2 = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const dt = (s) => { const [y, m, g] = s.split("-").map(Number); return new Date(y, m - 1, g, 12); };
const oggi = () => iso(new Date());
const piu = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
const lun = (s) => piu(s, -((dt(s).getDay() + 6) % 7));
const isData = (s) => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s) && iso(dt(s)) === s;
const fmt = (s, o) => isData(s) ? dt(s).toLocaleDateString("it-IT", o) : "";
const dLunga = (s) => fmt(s, { weekday: "long", day: "numeric", month: "long" });
const dBreve = (s) => s === oggi() ? "oggi" : s === piu(oggi(), -1) ? "ieri" : fmt(s, { day: "numeric", month: "long", ...(s.slice(0, 4) === oggi().slice(0, 4) ? {} : { year: "numeric" }) });
const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const n1 = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;
const pieno = (s) => typeof s === "string" && s.trim().length > 0;

/* ====================================================================
   Archivio. Ogni appunto è un documento { …campi, u: ultima modifica }.
   Chiave = tipo + "-" + id:
     m studio di un modello   { parole, princ, esempi, quando, limiti, letto, [mio, t, disc] }
     p pratica                { d, m, sit, come, dec, att, ott, fun, imp, div, serv 0-2 }
     n connessione            { a, b, come, quando, d }
     g obiettivo del giorno   { t, per, da, ord, chiuso }
     d risultati di un giorno { r: { idObiettivo: { v 0-2, n nota } } }
     w riflessione settimana  { usati, aiuto, errori, conn, migl }   (id = lunedì)
     c flashcard personale    { f, r, m, box, due }
     r ripasso di un modello  { box, due, n }
   Si salva subito in localStorage; se il diario è aperto su claude.ai, anche nel
   database privato della persona, così lo stesso diario c'è su ogni dispositivo.
   ==================================================================== */
const TIPI = ["m", "p", "n", "g", "d", "w", "c", "r"];
const CHIAVE = "diario-mm-v1";
let A = { uid: "", docs: {}, coda: {} };      /* coda: chiavi ancora da mandare al database */
const nube = { db: null, uid: "", stato: "attesa", visti: {} };
let tSalva = 0, localeOk = true;

const pulisci = (x) => {
  const o = { uid: "", docs: {}, coda: {} };
  if (!x || typeof x !== "object") return o;
  o.uid = typeof x.uid === "string" ? x.uid : "";
  for (const [k, v] of Object.entries(x.docs || {})) if (docOk(k, v)) o.docs[k] = v;
  for (const k of Object.keys(x.coda || {})) if (TIPI.includes(k[0]) && k[1] === "-") o.coda[k] = 1;
  return o;
};
/* Un documento arrivato da fuori deve avere la forma attesa, o si ignora */
function docOk(k, v) {
  if (!/^[mpngdwcr]-[A-Za-z0-9-]{1,120}$/.test(k) || !v || typeof v !== "object" || Array.isArray(v)) return false;
  const t = k[0], id = k.slice(2);
  if (t === "d" || t === "w") { if (!isData(id)) return false; }
  if (t === "d") { if (!v.r || typeof v.r !== "object") return false; return Object.values(v.r).every((x) => x && typeof x === "object" && [0, 1, 2].includes(x.v)); }
  if (t === "p" && !isData(v.d)) return false;
  if (t === "g" && (typeof v.t !== "string" || !isData(v.da))) return false;
  if (t === "n" && (typeof v.a !== "string" || typeof v.b !== "string" || !isData(v.d))) return false;
  if (t === "c" && (typeof v.f !== "string" || typeof v.r !== "string")) return false;
  if ((t === "r" || t === "c") && !isData(v.due)) return false;
  if (t === "m" && v.mio && typeof v.t !== "string") return false;
  return Object.entries(v).every(([c, x]) => typeof x === "string" || typeof x === "number" || c === "zo");
}
function leggiLocale(ch = CHIAVE) { try { return pulisci(JSON.parse(localStorage.getItem(ch))); } catch { return pulisci(null); } }
function scriviLocale() { clearTimeout(tSalva); tSalva = 0; try { localStorage.setItem(CHIAVE, JSON.stringify(A)); localeOk = true; } catch { localeOk = false; } }
const prestoLocale = () => { if (!tSalva) tSalva = setTimeout(scriviLocale, 250); };

const doc = (k) => A.docs[k];
const tutti = (t) => Object.keys(A.docs).filter((k) => k[0] === t).map((k) => ({ id: k.slice(2), ...A.docs[k] }));
function metti(k, dati) { A.docs[k] = { ...A.docs[k], ...dati, u: Date.now() }; A.coda[k] = 1; prestoLocale(); spingi(); }
function togli(k) { const v = A.docs[k]; delete A.docs[k]; A.coda[k] = 1; prestoLocale(); spingi(); return v; }

/* --- database: una scrittura alla volta, dopo una breve pausa --- */
let tNube = 0, scrive = false, attesa = 900;
const rif = (k) => nube.db.collection(`data/users/${nube.uid}/lists/${k[0]}`).doc(k.slice(2));
function spingi(ms = 900) { if (!nube.db || nube.stato === "sola") return; clearTimeout(tNube); tNube = setTimeout(svuota, ms); }
async function svuota() {
  if (scrive || !nube.db) return;
  scrive = true;
  try {
    /* prima si legge quello che c'è già, poi si scrive */
    for (let k; (k = Object.keys(A.coda).find((x) => nube.visti[x[0]]));) {
      const v = A.docs[k], u = v?.u;
      if (v) await rif(k).set(JSON.parse(JSON.stringify(v))); else await rif(k).delete();
      if (A.docs[k]?.u === u) { delete A.coda[k]; prestoLocale(); }
    }
    attesa = 900; stato(Object.keys(A.coda).length ? "attesa" : "ok");
  } catch (e) {
    const c = e?.code;
    if (c === "invalid_argument" || c === "not_granted" || c === "revoked") stato("sola");
    else if (c === "quota_exceeded") stato("piena");
    else { stato("attesa"); attesa = Math.min(attesa * 3, 60000); setTimeout(svuota, attesa); }
  } finally { scrive = false; }
  if (nube.stato === "ok" && Object.keys(A.coda).some((x) => nube.visti[x[0]])) spingi();
}
function stato(s) { if (nube.stato === s) return; nube.stato = s; const el = $("#stato"); if (el) el.textContent = statoTesto(); }
const statoTesto = () => ({
  ok: "Salvato nel tuo account Claude: ritrovi il diario su ogni dispositivo.",
  attesa: nube.db ? "Sto salvando nel tuo account. Intanto è già salvato su questo dispositivo." : "Mi collego al tuo account. Intanto il diario è salvato su questo dispositivo.",
  piena: "Lo spazio nel tuo account è finito: le ultime modifiche sono solo su questo dispositivo. Scarica una copia.",
  sola: "Qui non posso salvare nel tuo account: il diario è solo su questo dispositivo. Scarica ogni tanto una copia.",
  locale: "Il diario è salvato solo su questo dispositivo. Scarica ogni tanto una copia.",
}[nube.stato]) + (localeOk ? "" : " Attenzione: questo browser non permette di salvare sul dispositivo.");

async function collega(ridisegna) {
  let db = null, uid = null;
  try {
    if (window.claude?.use) { const [d, u] = await Promise.all([claude.use("db"), claude.use("user")]); db = d; uid = u ? await u.id() : null; }
  } catch { db = null; }
  if (!db || !uid) return stato("locale");
  if (A.uid && A.uid !== uid) {   /* su questo browser scriveva un altro account: i due diari restano separati */
    scriviLocale();
    try { localStorage.setItem(`${CHIAVE}:${A.uid}`, JSON.stringify(A)); } catch {}
    A = leggiLocale(`${CHIAVE}:${uid}`);
  }
  A.uid = uid; nube.db = db; nube.uid = uid; scriviLocale();
  for (const t of TIPI) db.collection(`data/users/${uid}/lists/${t}`).onSnapshot((snap) => {
    const certo = !snap.metadata.fromCache; let mosso = false; const la = new Set();
    for (const s of snap.docs) {
      const k = `${t}-${s.id}`, v = s.data(); la.add(k);
      if (!docOk(k, v)) continue;
      const mio = A.docs[k];
      if (A.coda[k] && (!mio || (mio.u || 0) >= (v.u || 0))) continue;   /* la modifica fatta qui è più nuova */
      if (!certo && mio && (mio.u || 0) >= (v.u || 0)) continue;
      if (mio && mio.u === v.u) continue;
      A.docs[k] = { ...v }; delete A.coda[k]; mosso = true;
    }
    if (certo) {
      const via = Object.keys(A.docs).filter((k) => k[0] === t && !la.has(k) && !A.coda[k]);
      /* un elenco che torna di colpo vuoto è più facilmente un guasto che una scelta: si rimanda su, non si perde */
      if (!la.size && via.length > 2) for (const k of via) A.coda[k] = 1;
      else for (const k of via) { delete A.docs[k]; mosso = true; }
      nube.visti[t] = 1; spingi(100);
      if (TIPI.every((x) => nube.visti[x]) && !Object.keys(A.coda).length) stato("ok");
    }
    if (mosso) { prestoLocale(); ridisegna(); }
  }, (e) => stato(e?.code === "unavailable" ? "attesa" : "sola"));
}

/* ====================================================================
   Significato dei dati
   ==================================================================== */
const tit = (s) => L[s]?.t || doc(`m-${s}`)?.t || "Modello non trovato";
const esiste = (s) => !!(L[s] || doc(`m-${s}`)?.mio);
const miei = () => tutti("m").filter((m) => m.mio).map((m) => ({ s: m.id, t: m.t, g: m.princ || "", c: "", disc: m.disc, l: [], mio: 1 }));
const catalogo = () => [...LIB, ...miei()];
const idea = (s) => L[s]?.g || doc(`m-${s}`)?.princ || "";
const disciplina = (s) => L[s] ? AREE[L[s].c] : (doc(`m-${s}`)?.disc || "Modello mio");

const chiusa = (p) => pieno(p.ott) || !!p.nota;           /* pratica con il risultato scritto (o appunto importato) */
const pratiche = () => tutti("p").sort((a, b) => b.d.localeCompare(a.d) || (b.u || 0) - (a.u || 0));
const LIV = ["Da scoprire", "Compreso", "Applicato", "Interiorizzato"];
/* Livello di padronanza: ognuno richiede il precedente «di fatto», non il tempo passato a leggere */
function livelli() {
  const usi = Object.create(null);
  for (const p of tutti("p")) if (p.m && pieno(p.ott)) (usi[p.m] ||= []).push(p);
  const out = Object.create(null);
  for (const s of new Set([...Object.keys(usi), ...tutti("m").map((m) => m.id)])) {
    const ps = usi[s] || [], sett = new Set(ps.map((p) => lun(p.d))).size, box = doc(`r-${s}`)?.box || 0;
    const cap = pieno(doc(`m-${s}`)?.parole);
    const n = ps.length >= 5 && sett >= 3 && box >= 3 && cap ? 3 : ps.length ? 2 : cap ? 1 : 0;
    const manca = [];
    if (n === 0) manca.push("spiegalo con parole tue");
    else if (n === 1) manca.push("usalo in una situazione vera e scrivi il risultato");
    else if (n === 2) {
      if (!cap) manca.push("spiegalo con parole tue");
      if (ps.length < 5) manca.push(`${n1(5 - ps.length, "altra pratica", "altre pratiche")} con il risultato`);
      if (sett < 3) manca.push(`pratiche in ${n1(3 - sett, "altra settimana", "altre settimane")}`);
      if (box < 3) manca.push(`${n1(3 - box, "ripasso riuscito", "ripassi riusciti")}`);
    }
    out[s] = { n, usi: ps.length, manca: manca.join(", ") };
  }
  return out;
}
const livello = (s, tab) => (tab || livelli())[s] || { n: 0, usi: 0, manca: "spiegalo con parole tue" };

/* --- obiettivi del giorno --- */
const obiettivi = () => tutti("g").filter((g) => !g.chiuso).sort((a, b) => (a.ord || 0) - (b.ord || 0));
const risp = (g, d) => doc(`d-${d}`)?.r?.[g];
const RISP = { 2: ["✓", "Fatto e utile"], 1: ["~", "Fatto, poco utile"], 0: ["✕", "Non fatto"] };
/* Il giudizio guarda gli ultimi 7 giorni (dall'ultima ripartenza) e serve almeno 3 risposte */
function giudizio(g, fine = oggi()) {
  const r = [];
  for (let i = 0; i < 7; i++) { const d = piu(fine, -i); if (d >= g.da) { const x = risp(g.id, d); if (x) r.push(x.v); } }
  const n = r.length, fatti = r.filter((v) => v > 0).length, utili = r.filter((v) => v === 2).length;
  const conti = `Negli ultimi 7 giorni: fatto ${n1(fatti, "volta", "volte")} su ${n}${fatti ? (utili ? `, utile ${n1(utili, "volta", "volte")}` : ", mai utile") : ""}.`;
  if (n < 3) return { k: "presto", n, t: "Ancora presto per dirlo", x: n ? `Hai segnato ${n1(n, "giorno", "giorni")}: ne servono 3 per capire se funziona.` : "Segna com'è andata per 3 giorni e ti dico se funziona." };
  if (fatti / n < 0.5) return { k: "piccolo", n, t: "Lo salti spesso: rendilo più piccolo", x: conti };
  if (utili / fatti >= 0.6) return { k: "bene", n, t: "È un buon sistema: tienilo", x: conti };
  return { k: "cambia", n, t: "Lo fai, ma serve poco: cambialo", x: conti };
}

/* --- ripasso a intervalli --- */
const PASSI = [1, 3, 7, 14, 30, 60];
const studiati = () => { const s = new Set(tutti("m").filter((m) => pieno(m.parole) || m.letto).map((m) => m.id)); for (const p of tutti("p")) if (p.m && pieno(p.ott)) s.add(p.m); return [...s].filter((x) => L[x]); };
function daRipassare(d = oggi()) {
  const a = tutti("c").filter((c) => c.due <= d).map((c) => ({ k: `c-${c.id}`, due: c.due }));
  const b = studiati().map((s) => ({ k: `r-${s}`, due: doc(`r-${s}`)?.due || "0000" })).filter((x) => x.due <= d);
  return [...a, ...b].sort((x, y) => x.due.localeCompare(y.due) || x.k.localeCompare(y.k));
}
function esito(k, bene) {
  const v = doc(k) || {}; const box = bene ? Math.min((v.box || 0) + 1, 5) : 0;
  metti(k, { box, due: piu(oggi(), PASSI[box]), n: (v.n || 0) + 1 });
  return PASSI[box];
}

/* --- connessioni --- */
const connDi = (s) => tutti("n").filter((n) => n.a === s || n.b === s).map((n) => ({ ...n, o: n.a === s ? n.b : n.a }));
const REL = { s: "Si somigliano", c: "Si completano", o: "Si bilanciano: uno corregge gli eccessi dell'altro" };

/* --- settimana --- */
function settimana(w) {
  const fine = piu(w, 6), ps = pratiche().filter((p) => p.d >= w && p.d <= fine);
  const uso = Object.create(null); for (const p of ps) if (p.m) { const x = uso[p.m] ||= { s: p.m, n: 0, a: 0 }; x.n++; if (typeof p.serv === "number") x.a += p.serv; }
  return { w, fine, ps, uso: Object.values(uso).sort((a, b) => b.n - a.n), con: tutti("n").filter((n) => n.d >= w && n.d <= fine) };
}
const CAMPI_W = [["usati", "Quali modelli ho utilizzato?"], ["aiuto", "Quali mi hanno aiutato di più?"], ["errori", "Quali errori di ragionamento ho commesso?"], ["conn", "Quali nuove connessioni ho scoperto?"], ["migl", "Cosa voglio migliorare?"]];
const scritta = (w) => CAMPI_W.some(([c]) => pieno(doc(`w-${w}`)?.[c]));
