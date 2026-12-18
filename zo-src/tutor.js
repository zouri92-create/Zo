/* ====================================================================
   Tutor AI: un aiuto per tutto quello che c'è in ZO.
   Risponde Claude, con l'account claude.ai di chi usa l'app, quando ZO è aperto come
   artifact su claude.ai (capacità «sample» del runtime degli artifact: niente chiavi,
   niente costi in più). Altrove (il file aperto dal telefono o dal computer, anche senza
   internet) prepara il testo da copiare in una chat, con la pagina aperta e il contesto.
   Cosa riceve Claude a ogni domanda: le istruzioni (aiRules), la mappa dell'app (aiMappa),
   l'elenco dei 465 modelli (aiIndex), progressi, traguardi, sistemi con il loro stato,
   ultimo check della sera e ultime note del diario (aiUserCtx), la pagina aperta
   (aiPageCtx: per una scheda, tutta la scheda) e gli ultimi AI_SEND messaggi.
   Strumenti, se il runtime li offre: leggi_modello, proponi_sistema, proponi_traguardo.
   Le proposte compaiono come schede con un pulsante: si salvano solo se si preme.
   Le risposte non diventano mai HTML così come sono: aiMd() fa l'escape di tutto e poi
   riconosce solo paragrafi, elenchi, **grassetto** e [[Nome]], che diventa un link
   a un modello o a una pagina di ZO (mai a siti esterni).
   La conversazione resta in questo browser: localStorage «zo-tutor-v1», al massimo
   AI_KEEP messaggi. Il pulsante del tutor è in basso a destra; nella sessione è in alto.
   ==================================================================== */
const AI_KEY = "zo-tutor-v1";
const AI_KEEP = 40, AI_SEND = 12;
/* sample: undefined finché non si sa, null se Claude non c'è, altrimenti la funzione */
/* gen cambia con «Nuova»: una risposta che arriva dopo non entra nella conversazione nuova */
const AI = { turns: [], sample: undefined, tools: false, off: "", busy: false, ctl: null, live: null, err: "", copia: "", prevFocus: null, gen: 0 };

const AI_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>';
const AI_SEND_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
const AI_STOP_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
const AI_X_ICON = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const aiTopBtn = () => `<button type="button" class="iconbtn ghost" data-ai aria-label="Tutor AI: fai una domanda" title="Tutor AI">${AI_ICON}</button>`;

/* ---------- pagine e link ---------- */
const AI_PAGINE = { piano: "Oggi", obiettivi: "I miei obiettivi", sistemi: "I miei sistemi", mattino: "Check del mattino", sera: "Check della sera",
  revisione: "Revisione della settimana", flashcard: "Flashcard", biblioteca: "Biblioteca", atlante: "Atlante visivo", palestra: "Palestra",
  reticolo: "Reticolo mentale", feynman: "Laboratorio Feynman", tutor: "Tutor socratico", progressi: "Progressi", ripasso: "Ripasso", diario: "Diario",
  regole: "Le mie regole", decisione: "Ho una decisione da prendere", impostazioni: "Opzioni", percorso: "Percorso per chi parte da zero", sessione: "Sessione di oggi" };
/* Nomi che il tutor può scrivere tra [[ ]] per una pagina, anche nella forma breve */
const AI_ALIAS = { obiettivi: "obiettivi", sistemi: "sistemi", atlante: "atlante", reticolo: "reticolo", revisione: "revisione", regole: "regole",
  "check mattino": "mattino", "check sera": "sera", sessione: "sessione", "sessione di oggi": "piano", "opzioni": "impostazioni", "feynman": "feynman" };
const aiKey = (t) => norm(t).replace(/^(il|lo|la|i|gli|le|l|un|una|uno) /, "").trim();
let AI_TIT = null, AI_PAG = null;
function aiTitolo(t) {
  if (!AI_TIT) { AI_TIT = new Map(); for (const m of MODELS) { const k = aiKey(m.title); if (!AI_TIT.has(k)) AI_TIT.set(k, m); } }
  return BY_T[t] || AI_TIT.get(aiKey(t)) || null;
}
function aiPagina(t) {
  if (!AI_PAG) {
    AI_PAG = new Map();
    for (const [h, nome] of Object.entries(AI_PAGINE)) AI_PAG.set(aiKey(nome), h === "sessione" ? "piano" : h);
    for (const [a, h] of Object.entries(AI_ALIAS)) AI_PAG.set(aiKey(a), h === "sessione" ? "piano" : h);
  }
  return AI_PAG.get(aiKey(t)) || "";
}
function aiPageLabel() {
  if (view.name === "model" && BY[view.slug]) return `scheda «${BY[view.slug].title}»`;
  return AI_PAGINE[view.name] || "ZO";
}

