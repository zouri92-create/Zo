/* ====================================================================
   Tre percorsi per imparare davvero, tutti offline:
   1. Percorso per chi parte da zero: la prima settimana, sette modelli in ordine.
   2. Laboratorio Feynman: spieghi un modello con parole tue, controlli la tua spiegazione
      e la confronti con quella di ZO. Le note restano in S.fey, nel browser di chi le scrive.
   3. Tutor socratico: domande guidate, generate dai campi del modello (idea, meccanismo,
      limite, esercizio). In modalità ChatGPT crea un testo da copiare in un'altra chat.
   ==================================================================== */

/* ---------- Percorso per chi parte da zero ---------- */
const PERCORSO_GIORNI = 7;
const noProgress = () => !Object.keys(S.done).length && !S.journal.length && !Object.keys(S.quiz).length
  && !Object.values(S.ex).some((a) => Array.isArray(a) && a.some(Boolean));

function renderPercorso() {
  setTop(backBtn()); bindBack();
  const days = ESSENTIAL.slice(0, PERCORSO_GIORNI);
  const nDone = days.filter((m) => S.done[m.slug]).length;
  app.innerHTML = `<div class="stack">
    <span class="eyebrow">Per chi parte da zero</span>
    <h1>La prima settimana</h1>
    <p class="muted">Sette modelli, uno alla volta, nell'ordine del piano. Ogni modello si chiude in qualche giorno, con poche sessioni da dieci minuti. Non devi ricordare tutto: devi usare ogni idea almeno una volta.</p>
    <p class="small">Completati: ${nDone} su ${days.length}</p>
    <ol class="plan">${days.map((m, i) => `<li><a href="#m-${m.slug}"><strong>${i + 1}. ${esc(m.title)}</strong></a>${S.done[m.slug] ? ` <span class="pill">fatto</span>` : ""}<br><span class="small muted">${esc(m.tag)}</span></li>`).join("")}</ol>
    <div class="sheet">
      <span class="eyebrow">Dopo la prima settimana</span>
      <p>Il piano continua con gli altri modelli essenziali, ${ESSENTIAL.length} in tutto, sempre uno alla volta. Il ripasso ti riporta quelli che stai per dimenticare.</p>
      <div class="row"><a class="btn primary" href="#piano">Torna al piano di oggi</a></div>
    </div>
  </div>`;
}

/* ---------- selettore di modello, condiviso dai due laboratori ---------- */
function labPicker(route, slug) {
  const list = MODELS.slice().sort((a, b) => a.title.localeCompare(b.title, "it"));
  const opts = list.map((m) => `<option value="${esc(m.slug)}"${m.slug === slug ? " selected" : ""}>${esc(m.title)}</option>`).join("");
  return `<label class="field" for="labSel">Modello<select id="labSel">${slug ? "" : `<option value="">Scegli un modello</option>`}${opts}</select></label>`;
}
function bindLabPicker(route) {
  $("#labSel")?.addEventListener("change", (e) => { if (e.target.value) location.hash = `${route}-${e.target.value}`; });
}

/* ---------- Laboratorio Feynman ---------- */
const FEY_CHECKS = [
  "Ho usato un esempio della mia vita",
  "Ho spiegato il meccanismo, non solo il nome",
  "Ho detto quando il modello non funziona",
  "Ho detto che cosa farei nella prossima decisione",
];
function feyRec(slug) {
  if (!S.fey || typeof S.fey !== "object") S.fey = {};
  const r = S.fey[slug] || { txt: "", checks: [false, false, false, false], gap: "", data: "" };
  if (!Array.isArray(r.checks)) r.checks = [false, false, false, false];
  return r;
}

