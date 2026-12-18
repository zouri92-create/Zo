/* Reticolo mentale: i collegamenti tra i modelli (campo l di data/17-plus.js) e i percorsi (data/19-percorsi-*.js).
   I collegamenti valgono nei due sensi: qui li uniamo in un'unica mappa, con la relazione di ogni coppia. */
const RET_REL = {
  s: { name: "Si somiglia a", help: "Funziona allo stesso modo, visto da un altro ambito.", step: "si somiglia alla tappa" },
  c: { name: "Si combina con", help: "Insieme danno una risposta più forte.", step: "si combina con la tappa" },
  o: { name: "Fa da contrappeso a", help: "Ti protegge dal suo errore, o lo bilancia.", step: "fa da contrappeso alla tappa" },
};
/* slug -> { slug vicino: Set di relazioni }. È simmetrica: se A è collegato a B, B è collegato ad A. */
const RET = (() => {
  const g = {};
  const add = (a, b, r) => {
    if (a === b) return;
    if (!g[a]) g[a] = {};
    if (!g[a][b]) g[a][b] = new Set();
    g[a][b].add(r);
  };
  for (const m of MODELS) {
    const links = (PLUS_[m.title] && PLUS_[m.title].l) || [];
    for (const [t, r] of links) {
      const o = BY_T[t];
      if (!o) continue;
      add(m.slug, o.slug, r);
      add(o.slug, m.slug, r);
    }
  }
  return g;
})();
const retDeg = (slug) => Object.keys(RET[slug] || {}).length;
const RET_N = MODELS.reduce((n, m) => n + retDeg(m.slug), 0) / 2;
const RET_HUB = MODELS.reduce((best, m) => (retDeg(m.slug) > retDeg(best.slug) ? m : best), MODELS[0]);
const retFmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

let retSel = null, retTab = "percorsi", retPath = null, retQ = "";

/* I legami di un modello, divisi per relazione (s, c, o), in ordine alfabetico. */
function retGroups(slug) {
  const out = { s: [], c: [], o: [] };
  const nb = RET[slug] || {};
  for (const other of Object.keys(nb)) for (const r of nb[other]) if (out[r]) out[r].push(BY[other]);
  for (const r of Object.keys(out)) out[r].sort((a, b) => a.title.localeCompare(b.title, "it"));
  return out;
}

