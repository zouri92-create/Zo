/* ====================================================================
   Sistemi: crescere un po' ogni settimana, tutto offline.
   1. Check del mattino (#mattino): dieci domande da dieci modelli, in quattro passi,
      e poche risposte brevi che restano visibili in Oggi.
   2. I miei sistemi (#sistemi, #sis-nuovo, #sis-<id>): azioni piccole con un momento
      preciso, segnate giorno per giorno sulla griglia della settimana. Ogni sistema ha
      un'area; le prime cinque portano ai quattro obiettivi di #obiettivi (obiettivi.js).
      #sis-nuovo~<obiettivo> apre il modulo con l'area già scelta.
   3. Check della sera (#sera): obiettivi contro sistemi. Ogni giorno, per ogni sistema,
      due domande: l'hai fatto? Ti sta avvicinando all'obiettivo? Poi tre domande
      sulla giornata. Dalle risposte degli ultimi 7 giorni esce lo stato di ogni sistema
      (sysDiag): funziona, da cambiare, da rendere più facile, da guardare.
   4. Revisione settimanale (#revisione): cinque passi in 30 minuti; salva i numeri
      di ogni settimana nello storico e riprende le risposte delle sere.
   I dati restano in S.sys, nel browser di chi li scrive:
     list:    [{ id, area, obiettivo, cosa, quando, mini, perche, volte (1-7), on, creato, auto? }]
              perche è il vecchio campo «Perché lo fai»: non si mostra più e fa da
              obiettivo iniziale per i sistemi scritti prima
     log:     { "AAAA-MM-GG": { <id>: 1 } }  i giorni segnati come fatti
     mattino: { "AAAA-MM-GG": { cose, no, blocco, passo, fatto, ora } }
     sera:    { "AAAA-MM-GG": { r: { <id>: { f, v } }, bene, blocco, domani, fatto, ora } }
              f = fatto: "si", "mini" (versione da due minuti), "no", "pausa" (non toccava)
              v = verso l'obiettivo: "si", "cosi", "no"
     rev:     { "<lunedì AAAA-MM-GG>": { conti, tot, max, bene, inceppato, cambio, esito,
                tre, rischio, agenda, mese, data } }  data = giorno in cui è stata salvata
     nascondi: true se il promemoria del mattino non deve comparire in Oggi
     nascondiSera: lo stesso per il promemoria della sera
   «Fatto» ha una sola fonte, log: la risposta della sera lo aggiorna e aggiunge solo
   se era la versione da due minuti o un giorno senza il sistema in programma.
   Le settimane vanno da lunedì a domenica. Le date sono locali, non UTC.
   ==================================================================== */

/* ---------- date locali ---------- */
const SYS_MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const SYS_GG = ["lun", "mar", "mer", "gio", "ven", "sab", "dom"];
const SYS_GIORNI = ["lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato", "domenica"];
const sysDate = (d) => { const [y, m, g] = String(d).split("-").map(Number); return new Date(y, m - 1, g, 12); };
const sysIso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
const sysPlus = (d, n) => { const x = sysDate(d); x.setDate(x.getDate() + n); return sysIso(x); };
const sysWd = (d) => (sysDate(d).getDay() + 6) % 7; /* 0 = lunedì, 6 = domenica */
const sysMonday = (d) => sysPlus(d, -sysWd(d));
const sysWeekDays = (mon) => Array.from({ length: 7 }, (_, i) => sysPlus(mon, i));
const sysNum = (n) => (n === 1 ? "1°" : String(n));
/* «dal 14», ma «dall'8» e «dall'11» */
const SYS_PREP = { dal: ["dal ", "dall'"], al: ["al ", "all'"], il: ["il ", "l'"] };
const sysPrep = (p, n) => SYS_PREP[p][n === 8 || n === 11 ? 1 : 0] + sysNum(n);
const sysLong = (d) => { const x = sysDate(d); return `${SYS_GIORNI[sysWd(d)]} ${sysNum(x.getDate())} ${SYS_MESI[x.getMonth()]}`; };
const sysOn = (d) => { const x = sysDate(d); return `${sysPrep("il", x.getDate())} ${SYS_MESI[x.getMonth()]}`; };
function sysRange(mon) {
  const a = sysDate(mon), b = sysDate(sysPlus(mon, 6));
  return a.getMonth() === b.getMonth() ? `${sysPrep("dal", a.getDate())} ${sysPrep("al", b.getDate())} ${SYS_MESI[b.getMonth()]}`
    : `${sysPrep("dal", a.getDate())} ${SYS_MESI[a.getMonth()]} ${sysPrep("al", b.getDate())} ${SYS_MESI[b.getMonth()]}`;
}
const sysCap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
/* Dopo i due punti, minuscola: «Basta la versione da due minuti: leggo una pagina». */
const sysLow = (t) => (/^[A-ZÀ-Ý][a-zà-ÿ]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);
const sysHour = () => new Date().getHours();

/* ---------- contenuti ---------- */
/* Le prime cinque aree portano ai quattro obiettivi principali (OBJ in obiettivi.js).
   «Mente» si chiama ora «Conoscenza»: sysFix rinomina i sistemi scritti prima. */
const SYS_AREE = ["Salute", "Soldi", "Lavoro", "Conoscenza", "Sbagliare meno", "Relazioni", "Ordine", "Altro"];
const SYS_AUTO = {
  mattino: "Si segna da solo quando salvi il check del mattino.",
  revisione: "Si segna da solo quando salvi la revisione della settimana.",
  zo: "Si segna da solo quando finisci la sessione di ZO.",
  sera: "Si segna da solo quando salvi il check della sera.",
};
const SYS_MAX = 10;
const SYS_MATTINO_FINO = 15; /* dopo le 15 il promemoria del mattino non compare più in Oggi */
const SYS_SERA_DA = 17; /* dalle 17 in Oggi compare il check della sera */
const SYS_SERA_IERI_FINO = 12; /* fino a mezzogiorno si può recuperare quello di ieri sera */
const SYS_IDEE = [
  { area: "Salute", obiettivo: "Più energia e meno stress", cosa: "30 minuti di movimento", quando: "Subito dopo il lavoro", mini: "Mi cambio e cammino per cinque minuti", volte: 5 },
  { area: "Salute", obiettivo: "Dormire bene e svegliarmi con energia", cosa: "A letto sempre alla stessa ora", quando: "Alle 23, con il telefono fuori dalla camera", mini: "Spengo gli schermi alle 23", volte: 7 },
  { area: "Soldi", obiettivo: "Spendere meno di quanto guadagno", cosa: "Controllo delle spese", quando: "La domenica, durante la revisione", mini: "Guardo il saldo e le tre spese più grandi", volte: 1 },
  { area: "Soldi", obiettivo: "Mettere da parte qualcosa ogni mese", cosa: "Annoto le spese del giorno", quando: "La sera, prima di cena", mini: "Controllo l'ultimo movimento sul conto", volte: 7 },
  { area: "Soldi", obiettivo: "Far crescere le entrate quest'anno", cosa: "Un'ora sulla cosa che può far crescere le entrate", quando: "Due mattine a settimana, prima di tutto il resto", mini: "Scrivo un'idea per guadagnare di più e il primo passo", volte: 2 },
  { area: "Lavoro", obiettivo: "Finire ogni giorno la cosa più importante", cosa: "Il check del mattino", quando: "Prima di aprire la posta", mini: "Scrivo la cosa più importante di oggi", volte: 5, auto: "mattino" },
  { area: "Lavoro", obiettivo: "Portare a termine i progetti importanti", cosa: "Un blocco di lavoro profondo", quando: "La prima ora di lavoro, con le notifiche spente", mini: "25 minuti senza notifiche", volte: 5 },
  { area: "Conoscenza", obiettivo: "Leggere 20 libri quest'anno", cosa: "20 minuti di lettura", quando: "Dopo cena, prima del telefono", mini: "Leggo una pagina", volte: 7 },
  { area: "Conoscenza", obiettivo: "Usare i modelli mentali nelle decisioni vere", cosa: "La sessione di ZO", quando: "Con il caffè del mattino", mini: "Ripasso una flashcard", volte: 7, auto: "zo" },
  { area: "Sbagliare meno", obiettivo: "Meno errori nelle scelte importanti", cosa: "Scrivo la decisione nel diario prima di prenderla", quando: "Quando una scelta costa più di un giorno di lavoro", mini: "Una riga: cosa scelgo e cosa potrebbe andare storto", volte: 1 },
  { area: "Sbagliare meno", obiettivo: "Correggere la rotta ogni settimana", cosa: "La revisione della settimana", quando: "La domenica, 30 minuti", mini: "Conto i giorni fatti e scelgo una modifica", volte: 1, auto: "revisione" },
  { area: "Sbagliare meno", obiettivo: "Capire ogni giorno se i sistemi mi portano dove voglio", cosa: "Il check della sera", quando: "Prima di andare a letto", mini: "Rispondo solo a «l'hai fatto?»", volte: 7, auto: "sera" },
  { area: "Relazioni", obiettivo: "Rapporti più stretti con le persone importanti", cosa: "Un messaggio o una chiamata a una persona importante", quando: "Nella pausa pranzo", mini: "Un messaggio di una riga", volte: 5 },
  { area: "Relazioni", obiettivo: "Più tempo con le persone a cui tengo", cosa: "Un incontro con amici o famiglia", quando: "Nel fine settimana, fissato già il lunedì", mini: "Una chiamata di dieci minuti", volte: 1 },
  { area: "Ordine", obiettivo: "Partire ogni mattina senza confusione", cosa: "Dieci minuti per sistemare casa e agenda", quando: "La sera, dopo cena", mini: "Sistemo una cosa sola", volte: 7 },
];
/* Il check del mattino: dieci domande, ognuna da un modello. */
const SYS_MATTINO = [
  { t: "Scegli cosa conta", q: [
    ["Principio di Pareto", "Quali sono le cose di oggi, una, due o al massimo tre, che danno la maggior parte del risultato?"],
    ["Compromessi", "A cosa dico di no, per riuscire a farle?"],
    ["L'inversione", "Cosa renderebbe oggi una giornata sprecata? Come lo evito?"]] },
  { t: "Organizza il tempo", q: [
    ["La fallacia della pianificazione", "Quanto tempo mi serve davvero? Di solito più di quanto penso."],
    ["Margine di sicurezza", "Ho lasciato spazio libero per gli imprevisti?"],
    ["Lavoro profondo", "Quando faccio il mio blocco di lavoro senza interruzioni?"],
    ["Colli di bottiglia", "Cosa sta bloccando il lavoro più importante? Parto da lì."]] },
  { t: "Comincia", q: [
    ["Inerzia", "Qual è il primo passo, così piccolo da poterlo fare subito?"]] },
  { t: "Durante la giornata", q: [
    ["Il pensiero di secondo ordine", "Prima di una decisione: e poi? Cosa succede dopo?"],
    ["Il rasoio di Hanlon", "Se qualcuno sbaglia con me: è più probabile la fretta o la distrazione, invece della cattiveria?"]] },
];
/* Il check della sera: due domande per ogni sistema, tre sulla giornata. */
const SYS_FATTO = [["si", "Sì"], ["mini", "Versione da 2 minuti"], ["no", "No"], ["pausa", "Non toccava"]];
const SYS_VERSO = [["si", "Sì"], ["cosi", "Così così"], ["no", "No"]];
const SYS_SERA_DOM = [
  ["bene", "Principio di Pareto", "Cosa ha funzionato oggi?", "Per esempio: allenarmi appena a casa, prima di sedermi"],
  ["blocco", "I cinque perché", "Cosa ti ha frenato? Chiediti perché, poi perché ancora.", "Per esempio: ho saltato la lettura perché ero al telefono, perché…"],
  ["domani", "Test A/B e confronti controllati", "Domani cambio una sola cosa:", "Per esempio: corro alle 7"],
];
const SYS_STATO = { ok: "Funziona", cambia: "Da cambiare", facile: "Da rendere più facile", attesa: "Da guardare" };
const sysLink = (t) => (BY_T[t] ? `<a href="#m-${BY_T[t].slug}">${esc(t)}</a>` : esc(t));
const sysVolte = (v) => (v >= 7 ? "ogni giorno" : v === 1 ? "una volta a settimana" : `${v} volte a settimana`);