function renderFeynman(slug) {
  setTop(backBtn()); bindBack();
  const m = slug && BY[slug];
  if (!m) {
    app.innerHTML = `<div class="stack">
      <span class="eyebrow">Laboratorio</span>
      <h1>Laboratorio Feynman</h1>
      <p class="muted">Il metodo di Feynman: spiega un'idea con parole tue, come a qualcuno che non ne ha mai sentito parlare. Dove la spiegazione si inceppa c'è quello che non hai ancora capito.</p>
      ${labPicker("fey", "")}
      <p class="small muted">Oppure parti da uno di questi modelli essenziali:</p>
      <div class="links">${ESSENTIAL.slice(0, 6).map((x) => `<a class="btn" href="#fey-${x.slug}">${esc(x.title)}</a>`).join("")}</div>
    </div>`;
    bindLabPicker("fey");
    return;
  }
  const rec = feyRec(m.slug);
  const explained = Object.values(S.fey || {}).filter((r) => r && r.txt).length;
  app.innerHTML = `<div class="stack">
    <span class="eyebrow">Laboratorio Feynman · ${esc(CATS[m.cat])}</span>
    <h1>${esc(m.title)}</h1>
    <p class="muted">Quattro passi: spieghi, ti controlli, confronti con ZO, scrivi che cosa ti è sfuggito.</p>
    ${labPicker("fey", m.slug)}
    <section class="block"><h2>1. Spiegalo con parole tue</h2>
      <p class="small muted">Come lo spiegheresti a un amico che non ne ha mai sentito parlare? Niente termini che non sai spiegare.</p>
      <label class="field" for="feyTxt">La tua spiegazione<textarea id="feyTxt" style="min-height:140px">${esc(rec.txt)}</textarea></label>
    </section>
    <section class="block"><h2>2. Controllati</h2>
      <div class="ex-list">${FEY_CHECKS.map((c, i) => `<label for="feyC${i}" class="${rec.checks[i] ? "done" : ""}"><input type="checkbox" id="feyC${i}" data-fc="${i}" ${rec.checks[i] ? "checked" : ""}><span>${esc(c)}</span></label>`).join("")}</div>
    </section>
    <section class="block"><h2>3. Confronta con ZO</h2>
      ${fold("La spiegazione di ZO", `<h3>L'idea</h3><p>${esc(m.sp)}</p><h3>Come funziona</h3><p>${esc(m.ap[0])}</p><h3>Come usarlo, e i suoi limiti</h3><p>${esc(m.ap[1])}</p>`, false)}
    </section>
    <section class="block"><h2>4. Che cosa ti è sfuggito?</h2>
      <label class="field" for="feyGap">Scrivi che cosa cambieresti nella tua spiegazione, o che cosa non sapevi.<textarea id="feyGap" style="min-height:90px">${esc(rec.gap)}</textarea></label>
      <div class="row"><button class="primary" id="feySave">Salva la spiegazione</button><span class="small muted" id="feyState">${rec.data ? `Ultimo salvataggio: ${esc(fmtDate(rec.data))}` : ""}</span></div>
      <p class="small muted">Hai spiegato ${explained} ${explained === 1 ? "modello" : "modelli"}. Le spiegazioni restano nel tuo browser e si copiano con gli altri dati, da Impostazioni.</p>
    </section>
  </div>`;
  bindLabPicker("fey");
  const persist = () => {
    const r = feyRec(m.slug);
    r.txt = $("#feyTxt").value.trim().slice(0, 3000);
    r.gap = $("#feyGap").value.trim().slice(0, 1500);
    r.checks = FEY_CHECKS.map((_, i) => !!$("#feyC" + i).checked);
    r.data = today();
    S.fey[m.slug] = r; save();
    $("#feyState").textContent = `Ultimo salvataggio: ${fmtDate(r.data)}`;
  };
  app.querySelectorAll("[data-fc]").forEach((c) => c.addEventListener("change", () => {
    c.closest("label").classList.toggle("done", c.checked); persist();
  }));
  $("#feyTxt").addEventListener("change", persist);
  $("#feyGap").addEventListener("change", persist);
  $("#feySave").addEventListener("click", () => { persist(); toast("Spiegazione salvata"); });
}

/* ---------- Tutor socratico ---------- */
let tutSes = null; /* { slug, step, answers, follow, mode } */
const tutFirst = (t) => { const s = String(t || "").trim(); const mt = s.match(/^.*?[.!?](?=\s|$)/); return (mt ? mt[0] : s).trim(); };
const tutLimit = (m) => { const part = String((m.ap && m.ap[1]) || "").split("Il limite:")[1]; return part ? part.trim() : ""; };

/* Le domande nascono dai campi del modello: nessuna risposta viene data, il lettore la costruisce. */
function tutorQuestions(m) {
  const qs = [
    { tag: "Il tuo caso", text: `Pensa a una situazione reale in cui servirebbe «${m.title}». Descrivila in due righe, con un fatto preciso.` },
    { tag: "L'idea", text: `L'idea, in una frase: «${tutFirst(m.sp)}». Con parole tue, che cosa cambia nella situazione che hai descritto?` },
    { tag: "Il meccanismo", text: `Come funziona: «${tutFirst(m.ap[0])}». Quale parte di questo meccanismo vedi nel tuo caso, e quale no?` },
    { tag: "Il limite", text: tutLimit(m) ? `Il limite che ZO indica: «${tutLimit(m)}». Descrivi un caso in cui questo modello ti farebbe sbagliare.` : "Quando questo modello potrebbe portarti fuori strada? Fai un esempio." },
  ];
  if (m.ex && m.ex[0]) qs.push({ tag: "L'esercizio", text: `Prova questo esercizio: «${m.ex[0]}». Qual è il primo passo che faresti, e quando?` });
  qs.push({ tag: "Riepilogo", text: "Riassumi in una frase quello che hai capito, e dimmi che cosa controlleresti prima di usarlo davvero." });
  return qs;
}