/* Pagina del reticolo: percorsi e collegamenti, scelti con i pulsanti in alto. */
function renderReticolo() {
  setTop(backBtn());
  bindBack();
  if (!retSel || !BY[retSel]) retSel = (currentModel() || RET_HUB).slug;
  app.innerHTML = `<div class="stack">
    <h1>Reticolo mentale</h1>
    <p class="muted">I modelli si somigliano, si combinano o si fanno da contrappeso. Qui segui questi legami, oppure i percorsi che attraversano più aree.</p>
    <div class="toggle" role="group" aria-label="Cosa esplorare">
      <button data-rt="percorsi" aria-pressed="${retTab === "percorsi"}">Percorsi · ${PERCORSI.length}</button>
      <button data-rt="legami" aria-pressed="${retTab === "legami"}">Legami · ${retFmt(RET_N)}</button>
    </div>
    <div id="retBody"></div>
  </div>`;
  const draw = () => (retTab === "legami" ? drawLegami($("#retBody")) : drawPercorsi($("#retBody")));
  draw();
  app.querySelectorAll("[data-rt]").forEach((b) => b.addEventListener("click", () => {
    retTab = b.dataset.rt; retPath = null;
    app.querySelectorAll("[data-rt]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    draw();
  }));
}

/* Le aree distinte toccate da un percorso. */
const retAreas = (p) => [...new Set(p.s.map((x) => BY_T[x.m] && BY_T[x.m].cat).filter(Boolean))];

/* L'elenco dei percorsi, con una riga per ciascuno. */
function drawPercorsi(body) {
  if (retPath) return drawPercorso(body, retPath);
  body.innerHTML = `<div class="stack">
    <p class="small muted">Ogni percorso mette in fila sei modelli di aree diverse, con la ragione di ogni passo.</p>
    ${PERCORSI.map((p) => `<button class="pal-case ret-path" data-path="${p.id}">
      <span class="pal-case-t">${esc(p.t)}</span>
      <span class="small muted">${esc(p.intro)}</span>
      <span class="small muted">${p.s.length} tappe · ${retAreas(p).length} aree</span>
    </button>`).join("")}
  </div>`;
  body.querySelectorAll("[data-path]").forEach((b) => b.addEventListener("click", () => { retPath = b.dataset.path; renderReticolo(); }));
}

/* Un percorso: le tappe in ordine, ciascuna con la sua ragione e con i legami verso le altre tappe. */
function drawPercorso(body, id) {
  const p = PERCORSI.find((x) => x.id === id);
  if (!p) { retPath = null; return drawPercorsi(body); }
  body.innerHTML = `<article class="stack">
    <div class="row"><button class="ghost" id="retBack">← Tutti i percorsi</button></div>
    <h2>${esc(p.t)}</h2>
    <p class="pal-st">${esc(p.intro)}</p>
    <ol class="ret-steps">${p.s.map((x, i) => stepHTML(p, i)).join("")}</ol>
    <div class="pal-sol stack"><span class="eyebrow">Domanda finale</span><p>${esc(p.fine)}</p></div>
  </article>`;
  $("#retBack").addEventListener("click", () => { retPath = null; renderReticolo(); });
}

/* Una tappa: il modello, la ragione del passo e i legami che ha con le altre tappe del percorso. */
function stepHTML(p, i) {
  const m = BY_T[p.s[i].m];
  if (!m) return "";
  const legami = [];
  p.s.forEach((x, j) => {
    const o = BY_T[x.m];
    if (j === i || !o) return;
    const rels = RET[m.slug] && RET[m.slug][o.slug];
    if (rels) legami.push([...rels].map((r) => `${RET_REL[r].step} ${j + 1}`).join(" e "));
  });
  return `<li>
    <a href="#m-${m.slug}"><strong>${esc(m.title)}</strong></a>
    <span class="small muted"> · ${esc(CATS[m.cat])}</span>
    <p>${esc(p.s[i].why)}</p>
    ${legami.length ? `<p class="small muted">Legami nel percorso: ${legami.map((x) => esc(x)).join("; ")}</p>` : ""}
  </li>`;
}

/* Collegamenti: un modello al centro, con i suoi legami divisi per relazione. Toccando un legame il centro si sposta. */
function drawLegami(body) {
  const m = BY[retSel];
  const g = retGroups(m.slug);
  const total = g.s.length + g.c.length + g.o.length;
  body.innerHTML = `<div class="stack">
    <p class="small muted">Ogni legame vale nei due sensi: se A si combina con B, anche B si combina con A.</p>
    <input type="search" id="retSearch" placeholder="Cerca un modello" aria-label="Cerca un modello" value="${esc(retQ)}">
    <div id="retHits"></div>
    <article class="pal-sol stack ret-center">
      <span class="eyebrow">${esc(CATS[m.cat])} · ${total} collegamenti</span>
      <h2>${esc(m.title)}</h2>
      <p class="muted">${esc(m.tag)}</p>
      <div><a href="#m-${m.slug}">Apri la scheda →</a></div>
    </article>
    ${["s", "c", "o"].filter((r) => g[r].length).map((r) => `<section class="stack ret-group">
      <h3>${RET_REL[r].name} · ${g[r].length}</h3>
      <p class="small muted">${RET_REL[r].help}</p>
      <div class="ret-chips">${g[r].map((x) => `<button class="ret-chip" data-slug="${x.slug}" title="${esc(x.tag)}">${esc(x.title)}</button>`).join("")}</div>
    </section>`).join("")}
  </div>`;
  const pick = (slug) => { retSel = slug; retQ = ""; renderReticolo(); };
  body.querySelectorAll("[data-slug]").forEach((b) => b.addEventListener("click", () => pick(b.dataset.slug)));
  const hits = $("#retHits");
  const showHits = () => {
    const q = slugify(retQ.trim());
    if (!q) { hits.innerHTML = ""; return; }
    const found = MODELS.filter((x) => slugify(x.title).includes(q)).slice(0, 8);
    hits.innerHTML = found.length
      ? `<div class="ret-chips">${found.map((x) => `<button class="ret-chip" data-slug="${x.slug}">${esc(x.title)}</button>`).join("")}</div>`
      : `<p class="small muted">Nessun modello con questo nome.</p>`;
    hits.querySelectorAll("[data-slug]").forEach((b) => b.addEventListener("click", () => pick(b.dataset.slug)));
  };
  $("#retSearch").addEventListener("input", (e) => { retQ = e.target.value; showHits(); });
  showHits();
}
