/* Atlante visivo, parte 3: la pagina dell'Atlante, le schede dei simulatori e i diagrammi nelle schede dei modelli.
   Le ricerche (diagFor, simFor) avvengono quando si apre la pagina, così l'ordine dei file non conta. */
const diagFor = (title) => DIAG.find((d) => d[0] === title);
const simFor = (title) => SIMS.find((s) => s.m === title);
let atlTab = "dia";

/* Scheda di un simulatore: comandi, testo e uno spazio per il risultato (riempito da mountSim). */
function simCard(s) {
  const m = BY_T[s.m];
  return `<article class="sim" data-sim="${s.id}">
    <div class="sim-head"><h3>${esc(s.t)}</h3>${m ? `<a class="small" href="#m-${m.slug}">${esc(s.m)}</a>` : ""}</div>
    <p class="small muted">${esc(s.intro)}</p>
    <div class="sim-ctl">${s.ctl.map((c) => `<label class="sim-row"><span>${esc(c.l)}: <output data-o="${c.k}">${esc(c.fmt(c.v))}</output></span><input type="range" data-k="${c.k}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.v}"></label>`).join("")}</div>
    ${s.rand ? `<button type="button" class="sim-again">Nuova simulazione</button>` : ""}
    <div class="sim-out" aria-live="polite"></div>
  </article>`;
}

/* Collega i comandi di una scheda al calcolo: a ogni cambio ricalcola il risultato. */
function mountSim(s, root) {
  const card = root.querySelector(`[data-sim="${s.id}"]`);
  if (!card) return;
  const st = { seed: 7 }, out = card.querySelector(".sim-out");
  const read = () => Object.fromEntries(s.ctl.map((c) => [c.k, +card.querySelector(`input[data-k="${c.k}"]`).value]));
  const draw = () => {
    const p = read();
    s.ctl.forEach((c) => { card.querySelector(`output[data-o="${c.k}"]`).textContent = c.fmt(p[c.k]); });
    out.innerHTML = s.run(p, st);
  };
  card.querySelectorAll("input[data-k]").forEach((el) => el.addEventListener("input", draw));
  card.querySelector(".sim-again")?.addEventListener("click", () => { st.seed += 1; draw(); });
  draw();
}

/* Pagina dell'Atlante: due elenchi, diagrammi e simulatori, scelti con i pulsanti in alto. */
function renderAtlas() {
  setTop(backBtn());
  bindBack();
  app.innerHTML = `<div class="stack">
    <h1>Atlante visivo</h1>
    <p class="muted">${DIAG.length} diagrammi e ${SIMS.length} simulatori. Ogni diagramma mostra la forma di un modello; ogni simulatore ti fa muovere i numeri per vedere cosa cambia.</p>
    <div class="toggle" role="group" aria-label="Cosa vedere">
      <button data-at="dia" aria-pressed="${atlTab === "dia"}">Diagrammi · ${DIAG.length}</button>
      <button data-at="sim" aria-pressed="${atlTab === "sim"}">Simulatori · ${SIMS.length}</button>
    </div>
    <div id="atlBody"></div>
  </div>`;
  const draw = () => {
    const body = $("#atlBody");
    if (atlTab === "sim") {
      body.innerHTML = `<div class="stack">${SIMS.map((s) => simCard(s)).join("")}</div>`;
      SIMS.forEach((s) => mountSim(s, body));
    } else {
      body.innerHTML = `<div class="atl-grid">${DIAG.map((d) => {
        const m = BY_T[d[0]];
        return m ? `<a class="atl-card" href="#m-${m.slug}"><div class="fig-atl">${diagramSVG(d)}</div><h3>${esc(d[0])}</h3><p class="small muted">${esc(CATS[m.cat] || "")}</p></a>` : "";
      }).join("")}</div>`;
    }
  };
  draw();
  app.querySelectorAll("[data-at]").forEach((b) => b.addEventListener("click", () => {
    atlTab = b.dataset.at;
    app.querySelectorAll("[data-at]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    draw();
  }));
}

/* Nella scheda di un modello: il diagramma prima del testo, il simulatore dopo. */
function atlasFigHTML(m) {
  const d = diagFor(m.title);
  return d ? `<figure class="atl-fig"><div class="fig-atl">${diagramSVG(d)}</div><figcaption class="small muted">Diagramma, dall'Atlante visivo</figcaption></figure>` : "";
}
function atlasSimHTML(m) {
  const s = simFor(m.title);
  return s ? `<section class="block" id="provalo"><h2>Provalo</h2>${simCard(s)}</section>` : "";
}
