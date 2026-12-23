/* ====================================================================
   Mappa delle connessioni: «la mia rete» (tutto ciò che studio, uso o collego)
   oppure un modello al centro con i suoi vicini. SVG disegnato alla misura dello schermo.
   ==================================================================== */
const larg = () => Math.min(724, Math.max(280, document.documentElement.clientWidth - 36));
function righe(t, max = 15) { const o = [""]; for (const w of t.split(" ")) { const i = o.length - 1; if (o[i] && (o[i] + " " + w).length > max) o.push(w); else o[i] = o[i] ? o[i] + " " + w : w; } return o.length > 3 ? [o[0], o[1], taglia(o.slice(2).join(" "), max - 1).replace(/…?$/, "…")] : o; }
/* Molle fra i nodi collegati, spinta fra tutti, poi niente sovrapposizioni fra le etichette */
function forze(nodi, archi, W, H, lx, ly) {
  const pos = nodi.map((_, i) => { const a = i * 2.39996, r = Math.sqrt((i + .5) / nodi.length); return [W / 2 + Math.cos(a) * r * W * .45, H / 2 + Math.sin(a) * r * H * .45]; });
  const idx = new Map(nodi.map((s, i) => [s, i])), E = archi.map((e) => [idx.get(e.a), idx.get(e.b)]).filter(([a, b]) => a !== undefined && b !== undefined);
  for (let g = 0; g < 260; g++) {
    const f = 1 - g / 260, mv = pos.map(() => [0, 0]);
    for (let i = 0; i < pos.length; i++) for (let j = 0; j < i; j++) {
      const dx = pos[i][0] - pos[j][0], dy = pos[i][1] - pos[j][1], d2 = (dx / lx) ** 2 + (dy / ly) ** 2 + .01, k = d2 > 3 ? 0 : Math.min(6, 1.2 / d2);
      const px = dx / lx * k * 3 + (i - j) * .001, py = dy / ly * k * 3; mv[i][0] += px; mv[i][1] += py; mv[j][0] -= px; mv[j][1] -= py;
    }
    for (const [a, b] of E) { const dx = pos[b][0] - pos[a][0], dy = pos[b][1] - pos[a][1]; mv[a][0] += dx * .03; mv[a][1] += dy * .03; mv[b][0] -= dx * .03; mv[b][1] -= dy * .03; }
    pos.forEach((p, i) => { p[0] += Math.max(-20, Math.min(20, mv[i][0] + (W / 2 - p[0]) * .035)) * (f + .1); p[1] += Math.max(-20, Math.min(20, mv[i][1] + (H / 2 - p[1]) * .035)) * (f + .1); });
  }
  for (let g = 0; g < 120; g++) { let ok = true;
    for (let i = 0; i < pos.length; i++) for (let j = 0; j < i; j++) { const dx = pos[i][0] - pos[j][0], dy = pos[i][1] - pos[j][1], ox = lx - Math.abs(dx), oy = ly - Math.abs(dy);
      if (ox > 0 && oy > 0) { ok = false; const c = oy / ly < ox / lx ? 1 : 0, o = (c ? oy : ox) / 2 + .5, s = (c ? dy : dx) < 0 ? -1 : 1; pos[i][c] += s * o; pos[j][c] -= s * o; } }
    if (ok) break; }
  return pos;
}
const archiFra = (set) => {
  const o = new Map(), ch = (a, b) => a < b ? `${a}|${b}` : `${b}|${a}`;
  for (const s of set) for (const [t, r] of (L[s]?.l || [])) if (set.has(t)) o.set(ch(s, t), { a: s, b: t, r });
  for (const n of tutti("n")) if (n.a && n.b && n.a !== n.b && set.has(n.a) && set.has(n.b)) o.set(ch(n.a, n.b), { a: n.a, b: n.b, mia: n });
  return [...o.values()];
};
/* I 30 modelli essenziali nella pagina Oggi: si accendono quando li capisci e li usi */
let stelleC = null;
function stelle() {
  const W = larg(), H = 130, ids = ESS.map((m) => m.s), tab = livelli();
  if (stelleC?.W !== W) { const E = archiFra(new Set(ids)), p = forze(ids, E, W, H, W / 9, 26); const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
    stelleC = { W, E, p: Object.fromEntries(ids.map((s, i) => [s, [12 + (p[i][0] - a) / (b - a) * (W - 24), 12 + (p[i][1] - c) / (d - c) * (H - 24)]])) }; }
  const { E, p } = stelleC, acc = ids.filter((s) => livello(s, tab).n).length;
  return `<a class="stelle" href="#mappa"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${E.map((e) => { const on = livello(e.a, tab).n && livello(e.b, tab).n; return `<line x1="${p[e.a][0].toFixed(1)}" y1="${p[e.a][1].toFixed(1)}" x2="${p[e.b][0].toFixed(1)}" y2="${p[e.b][1].toFixed(1)}" stroke="var(--${on ? "l2" : "l0"})" stroke-width="${on ? 2 : 1}"/>`; }).join("")}
  ${ids.map((s) => { const n = livello(s, tab).n; return `<circle cx="${p[s][0].toFixed(1)}" cy="${p[s][1].toFixed(1)}" r="${[4.5, 7, 9, 11][n]}" fill="var(--${n ? `l${n}` : "campo"})" stroke="var(--${n ? `l${n}` : "mare2"})" stroke-width="1.5"/>`; }).join("")}</svg>
  <span class="pic">${acc ? `${acc} dei 30 modelli essenziali ${acc === 1 ? "acceso" : "accesi"}.` : "I 30 modelli essenziali: si accendono quando li spieghi e li usi."} <u>Apri la mappa</u></span></a>`;
}

