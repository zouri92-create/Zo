/* Palestra del ragionamento: 465 esercizi di trasferimento (il campo tr di data/17-plus.js, uno per modello)
   e 44 casi avanzati inventati (data/18-casi-*.js) in cui servono più modelli insieme.
   Nessun voto: prima rispondi con parole tue, poi confronti con il modello e con il suo uso. */
const GYM_EX = shuffled(MODELS.filter((m) => PLUS_[m.title]?.tr), 2612);
let gymTab = "ex", gymCase = null;

/* Progressi in S.pal: i (posizione nell'ordine degli esercizi), ex (modelli segnati come capiti), cs (casi letti). */
function palS() {
  if (!S.pal || typeof S.pal !== "object") S.pal = {};
  if (!S.pal.ex || typeof S.pal.ex !== "object") S.pal.ex = {};
  if (!S.pal.cs || typeof S.pal.cs !== "object") S.pal.cs = {};
  if (!Number.isInteger(S.pal.i) || S.pal.i < 0) S.pal.i = 0;
  return S.pal;
}
const palOk = () => Object.keys(palS().ex).filter((k) => palS().ex[k]).length;

/* Pagina della palestra: esercizi e casi, scelti con i pulsanti in alto. */
function renderGym() {
  setTop(backBtn());
  bindBack();
  palS();
  app.innerHTML = `<div class="stack">
    <h1>Palestra del ragionamento</h1>
    <p class="muted">Qui usi i modelli su situazioni nuove. Prima prova a rispondere con parole tue, poi scopri il modello e come si applica.</p>
    <div class="toggle" role="group" aria-label="Cosa esercitare">
      <button data-gy="ex" aria-pressed="${gymTab === "ex"}">Esercizi · ${GYM_EX.length}</button>
      <button data-gy="casi" aria-pressed="${gymTab === "casi"}">Casi · ${CASI.length}</button>
    </div>
    <div id="gymBody"></div>
  </div>`;
  const draw = () => (gymTab === "casi" ? drawCasi($("#gymBody")) : drawEx($("#gymBody")));
  draw();
  app.querySelectorAll("[data-gy]").forEach((b) => b.addEventListener("click", () => {
    gymTab = b.dataset.gy; gymCase = null;
    app.querySelectorAll("[data-gy]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    draw();
  }));
}

/* Un esercizio alla volta: la situazione, una risposta libera (non salvata), poi il modello.
   «Mostra» aggiorna solo la parte sotto, così la risposta scritta resta sullo schermo. */
function drawEx(body) {
  const p = palS(), n = GYM_EX.length;
  if (p.i >= n) {
    body.innerHTML = `<div class="stack">
      <p>Hai fatto tutti i ${n} esercizi. Capiti: ${palOk()}.</p>
      <p class="muted small">L'ordine è sempre lo stesso. I modelli segnati come capiti restano segnati.</p>
      <div><button class="primary" id="gymAgain">Ricomincia da capo</button></div>
    </div>`;
    $("#gymAgain").addEventListener("click", () => { palS().i = 0; save(); renderGym(); });
    return;
  }
  const m = GYM_EX[p.i];
  body.innerHTML = `<article class="stack pal-ex">
    <p class="small muted">Esercizio ${p.i + 1} di ${n} · capiti ${palOk()}</p>
    <p class="pal-text">${esc(PLUS_[m.title].tr)}</p>
    <label class="pal-ans">La tua risposta (facoltativa, non viene salvata)
      <textarea id="gymAns" rows="4"></textarea></label>
    <div id="gymBox"><button class="primary" id="gymShow">Mostra il modello</button></div>
  </article>`;
  $("#gymShow").addEventListener("click", () => {
    $("#gymBox").innerHTML = `<div class="pal-sol stack">
      <span class="eyebrow">Il modello</span>
      <h3><a href="#m-${m.slug}">${esc(m.title)}</a></h3>
      <p class="muted">${esc(m.tag)}</p>
      <p>${esc(m.sp)}</p>
      <div class="row">
        <button class="primary" id="gymOk">L'ho capito</button>
        <button class="ghost" id="gymNext">Non ancora, avanti</button>
      </div>
    </div>`;
    $("#gymOk").addEventListener("click", () => { p.ex[m.slug] = true; p.i += 1; save(); renderGym(); });
    $("#gymNext").addEventListener("click", () => { p.i += 1; save(); renderGym(); });
  });
}

/* Elenco dei casi: titolo, modelli coinvolti e un segno per i casi già letti. */
function drawCasi(body) {
  if (gymCase) return drawCaso(body, gymCase);
  const cs = palS().cs;
  body.innerHTML = `<div class="stack">
    <p class="small muted">Ogni caso è inventato ma verosimile. Leggilo, rispondi alle domande, poi confronta il tuo ragionamento con quello proposto.</p>
    ${CASI.map((c) => `<button class="pal-case${cs[c.id] ? " read" : ""}" data-case="${c.id}">
      <span class="pal-case-t">${esc(c.t)}</span>
      <span class="small muted">${c.m.map((t) => esc(t)).join(" · ")}</span>
      ${cs[c.id] ? `<span class="pill ok">letto</span>` : ""}
    </button>`).join("")}
  </div>`;
  body.querySelectorAll("[data-case]").forEach((b) => b.addEventListener("click", () => { gymCase = b.dataset.case; renderGym(); }));
}

/* Un caso: la situazione e le domande; il ragionamento compare solo quando lo chiedi. */
function drawCaso(body, id) {
  const c = CASI.find((x) => x.id === id);
  if (!c) { gymCase = null; return drawCasi(body); }
  body.innerHTML = `<article class="stack pal-caso">
    <div class="row"><button class="ghost" id="gymBack">← Tutti i casi</button><span class="pill orange">Caso inventato</span></div>
    <h2>${esc(c.t)}</h2>
    <p class="pal-st">${esc(c.st)}</p>
    <h3>Domande</h3>
    <ol class="pal-q">${c.q.map((q) => `<li>${esc(q)}</li>`).join("")}</ol>
    <div id="gymSol"><button class="primary" id="gymReveal">Mostra come ragionare</button></div>
  </article>`;
  $("#gymBack").addEventListener("click", () => { gymCase = null; renderGym(); });
  $("#gymReveal").addEventListener("click", () => {
    palS().cs[c.id] = true; save();
    const next = CASI[(CASI.indexOf(c) + 1) % CASI.length];
    $("#gymSol").innerHTML = solHTML(c) + `<div class="row"><button class="ghost" id="gymNextCase">Caso successivo</button></div>`;
    $("#gymNextCase").addEventListener("click", () => { gymCase = next.id; renderGym(); });
  });
}

/* Il ragionamento di un caso: i modelli usati, con il link alla scheda, e i paragrafi della soluzione. */
function solHTML(c) {
  const ms = c.m.map((t) => BY_T[t]).filter(Boolean);
  return `<div class="pal-sol stack">
    <span class="eyebrow">Modelli usati</span>
    <ul class="pal-models">${ms.map((m) => `<li><a href="#m-${m.slug}">${esc(m.title)}</a><span class="small muted"> · ${esc(m.tag)}</span></li>`).join("")}</ul>
    <span class="eyebrow">Come ragionare</span>
    ${c.sol.split(/\n\s*\n/).map((p) => `<p>${esc(p)}</p>`).join("")}
  </div>`;
}
