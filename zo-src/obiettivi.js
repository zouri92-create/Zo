/* ====================================================================
   I miei obiettivi (#obiettivi): i quattro obiettivi principali.
   Stare in salute, fare più soldi, conoscenza con i modelli mentali, sbagliare meno.
   Per ognuno: un traguardo scritto con parole proprie (concreto: un numero e una data),
   i sistemi che ci portano (scelti per area: OBJ[].aree, vedi SYS_AREE in gym-sistemi.js)
   e sei modelli della Biblioteca. Lo stato di un obiettivo viene dai suoi sistemi e dal
   check della sera (sysDiag): basta un sistema da cambiare per segnarlo in rosso.
   In Oggi c'è la scheda con i quattro obiettivi (objCard); la revisione della settimana
   rilegge i traguardi (objRevHTML); il tutor AI li legge per dare consigli (tutor.js).
   Dati in S.obj, nel browser di chi li scrive:
     { salute | soldi | conoscenza | decisioni: { t: "traguardo", ora: "AAAA-MM-GG" } }
   ==================================================================== */
const OBJ = [
  { k: "salute", nome: "Salute", titolo: "Stare in salute", aree: ["Salute"],
    perche: "È la base di tutto il resto: con energia e un buon sonno decidi meglio e lavori meglio.",
    es: "Per esempio: camminare 8.000 passi al giorno e dormire 7 ore, entro marzo",
    modelli: ["Le mini-abitudini", "Il ciclo dell'abitudine", "Gestire l'energia, non solo il tempo", "L'esercizio fisico contro lo stress", "Attrito e viscosità", "Un piccolo passo alla volta"] },
  { k: "soldi", nome: "Soldi", titolo: "Fare più soldi", aree: ["Soldi", "Lavoro"],
    perche: "Guadagnare di più, spendere meno di quanto entra, far crescere quello che metti da parte. La crescita composta lavora negli anni: conta la costanza, non il colpo grosso.",
    es: "Per esempio: mettere da parte il 15% di ogni entrata, a partire da gennaio",
    modelli: ["Crescita composta", "Margine di sicurezza", "Il cerchio di competenza", "Leva", "Incentivi", "Diversificazione"] },
  { k: "conoscenza", nome: "Conoscenza", titolo: "Conoscenza con i modelli mentali", aree: ["Conoscenza"],
    perche: "Non conta quanti modelli leggi, ma quanti ne usi nelle scelte vere.",
    es: "Per esempio: usare un modello in una decisione vera ogni giorno",
    modelli: ["Il reticolo di Munger", "La tecnica di Feynman", "Recupero distribuito nel tempo", "Pratica deliberata", "Riflettere per imparare", "La mappa non è il territorio"] },
  { k: "decisioni", nome: "Sbagliare meno", titolo: "Sbagliare meno", aree: ["Sbagliare meno"],
    perche: "Prima di tutto evita gli errori grandi e quelli che non si possono annullare. Gli altri usali per imparare.",
    es: "Per esempio: scrivere nel diario ogni decisione importante prima di prenderla",
    modelli: ["L'inversione", "Il diario delle decisioni", "Il pensiero di secondo ordine", "Euristica della conferma", "La fallacia dei costi sommersi", "Le checklist"] },
];
const objByKey = (k) => OBJ.find((o) => o.k === k) || null;