/* Il testo per un'altra chat (ChatGPT o simili): la domanda la scegli tu, il testo lo prepara ZO. */
function tutorPrompt(m) {
  return [
    `Fai da tutor socratico per aiutarmi a capire il modello mentale «${m.title}».`,
    "Regole: fai una sola domanda alla volta; non spiegarmi il modello all'inizio; chiedimi un esempio della mia vita; quando rispondo, correggi solo ciò che è sbagliato e poi fai la domanda successiva; alla fine dammi un riepilogo in tre righe e dimmi che cosa devo controllare prima di usarlo.",
    "Usa la spiegazione qui sotto solo per confrontare la mia risposta alla fine, non come testo da leggere.",
    `Idea: ${m.sp}`,
    `Come funziona: ${m.ap[0]}`,
    tutLimit(m) ? `Limite: ${tutLimit(m)}` : "",
  ].filter(Boolean).join("\n");
}

function renderTutor(slug) {
  setTop(backBtn()); bindBack();
  const m = slug && BY[slug];
  if (!m) {
    app.innerHTML = `<div class="stack">
      <span class="eyebrow">Laboratorio</span>
      <h1>Tutor socratico</h1>
      <p class="muted">Il tutor non ti dà la risposta: ti fa domande, una alla volta, sul modello che scegli. Funziona senza internet. Puoi anche preparare lo stesso percorso in un'altra chat.</p>
      ${labPicker("tut", "")}
      <p class="small muted">Oppure parti da uno di questi modelli essenziali:</p>
      <div class="links">${ESSENTIAL.slice(0, 6).map((x) => `<a class="btn" href="#tut-${x.slug}">${esc(x.title)}</a>`).join("")}</div>
    </div>`;
    bindLabPicker("tut");
    return;
  }
  if (!tutSes || tutSes.slug !== m.slug) tutSes = { slug: m.slug, step: 0, answers: [], follow: false, mode: "offline" };
  drawTutor(m);
}