/* ---------- dati: lettura difensiva, anche dopo un'importazione ---------- */
const sysObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const sysNewId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function sysFix(x) {
  x.id = String(x.id ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 24) || sysNewId();
  for (const k of ["area", "cosa", "quando", "mini", "perche"]) x[k] = String(x[k] ?? "").slice(0, 200);
  x.obiettivo = String(x.obiettivo ?? x.perche).slice(0, 200); /* i sistemi scritti prima partono dal loro «perché» */
  if (x.area === "Mente") x.area = "Conoscenza";
  if (!SYS_AREE.includes(x.area)) x.area = "Altro";
  x.volte = Math.min(7, Math.max(1, Math.round(Number(x.volte)) || 7));
  x.on = x.on !== false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(x.creato))) x.creato = today();
  if (!Object.prototype.hasOwnProperty.call(SYS_AUTO, x.auto)) delete x.auto;
  return x;
}
function sysRec() {
  if (!sysObj(S.sys)) S.sys = {};
  const s = S.sys; const seen = new Set();
  if (!Array.isArray(s.list)) s.list = [];
  s.list = s.list.filter((x) => sysObj(x) && String(x.cosa ?? "").trim()).map(sysFix).filter((x) => !seen.has(x.id) && seen.add(x.id));
  for (const k of ["log", "mattino", "rev", "sera"]) if (!sysObj(s[k])) s[k] = {};
  s.nascondi = s.nascondi === true;
  s.nascondiSera = s.nascondiSera === true;
  return s;
}
const sysDone = (id, d) => { const L = S.sys.log[d]; return sysObj(L) && !!L[id]; };
/* ---------- check della sera: risposte e stato di ogni sistema ---------- */
const sysSeraRec = (d) => (sysObj(S.sys.sera[d]) ? S.sys.sera[d] : null);
/* Un testo salvato: solo se è davvero un testo (dopo un'importazione potrebbe non esserlo). */
const sysTxt = (v) => (typeof v === "string" ? v.trim() : "");
const sysSeraFatta = (d) => { const r = sysSeraRec(d); return !!(r && r.fatto); };
const sysAns = (id, d) => { const r = sysSeraRec(d); const a = r && sysObj(r.r) ? r.r[id] : null; return sysObj(a) ? a : null; };
/* «L'hai fatto?»: la griglia (log) decide; la risposta della sera dice solo come. */
function sysFatto(x, d) {
  const f = sysAns(x.id, d)?.f;
  if (sysDone(x.id, d)) return f === "mini" ? "mini" : "si";
  return f === "no" || f === "pausa" ? f : "";
}
const sysVerso = (x, d) => { const v = sysAns(x.id, d)?.v; return v === "si" || v === "cosi" || v === "no" ? v : ""; };
const sysLast7 = (x, d) => Array.from({ length: 7 }, (_, i) => sysPlus(d, i - 6)).filter((g) => g >= x.creato);
/* Obiettivi contro sistemi, sugli ultimi 7 giorni fino al giorno d.
   Non lo fai: il problema è farlo, rendilo più facile. Lo fai ma non ti avvicina: cambia il sistema.
   Lo fai e ti avvicina: funziona. Altrimenti è presto per dirlo. */