/* ---------- dati: lettura difensiva, anche dopo un'importazione ---------- */
function objRec() {
  if (!sysObj(S.obj)) S.obj = {};
  for (const k of Object.keys(S.obj)) {
    const r = S.obj[k]; const t = sysObj(r) ? sysTxt(r.t).slice(0, 200) : "";
    if (!objByKey(k) || !t) delete S.obj[k];
    else S.obj[k] = { t, ora: /^\d{4}-\d{2}-\d{2}$/.test(String(r.ora)) ? r.ora : today() };
  }
  return S.obj;
}
const objTraguardo = (o) => (o && sysObj(S.obj) && sysObj(S.obj[o.k]) ? sysTxt(S.obj[o.k].t) : "");
const objSistemi = (o) => sysRec().list.filter((x) => x.on && o.aree.includes(x.area));
/* Lo stato di un obiettivo: il peggiore tra quelli dei suoi sistemi, più i conti della settimana. */
function objStato(o, t0 = today()) {
  const mon = sysMonday(t0);
  const rows = objSistemi(o).map((x) => ({ x, g: sysDiag(x, t0), n: sysCount(x, mon), tg: sysTarget(x, mon) }));
  const c = (k) => rows.filter((r) => r.g.k === k).length;
  const k = !rows.length ? "vuoto" : c("cambia") ? "cambia" : c("facile") ? "facile" : c("ok") ? "ok" : "attesa";
  return { rows, k, ok: c("ok"), cambia: c("cambia"), facile: c("facile"),
    n: rows.reduce((a, r) => a + r.n, 0), tg: rows.reduce((a, r) => a + r.tg, 0) };
}
function objRiassunto(st) {
  if (!st.rows.length) return "Nessun sistema ancora";
  const parti = [`${st.rows.length} ${st.rows.length === 1 ? "sistema" : "sistemi"}`];
  if (st.tg) parti.push(`${st.n} su ${st.tg} questa settimana`);
  const giudizi = [st.ok && `${st.ok} ${st.ok === 1 ? "funziona" : "funzionano"}`, st.facile && `${st.facile} da rendere più facile`, st.cambia && `${st.cambia} da cambiare`].filter(Boolean);
  if (giudizi.length) parti.push(giudizi.join(", "));
  return parti.join(" · ");
}
const OBJ_BREVE = { ok: "funziona", facile: "da rendere più facile", cambia: "da cambiare" };

/* ---------- Oggi: la scheda con i quattro obiettivi ---------- */
function objCard() {
  const t0 = today(); const scritti = OBJ.filter(objTraguardo).length;
  return `<a class="sheet obj-card" href="#obiettivi">
    <div class="row" style="justify-content:space-between;align-items:baseline"><span class="eyebrow">I miei obiettivi</span>
      <span class="small muted">${scritti ? `${scritti} su 4 con un traguardo` : "Scrivi dove vuoi arrivare"}</span></div>
    <div class="obj-grid">${OBJ.map((o) => {
      const st = objStato(o, t0); const t = objTraguardo(o);
      const n = st.rows.length; const giudizio = OBJ_BREVE[st.k];
      return `<div class="obj-tile st-${st.k}"><strong>${esc(o.nome)}</strong><span>${t ? esc(t) : "Traguardo da scrivere"}</span>${n ? `<small>${n} ${n === 1 ? "sistema" : "sistemi"}${giudizio ? ` · ${giudizio}` : ""}</small>` : ""}</div>`;
    }).join("")}</div>
  </a>`;
}