function drawTutor(m0) {
  const m = m0 || BY[tutSes.slug];
  const mode = tutSes.mode;
  const toggle = `<div class="toggle" role="group" aria-label="Modalità del tutor">
      <button data-tm="offline" aria-pressed="${mode === "offline"}">Offline, qui</button>
      <button data-tm="chatgpt" aria-pressed="${mode === "chatgpt"}">Con un'altra chat (ChatGPT)</button></div>`;
  let body;
  if (mode === "chatgpt") {
    body = `<p class="muted">Copia questo testo in un'altra chat. Lì il tutor ti farà domande, mentre ZO resta il riferimento per il confronto finale.</p>
      <label class="field" for="tutPrompt">Testo da copiare<textarea id="tutPrompt" readonly style="min-height:200px">${esc(tutorPrompt(m))}</textarea></label>
      <div class="row"><button class="primary" id="tutCopy">Copia il testo</button><button type="button" data-ai data-ai-send data-ai-ask="${esc(tutorPrompt(m))}">Fallo qui con il tutor AI</button></div>`;
  } else {
    const qs = tutorQuestions(m);
    if (tutSes.step < qs.length) {
      const q = qs[tutSes.step];
      body = `<span class="eyebrow">Domanda ${tutSes.step + 1} di ${qs.length} · ${esc(q.tag)}</span>
        <label class="field" for="tutAns">${esc(q.text)}<textarea id="tutAns" style="min-height:120px"></textarea></label>
        ${tutSes.follow ? `<p class="note">Prova a essere più concreto: che cosa succede, davvero, a una persona che usa questo modello? Anche un esempio piccolo basta.</p>` : ""}
        <div class="row"><button class="primary" id="tutNext">${tutSes.follow ? "Vai avanti così" : "Avanti"}</button>${tutSes.step > 0 ? `<button class="ghost" id="tutBack">Domanda precedente</button>` : ""}</div>`;
    } else {
      body = `<span class="eyebrow">Hai finito</span>
        <div class="stack">${qs.map((q, i) => `<article class="fb"><strong>${esc(q.tag)}</strong><p class="small muted">${esc(q.text)}</p><p>${esc(tutSes.answers[i] || "(nessuna risposta)")}</p></article>`).join("")}</div>
        ${fold("La spiegazione di ZO, per il confronto", `<h3>L'idea</h3><p>${esc(m.sp)}</p><h3>Come funziona</h3><p>${esc(m.ap[0])}</p>${tutLimit(m) ? `<h3>Il limite</h3><p>${esc(tutLimit(m))}</p>` : ""}`, true)}
        <div class="row"><button class="primary" id="tutSave">Salva il riepilogo nel diario</button><button class="ghost" id="tutAgain">Ricomincia</button></div>`;
    }
  }
  app.innerHTML = `<div class="stack">
    <span class="eyebrow">Tutor socratico · ${esc(CATS[m.cat])}</span>
    <h1>${esc(m.title)}</h1>
    ${labPicker("tut", m.slug)}
    ${toggle}
    <section class="block">${body}</section>
  </div>`;
  bindLabPicker("tut");
  app.querySelectorAll("[data-tm]").forEach((b) => b.addEventListener("click", () => { tutSes.mode = b.dataset.tm; drawTutor(m); }));
  $("#tutCopy")?.addEventListener("click", async () => {
    const ta = $("#tutPrompt");
    try { await navigator.clipboard.writeText(ta.value); toast("Testo copiato"); }
    catch { ta.focus(); ta.select(); toast("Seleziona il testo e copialo con Ctrl+C"); }
  });
  $("#tutNext")?.addEventListener("click", () => {
    const a = $("#tutAns").value.trim();
    const words = a.split(/\s+/).filter(Boolean).length;
    if (words < 6 && !tutSes.follow) { tutSes.follow = true; return drawTutor(m); }
    tutSes.answers[tutSes.step] = a.slice(0, 1500); tutSes.step++; tutSes.follow = false; drawTutor(m);
  });
  $("#tutBack")?.addEventListener("click", () => { tutSes.step--; tutSes.follow = false; drawTutor(m); });
  $("#tutAgain")?.addEventListener("click", () => { tutSes.step = 0; tutSes.answers = []; tutSes.follow = false; drawTutor(m); });
  $("#tutSave")?.addEventListener("click", () => {
    const qs = tutorQuestions(m);
    const testo = qs.map((q, i) => `${q.tag}: ${tutSes.answers[i] || ""}`).join("\n").slice(0, 3000);
    S.journal.push({ id: Date.now().toString(36), slug: m.slug, data: today(), tipo: "nota", testo });
    save(); toast("Riepilogo salvato nel diario");
  });
}