function sysDiag(x, d) {
  const days = sysLast7(x, d); const ans = days.filter((g) => sysVerso(x, g));
  const conta = (k) => ans.filter((g) => sysVerso(x, g) === k).length;
  const si = conta("si"), cosi = conta("cosi"), no = conta("no"), n = ans.length;
  /* Contano solo i giorni di cui si sa qualcosa: segnati nella griglia o con una risposta della sera. */
  const fa = days.map((g) => sysFatto(x, g)).filter(Boolean);
  const fatti = fa.filter((f) => f === "si" || f === "mini").length, mancati = fa.filter((f) => f === "no").length;
  const attesi = x.volte * fa.length / 7; /* quante volte andava fatto in quei giorni */
  const ult = ans.slice(-3); /* le ultime tre risposte, se sono di tre giorni di fila */
  const tre = ult.length === 3 && ult.every((g) => sysVerso(x, g) === "no") && sysPlus(ult[0], 2) === ult[2];
  const base = { si, cosi, no, n, fatti, mancati };
  if (!n) return { ...base, k: "attesa", t: "Nessuna risposta ancora: il check della sera te lo chiede ogni giorno." };
  if (mancati >= 2 && fatti < attesi / 2) return { ...base, k: "facile", t: "Il problema è farlo, non il sistema. Rendilo più facile: la versione da due minuti, un momento più preciso, un ostacolo in meno." };
  if (tre) return { ...base, k: "cambia", t: "Non ti avvicina da tre giorni. Cambia qualcosa: l'orario, il modo o il sistema stesso." };
  if (no >= 2 && no >= si) return { ...base, k: "cambia", t: "Lo fai, ma non ti avvicina all'obiettivo. Cambia il sistema, non l'impegno: prova un'azione diversa, più mirata." };
  if (si >= 2 && si > no) return { ...base, k: "ok", t: "Lo fai e ti avvicina all'obiettivo. Continua così." };
  return { ...base, k: "attesa", t: n < 3 ? "Ancora presto per dirlo: servono almeno tre giorni di risposte." : "Così così: guarda come va nei prossimi giorni." };
}
const sysStatoHTML = (g) => `<p class="sys-stato ${g.k}"><strong>${SYS_STATO[g.k]}.</strong> ${esc(g.t)}</p>`;
/* Sotto ogni giorno della griglia, la risposta della sera: verde sì, arancio così così, rosso no. */
const SYS_VLAB = { si: "ti avvicina", cosi: "così così", no: "non ti avvicina" };
function sysVersoRow(x, mon) {
  const days = sysWeekDays(mon); const ans = days.filter((d) => d >= x.creato && sysVerso(x, d));
  if (!ans.length) return "";
  const lab = ans.map((d) => `${SYS_GIORNI[sysWd(d)]} ${SYS_VLAB[sysVerso(x, d)]}`).join(", ");
  return `<div class="sys-verso" role="img" aria-label="Le risposte della sera: ${lab}">${days.map((d) => `<i class="${d >= x.creato && sysVerso(x, d) ? "v-" + sysVerso(x, d) : ""}"></i>`).join("")}</div>`;
}
function sysMark(id, d, on) {
  const s = S.sys; let L = s.log[d];
  if (!sysObj(L)) L = s.log[d] = {};
  if (on) L[id] = 1; else delete L[id];
  if (!Object.keys(L).length) delete s.log[d];
}
/* Quante volte può contare in quella settimana: i giorni prima della creazione non valgono. */
const sysTarget = (x, mon) => Math.min(x.volte, sysWeekDays(mon).filter((d) => d >= x.creato).length);
const sysCount = (x, mon) => sysWeekDays(mon).filter((d) => d >= x.creato && sysDone(x.id, d)).length;
const sysInWeek = (x, mon) => sysTarget(x, mon) > 0 && (x.on || sysCount(x, mon) > 0);
function sysStats(mon) {
  const rows = S.sys.list.filter((x) => sysInWeek(x, mon)).map((x) => ({ x, n: sysCount(x, mon), tg: sysTarget(x, mon) }));
  const tot = rows.reduce((a, r) => a + Math.min(r.n, r.tg), 0); const max = rows.reduce((a, r) => a + r.tg, 0);
  return { rows, tot, max, pct: max ? Math.round(tot / max * 100) : 0 };
}
/* Quanto manca rispetto ai giorni già passati: a metà settimana un sistema della domenica non è ancora saltato. */
function sysGap(r, mon, t0) {
  const days = sysWeekDays(mon).filter((d) => d >= r.x.creato); const passed = days.filter((d) => d <= t0).length;
  return days.length ? r.tg * passed / days.length - r.n : 0;
}
const sysSaved = (k) => sysObj(S.sys.rev[k]) && !!S.sys.rev[k].data;
const sysSavedWeeks = () => Object.keys(S.sys.rev).filter(sysSaved).sort();
/* La foto dei numeri salvata con la revisione. I sistemi eliminati restano com'erano. */
function sysSnap(mon) {
  const s = S.sys; const r = s.rev[mon]; const old = sysObj(r.conti) ? r.conti : {}; const conti = {};
  for (const [id, c] of Object.entries(old)) {
    if (!sysObj(c)) continue;
    const x = s.list.find((y) => y.id === id);
    conti[id] = x ? { cosa: x.cosa, n: sysCount(x, mon), tg: c.tg | 0 } : c;
  }
  for (const { x, n, tg } of sysStats(mon).rows) conti[x.id] = { cosa: x.cosa, n, tg };
  r.conti = conti;
  const all = Object.values(conti);
  r.tot = all.reduce((a, c) => a + Math.min(c.n | 0, c.tg | 0), 0); r.max = all.reduce((a, c) => a + (c.tg | 0), 0);
}
const sysResnap = (mon) => { if (sysSaved(mon)) sysSnap(mon); };
function sysToggle(id, d) {
  const s = sysRec(); const x = s.list.find((y) => y.id === id);
  if (!x || d > today() || d < x.creato) return;
  sysMark(id, d, !sysDone(id, d)); sysResnap(sysMonday(d)); save();
}
/* Sistemi che si segnano da soli: check del mattino, revisione, sessione di ZO. */
function sysAuto(kind, d = today()) {
  const s = sysRec(); let ch = false;
  for (const x of s.list) if (x.on && x.auto === kind && x.creato <= d && !sysDone(x.id, d)) { sysMark(x.id, d, true); ch = true; }
  if (ch) { sysResnap(sysMonday(d)); save(); }
}

/* ---------- navigazione: dopo «Salva» si torna da dove si era partiti ---------- */
let sysPrev = "";
window.addEventListener("hashchange", (e) => { try { sysPrev = new URL(e.oldURL).hash || "#piano"; } catch { sysPrev = ""; } });
const sysLeave = (fallback) => { if (sysPrev) history.back(); else location.hash = fallback; };
/* I campi scritti si salvano mentre scrivi, con un piccolo ritardo. */
let sysTimer = 0;
const sysSaveSoon = () => { clearTimeout(sysTimer); sysTimer = setTimeout(() => { sysTimer = 0; save(); }, 400); };
window.addEventListener("pagehide", () => { if (sysTimer) { clearTimeout(sysTimer); sysTimer = 0; save(); } });