/* ---------- risposte: un Markdown minimo, sempre con l'escape ---------- */
const aiUnesc = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" }[e]));
function aiLink(raw) {
  const name = aiUnesc(raw).trim();
  const m = aiTitolo(name);
  if (m) return `<a class="ai-link" href="#m-${m.slug}">${esc(m.title)}</a>`;
  const pg = aiPagina(name);
  return pg ? `<a class="ai-link" href="#${pg}">${esc(name)}</a>` : esc(name);
}
function aiInline(s) {
  return esc(s)
    .replace(/\[\[([^\]\n]{1,90})\]\]/g, (_, n) => aiLink(n))
    .replace(/\[([^\]\n]{1,200})\]\([^)\s]*\)/g, "$1")
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`\n]+)`/g, "$1");
}
function aiMd(text) {
  let html = "", list = "", para = [];
  const flushP = () => { if (para.length) { html += `<p>${para.join("<br>")}</p>`; para = []; } };
  const flushL = () => { if (list) { html += `</${list}>`; list = ""; } };
  for (const raw of String(text ?? "").replace(/\r/g, "").split("\n")) {
    const l = raw.trimEnd();
    if (!l.trim()) { flushP(); flushL(); continue; }
    const ul = /^\s*[-*•]\s+(.*)$/.exec(l), ol = /^\s*(\d{1,3})[.)]\s+(.*)$/.exec(l), hd = /^\s*#{1,6}\s+(.*)$/.exec(l);
    if (ul || ol) {
      flushP(); const t = ul ? "ul" : "ol";
      if (list !== t) { flushL(); html += `<${t}>`; list = t; }
      html += ul ? `<li>${aiInline(ul[1])}</li>` : `<li value="${Number(ol[1])}">${aiInline(ol[2])}</li>`;
      continue;
    }
    flushL();
    if (hd) { flushP(); html += `<p><strong>${aiInline(hd[1].replace(/\*\*/g, ""))}</strong></p>`; continue; }
    if (/^\s*(---+|\*\*\*+)\s*$/.test(l)) { flushP(); continue; }
    para.push(aiInline(l));
  }
  flushP(); flushL();
  return html;
}