/* ---------- la pagina ---------- */
function renderObiettivi() {
  setTop(backBtn()); bindBack();
  objRec(); const t0 = today();
  app.innerHTML = `<div class="stack">
    <span class="eyebrow">Dove vuoi arrivare</span>
    <h1>I miei obiettivi</h1>
    <p class="muted">Quattro obiettivi che si aiutano a vicenda: la salute dà energia, la conoscenza e le scelte migliori fanno guadagnare, i soldi danno tempo e tranquillità. Per ognuno scrivi un traguardo concreto, con un numero e una data. Poi i sistemi fanno il lavoro, un giorno alla volta, e il check della sera ti dice se ti stanno avvicinando.</p>
    <div class="links-row"><a class="btn" href="#sistemi">I miei sistemi</a><a class="btn" href="#sera">Check della sera</a></div>
  </div>
  ${OBJ.map((o) => objSecHTML(o, t0)).join("")}
  <section class="block folds">
    ${fold("Come si scrive un buon traguardo", `<ul class="sys-list">
      <li><strong>Con un numero e una data.</strong> «Fare tanti soldi» non ti dice mai se l'hai raggiunto; «mettere da parte 3.000 euro entro dicembre» sì.</li>
      <li><strong>Sotto il tuo controllo, per quanto si può.</strong> Il risultato non dipende solo da te, le azioni sì. Per questo sotto ogni obiettivo ci sono i sistemi.</li>
      <li><strong>Pochi.</strong> Se quattro sono troppi, comincia dalla salute: rende più facile tutto il resto.</li>
      <li><strong>Riletti ogni domenica.</strong> La revisione della settimana te li rimette davanti.</li></ul>`)}
    ${fold("Obiettivi contro sistemi", `<p>L'obiettivo dà la direzione; il sistema ti fa muovere ogni giorno. Spesso chi ce la fa e chi no hanno lo stesso obiettivo: cambia il sistema. Per questo ogni sera il check ti chiede due cose per ogni sistema: l'hai fatto? Ti avvicina al traguardo?</p><span class="small">${sysLink("Sistemi e obiettivi")}</span>`)}
  </section>`;
  app.querySelectorAll("textarea[data-obj]").forEach((el) => el.addEventListener("input", () => {
    const v = el.value.slice(0, 200);
    if (v.trim()) S.obj[el.dataset.obj] = { t: v, ora: today() }; else delete S.obj[el.dataset.obj];
    sysSaveSoon();
  }));
}
function objSecHTML(o, t0) {
  const st = objStato(o, t0); const t = objTraguardo(o);
  const ask = `Aiutami con il mio obiettivo «${o.titolo}». ${t ? `Il traguardo che ho scritto è «${t}»: rendilo più concreto se serve e dimmi quale sistema mi avvicina di più.` : "Non ho ancora scritto un traguardo: aiutami a sceglierne uno concreto e un primo sistema."}`;
  return `<section class="block obj-sec" id="obj-${o.k}">
    <span class="eyebrow">${esc(o.nome)}</span>
    <h2>${esc(o.titolo)}</h2>
    <p class="small muted">${esc(o.perche)}</p>
    <label class="field">Il mio traguardo<textarea data-obj="${o.k}" maxlength="200" rows="2" placeholder="${esc(o.es)}">${esc(t)}</textarea></label>
    <h3>I sistemi che ti portano lì</h3>
    ${st.rows.length ? `<ul class="obj-sys">${st.rows.map(({ x, g, n, tg }) => `<li><a href="#sis-${x.id}" class="st-${g.k}"><span><strong>${esc(x.cosa)}</strong>
        <small>${esc(sysCap(sysVolte(x.volte)))}${x.quando.trim() ? ` · ${esc(x.quando)}` : ""}</small>
        <small class="obj-st ${g.k}">${SYS_STATO[g.k]}</small></span><b>${n}/${tg}</b></a></li>`).join("")}</ul>
      <p class="small muted">${esc(objRiassunto(st))}.</p>`
      : `<p class="small muted">Nessun sistema ancora. Un traguardo senza un sistema resta un desiderio.</p>`}
    <div class="row"><a class="btn" href="#sis-nuovo~${o.k}">Aggiungi un sistema</a><button type="button" data-ai data-ai-send data-ai-ask="${esc(ask)}">Chiedi al tutor</button></div>
    <h3>I modelli che ti servono</h3>
    <div class="links">${pick(o.modelli).map((m) => `<a class="btn small" href="#m-${m.slug}">${S.done[m.slug] ? "✓ " : ""}${esc(m.title)}</a>`).join("")}</div>
  </section>`;
}

/* ---------- revisione della settimana: rileggere i traguardi ---------- */
function objRevHTML() {
  const l = OBJ.map((o) => ({ o, t: objTraguardo(o) })).filter((e) => e.t);
  if (!l.length) return `<p class="small muted">Non hai ancora scritto i tuoi traguardi: li trovi in <a href="#obiettivi">I miei obiettivi</a>.</p>`;
  return `<div class="note"><strong>I tuoi traguardi.</strong> Le tre cose importanti e i sistemi ti avvicinano a questi?
    <ul class="sys-list">${l.map((e) => `<li><span class="muted">${esc(e.o.nome)}:</span> ${esc(e.t)}</li>`).join("")}</ul>
    <a class="small" href="#obiettivi">I miei obiettivi</a></div>`;
}