/* ---------- pezzi condivisi ---------- */
function sysWarn(x, t0) {
  const ieri = sysPlus(t0, -1);
  if (x.volte < 7 || !x.on || x.creato > ieri || sysDone(x.id, t0) || sysDone(x.id, ieri)) return "";
  const mini = x.mini.trim().replace(/[.!?;:,\s]+$/, "");
  return `<p class="sys-warn">Ieri è saltato: oggi non saltarlo di nuovo. ${mini ? `Basta la versione da due minuti: ${esc(sysLow(mini))}.` : "Basta anche una versione piccolissima."}</p>`;
}
function sysDayBtn(x, d, t0) {
  const on = sysDone(x.id, d); const off = d > t0 || d < x.creato; const g = sysDate(d).getDate();
  return `<button type="button" data-sys="${x.id}" data-day="${d}" aria-pressed="${on}"${d === t0 ? ' class="oggi" aria-current="date"' : ""}${off ? " disabled" : ""} aria-label="${SYS_GIORNI[sysWd(d)]} ${g}"><span>${SYS_GG[sysWd(d)]}</span><b>${g}</b></button>`;
}
const sysObjHTML = (x) => (x.obiettivo.trim() ? `<p class="sys-obj"><span class="eyebrow">Obiettivo</span> ${esc(x.obiettivo)}</p>` : "");
function sysCard(x, mon, t0) {
  const n = sysCount(x, mon), tg = sysTarget(x, mon); const cur = mon === sysMonday(t0);
  const g = sysDiag(x, cur ? t0 : sysPlus(mon, 6)); /* lo stato a oggi, o alla domenica di quella settimana */
  return `<article class="sys-card">
    <div class="sys-head"><div><strong>${esc(x.cosa)}</strong><span class="small muted">${esc([x.quando, sysVolte(x.volte)].filter(Boolean).join(" · "))}</span></div>
      <span class="sys-n" data-n="${x.id}" title="Fatto ${n} volte su ${tg}">${n}/${tg}</span></div>
    ${sysObjHTML(x) || (x.auto === "sera" ? "" : `<p class="small muted">Manca l'obiettivo: <a href="#sis-${x.id}">scrivilo</a>, così ogni sera vedi se questo sistema ti ci porta.</p>`)}
    <div class="sys-week" role="group" aria-label="${esc(x.cosa)}: i giorni della settimana">${sysWeekDays(mon).map((d) => sysDayBtn(x, d, t0)).join("")}</div>
    ${sysVersoRow(x, mon)}
    ${cur ? sysWarn(x, t0) : ""}
    ${g.n ? sysStatoHTML(g) : ""}
    <div class="row" style="justify-content:space-between"><span class="pill">${esc(x.area)}${x.on ? "" : " · in pausa"}</span><a class="small" href="#sis-${x.id}">Modifica</a></div>
  </article>`;
}
/* Tocca un giorno: segna o togli. Dopo il ridisegno il fuoco torna sullo stesso pulsante. */
function sysBind(rerender) {
  app.querySelectorAll("button[data-sys][data-day]").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.sys, d = b.dataset.day;
    sysToggle(id, d); rerender();
    app.querySelector(`button[data-sys="${id}"][data-day="${d}"]`)?.focus({ preventScroll: true });
  }));
}

/* ---------- in Oggi ---------- */
function sysMattinoCard() {
  const s = sysRec(); const t0 = today();
  if (s.nascondi || (!s.list.length && !Object.keys(s.mattino).length && noProgress())) return "";
  const r = sysObj(s.mattino[t0]) ? s.mattino[t0] : null;
  if (r && r.fatto) {
    const riga = (k, l) => (String(r[k] || "").trim() ? `<p class="small"><strong>${l}</strong> ${esc(r[k])}</p>` : "");
    return `<div class="sheet sys-conta">
      <div class="row" style="justify-content:space-between"><span class="eyebrow">Oggi conta</span><a class="small" href="#mattino">Modifica</a></div>
      ${String(r.cose || "").trim() ? `<p class="sys-cose">${esc(r.cose)}</p>` : ""}
      ${riga("passo", "Primo passo:")}${riga("blocco", "Lavoro profondo:")}${riga("no", "Dico di no a:")}
    </div>`;
  }
  if (sysHour() >= SYS_MATTINO_FINO) return "";
  return `<a class="sheet sys-cta" href="#mattino"><span class="eyebrow">Check del mattino · 5 minuti</span>
    <p><strong>Prima di cominciare, scegli cosa conta oggi.</strong> Dieci domande da dieci modelli, poche risposte brevi.</p></a>`;
}
function sysTodayCard() {
  const s = sysRec(); const t0 = today(); const mon = sysMonday(t0);
  const act = s.list.filter((x) => x.on && x.creato <= t0);
  if (!act.length) return "";
  const dom = sysTxt(sysSeraRec(sysPlus(t0, -1))?.domani);
  return `<div class="sheet">
    <span class="eyebrow">I tuoi sistemi oggi</span>
    ${dom ? `<p class="small"><strong>Ieri sera hai deciso di cambiare:</strong> ${esc(dom)}</p>` : ""}
    <div class="sys-today">${act.map((x) => {
      const n = sysCount(x, mon), tg = sysTarget(x, mon);
      const sub = [x.quando, x.volte < 7 ? `${n} su ${tg} questa settimana${n >= tg ? ", settimana completa" : ""}` : ""].filter(Boolean).join(" · ");
      return `<button type="button" data-sys="${x.id}" data-day="${t0}" aria-pressed="${sysDone(x.id, t0)}"><i aria-hidden="true"></i><span><strong>${esc(x.cosa)}</strong>${sub ? `<small>${esc(sub)}</small>` : ""}</span></button>${sysWarn(x, t0)}`;
    }).join("")}</div>
    <div class="row" style="justify-content:space-between"><a class="small" href="#sistemi">La settimana dei tuoi sistemi</a><a class="small" href="#sera">Check della sera</a></div>
  </div>`;
}
/* I sistemi del check della sera: quello che si segna da solo con il check non si chiede. */
const sysSeraList = (d) => sysRec().list.filter((x) => x.creato <= d && x.auto !== "sera" && (x.on || sysAns(x.id, d)));
function sysSeraCard() {
  const s = sysRec(); const t0 = today(); const ieri = sysPlus(t0, -1); const h = sysHour();
  const act = s.list.filter((x) => x.on && x.creato <= t0 && x.auto !== "sera");
  if (!act.length) return "";
  if (sysSeraFatta(t0)) {
    const rows = act.map((x) => ({ x, g: sysDiag(x, t0) }));
    const male = rows.filter((r) => r.g.k === "cambia" || r.g.k === "facile"); const bene = rows.filter((r) => r.g.k === "ok").length;
    const dom = sysTxt(sysSeraRec(t0).domani);
    return `<div class="sheet sys-fatto">
      <div class="row" style="justify-content:space-between"><span class="eyebrow">Check della sera · fatto</span><a class="small" href="#sera">Modifica</a></div>
      <p>${male.length ? `${male.length === 1 ? "Un sistema ha" : `${male.length} sistemi hanno`} bisogno di una modifica${bene ? `; ${bene === 1 ? "uno funziona" : `${bene} funzionano`}` : ""}.`
        : bene === rows.length ? "Tutti i sistemi ti stanno avvicinando agli obiettivi. Continua così."
        : bene ? `${bene === 1 ? "Un sistema funziona" : `${bene} sistemi funzionano`}; per gli altri è presto per dirlo.` : "Fatto. Con qualche giorno di risposte vedrai quali sistemi funzionano."}</p>
      ${male.map((r) => `<p class="small"><strong>${esc(r.x.cosa)}:</strong> ${SYS_STATO[r.g.k].toLowerCase()}. ${esc(r.g.t.split(". ")[0])}.</p>`).join("")}
      ${dom ? `<p class="small"><strong>Domani cambio:</strong> ${esc(dom)}</p>` : ""}
    </div>`;
  }
  if (s.nascondiSera) return "";
  const card = (eb, txt) => `<a class="sheet sys-cta" href="#sera"><span class="eyebrow">${eb}</span><p>${txt}</p></a>`;
  if (h >= SYS_SERA_DA) return card("Check della sera · 3 minuti", "<strong>Va tutto bene?</strong> Per ogni sistema, due domande: l'hai fatto? Ti sta avvicinando al tuo obiettivo?");
  if (h < SYS_SERA_IERI_FINO && !sysSeraFatta(ieri) && sysSeraList(ieri).some((x) => x.on))
    return card("Check di ieri sera · 3 minuti", "<strong>Ieri sera il check non c'è stato.</strong> Puoi farlo adesso: per ogni sistema, l'hai fatto? Ti sta avvicinando al tuo obiettivo?");
  return "";
}
function sysRevCard() {
  const s = sysRec(); const t0 = today(); const cur = sysMonday(t0); const prev = sysPlus(cur, -7); const wd = sysWd(t0);
  if (!s.list.some((x) => x.on)) return "";
  const card = (eb, txt) => `<a class="sheet sys-cta" href="#revisione"><span class="eyebrow">${eb}</span><p>${txt}</p></a>`;
  if (wd === 6 && !sysSaved(cur)) return card("Domenica · 30 minuti", "<strong>Revisione della settimana.</strong> Conta i giorni fatti, guarda cosa ha funzionato e scegli una sola cosa da cambiare.");
  if (wd <= 2 && !sysSaved(prev) && s.list.some((x) => x.creato <= sysPlus(prev, 6)))
    return card("Revisione · 30 minuti", "<strong>La revisione della settimana scorsa non è ancora fatta.</strong> Bastano 30 minuti: conta, guarda cosa ha funzionato, cambia una cosa sola.");
  return "";
}
const sysActiveCount = () => sysRec().list.filter((x) => x.on).length;

/* ---------- in Progressi ---------- */
function sysProgressHTML() {
  const s = sysRec(); const n = s.list.filter((x) => x.on).length; const mon = sysMonday(today()); const st = sysStats(mon); const nrev = sysSavedWeeks().length;
  const sere = sysWeekDays(mon).filter(sysSeraFatta).length;
  return `<section class="block">
    <h2>Sistemi</h2>
    <p class="muted">${n ? `Questa settimana: ${st.tot} su ${st.max}, il ${st.pct}%. Check della sera: ${sere}.${nrev ? ` Revisioni salvate: ${nrev}.` : ""}`
      : "Azioni piccole da ripetere ogni settimana, ognuna con il suo obiettivo: il check della sera ti dice se ti ci stanno portando."}</p>
    <div class="row"><a class="btn" href="#sistemi">I miei sistemi${n ? ` · ${n}` : ""}</a><a class="btn" href="#sera">Check della sera</a><a class="btn" href="#revisione">Revisione settimanale</a></div>
  </section>`;
}

/* ---------- I miei sistemi ---------- */
function renderSistemi() {
  setTop(backBtn()); bindBack();
  const s = sysRec(); const t0 = today(); const mon = sysMonday(t0);
  const act = s.list.filter((x) => x.on); const paused = s.list.filter((x) => !x.on);
  const st = sysStats(mon); const last = sysSavedWeeks().pop(); const lr = last && s.rev[last];
  app.innerHTML = `<div class="stack">
    <span class="eyebrow">Crescere un po' ogni settimana</span>
    <h1>I miei sistemi</h1>
    <p class="muted">L'obiettivo dice dove vuoi arrivare; il sistema è quello che fai ogni giorno per arrivarci: un'azione piccola, in un momento preciso. Ogni sera, il check della sera controlla tutti e due: l'hai fatto? Ti sta avvicinando all'obiettivo?</p>
    <p class="small">Il modello: ${sysLink("Sistemi e obiettivi")}</p>
    <div class="links-row"><a class="btn" href="#obiettivi">I miei obiettivi</a><a class="btn" href="#mattino">Check del mattino</a><a class="btn" href="#sera">Check della sera</a><a class="btn" href="#revisione">Revisione</a></div>
    ${lr ? `<p class="small muted">Ultima revisione: ${sysRange(last)}, ${lr.tot | 0} su ${lr.max | 0}.</p>` : ""}
  </div>
  ${act.length ? `<section class="block" style="margin-top:14px">
    <div class="row" style="justify-content:space-between;align-items:baseline"><h2>Questa settimana</h2><span class="muted" id="sysTot">${st.tot} su ${st.max}</span></div>
    <p class="small muted">${sysCap(sysRange(mon))}. Tocca un giorno quando l'hai fatto; puoi segnare anche i giorni passati.${act.some((x) => sysVersoRow(x, mon)) ? " La linea sotto i giorni è la risposta della sera: verde ti avvicina all'obiettivo, arancio così così, rosso no." : ""}</p>
    ${act.map((x) => sysCard(x, mon, t0)).join("")}
    ${act.length < SYS_MAX ? `<a class="btn" href="#sis-nuovo" style="justify-content:center">Aggiungi un sistema</a>` : `<p class="small muted">Hai ${SYS_MAX} sistemi attivi, il massimo: mettine uno in pausa prima di aggiungerne un altro.</p>`}
  </section>` : `<section class="block" style="margin-top:14px"><div class="sheet">
    <span class="eyebrow">Comincia da tre</span>
    <p>Scegli tre aree della tua vita, per esempio salute, soldi e conoscenza, come i tuoi obiettivi. Per ognuna, un obiettivo e un'azione piccola con un momento preciso. Tre sistemi seguiti ogni settimana valgono più di dieci abbandonati dopo pochi giorni.</p>
    <div><a class="btn primary" href="#sis-nuovo">Aggiungi il primo sistema</a></div>
  </div></section>`}
  <section class="block folds">
    ${paused.length ? fold(`In pausa · ${paused.length}`, paused.map((x) => `<div class="row" style="justify-content:space-between"><span>${esc(x.cosa)}</span>
      <span class="row"><a class="small" href="#sis-${x.id}">Modifica</a><button class="small" data-riattiva="${x.id}">Riattiva</button></span></div>`).join("")) : ""}
    ${fold("Le regole dei sistemi", `<ol class="sys-q">
      <li><p><strong>Piccolo e preciso.</strong> «Dopo il caffè leggo venti minuti» funziona meglio di «leggerò di più»: il momento preciso fa partire l'azione quasi da sola.</p><span class="small">${sysLink("Il ciclo dell'abitudine")}</span></li>
      <li><p><strong>Obiettivo contro sistema, ogni sera.</strong> Se lo fai e ti avvicina, continua. Se lo fai ma non ti avvicina, cambia il sistema. Se non riesci a farlo, rendilo più facile.</p><span class="small">${sysLink("Sistemi e obiettivi")}</span></li>
      <li><p><strong>Mai saltare due volte di fila.</strong> Saltare una volta capita a tutti. Saltare due volte di fila è l'inizio di un'altra abitudine: quella di non farlo. Nei giorni difficili basta la versione da due minuti.</p></li>
      <li><p><strong>Conta, non giudicare.</strong> I numeri della settimana dicono cosa funziona meglio di come ti senti.</p><span class="small">${sysLink("Circuiti di retroazione")}</span></li>
      <li><p><strong>Una modifica alla volta.</strong> Se cambi tutto insieme, non sai cosa ha funzionato.</p><span class="small">${sysLink("Test A/B e confronti controllati")}</span></li>
      <li><p><strong>Pochi sistemi.</strong> Tre per cominciare. Ne aggiungi un altro solo quando quelli che hai vanno quasi da soli.</p></li>
    </ol>`)}
  </section>`;
  sysBind(renderSistemi);
  app.querySelectorAll("[data-riattiva]").forEach((b) => b.addEventListener("click", () => {
    const x = s.list.find((y) => y.id === b.dataset.riattiva); if (!x) return;
    if (s.list.filter((y) => y.on).length >= SYS_MAX) { toast(`Hai già ${SYS_MAX} sistemi attivi: mettine uno in pausa prima.`); return; }
    x.on = true; save(); toast("Sistema riattivato"); renderSistemi();
  }));
}

/* ---------- Aggiungi o modifica un sistema ---------- */
function renderSisForm(id) {
  setTop(backBtn()); bindBack();
  /* #sis-nuovo~salute: aperto da I miei obiettivi, con l'area scelta e le idee di quell'obiettivo in cima */
  const pre = String(id).startsWith("nuovo~") ? objByKey(String(id).slice(6)) : null;
  if (pre) id = "nuovo";
  const s = sysRec(); const nuovo = id === "nuovo";
  const x0 = nuovo ? null : s.list.find((x) => x.id === id);
  if (!nuovo && !x0) { location.replace("#sistemi"); return; }
  const f = x0 ? { ...x0 } : { area: pre ? pre.aree[0] : "", obiettivo: pre ? objTraguardo(pre) : "", cosa: "", quando: "", mini: "", volte: 7 };
  const idee = SYS_IDEE.map((k, i) => ({ k, i }));
  if (pre) idee.sort((a, b) => (pre.aree.includes(b.k.area) - pre.aree.includes(a.k.area)) || a.i - b.i);
  const nAct = s.list.filter((x) => x.on).length; const pieno = nuovo && nAct >= SYS_MAX;
  const autoNote = (a) => (a ? esc(SYS_AUTO[a]) : "");
  app.innerHTML = `<div class="stack">
    <span class="eyebrow">${nuovo ? "Nuovo sistema" : "I miei sistemi"}</span>
    <h1>${nuovo ? "Aggiungi un sistema" : "Modifica il sistema"}</h1>
    ${x0 ? `<h2 class="sys-name">${esc(x0.cosa)}</h2>` : ""}
    <p class="muted">Prima l'obiettivo, cioè il risultato che vuoi. Poi il sistema: un'azione piccola, con un momento preciso, che si controlla con un sì o con un no. Ogni sera il check ti chiede se l'hai fatta e se ti sta avvicinando all'obiettivo.</p>
    ${pieno ? `<p class="note">Hai già ${SYS_MAX} sistemi attivi, il massimo. Mettine uno in pausa prima di aggiungerne un altro.</p>`
      : nuovo && nAct >= 3 ? `<p class="note">Hai già ${nAct} sistemi attivi. Aggiungine un altro solo se quelli che hai vanno quasi da soli: pochi sistemi fatti bene valgono più di molti fatti a metà.</p>` : ""}
  </div>
  ${nuovo && !pieno ? `<section class="block" style="margin-top:14px">
    <h2>Idee per cominciare</h2>
    <p class="small muted">Tocca un'idea per riempire il modulo, poi adattala alla tua giornata.</p>
    <div class="sys-ideas">${idee.map(({ k, i }) => `<button type="button" data-idea="${i}"><span class="eyebrow">${k.area}</span><strong>${esc(k.cosa)}</strong><small>${esc(k.quando)} · ${sysVolte(k.volte)}</small></button>`).join("")}</div>
  </section>` : ""}
  ${pieno ? "" : `<section class="block" id="sisForm">
    <div class="field"><span>Area</span><div class="chips wrap sys-pick" id="sisArea">${SYS_AREE.map((a) => `<button type="button" data-area="${a}" aria-pressed="${f.area === a}">${a}</button>`).join("")}</div></div>
    <label class="field">L'obiettivo: cosa vuoi ottenere<input type="text" id="sisObiettivo" maxlength="160" value="${esc(f.obiettivo)}" placeholder="Per esempio: leggere 20 libri quest'anno"></label>
    <label class="field">Il sistema: cosa fai<input type="text" id="sisCosa" maxlength="120" value="${esc(f.cosa)}" placeholder="Per esempio: 20 minuti di lettura"></label>
    <label class="field">Quando, o subito dopo cosa<input type="text" id="sisQuando" maxlength="120" value="${esc(f.quando)}" placeholder="Per esempio: dopo cena, prima del telefono"></label>
    <div class="field"><span id="sisVolteL">Quante volte a settimana</span><div class="sys-volte" id="sisVolte" role="group" aria-labelledby="sisVolteL">${[1, 2, 3, 4, 5, 6, 7].map((v) => `<button type="button" data-v="${v}" aria-pressed="${f.volte === v}">${v}</button>`).join("")}</div>
      <span class="small muted" id="sisVolteTxt">${sysCap(sysVolte(f.volte))}</span></div>
    <label class="field">La versione da due minuti, per i giorni difficili<input type="text" id="sisMini" maxlength="120" value="${esc(f.mini)}" placeholder="Per esempio: leggo una pagina"></label>
    <p class="small muted" id="sisAuto"${f.auto ? "" : " hidden"}>${autoNote(f.auto)}</p>
    <p class="sys-err" id="sisErr" role="alert" hidden></p>
    <div class="row"><button class="primary" id="sisSave">${nuovo ? "Aggiungi il sistema" : "Salva"}</button><button id="sisCancel">Annulla</button></div>
  </section>`}
  ${x0 ? `<section class="block">
    <h2>Pausa o elimina</h2>
    <p class="small muted">In pausa il sistema esce da Oggi, ma i giorni segnati restano. Se lo elimini, si cancellano anche i giorni segnati; le revisioni salvate tengono i loro numeri.</p>
    <div class="row" id="sisDelRow"><button id="sisPause">${x0.on ? "Metti in pausa" : "Riattiva"}</button><button id="sisDel">Elimina</button></div>
  </section>` : ""}`;
  if (pieno) return;
  const press = (box, attr, val) => box.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[attr] === String(val))));
  $("#sisArea").addEventListener("click", (e) => { const b = e.target.closest("button[data-area]"); if (b) { f.area = b.dataset.area; press($("#sisArea"), "area", f.area); } });
  const volte = (v) => { f.volte = v; press($("#sisVolte"), "v", v); $("#sisVolteTxt").textContent = sysCap(sysVolte(v)); };
  $("#sisVolte").addEventListener("click", (e) => { const b = e.target.closest("button[data-v]"); if (b) volte(Number(b.dataset.v)); });
  app.querySelectorAll("[data-idea]").forEach((b) => b.addEventListener("click", () => {
    const k = SYS_IDEE[Number(b.dataset.idea)];
    f.area = k.area; f.auto = k.auto || ""; volte(k.volte);
    $("#sisObiettivo").value = k.obiettivo; $("#sisCosa").value = k.cosa; $("#sisQuando").value = k.quando; $("#sisMini").value = k.mini;
    press($("#sisArea"), "area", f.area);
    $("#sisAuto").hidden = !f.auto; $("#sisAuto").textContent = f.auto ? SYS_AUTO[f.auto] : "";
    $("#sisErr").hidden = true;
    $("#sisForm").scrollIntoView({ block: "start", behavior: "smooth" }); $("#sisCosa").focus({ preventScroll: true });
  }));
  $("#sisCancel").addEventListener("click", () => sysLeave("sistemi"));
  $("#sisSave").addEventListener("click", () => {
    const cosa = $("#sisCosa").value.trim();
    if (!cosa) { const e = $("#sisErr"); e.textContent = "Scrivi cosa fai: un'azione piccola e concreta."; e.hidden = false; $("#sisCosa").focus(); return; }
    const vals = { area: f.area || "Altro", obiettivo: $("#sisObiettivo").value.trim(), cosa, quando: $("#sisQuando").value.trim(), mini: $("#sisMini").value.trim(), volte: f.volte };
    if (x0) { Object.assign(x0, vals); sysFix(x0); sysResnap(sysMonday(today())); save(); toast("Sistema salvato"); }
    else {
      const x = sysFix({ id: sysNewId(), ...vals, on: true, creato: today(), ...(f.auto ? { auto: f.auto } : {}) });
      s.list.push(x); save(); toast("Sistema aggiunto");
    }
    sysLeave("sistemi");
  });
  if (!x0) return;
  $("#sisPause").addEventListener("click", () => {
    if (!x0.on && s.list.filter((y) => y.on).length >= SYS_MAX) { toast(`Hai già ${SYS_MAX} sistemi attivi: mettine uno in pausa prima.`); return; }
    x0.on = !x0.on; save(); toast(x0.on ? "Sistema riattivato" : "Sistema in pausa"); sysLeave("sistemi");
  });
  $("#sisDel").addEventListener("click", () => {
    $("#sisDelRow").innerHTML = `<span>Eliminare questo sistema?</span><button class="primary" id="sisDelYes" style="background:var(--bad);border-color:var(--bad)">Sì, elimina</button><button id="sisDelNo">Annulla</button>`;
    $("#sisDelNo").onclick = () => renderSisForm(id);
    $("#sisDelYes").onclick = () => {
      for (const d of Object.keys(s.log)) if (sysObj(s.log[d]) && s.log[d][x0.id]) sysMark(x0.id, d, false);
      s.list = s.list.filter((y) => y !== x0);
      for (const k of sysSavedWeeks()) if (sysObj(s.rev[k].conti) && s.rev[k].conti[x0.id]) sysSnap(k);
      save(); toast("Sistema eliminato"); sysLeave("sistemi");
    };
  });
}

/* ---------- Check del mattino ---------- */
function renderMattino() {
  setTop(backBtn()); bindBack();
  const s = sysRec(); const t0 = today();
  const r = sysObj(s.mattino[t0]) ? s.mattino[t0] : {};
  const ieri = sysObj(s.mattino[sysPlus(t0, -1)]) ? s.mattino[sysPlus(t0, -1)] : null;
  const dom = sysTxt(sysSeraRec(sysPlus(t0, -1))?.domani);
  const act = s.list.filter((x) => x.on && x.creato <= t0);
  let num = 1;
  const domande = (g) => { const start = num; num += SYS_MATTINO[g].q.length;
    return `<ol class="sys-q" start="${start}">${SYS_MATTINO[g].q.map(([t, q]) => `<li><p>${esc(q)}</p><span class="small">${sysLink(t)}</span></li>`).join("")}</ol>`; };
  const campo = (k, label, ph, area) => `<label class="field">${label}${area
    ? `<textarea data-m="${k}" maxlength="600" placeholder="${ph}">${esc(r[k])}</textarea>`
    : `<input type="text" data-m="${k}" maxlength="200" placeholder="${ph}" value="${esc(r[k])}">`}</label>`;
  app.innerHTML = `<div class="stack">
    <span class="eyebrow">5 minuti, prima di cominciare</span>
    <h1>Check del mattino</h1>
    <p class="muted">${sysCap(sysLong(t0))}. Leggi le domande con calma e scrivi solo quello che serve. Ogni domanda viene da un modello: toccalo per ripassarlo.</p>
    ${ieri && String(ieri.cose || "").trim() ? `<div class="note"><strong>Ieri avevi scelto:</strong> <span class="sys-cose">${esc(ieri.cose)}</span><br><span class="small">Se qualcosa è rimasto a metà, decidi se riportarlo a oggi.</span></div>` : ""}
    ${dom ? `<div class="note"><strong>Ieri sera hai deciso di cambiare:</strong> ${esc(dom)}</div>` : ""}
  </div>
  <section class="block sys-step" style="margin-top:14px">
    <h2>1. ${SYS_MATTINO[0].t}</h2>
    ${domande(0)}
    ${campo("cose", "Le cose che contano oggi", "Una, due o al massimo tre", true)}
    ${campo("no", "A cosa dico di no", "Per esempio: le notifiche fino alle 11")}
  </section>
  <section class="block sys-step">
    <h2>2. ${SYS_MATTINO[1].t}</h2>
    ${domande(1)}
    ${campo("blocco", "Il blocco di lavoro profondo", "Per esempio: dalle 9 alle 11")}
  </section>
  <section class="block sys-step">
    <h2>3. ${SYS_MATTINO[2].t}</h2>
    ${domande(2)}
    ${campo("passo", "Il primo passo", "Per esempio: apro il file e scrivo il titolo")}
  </section>
  <section class="block sys-step">
    <h2>4. ${SYS_MATTINO[3].t}</h2>
    ${domande(3)}
    <p class="small muted">Qui non serve scrivere: tienile a mente quando arriva una decisione o un imprevisto.</p>
  </section>
  ${act.length ? `<section class="block"><h2>I tuoi sistemi di oggi</h2>
    <ul class="sys-list">${act.map((x) => `<li><strong>${esc(x.cosa)}</strong>${x.quando ? ` · ${esc(x.quando)}` : ""}</li>`).join("")}</ul></section>` : ""}
  <section class="block">
    <p class="sys-err" id="mtErr" role="alert" hidden></p>
    <button class="primary big" id="mtSave">${r.fatto ? "Aggiorna il check" : "Salva il check"}</button>
    <p class="small muted">Le risposte compaiono in Oggi, così le ritrovi durante la giornata.</p>
    <div><button class="small ghost sys-tall" id="mtHide">${s.nascondi ? "Mostra di nuovo il promemoria in Oggi" : "Non mostrare il promemoria in Oggi"}</button></div>
  </section>`;
  const rec = () => (sysObj(s.mattino[t0]) ? s.mattino[t0] : (s.mattino[t0] = {}));
  app.querySelectorAll("[data-m]").forEach((el) => el.addEventListener("input", () => { rec()[el.dataset.m] = el.value.slice(0, 600); sysSaveSoon(); }));
  $("#mtSave").addEventListener("click", () => {
    const v = {}; app.querySelectorAll("[data-m]").forEach((el) => { v[el.dataset.m] = el.value.trim().slice(0, 600); });
    if (!v.cose) { const e = $("#mtErr"); e.textContent = "Scrivi almeno la cosa che conta di più oggi."; e.hidden = false; app.querySelector('[data-m="cose"]').focus(); return; }
    const d = new Date(); Object.assign(rec(), v, { fatto: true, ora: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` });
    const limite = sysPlus(t0, -90); for (const k of Object.keys(s.mattino)) if (k < limite) delete s.mattino[k];
    clearTimeout(sysTimer); sysTimer = 0; save(); sysAuto("mattino");
    toast("Check salvato. Buona giornata."); sysLeave("piano");
  });
  $("#mtHide").addEventListener("click", () => { s.nascondi = !s.nascondi; save(); toast(s.nascondi ? "Il promemoria non compare più in Oggi" : "Il promemoria torna in Oggi"); renderMattino(); });
}