/* ---------- il contesto che riceve Claude ---------- */
const aiCut = (s, n) => { s = String(s ?? "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim(); return s.length > n ? s.slice(0, n) + "…" : s; };
const aiPairs = (a, sep) => (Array.isArray(a) ? a.map((x) => (Array.isArray(x) ? `${x[0]}: ${x[1]}` : String(x))).join(sep) : "");
function aiModelText(m, max = 7000) {
  const r = S.rules[m.slug];
  return aiCut([
    `«${m.title}» (${CATS[m.cat] || m.cat})${S.done[m.slug] ? " · già studiato" : ""}`,
    m.tag && `Idea in una riga: ${m.tag}`,
    m.sp && `Spiegazione rapida: ${m.sp}`,
    m.st && `Storia: ${m.st}`,
    Array.isArray(m.ap) && m.ap.length && `Approfondimento: ${m.ap.join(" ")}`,
    Array.isArray(m.ri) && m.ri.length && `Quando riconoscerlo: ${aiPairs(m.ri, "; ")}`,
    Array.isArray(m.es) && m.es.length && `Esempi: ${aiPairs(m.es, " | ")}`,
    m.er && `Errore comune: ${m.er}`,
    Array.isArray(m.q) && m.q.length && `Domande da farsi: ${m.q.join(" ")}`,
    Array.isArray(m.ex) && m.ex.length && `Missioni: ${m.ex.join(" ")}`,
    r && r.when && `La regola scritta da chi usa ZO: ${ruleText(r)}`,
  ].filter(Boolean).join("\n"), max);
}
function aiPageCtx() {
  if (view.name === "model" && BY[view.slug]) return `PAGINA APERTA: la scheda del modello.\n${aiModelText(BY[view.slug])}`;
  let txt = ""; try { txt = app.innerText; } catch {}
  return `PAGINA APERTA: ${aiPageLabel()}.\nTesto visibile della pagina:\n${aiCut(txt, 4000)}`;
}
function aiSys(x, r) {
  return `«${x.cosa}» (area ${x.area}; ${sysVolte(x.volte)}${x.quando.trim() ? `; quando: ${x.quando}` : ""}${x.mini.trim() ? `; versione da due minuti: ${x.mini}` : ""}${x.obiettivo.trim() ? `; obiettivo: ${x.obiettivo}` : ""}): questa settimana ${r.n} su ${r.tg}; stato: ${SYS_STATO[r.g.k]}. ${r.g.t}`;
}
function aiUserCtx() {
  const t0 = today(); const mon = sysMonday(t0); const cur = currentModel(); const s = sysRec();
  const out = [`DATI DI CHI USA ZO (oggi è ${sysLong(t0)}):`];
  if (S.nome) out.push(`Nome: ${S.nome}`);
  out.push(`Progressi: ${doneCount()} modelli completati su ${MODELS.length}${cur ? `; modello in corso: «${cur.title}»` : ""}; ripassi da fare oggi: ${dueList().length}.`);
  out.push("Obiettivi principali, con i loro sistemi:");
  const visti = new Set();
  for (const o of OBJ) {
    const t = objTraguardo(o); const st = objStato(o, t0);
    out.push(`- ${o.titolo}: ${t ? `traguardo «${t}»` : "traguardo non ancora scritto"}.`);
    for (const r of st.rows) { visti.add(r.x.id); out.push(`  · sistema ${aiSys(r.x, r)}`); }
  }
  const altri = s.list.filter((x) => x.on && !visti.has(x.id));
  if (altri.length) { out.push("Altri sistemi:"); for (const x of altri) out.push(`  · sistema ${aiSys(x, { g: sysDiag(x, t0), n: sysCount(x, mon), tg: sysTarget(x, mon) })}`); }
  if (!s.list.some((x) => x.on)) out.push("Nessun sistema attivo.");
  const ls = Object.keys(s.sera).filter(sysSeraFatta).sort().pop();
  if (ls) {
    const r = sysSeraRec(ls);
    const p = [["bene", "cosa ha funzionato"], ["blocco", "cosa ha bloccato"], ["domani", "domani cambio"]].map(([k, l]) => sysTxt(r[k]) && `${l}: ${aiCut(sysTxt(r[k]), 300)}`).filter(Boolean);
    out.push(`Ultimo check della sera (${sysLong(ls)})${p.length ? ": " + p.join("; ") : ""}.`);
  }
  const note = S.journal.filter((e) => e && typeof e.testo === "string" && e.testo.trim()).slice(-3);
  if (note.length) out.push("Ultime note del diario: " + note.map((e) => `(${e.data || ""}${e.slug && BY[e.slug] ? `, ${BY[e.slug].title}` : ""}) ${aiCut(e.testo, 240)}`).join(" | "));
  return out.join("\n");
}
let AI_INDEX = "";
function aiIndex() {
  return AI_INDEX ||= `I ${MODELS.length} MODELLI DI ZO, per area (usa questi titoli esatti):\n` +
    Object.entries(CATS).map(([c, nome]) => `${nome}: ${MODELS.filter((m) => m.cat === c).map((m) => m.title).join("; ")}`).join("\n");
}
function aiRules(copia = false) {
  return [
    "Sei il tutor di ZO, un'app in italiano per imparare 465 modelli mentali e costruire sistemi, cioè azioni piccole e regolari, verso quattro obiettivi principali: stare in salute, fare più soldi, conoscenza con i modelli mentali, sbagliare meno. Aiuti chi usa l'app in tutto: capire un modello o una pagina, usare le funzioni, scegliere il modello giusto per un problema, ricevere consigli pratici sui propri obiettivi e sistemi.",
    "Come rispondi:",
    "- In italiano semplice, con frasi brevi e un tono caldo e diretto. Dai del tu. Non usare forme al maschile o al femminile riferite a chi ti scrive: scrivi «hai fatto bene», non «sei stato bravo».",
    "- Breve: di solito da 3 a 8 frasi, oppure un elenco corto. Vai più a fondo solo se te lo chiedono.",
    "- Per spiegare un modello: l'idea in una frase, poi un esempio concreto di vita quotidiana, meglio se legato agli obiettivi e ai sistemi qui sotto. Se non è chiaro, cambia esempio e semplifica, poi chiudi con una domanda per verificare.",
    "- Per i consigli: uno o due passi concreti da fare oggi o in questa settimana, non dieci.",
    "- Usa i dati qui sotto (traguardi, sistemi, stato, check della sera) per consigli su misura. Se un sistema è «da cambiare» o «da rendere più facile», dillo con delicatezza e proponi una modifica precisa.",
    copia ? "" : "- Quando nomini un modello della Biblioteca di ZO o una pagina dell'app, scrivi il nome esatto tra doppie parentesi quadre, così diventa un link: [[L'inversione]], [[I miei sistemi]]. Pagine: [[Oggi]], [[I miei obiettivi]], [[I miei sistemi]], [[Check del mattino]], [[Check della sera]], [[Revisione della settimana]], [[Flashcard]], [[Biblioteca]], [[Atlante visivo]], [[Palestra]], [[Reticolo mentale]], [[Laboratorio Feynman]], [[Tutor socratico]], [[Progressi]], [[Ripasso]], [[Diario]], [[Le mie regole]], [[Ho una decisione da prendere]], [[Opzioni]]. Per tutto il resto niente parentesi.",
    copia ? "" : "- Formattazione: solo paragrafi, elenchi con «- » e **grassetto**. Niente tabelle e niente titoli.",
    copia ? "" : AI.tools
      ? "- Strumenti: leggi_modello ti dà la scheda completa di un modello (usalo quando devi spiegarne uno che non è nella pagina aperta). proponi_sistema e proponi_traguardo mostrano una proposta con un pulsante: si salva solo se la persona lo preme, quindi non dire che è già salvata. Proponi solo quando te lo chiedono o quando è chiaramente utile, una proposta alla volta."
      : "- Se ti chiedono di creare un sistema o un traguardo, descrivilo con precisione (area, obiettivo, cosa, quando, versione da due minuti, volte a settimana) e spiega che si aggiunge da [[I miei sistemi]] o da [[I miei obiettivi]].",
    "- Salute e soldi: dai indicazioni generali e di buon senso. Per sintomi, farmaci, diete particolari, investimenti specifici, debiti o tasse, consiglia anche di sentire un professionista.",
    "- Non inventare funzioni dell'app: usa la mappa qui sotto. Se non sai qualcosa, dillo.",
  ].filter(Boolean).join("\n");
}
function aiMappa() {
  return [
    "MAPPA DI ZO (cinque schede in basso: Oggi, Flashcard, Biblioteca, Progressi, Opzioni):",
    "- Oggi: la sessione del giorno, circa 10 minuti (ripasso a memoria dei modelli già visti, un modello nuovo in pochi passi, una missione da fare nella giornata); il check del mattino; la scheda dei quattro obiettivi; i sistemi di oggi; il check della sera; la revisione della domenica. In fondo: Ho una decisione da prendere, Le mie regole, I miei sistemi.",
    "- I miei obiettivi: per ognuno dei quattro obiettivi un traguardo scritto con parole proprie, i sistemi che ci portano e sei modelli utili.",
    "- I miei sistemi: azioni piccole con un momento preciso e una versione da due minuti, segnate giorno per giorno su una griglia settimanale; al massimo 10 attivi; ogni sistema ha un'area (Salute, Soldi, Lavoro, Conoscenza, Sbagliare meno, Relazioni, Ordine, Altro).",
    "- Check del mattino: dieci domande da dieci modelli, in quattro passi, per preparare la giornata. Check della sera: per ogni sistema «l'hai fatto?» e «ti avvicina all'obiettivo?», poi tre domande sulla giornata; dalle risposte degli ultimi 7 giorni esce lo stato di ogni sistema: funziona, da cambiare, da rendere più facile, da guardare. Revisione della settimana: cinque passi la domenica, circa 30 minuti.",
    "- Flashcard: ripasso veloce dei modelli. Biblioteca: tutti i 465 modelli con ricerca e filtri; da lì Atlante visivo (un diagramma per ogni modello e molti simulatori), Palestra (esercizi e casi svolti), Reticolo mentale (collegamenti tra modelli e percorsi), Laboratorio Feynman (spiegare con parole tue), Tutor socratico (domande guidate, anche senza internet).",
    "- Ogni scheda modello: spiegazione rapida, storia, approfondimento, quando riconoscerlo, esempi, errore comune, domande da farsi, verifica veloce, missione, diario del modello.",
    "- Progressi: modelli completati, ripasso a intervalli (1, 3, 7, 14, 30 e 60 giorni), diario, le mie regole. Ho una decisione da prendere: suggerisce i modelli adatti e salva la decisione nel diario. Opzioni: nome, ordine e ritmo del percorso, copia dei dati per un altro dispositivo, azzeramento dei progressi.",
    "- ZO salva tutto nel browser di chi lo usa, senza account.",
  ].join("\n");
}
function aiInput() {
  const head = [aiRules(), aiMappa(), aiIndex(), aiUserCtx(), aiPageCtx()].join("\n\n");
  const hist = AI.turns.slice(-AI_SEND).filter((t) => String(t.content).trim())
    .map((t) => ({ role: t.role, content: t.role === "user" && t.page ? `[Pagina aperta: ${t.page}]\n${t.content}` : t.content }));
  return [{ role: "user", content: head }, ...hist];
}
const aiPromptCopia = (q) => [aiRules(true), aiMappa(), aiUserCtx(), aiPageCtx(), `LA MIA DOMANDA:\n${q}`].join("\n\n");

/* ---------- strumenti: leggere una scheda, proporre un sistema o un traguardo ---------- */
const aiStr = (v, n) => sysTxt(String(v ?? "")).slice(0, n);
function aiPropose(turn, tipo, inp) {
  let p;
  if (tipo === "sistema") {
    const cosa = aiStr(inp?.cosa, 120);
    if (!cosa) throw new Error("Manca «cosa»: l'azione del sistema.");
    p = { tipo, area: SYS_AREE.includes(inp?.area) ? inp.area : "Altro", cosa, obiettivo: aiStr(inp?.obiettivo, 160), quando: aiStr(inp?.quando, 120),
      mini: aiStr(inp?.mini, 120), volte: Math.min(7, Math.max(1, Math.round(Number(inp?.volte)) || 7)) };
  } else {
    const o = objByKey(String(inp?.obiettivo ?? "")); const t = aiStr(inp?.traguardo, 200);
    if (!o) throw new Error("«obiettivo» deve essere salute, soldi, conoscenza o decisioni.");
    if (!t) throw new Error("Manca il traguardo.");
    p = { tipo, k: o.k, t };
  }
  turn.props = (turn.props || []).concat(p).slice(-4);
  aiPaintLive();
  return `Proposta mostrata con il pulsante «${tipo === "sistema" ? "Aggiungi ai miei sistemi" : "Salva come traguardo"}». Non è ancora salvata: decide la persona.`;
}
function aiTools(turn) {
  return [
    { name: "leggi_modello",
      description: "Restituisce la scheda completa di un modello della Biblioteca di ZO: idea, spiegazione, storia, approfondimento, quando riconoscerlo, esempi, errore comune, domande e missioni. Usalo quando devi spiegare un modello che non è già nella pagina aperta.",
      inputSchema: { type: "object", properties: { titolo: { type: "string", description: "Il titolo del modello, come nell'elenco" } }, required: ["titolo"] },
      execute: (inp) => {
        const m = aiTitolo(String(inp?.titolo ?? ""));
        if (!m) throw new Error("In ZO non c'è un modello con questo titolo: scegline uno dall'elenco.");
        aiStatus(`Leggo la scheda «${m.title}»…`, true);
        return aiModelText(m, 9000);
      } },
    { name: "proponi_sistema",
      description: "Mostra a chi usa ZO la proposta di un nuovo sistema (un'azione piccola con un momento preciso) con il pulsante «Aggiungi ai miei sistemi». Non salva niente: si salva solo se la persona preme il pulsante. Usalo quando ti chiede di creare o cambiare un sistema.",
      inputSchema: { type: "object", properties: {
        area: { type: "string", enum: SYS_AREE },
        obiettivo: { type: "string", description: "Il risultato che vuole ottenere, concreto" },
        cosa: { type: "string", description: "L'azione, piccola e controllabile con un sì o un no" },
        quando: { type: "string", description: "Il momento preciso, o dopo cosa" },
        mini: { type: "string", description: "La versione da due minuti, per i giorni difficili" },
        volte: { type: "integer", minimum: 1, maximum: 7, description: "Quante volte a settimana" } }, required: ["area", "cosa"] },
      execute: (inp) => aiPropose(turn, "sistema", inp) },
    { name: "proponi_traguardo",
      description: "Mostra a chi usa ZO la proposta di un traguardo per uno dei quattro obiettivi principali, con il pulsante «Salva come traguardo». Non salva niente da solo.",
      inputSchema: { type: "object", properties: {
        obiettivo: { type: "string", enum: OBJ.map((o) => o.k), description: "salute, soldi, conoscenza, oppure decisioni per «sbagliare meno»" },
        traguardo: { type: "string", description: "Il traguardo, concreto: con un numero e una data" } }, required: ["obiettivo", "traguardo"] },
      execute: (inp) => aiPropose(turn, "traguardo", inp) },
  ];
}
function aiPropHTML(p, i) {
  if (p.tipo === "sistema") return `<div class="ai-prop"><span class="eyebrow">Proposta di sistema · ${esc(p.area)}</span><strong>${esc(p.cosa)}</strong>
    <ul class="sys-list small">${p.obiettivo ? `<li>Obiettivo: ${esc(p.obiettivo)}</li>` : ""}${p.quando ? `<li>Quando: ${esc(p.quando)}</li>` : ""}<li>${esc(sysCap(sysVolte(p.volte)))}</li>${p.mini ? `<li>Versione da due minuti: ${esc(p.mini)}</li>` : ""}</ul>
    ${p.fatto ? `<p class="ok-line">Aggiunto ai tuoi sistemi ✓</p>` : `<div><button type="button" class="primary small" data-ai-prop="${i}">Aggiungi ai miei sistemi</button></div>`}</div>`;
  const o = objByKey(p.k); const prima = objTraguardo(o);
  return `<div class="ai-prop"><span class="eyebrow">Proposta di traguardo · ${esc(o ? o.nome : "")}</span><strong>${esc(p.t)}</strong>
    ${!p.fatto && prima && prima !== p.t ? `<p class="small muted">Prende il posto di: «${esc(prima)}»</p>` : ""}
    ${p.fatto ? `<p class="ok-line">Salvato nei tuoi obiettivi ✓</p>` : `<div><button type="button" class="primary small" data-ai-prop="${i}">Salva come traguardo</button></div>`}</div>`;
}
function aiApply(turn, i) {
  const p = turn && Array.isArray(turn.props) ? turn.props[i] : null; if (!p || p.fatto) return;
  if (p.tipo === "sistema") {
    const s = sysRec();
    if (s.list.filter((x) => x.on).length >= SYS_MAX) { toast(`Hai già ${SYS_MAX} sistemi attivi: mettine uno in pausa prima.`); return; }
    s.list.push(sysFix({ id: sysNewId(), area: p.area, obiettivo: p.obiettivo, cosa: p.cosa, quando: p.quando, mini: p.mini, volte: p.volte, on: true, creato: today() }));
    toast("Sistema aggiunto");
  } else if (objByKey(p.k) && String(p.t).trim()) { objRec(); S.obj[p.k] = { t: String(p.t).trim().slice(0, 200), ora: today() }; toast("Traguardo salvato"); }
  else return;
  p.fatto = true; save(); aiSave(); aiRenderMsgs();
  if (["piano", "obiettivi", "sistemi"].includes(view.name)) route();
}

/* ---------- conversazione salvata ---------- */
function aiLoad() {
  try {
    const d = JSON.parse(localStorage.getItem(AI_KEY) || "null");
    const ok = (p) => sysObj(p) && (p.tipo === "sistema" ? typeof p.cosa === "string" : p.tipo === "traguardo" && typeof p.t === "string");
    AI.turns = (d && Array.isArray(d.turns) ? d.turns : []).filter((t) => sysObj(t) && (t.role === "user" || t.role === "assistant") && typeof t.content === "string")
      .map((t) => ({ role: t.role, content: t.content.slice(0, 20000), ...(t.page ? { page: String(t.page).slice(0, 120) } : {}), ...(t.cut ? { cut: true } : {}), ...(t.stop ? { stop: true } : {}),
        ...(Array.isArray(t.props) ? { props: t.props.filter(ok).slice(0, 4) } : {}) })).slice(-AI_KEEP);
  } catch { AI.turns = []; }
}
function aiSave() { try { localStorage.setItem(AI_KEY, JSON.stringify({ v: 1, turns: AI.turns.slice(-AI_KEEP) })); } catch {} }

/* ---------- Claude: c'è o non c'è ---------- */
function aiInit() {
  let c = null;
  try { c = window.claude && typeof window.claude.use === "function" ? window.claude : null; } catch {}
  if (!c) { AI.sample = null; return; }
  Promise.resolve().then(() => c.use("sample")).then(async (fn) => {
    AI.sample = typeof fn === "function" ? fn : null;
    if (AI.sample) { try { const lim = await AI.sample.limits(); AI.tools = !!(lim && lim.tools && lim.tools.maxCount >= 3); } catch { AI.tools = false; } }
    aiRender();
  }, () => { AI.sample = null; aiRender(); });
}
const aiMode = () => (AI.off || AI.sample === null ? "copia" : AI.sample === undefined ? "attesa" : "claude");
const AI_PERM = {
  not_granted: "Hai scelto di non permettere a ZO di usare Claude. Puoi cambiare idea dal menu dell'artifact, alla voce dei permessi, e poi riaprire la pagina.",
  sampling_disabled: "Claude non è disponibile per questo account.",
  not_declared: "In questa versione dell'app il tutor non è attivo.",
  capability_disabled: "In questa vista il tutor non può usare Claude.",
  capability_removed: "Questa versione dell'app di Claude non permette ancora il tutor.",
};
function aiErr(code, e) {
  if (AI_PERM[code]) {
    AI.off = AI_PERM[code]; aiRender();
    /* la domanda non è persa: resta nel campo, pronta da copiare */
    const last = AI.turns[AI.turns.length - 1]; const q = $("#aiQ");
    if (q && last && last.role === "user" && !q.value.trim()) { q.value = last.content; aiGrow(); }
    return;
  }
  const msg = {
    rate_limited: e && e.reason === "usage_limit" ? "Hai raggiunto il limite di utilizzo del tuo piano Claude. Riprova più tardi." : "Troppe domande in poco tempo. Aspetta un po' e riprova.",
    session_expired: "Accedi di nuovo a claude.ai, poi riprova.",
    refused: "Il tutor non può rispondere a questa domanda. Prova a chiederla in un altro modo.",
    empty_completion: "Nessuna risposta. Prova a chiedere in modo più semplice.",
    prompt_too_large: "La conversazione era troppo lunga: ho tenuto solo gli ultimi messaggi. Riprova.",
    tools_unavailable: "Qui il tutor non può usare i suoi strumenti: riprova, risponderà senza.",
    invalid_request: "Il tutor non è riuscito a mandare la domanda. Premi «Nuova» e riprova.",
    transform_error: "Il tutor non è riuscito a mandare la domanda. Premi «Nuova» e riprova.",
    cancelled: "",
  }[code];
  if (code === "prompt_too_large") AI.turns = AI.turns.slice(-3);
  if (code === "tools_unavailable") AI.tools = false;
  if (["invalid_request", "transform_error", "queue_overflow"].includes(code)) console.warn("Tutor AI:", code, e && e.message);
  aiStatus(msg ?? "Risposta interrotta: forse un problema di connessione. Riprova.", false, ["upstream_error", "tools_unavailable", "prompt_too_large"].includes(code) || msg === undefined);
}
/* Quando non arriva niente e riprovare uguale non serve, la domanda torna nel campo, da cambiare o rimandare */
const AI_RIDAI = ["refused", "empty_completion", "rate_limited", "session_expired", "cancelled", "invalid_request", "transform_error"];
function aiGiveBack() {
  const last = AI.turns[AI.turns.length - 1]; if (!last || last.role !== "user") return;
  AI.turns.pop();
  const q = $("#aiQ"); if (q && !q.value.trim()) { q.value = last.content; aiGrow(); }
}

/* ---------- invio ---------- */
async function aiSend(q, again = false) {
  if (AI.busy) return;
  if (!again) { q = String(q ?? "").trim().slice(0, 2000); if (!q) return; }
  if (aiMode() === "attesa") { toast("Il tutor si sta collegando a Claude: un momento."); return; }
  if (aiMode() !== "claude") { if (!again) aiCopy(q); return; }
  if (again) { while (AI.turns.length && AI.turns[AI.turns.length - 1].role === "assistant") AI.turns.pop(); }
  else { AI.turns.push({ role: "user", content: q, page: aiPageLabel() }); const ta = $("#aiQ"); if (ta) { ta.value = ""; aiGrow(); } }
  if (!AI.turns.length || AI.turns[AI.turns.length - 1].role !== "user") return;
  const turn = { role: "assistant", content: "", props: [] };
  const gen = AI.gen;
  AI.live = turn; AI.busy = true; AI.err = "";
  aiSave(); aiRenderMsgs(); aiBusyUI();
  const ctl = new AbortController(); AI.ctl = ctl;
  const t0 = Date.now(); let scrive = false, errObj = null;
  const tick = () => aiStatus(`${scrive ? "Sto scrivendo" : "Sto pensando"}… ${Math.round((Date.now() - t0) / 1000)} s`, true);
  tick(); const timer = setInterval(tick, 1000);
  const opts = { signal: ctl.signal, onText: ({ text }) => { turn.content = text; aiPaintLive(); if (!scrive) { scrive = true; tick(); } } };
  /* ogni domanda vuole una risposta nuova; le chiamate con strumenti non si salvano mai, e lì «cache» va omesso */
  if (AI.tools) opts.tools = aiTools(turn); else opts.cache = false;
  try {
    const res = await AI.sample(aiInput(), opts);
    turn.content = String(res && res.text || turn.content);
    if (res && res.truncated) turn.cut = true;
  } catch (e) {
    errObj = e;
    const code = e && typeof e.code === "string" ? e.code : "upstream_error";
    turn.content = code === "refused" ? "" : e && typeof e.text === "string" ? e.text : turn.content;
    if (turn.content.trim()) { turn.cut = true; if (code === "cancelled") turn.stop = true; }
    AI.err = code;
  } finally {
    clearInterval(timer);
    AI.busy = false; AI.ctl = null; AI.live = null;
    if (gen === AI.gen) {
      if (turn.content.trim() || turn.props.length) AI.turns.push(turn);
      else if (AI_RIDAI.includes(AI.err)) aiGiveBack();
      AI.turns = AI.turns.slice(-AI_KEEP);
      aiSave(); aiRenderMsgs(); aiBusyUI();
      if (AI.err) aiErr(AI.err, errObj); else aiStatus("");
    } else { AI.err = ""; aiBusyUI(); aiStatus(""); }
  }
}
function aiCopy(q) {
  AI.copia = aiPromptCopia(q); aiRender();
  const ta = $("#aiCopia");
  const fallback = () => { try { ta.focus(); ta.select(); toast(document.execCommand("copy") ? "Copiato: incollalo in una chat" : "Seleziona il testo e copialo"); } catch { toast("Seleziona il testo e copialo"); } };
  try { navigator.clipboard.writeText(AI.copia).then(() => toast("Copiato: incollalo in una chat"), fallback); } catch { fallback(); }
}

/* ---------- il pannello ---------- */
function aiChips() {
  const n = view.name;
  if (n === "model") return ["Spiegamelo in modo più semplice", "Fammi un esempio della mia vita", "Interrogami con tre domande", "Come lo uso per i miei obiettivi?"];
  if (n === "obiettivi") return ["Aiutami a rendere concreti i miei obiettivi", "Da quale obiettivo comincio?", "Proponimi un sistema per fare più soldi"];
  if (["sistemi", "sera", "mattino", "revisione"].includes(n)) return ["Come stanno andando i miei sistemi?", "Un mio sistema non funziona: cosa cambio?", "Proponimi un sistema nuovo"];
  if (n === "sessione") return ["Non ho capito questo passaggio", "Fammi un altro esempio", "A cosa mi serve nella vita vera?"];
  if (n === "decisione") return ["Aiutami a ragionare su una decisione", "Quali errori rischio in questa scelta?"];
  if (n === "piano") return ["Cosa faccio oggi?", "Ho un problema: quale modello mi aiuta?", "Come funziona ZO?"];
  return ["Non ho capito questa pagina", "Come si usa questa parte di ZO?", "Dammi un consiglio per oggi"];
}
function aiMount() {
  if ($("#aiPanel")) return;
  const fab = document.createElement("button");
  Object.assign(fab, { type: "button", className: "ai-fab", id: "aiFab", title: "Tutor AI", innerHTML: AI_ICON });
  fab.setAttribute("aria-label", "Tutor AI: fai una domanda"); fab.setAttribute("aria-haspopup", "dialog");
  fab.setAttribute("aria-expanded", "false"); fab.setAttribute("aria-controls", "aiPanel");
  const panel = document.createElement("section");
  Object.assign(panel, { className: "ai-panel", id: "aiPanel", hidden: true });
  panel.setAttribute("role", "dialog"); panel.setAttribute("aria-labelledby", "aiTitle");
  panel.innerHTML = `<div class="ai-head">
      <div class="ai-head-t"><h2 id="aiTitle" tabindex="-1">Tutor AI</h2><p class="ai-vede" id="aiVede"></p></div>
      <button type="button" class="small ghost" id="aiNew">Nuova</button>
      <button type="button" class="iconbtn ghost" id="aiClose" aria-label="Chiudi il tutor">${AI_X_ICON}</button>
    </div>
    <div class="ai-body" id="aiBody" role="log"></div>
    <div class="ai-status" id="aiStatus" role="status"></div>
    <form class="ai-foot" id="aiForm">
      <div class="ai-form"><textarea id="aiQ" rows="1" maxlength="2000" aria-label="La tua domanda" placeholder="Scrivi la tua domanda…"></textarea>
        <button type="submit" class="primary" id="aiSend"></button></div>
      <p class="ai-note" id="aiNote"></p>
    </form>`;
  document.body.append(fab, panel);
  fab.addEventListener("click", () => aiOpen());
  $("#aiClose").addEventListener("click", aiClose);
  $("#aiNew").addEventListener("click", () => { AI.gen++; if (AI.busy) AI.ctl?.abort(); AI.live = null; AI.turns = []; AI.copia = ""; AI.err = ""; aiSave(); aiStatus(""); aiRender(); $("#aiQ").focus(); });
  $("#aiForm").addEventListener("submit", (e) => { e.preventDefault(); if (AI.busy) AI.ctl?.abort(); else aiSend($("#aiQ").value); });
  const q = $("#aiQ");
  q.addEventListener("input", aiGrow);
  q.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); if (!AI.busy) aiSend(q.value); } });
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); aiClose(); } });
  panel.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-ai-chip]");
    if (chip) { if (aiMode() === "claude") aiSend(chip.dataset.aiChip); else { q.value = chip.dataset.aiChip; aiGrow(); q.focus(); } return; }
    const pb = e.target.closest("[data-ai-prop]");
    if (pb) { const box = pb.closest("[data-turn]"); const turn = box?.dataset.turn === "live" ? AI.live : AI.turns[Number(box?.dataset.turn)]; aiApply(turn, Number(pb.dataset.aiProp)); return; }
    if (e.target.closest("#aiRetry")) { aiStatus(""); aiSend("", true); return; }
    if (e.target.closest("#aiCopyBtn")) { aiCopy(AI.copia.split("LA MIA DOMANDA:\n").pop()); return; }
    if (e.target.closest("a.ai-link") && !matchMedia("(min-width: 900px)").matches) setTimeout(aiClose, 0);
  });
}
function aiOpen(opt = {}) {
  aiMount();
  const panel = $("#aiPanel");
  if (panel.hidden) {
    AI.prevFocus = document.activeElement;
    panel.hidden = false; document.body.classList.add("ai-open"); $("#aiFab").setAttribute("aria-expanded", "true");
    aiRender();
  }
  const q = $("#aiQ");
  if (opt.ask) {
    if (opt.send && aiMode() === "claude" && !AI.busy) aiSend(opt.ask);
    else { q.value = opt.ask; aiGrow(); q.focus(); }
  } else if (matchMedia("(pointer: fine)").matches) q.focus();
  else $("#aiTitle").focus();
}
function aiClose() {
  const panel = $("#aiPanel"); if (!panel || panel.hidden) return;
  panel.hidden = true; document.body.classList.remove("ai-open"); $("#aiFab").setAttribute("aria-expanded", "false");
  const f = AI.prevFocus; AI.prevFocus = null;
  const back = f && f !== document.body && document.contains(f) && f.offsetParent !== null ? f : $("#aiFab");
  back.focus?.({ preventScroll: true });
}
function aiGrow() { const q = $("#aiQ"); if (!q) return; q.style.height = "auto"; q.style.height = Math.min(q.scrollHeight + 2, 150) + "px"; }
function aiStatus(text, live = false, retry = false) {
  const el = $("#aiStatus"); if (!el) return;
  el.classList.toggle("is-live", live);
  el.innerHTML = text ? `<span>${esc(text)}</span>${retry && !AI.busy ? `<button type="button" class="small" id="aiRetry">Riprova</button>` : ""}` : "";
}
function aiBusyUI() {
  const b = $("#aiSend"); if (!b) return;
  const mode = aiMode();
  b.classList.toggle("iconbtn", mode !== "copia");
  if (mode === "copia") { b.innerHTML = "Copia per la chat"; b.setAttribute("aria-label", "Copia la domanda con il contesto"); b.disabled = false; return; }
  b.innerHTML = AI.busy ? AI_STOP_ICON : AI_SEND_ICON;
  b.setAttribute("aria-label", AI.busy ? "Ferma la risposta" : "Invia");
  b.disabled = mode === "attesa";
}
function aiMsgHTML(t, idx) {
  if (t.role === "user") return `<div class="ai-msg ai-me">${esc(t.content)}</div>`;
  const live = idx === "live";
  return `<div class="ai-msg ai-bot" data-turn="${idx}"${live ? ' aria-busy="true"' : ""}><div class="ai-txt">${t.content.trim() ? aiMd(t.content) : live ? `<p class="muted">Sto pensando…</p>` : ""}</div>
    ${t.cut ? `<p class="ai-cut">${t.stop ? "Risposta fermata." : "Risposta interrotta."}</p>` : ""}
    <div class="ai-props">${(t.props || []).map((p, i) => aiPropHTML(p, i)).join("")}</div></div>`;
}
function aiHelloHTML() {
  const mode = aiMode(); const chips = `<div class="ai-chips">${aiChips().map((c) => `<button type="button" data-ai-chip="${esc(c)}">${esc(c)}</button>`).join("")}</div>`;
  if (mode === "copia") return `<div class="ai-hello">
      ${AI.off ? `<p class="note">${esc(AI.off)}</p>` : `<p><strong>Il tutor AI risponde quando apri ZO su claude.ai.</strong> Lì l'app usa Claude con il tuo account, senza chiavi e senza costi in più.</p>`}
      <p>Qui puoi preparare la domanda: premi «Copia per la chat» e incolla il testo in una chat con Claude o con un altro assistente. Il testo contiene già la pagina aperta, i tuoi obiettivi e i tuoi sistemi.</p></div>${chips}
      ${AI.copia ? `<label class="field" for="aiCopia">Il testo da incollare<textarea id="aiCopia" readonly>${esc(AI.copia)}</textarea></label><div><button type="button" class="small" id="aiCopyBtn">Copia di nuovo</button></div>` : ""}`;
  return `<div class="ai-hello"><p><strong>Ciao${S.nome ? " " + esc(S.nome) : ""}.</strong> Chiedimi qualsiasi cosa su ZO: un modello che non hai capito, come si usa una pagina, un consiglio sui tuoi obiettivi o un sistema da creare.</p>
    ${mode === "attesa" ? `<p class="small muted">Collego il tutor a Claude…</p>` : ""}</div>${chips}`;
}
function aiRenderMsgs() {
  const body = $("#aiBody"); if (!body || $("#aiPanel").hidden) return;
  const mode = aiMode();
  if (mode !== "claude" || (!AI.turns.length && !AI.live)) body.innerHTML = aiHelloHTML();
  else body.innerHTML = AI.turns.map((t, i) => aiMsgHTML(t, i)).join("") + (AI.live ? aiMsgHTML(AI.live, "live") : "");
  body.scrollTop = body.scrollHeight;
}
/* Durante la risposta si aggiornano solo il testo e, se cambiano, le proposte: i pulsanti restano cliccabili. */
function aiPaintLive() {
  const box = $('#aiBody [data-turn="live"]'); if (!box || !AI.live) return;
  const body = $("#aiBody"); const inFondo = body.scrollHeight - body.scrollTop - body.clientHeight < 80;
  const t = AI.live;
  box.querySelector(".ai-txt").innerHTML = t.content.trim() ? aiMd(t.content) : `<p class="muted">Sto pensando…</p>`;
  const pr = box.querySelector(".ai-props");
  if (pr.childElementCount !== t.props.length) pr.innerHTML = t.props.map((p, i) => aiPropHTML(p, i)).join("");
  if (inFondo) body.scrollTop = body.scrollHeight;
}
function aiRender() {
  const panel = $("#aiPanel"); if (!panel) return;
  $("#aiVede").textContent = `Vede: ${aiPageLabel()}`;
  const mode = aiMode();
  $("#aiNote").textContent = mode === "copia" ? "Senza Claude qui: il testo si copia, con la pagina aperta e i tuoi obiettivi."
    : "Risponde Claude, con il tuo account claude.ai. Vede la pagina aperta, i tuoi obiettivi e i tuoi sistemi.";
  $("#aiQ").placeholder = mode === "copia" ? "La tua domanda…" : "Scrivi la tua domanda…";
  $("#aiNew").hidden = mode !== "claude";
  aiBusyUI(); aiRenderMsgs();
}

/* ---------- avvio ---------- */
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-ai]"); if (!b) return;
  e.preventDefault(); aiOpen({ ask: b.dataset.aiAsk || "", send: b.hasAttribute("data-ai-send") });
});
window.addEventListener("hashchange", () => setTimeout(() => { if ($("#aiPanel") && !$("#aiPanel").hidden) { $("#aiVede").textContent = `Vede: ${aiPageLabel()}`; if (!AI.turns.length && !AI.live) aiRenderMsgs(); } }, 0));
aiLoad(); aiInit(); aiMount();