let M = null;    /* mappa in uso: { centro, nodi, archi, pos, sel, vista } */
function pMappa(centro) {
  const W = larg(), H = Math.min(560, Math.round(innerHeight * .5));
  let c = centro, nodi, nota = "";
  if (!c) {
    const peso = Object.create(null), dai = (s, n) => { if (esiste(s)) peso[s] = (peso[s] || 0) + n; };
    for (const m of tutti("m")) if (pieno(m.parole) || m.letto || m.mio) dai(m.id, pieno(m.parole) ? 3 : 1);
    for (const p of tutti("p")) if (p.m) dai(p.m, 2);
    for (const n of tutti("n")) { dai(n.a, 4); dai(n.b, 4); }
    nodi = Object.keys(peso).sort((a, b) => peso[b] - peso[a]).slice(0, 45);
    if (nodi.length < 2) { c = modelloOggi()?.s || ESS[0].s; nota = "La tua rete nasce quando studi, usi o colleghi almeno due modelli. Intanto esplora da qui."; }
    else if (Object.keys(peso).length > 45) nota = `Vedi i 45 modelli che usi di più, su ${Object.keys(peso).length}.`;
  }
  if (c && !esiste(c)) return vuota("Questo modello non c'è.", "mappa");
  if (c) {
    const mie = connDi(c).map((n) => n.o).filter(esiste), tab = livelli(), max = W < 500 ? 8 : 12;
    const altri = (L[c]?.l || []).map((x) => x[0]).sort((a, b) => livello(b, tab).n - livello(a, tab).n);
    const v = [...new Set([...mie, ...altri])].filter((s) => s !== c); nodi = [c, ...v.slice(0, max)];
    if (v.length > max && !nota) nota = `Altri ${v.length - max} collegamenti sono nella scheda del modello.`;
  }
  const archi = archiFra(new Set(nodi)); let pos;
  if (c) { const n = nodi.length - 1; pos = nodi.map((_, i) => { if (!i) return [W / 2, H / 2 - 10]; const a = -Math.PI / 2 + (i - 1) * 2 * Math.PI / n + (n === 2 ? Math.PI / 2 : 0); return [W / 2 + Math.cos(a) * (W / 2 - 56), H / 2 - 14 + Math.sin(a) * (H / 2 - 48)]; }); }
  else pos = forze(nodi, archi, W, H, 112, 72);
  const vista = { x: 0, y: 0, k: 1 };
  if (!c) { const xs = pos.map((p) => p[0]), ys = pos.map((p) => p[1]), a = Math.min(...xs) - 62, b = Math.max(...xs) + 62, u = Math.min(...ys) - 20, d = Math.max(...ys) + 60; vista.k = Math.max(.85, Math.min(1.1, W / (b - a), H / (d - u))); vista.x = W / 2 - vista.k * (a + b) / 2; vista.y = H / 2 - vista.k * (u + d) / 2; }
  const sel = M?.centro === centro && nodi.includes(M.sel) ? M.sel : c || nodi[0];
  M = { centro, c, nodi, archi, pos, sel, vista, W, H };
  const tab = livelli(), i = new Map(nodi.map((s, j) => [s, j]));
  return `${testata("Modelli")}${interruttore([["modelli", "Elenco"], ["mappa", "Mappa"]], "mappa")}
  <div class="scelta" style="margin-bottom:12px"><input data-scegli="mappa" id="cercaMappa" autocomplete="off" aria-label="Metti un modello al centro" placeholder="Metti un modello al centro"><div class="sugg" hidden></div></div>
  ${centro ? '<p><a href="#mappa">Torna alla mia rete</a></p>' : ""}${nota ? `<p class="sub">${esc(nota)}</p>` : ""}
  <div class="mappa" ${c ? 'style="touch-action:auto"' : ""}><svg id="svgM" viewBox="0 0 ${W} ${H}" style="height:${H}px;${c ? "cursor:auto" : ""}" role="group" aria-label="Mappa di ${nodi.length} modelli"><g id="gM" transform="translate(${vista.x} ${vista.y}) scale(${vista.k})">
  ${archi.map((e) => { const p = pos[i.get(e.a)], q = pos[i.get(e.b)], forte = !c || e.a === c || e.b === c; return `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="var(--${e.mia ? "corallo" : forte ? "mare2" : "riga"})" stroke-width="${e.mia ? 3.5 : 1.5}"/>`; }).join("")}
  ${nodi.map((s, j) => { const n = livello(s, tab).n, r = s === c ? 17 : 12; return `<g class="nodo" tabindex="0" role="button" data-n="${s}" aria-label="${esc(tit(s))}, ${LIV[n]}" transform="translate(${pos[j][0].toFixed(1)} ${pos[j][1].toFixed(1)})"><circle r="26" fill="transparent"/><circle class="o" r="${r}" fill="var(--${n ? `l${n}` : "bg"})" stroke="var(--${n ? `l${n}` : "bordo"})" stroke-width="2"/><text text-anchor="middle">${righe(tit(s)).map((t, y) => `<tspan x="0" y="${r + 16 + y * 15}">${esc(t)}</tspan>`).join("")}</text></g>`; }).join("")}</g></svg>
  ${c ? "" : '<div class="zoom"><button data-a="zoom" data-v="1.25" aria-label="Ingrandisci">+</button><button data-a="zoom" data-v="0.8" aria-label="Riduci">−</button></div>'}</div>
  <p class="sub pic">Più il cerchio è scuro o pieno, più il modello è tuo. Le linee spesse sono le connessioni scritte da te.</p>
  <div id="infoM">${infoMappa()}</div></div>`;
}
function infoMappa() {
  const s = M.sel, e = M.c && s !== M.c ? M.archi.find((x) => (x.a === s && x.b === M.c) || (x.b === s && x.a === M.c)) : null;
  const mia = e?.mia, perche = e ? mia ? `<p><b>Con «${esc(tit(M.c))}».</b> ${esc(mia.come || "Connessione tua, ancora da spiegare.")}${pieno(mia.quando) ? ` Insieme quando: ${esc(mia.quando)}` : ""}</p>` : `<p><b>Con «${esc(tit(M.c))}».</b> ${REL[e.r]}.</p>` : "";
  return `<div class="card" role="status"><h3>${esc(tit(s))}</h3><p>${esc(idea(s))}</p>${perche}<div class="row"><a class="btn pri" href="#m-${s}">Apri</a>${s === M.c ? "" : `<a class="btn" href="#mappa-${s}">Metti al centro</a>`}${mia ? `<a class="btn" href="#n-${mia.id}">Modifica la connessione</a>` : `<button data-a="nuovaN" data-v="${M.c && s !== M.c ? M.c : s}" data-b="${M.c && s !== M.c ? s : ""}">${M.c && s !== M.c ? "Spiega questa connessione" : "Collega"}</button>`}</div></div>`;
}
function scegliNodo(s) { M.sel = s; $("#infoM").innerHTML = infoMappa(); segnaNodo(); }
function segnaNodo() { document.querySelectorAll(".nodo").forEach((g) => { const o = $(".o", g), on = g.dataset.n === M.sel; o.style.stroke = on ? "var(--corallo)" : ""; o.style.strokeWidth = on ? "4" : ""; }); }
const applicaVista = () => { const v = M.vista; $("#gM")?.setAttribute("transform", `translate(${v.x} ${v.y}) scale(${v.k})`); };
function zoom(f, x = M.W / 2, y = M.H / 2) { const v = M.vista, k = Math.max(.4, Math.min(2.5, v.k * f)); v.x = x - (x - v.x) * k / v.k; v.y = y - (y - v.y) * k / v.k; v.k = k; applicaVista(); }
function attivaMappa() {
  const svg = $("#svgM"); if (!svg) return; segnaNodo();
  const dita = new Map(); let mosso = 0;
  const pt = (e) => { const r = svg.getBoundingClientRect(), k = M.W / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  svg.addEventListener("click", (e) => { const g = e.target.closest(".nodo"); if (g && mosso < 8) scegliNodo(g.dataset.n); });
  svg.addEventListener("keydown", (e) => { const g = e.target.closest(".nodo"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); scegliNodo(g.dataset.n); } });
  if (M.c) return;
  svg.addEventListener("pointerdown", (e) => { dita.set(e.pointerId, pt(e)); if (dita.size === 1) mosso = 0; });
  svg.addEventListener("pointermove", (e) => {
    const a = dita.get(e.pointerId); if (!a) return; const b = pt(e);
    if (dita.size === 1) { mosso += Math.hypot(b[0] - a[0], b[1] - a[1]); if (mosso >= 8 && !svg.hasPointerCapture(e.pointerId)) svg.setPointerCapture(e.pointerId); M.vista.x += b[0] - a[0]; M.vista.y += b[1] - a[1]; applicaVista(); }
    else { const o = [...dita].find(([i]) => i !== e.pointerId)[1]; mosso = 99; zoom(Math.hypot(b[0] - o[0], b[1] - o[1]) / (Math.hypot(a[0] - o[0], a[1] - o[1]) || 1), (b[0] + o[0]) / 2, (b[1] + o[1]) / 2); }
    dita.set(e.pointerId, b);
  });
  for (const t of ["pointerup", "pointercancel", "pointerleave"]) svg.addEventListener(t, (e) => { if (t !== "pointerleave" || !svg.hasPointerCapture(e.pointerId)) dita.delete(e.pointerId); });
  svg.addEventListener("wheel", (e) => { if (!e.ctrlKey) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1.1 : .9, ...pt(e)); }, { passive: false });
}