/* ---------- Check della sera: obiettivi contro sistemi ---------- */
let sysSeraDay = null;
/* Fino a mezzogiorno si apre su ieri, se ieri sera il check è mancato. */
function sysSeraDefault() {
  const t0 = today(); const ieri = sysPlus(t0, -1);
  return sysHour() < SYS_SERA_IERI_FINO && !sysSeraFatta(ieri) && !sysSeraFatta(t0) && sysSeraList(ieri).some((x) => x.on) ? ieri : t0;
}
function renderSera(reset) {
  setTop(backBtn()); bindBack();
  const s = sysRec(); const t0 = today(); const ieri = sysPlus(t0, -1);
  if (reset || (sysSeraDay !== t0 && sysSeraDay !== ieri)) sysSeraDay = sysSeraDefault();
  const d = sysSeraDay; const oggi = d === t0;
  const r0 = sysSeraRec(d) || {};
  const act = sysSeraList(d);
  const scelte = (x, key, opts, cur, q) => `<div class="sys-ask"><p id="q-${key}-${x.id}">${q}</p>
    <div class="chips wrap sys-pick" role="group" aria-labelledby="q-${key}-${x.id}">${opts.map(([v, l]) => `<button type="button" data-${key}="${x.id}" data-val="${v}" aria-pressed="${cur === v}">${l}</button>`).join("")}</div></div>`;
  const card = (x) => `<article class="sys-card" data-card="${x.id}">
      <div class="sys-head"><div><strong>${esc(x.cosa)}</strong><span class="small muted">${esc([x.quando, sysVolte(x.volte)].filter(Boolean).join(" · "))}</span></div></div>
      ${sysObjHTML(x) || `<label class="field">L'obiettivo: cosa vuoi ottenere con questo sistema?<input type="text" data-obj="${x.id}" maxlength="160" placeholder="Per esempio: dormire meglio"></label>`}
      ${scelte(x, "fatto", x.volte < 7 ? SYS_FATTO : SYS_FATTO.filter(([v]) => v !== "pausa"), sysFatto(x, d), oggi ? "Oggi l'hai fatto?" : "Ieri l'hai fatto?")}
      ${scelte(x, "verso", SYS_VERSO, sysVerso(x, d), "Ti sta avvicinando all'obiettivo?")}
      <div data-stato="${x.id}">${sysStatoHTML(sysDiag(x, d))}</div>
    </article>`;
  const giorno = (q) => (oggi ? q : q.replace("oggi", "ieri").replace("Domani", "Oggi"));
  app.innerHTML = `<div class="stack">
    <span class="eyebrow">3 minuti, a fine giornata</span>
    <h1>Check della sera</h1>
    <div class="toggle" role="group" aria-label="Giorno da controllare">
      <button type="button" data-g="${ieri}" aria-pressed="${!oggi}">Ieri</button>
      <button type="button" data-g="${t0}" aria-pressed="${oggi}">Oggi</button></div>
    <p class="muted">${sysCap(sysLong(d))}. L'obiettivo è dove vuoi arrivare; il sistema è quello che fai ogni giorno per arrivarci. Per ogni sistema, due domande: l'hai fatto? Ti sta avvicinando all'obiettivo? Rispondi guardando i fatti, non l'umore.</p>
    <p class="small">I modelli: ${sysLink("Sistemi e obiettivi")} · ${sysLink("Circuiti di retroazione")}</p>
    ${r0.fatto ? `<p class="small muted">Check salvato${sysTxt(r0.ora) ? ` alle ${esc(sysTxt(r0.ora))}` : ""}. Puoi cambiare le risposte e salvare di nuovo.</p>` : ""}
  </div>
  <section class="block sys-step" style="margin-top:14px">
    <h2>1. I tuoi sistemi <span class="sys-min">2 minuti</span></h2>
    ${act.length ? act.map(card).join("") : `<p class="note">${s.list.length ? `${oggi ? "Oggi" : "Ieri"} non c'erano sistemi attivi.` : "Non hai ancora sistemi."} <a href="#sis-nuovo">Aggiungi un sistema</a> con il suo obiettivo: ogni sera vedrai se ti ci sta portando.</p>`}
  </section>
  <section class="block sys-step">
    <h2>2. La giornata <span class="sys-min">1 minuto</span></h2>
    <ol class="sys-q">${SYS_SERA_DOM.map(([k, t, q, ph]) => `<li><p>${esc(giorno(q))}</p><span class="small">${sysLink(t)}</span>
      ${k === "domani" ? `<input type="text" data-s="${k}" maxlength="300" aria-label="${esc(giorno(q))}" placeholder="${esc(ph)}" value="${esc(sysTxt(r0[k]))}">`
        : `<textarea data-s="${k}" maxlength="1000" aria-label="${esc(giorno(q))}" placeholder="${esc(ph)}">${esc(sysTxt(r0[k]))}</textarea>`}</li>`).join("")}</ol>
  </section>
  <section class="block">
    <p class="sys-err" id="seErr" role="alert" hidden></p>
    <button class="primary big" id="seSave">${r0.fatto ? "Aggiorna il check" : "Salva il check"}</button>
    <p class="small muted">Le risposte tornano nella revisione della domenica, insieme ai giorni segnati.</p>
    <div><button class="small ghost sys-tall" id="seHide">${s.nascondiSera ? "Mostra di nuovo il promemoria in Oggi" : "Non mostrare il promemoria in Oggi"}</button></div>
  </section>
  <section class="block folds">
    ${fold("Come leggere le risposte", `<ul class="sys-list">
      <li><strong>Lo fai e ti avvicina:</strong> il sistema funziona. Continua così.</li>
      <li><strong>Lo fai, ma non ti avvicina:</strong> il problema è il sistema. Cambialo: più impegno non serve.</li>
      <li><strong>Non riesci a farlo:</strong> il problema è farlo. Rendilo più facile, con la versione da due minuti o un momento più preciso.</li>
    </ul><p class="small muted">Lo stato di ogni sistema guarda gli ultimi 7 giorni, non una sera sola: una giornata storta capita a tutti.</p>`)}
  </section>`;
  const rec = () => { let r = sysSeraRec(d); if (!r) r = s.sera[d] = {}; if (!sysObj(r.r)) r.r = {}; return r; };
  /* Una risposta: tocca di nuovo la stessa per toglierla. */
  const rispondi = (id, k, val) => {
    const r = rec(); const a = sysObj(r.r[id]) ? r.r[id] : (r.r[id] = {});
    if (val) a[k] = val; else delete a[k];
    if (!Object.keys(a).length) delete r.r[id];
  };
  const aggiorna = (x) => {
    app.querySelectorAll(`[data-fatto="${x.id}"]`).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.val === sysFatto(x, d))));
    app.querySelectorAll(`[data-verso="${x.id}"]`).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.val === sysVerso(x, d))));
    const st = app.querySelector(`[data-stato="${x.id}"]`); if (st) st.innerHTML = sysStatoHTML(sysDiag(x, d));
    $("#seErr").hidden = true;
  };
  app.querySelectorAll("[data-fatto]").forEach((b) => b.addEventListener("click", () => {
    const x = s.list.find((y) => y.id === b.dataset.fatto); if (!x) return;
    const val = sysFatto(x, d) === b.dataset.val ? "" : b.dataset.val;
    rispondi(x.id, "f", val); sysMark(x.id, d, val === "si" || val === "mini"); sysResnap(sysMonday(d)); save(); aggiorna(x);
  }));
  app.querySelectorAll("[data-verso]").forEach((b) => b.addEventListener("click", () => {
    const x = s.list.find((y) => y.id === b.dataset.verso); if (!x) return;
    rispondi(x.id, "v", sysVerso(x, d) === b.dataset.val ? "" : b.dataset.val); save(); aggiorna(x);
  }));
  app.querySelectorAll("[data-s]").forEach((el) => el.addEventListener("input", () => { rec()[el.dataset.s] = el.value.slice(0, 1000); sysSaveSoon(); }));
  app.querySelectorAll("[data-obj]").forEach((el) => el.addEventListener("input", () => {
    const x = s.list.find((y) => y.id === el.dataset.obj); if (x) { x.obiettivo = el.value.slice(0, 160); sysSaveSoon(); }
  }));
  app.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => { sysSeraDay = b.dataset.g; renderSera(); }));
  $("#seSave").addEventListener("click", () => {
    const manca = act.find((x) => !sysFatto(x, d) || !sysVerso(x, d));
    if (manca) {
      const e = $("#seErr"); e.textContent = `Rispondi alle due domande per ogni sistema. Manca: ${manca.cosa}.`; e.hidden = false;
      app.querySelector(`[data-card="${manca.id}"] [aria-pressed]`)?.focus(); return;
    }
    const r = rec();
    app.querySelectorAll("[data-s]").forEach((el) => { r[el.dataset.s] = el.value.trim().slice(0, 1000); });
    app.querySelectorAll("[data-obj]").forEach((el) => { const x = s.list.find((y) => y.id === el.dataset.obj); if (x) x.obiettivo = el.value.trim().slice(0, 160); });
    const now = new Date(); Object.assign(r, { fatto: true, ora: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` });
    const limite = sysPlus(t0, -120); for (const k of Object.keys(s.sera)) if (k < limite) delete s.sera[k];
    clearTimeout(sysTimer); sysTimer = 0; save(); sysAuto("sera", d);
    toast(oggi ? "Check salvato. Buona serata." : "Check di ieri salvato."); sysLeave("piano");
  });
  $("#seHide").addEventListener("click", () => {
    s.nascondiSera = !s.nascondiSera; save();
    toast(s.nascondiSera ? "Il promemoria della sera non compare più in Oggi" : "Il promemoria della sera torna in Oggi"); renderSera();
  });
}

/* ---------- Revisione settimanale ---------- */
let sysRevMon = null;
function sysRevDefault() {
  const s = sysRec(); const t0 = today(); const cur = sysMonday(t0); const prev = sysPlus(cur, -7);
  return sysWd(t0) <= 2 && !sysSaved(prev) && s.list.some((x) => x.creato <= sysPlus(prev, 6)) ? prev : cur;
}
function sysHistRow(k) {
  const r = S.sys.rev[k]; const max = r.max | 0, tot = r.tot | 0; const pct = max ? Math.round(tot / max * 100) : 0;
  const conti = sysObj(r.conti) ? Object.values(r.conti).filter(sysObj) : [];
  return `<div>
    <div class="row" style="justify-content:space-between"><strong>${sysCap(sysRange(k))}</strong><span class="muted">${tot} su ${max} · ${pct}%</span></div>
    <div class="sys-bar" role="img" aria-label="${pct} per cento"><i style="width:${pct}%"></i></div>
    ${conti.length ? `<p class="small muted">${conti.map((c) => `${esc(c.cosa)} ${c.n | 0}/${c.tg | 0}`).join(" · ")}</p>` : ""}
    ${String(r.cambio || "").trim() ? `<p class="small"><strong>Modifica:</strong> ${esc(r.cambio)}${r.esito ? ` · ha funzionato: ${esc(String(r.esito).toLowerCase())}` : ""}</p>` : ""}
  </div>`;
}
function renderRevisione(reset) {
  setTop(backBtn()); bindBack();
  const s = sysRec(); const t0 = today(); const cur = sysMonday(t0); const prev = sysPlus(cur, -7);
  if (reset || (sysRevMon !== cur && sysRevMon !== prev)) sysRevMon = sysRevDefault();
  const mon = sysRevMon; const sun = sysPlus(mon, 6);
  const r0 = sysObj(s.rev[mon]) ? s.rev[mon] : {};
  const st = sysStats(mon);
  const prima = sysSavedWeeks().filter((k) => k < mon && k >= sysPlus(mon, -28)).pop();
  const pr = prima && String(s.rev[prima].cambio || "").trim() ? s.rev[prima] : null;
  const worst = st.rows.map((r) => ({ ...r, gap: sysGap(r, mon, t0) })).filter((r) => r.gap >= 1).sort((a, b) => b.gap - a.gap)[0];
  const finora = mon === cur && sysWd(t0) < 6 ? " finora" : "";
  /* Le risposte delle sere di questa settimana */
  const sereGiorni = sysWeekDays(mon).filter((g) => g <= t0); const sereFatte = sereGiorni.filter(sysSeraFatta).length;
  const dalleSere = (k) => {
    const l = sysWeekDays(mon).map((g) => ({ g, t: sysTxt(sysSeraRec(g)?.[k]) })).filter((e) => e.t);
    return l.length ? `<div class="note"><strong>Dalle tue sere:</strong><ul class="sys-list">${l.map((e) => `<li><span class="muted">${SYS_GIORNI[sysWd(e.g)]}:</span> ${esc(e.t)}</li>`).join("")}</ul></div>` : "";
  };
  const daCambiare = st.rows.filter((r) => sysDiag(r.x, mon === cur ? t0 : sun).k === "cambia").map((r) => r.x);
  const meseNuovo = !sysSavedWeeks().some((k) => k !== mon && sysPlus(k, 6).slice(0, 7) === sun.slice(0, 7));
  const hist = sysSavedWeeks().reverse();
  const area = (k, label, ph) => `<textarea data-f="${k}" maxlength="3000" aria-label="${label}" placeholder="${ph}">${esc(r0[k])}</textarea>`;
  app.innerHTML = `<div class="stack">
    <span class="eyebrow">30 minuti, una volta a settimana</span>
    <h1>Revisione della settimana</h1>
    <div class="toggle" role="group" aria-label="Settimana da rivedere">
      <button type="button" data-w="${prev}" aria-pressed="${mon === prev}">Settimana scorsa</button>
      <button type="button" data-w="${cur}" aria-pressed="${mon === cur}">Questa settimana</button></div>
    <p class="muted">${sysCap(sysRange(mon))}.${r0.data ? ` Revisione salvata ${sysOn(r0.data)}.` : " Fai i cinque passi in ordine: i tempi sono indicativi."}</p>
  </div>
  <section class="block sys-step" style="margin-top:14px">
    <h2>1. Conta <span class="sys-min">5 minuti</span></h2>
    ${st.rows.length ? `<p class="small muted">I numeri vengono dai giorni segnati. Se hai dimenticato di segnare qualcosa, correggi qui.</p>
      ${st.rows.map(({ x }) => sysCard(x, mon, t0)).join("")}
      <p class="sys-total">In tutto: <strong>${st.tot} su ${st.max}</strong>, il ${st.pct}%.</p>
      <p class="small muted">Check della sera fatti: ${sereFatte} su ${sereGiorni.length}.</p>`
    : `<p class="note">${s.list.length ? "In questa settimana non c'erano ancora sistemi attivi." : "Non hai ancora sistemi da contare."} <a href="#sis-nuovo">Aggiungi un sistema</a>; intanto puoi fare gli altri passi.</p>`}
    ${pr ? `<div class="sheet"><span class="eyebrow">La modifica che avevi deciso</span><p>${esc(pr.cambio)}</p><p style="font-weight:600">Ha funzionato?</p>
      <div class="chips wrap sys-pick">${["Sì", "In parte", "No"].map((e) => `<button type="button" data-esito="${e}" aria-pressed="${pr.esito === e}">${e}</button>`).join("")}</div></div>` : ""}
  </section>
  <section class="block sys-step">
    <h2>2. Cosa ha funzionato <span class="sys-min">5 minuti</span></h2>
    <p>Quale piccola parte di quello che hai fatto ha portato quasi tutto il risultato? Tienila, e falla più spesso.</p>
    <span class="small">${sysLink("Principio di Pareto")}</span>
    ${dalleSere("bene")}
    ${area("bene", "Cosa ha funzionato", "Per esempio: allenarmi subito dopo il lavoro, senza passare da casa")}
  </section>
  <section class="block sys-step">
    <h2>3. Cosa si è inceppato <span class="sys-min">10 minuti</span></h2>
    <p>${worst ? `Il sistema saltato più spesso${finora}: <strong>${esc(worst.x.cosa)}</strong>, ${worst.n} su ${worst.tg}. Chiediti perché è saltato, poi perché ancora, fino alla causa vera.`
      : "Nessun sistema è rimasto indietro. Se qualcosa si è inceppato lo stesso, chiediti perché, poi perché ancora, fino alla causa vera."} Di solito è l'orario, il posto o un'azione troppo grande, non la forza di volontà.</p>
    ${daCambiare.length ? `<p>Lo fai, ma non ti avvicina all'obiettivo: ${daCambiare.map((x) => `<strong>${esc(x.cosa)}</strong>`).join(", ")}. Qui il problema non è la costanza, è il sistema: cerca un'azione diversa, più vicina all'obiettivo.</p>` : ""}
    <span class="small">${sysLink("I cinque perché")}</span>
    ${dalleSere("blocco")}
    ${area("inceppato", "Cosa si è inceppato e perché", "Per esempio: la sera ero troppo stanco, perché…")}
  </section>
  <section class="block sys-step">
    <h2>4. Cambia una sola cosa <span class="sys-min">5 minuti</span></h2>
    <p>Una modifica sola, così la settimana dopo sai se ha funzionato. Per esempio: sposta l'orario, rimpicciolisci l'azione, prepara la sera prima quello che serve.</p>
    <span class="small">${sysLink("Test A/B e confronti controllati")}</span>
    <input type="text" data-f="cambio" maxlength="300" aria-label="La modifica da provare" placeholder="Per esempio: la corsa alle 7 invece che alle 19" value="${esc(r0.cambio)}">
    ${worst ? `<a class="small" href="#sis-${worst.x.id}">Modifica il sistema «${esc(worst.x.cosa)}»</a>` : ""}
  </section>
  <section class="block sys-step">
    <h2>5. Prepara la settimana <span class="sys-min">5 minuti</span></h2>
    ${objRevHTML()}
    <label class="field">Le tre cose importanti ${mon === cur ? "della prossima settimana" : "di questa settimana"}${area("tre", "Le tre cose importanti", "Una per riga")}</label>
    <label class="field">Cosa potrebbe farmi saltare i sistemi, e come lo evito?<input type="text" data-f="rischio" maxlength="300" placeholder="Per esempio: cena fuori, corsa al mattino" value="${esc(r0.rischio)}"></label>
    <span class="small">${sysLink("L'inversione")}</span>
    <label class="sys-check"><input type="checkbox" data-f="agenda"${r0.agenda ? " checked" : ""}><span>Ho messo in agenda il tempo per le tre cose e per i sistemi</span></label>
  </section>
  <section class="block folds">
    <details class="fold"${meseNuovo ? " open" : ""}><summary><h2>Una volta al mese</h2></summary><div class="fold-body">
      <p class="small muted">${meseNuovo ? "È la prima revisione del mese: guarda anche il quadro intero." : "Da fare nella prima revisione di ogni mese."}</p>
      <ul class="sys-list"><li>Quale sistema tengo, quale cambio, quale tolgo?</li><li>Quale area della mia vita sto trascurando?</li><li>Cosa ho imparato questo mese, e cosa voglio imparare nel prossimo?</li></ul>
      ${area("mese", "Revisione del mese", "Le tue risposte")}
    </div></details>
  </section>
  <section class="block">
    <button class="primary big" id="revSave">${r0.data ? "Aggiorna la revisione" : "Salva la revisione"}</button>
    <p class="small muted">Salva i numeri della settimana e le tue risposte: li ritrovi nello storico qui sotto.</p>
  </section>
  ${hist.length ? `<section class="block"><h2>Le tue settimane</h2><div class="sys-hist">${hist.slice(0, 26).map(sysHistRow).join("")}</div></section>` : ""}`;
  const rec = () => (sysObj(s.rev[mon]) ? s.rev[mon] : (s.rev[mon] = {}));
  app.querySelectorAll("[data-f]").forEach((el) => el.addEventListener(el.type === "checkbox" ? "change" : "input", () => {
    rec()[el.dataset.f] = el.type === "checkbox" ? el.checked : el.value.slice(0, 3000); sysSaveSoon();
  }));
  sysBind(renderRevisione);
  app.querySelectorAll("[data-w]").forEach((b) => b.addEventListener("click", () => { sysRevMon = b.dataset.w; renderRevisione(); }));
  app.querySelectorAll("[data-esito]").forEach((b) => b.addEventListener("click", () => {
    pr.esito = pr.esito === b.dataset.esito ? "" : b.dataset.esito; save(); renderRevisione();
  }));
  $("#revSave").addEventListener("click", () => {
    const r = rec();
    app.querySelectorAll("[data-f]").forEach((el) => { r[el.dataset.f] = el.type === "checkbox" ? el.checked : el.value.trim().slice(0, 3000); });
    r.data = today(); sysSnap(mon); clearTimeout(sysTimer); sysTimer = 0; save(); sysAuto("revisione");
    toast("Revisione salvata"); renderRevisione();
  });
}
