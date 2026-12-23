/* ====================================================================
   Navigazione, pulsanti e avvio
   ==================================================================== */
const PAG = { oggi: pOggi, diario: pDiario, settimane: pSettimane, modelli: pModelli, mappa: () => pMappa(arg), ripasso: pRipasso, progressi: pProgressi, cerca: pCerca, opzioni: pOpzioni, m: () => pModello(arg), p: () => pPratica(arg), w: () => pSettimana(arg), n: () => pConnessione(arg), c: () => pCarta(arg), g: () => pObiettivo(arg) };
const SCHEDA = { settimane: "diario", p: "diario", w: "diario", mappa: "modelli", m: "modelli", n: "modelli", c: "ripasso", g: "oggi", cerca: "", opzioni: "" };
function leggiHash() { const h = location.hash.slice(1), i = h.indexOf("-"), p = i < 0 ? h : h.slice(0, i); return Object.hasOwn(PAG, p) && (i > 0 || p.length > 1) ? [p, i < 0 ? "" : h.slice(i + 1)] : ["oggi", ""]; }
const alza = (t) => { t.style.height = "auto"; t.style.height = `${t.scrollHeight + 2}px`; };
let giornoVisto = oggi();
function disegna() {
  sporca = false; giornoVisto = oggi();
  app.innerHTML = PAG[pagina]();
  const qui = SCHEDA[pagina] ?? pagina;
  $("#tabs").innerHTML = TABS.map(([h, t, i]) => `<a href="#${h}" ${h === qui ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg>${t}</a>`).join("");
  app.querySelectorAll("textarea").forEach(alza);
  if (pagina === "mappa") attivaMappa();
  const st = $(".scorri"), sc = st && $('[aria-pressed="true"]', st); if (sc) st.scrollLeft = sc.offsetLeft - st.clientWidth / 2 + sc.offsetWidth / 2;
}
function vai() {
  const [p, a] = leggiHash(), nuova = p !== pagina || a !== arg;
  if (nuova) { cerca = ""; mostra = 60; aperti.clear(); if (p !== "ripasso") R = null; if (p !== "g") bozzaG = ""; if (p !== "oggi") giorno = ""; }
  pagina = p; arg = a; disegna();
  if (nuova) { scrollTo(0, 0); app.focus({ preventScroll: true }); if (p === "cerca") $("#cercaT").focus(); }
}
const apri = (h) => { if (location.hash === `#${h}`) vai(); else location.hash = h; };
/* Dati arrivati da un altro dispositivo: si ridisegna, ma mai mentre si sta scrivendo */
const scrivendo = () => app.contains(document.activeElement) && document.activeElement.matches("input,textarea");
function ridisegna() { if (scrivendo()) { sporca = true; return; } disegna(); }
app.addEventListener("focusout", () => setTimeout(() => { if (sporca && !scrivendo()) disegna(); }, 150));

let tToast = 0, annulla = null;
function toast(t, undo) { annulla = undo || null; const el = $("#toast"); el.innerHTML = `<span>${esc(t)}</span>${undo ? '<button id="undo">Annulla</button>' : ""}`; el.classList.add("on"); clearTimeout(tToast); tToast = setTimeout(() => el.classList.remove("on"), undo ? 8000 : 3500); }
$("#toast").addEventListener("click", (e) => { if (e.target.id === "undo" && annulla) { annulla(); annulla = null; $("#toast").classList.remove("on"); } });

/* Crea un appunto solo quando si scrive la prima cosa, così non restano appunti vuoti */
function scrivi(k, c, v) {
  if (c === "d" && !isData(v)) return;
  if (nuove[k]) { metti(k, { ...nuove[k], [c]: v }); delete nuove[k]; }
  else if (doc(k) || "mw".includes(k[0])) metti(k, { [c]: v });
}
const crea = (t, dati, vaiA = true) => { const id = nuovoId(); nuove[`${t}-${id}`] = dati; if (vaiA) apri(`${t}-${id}`); return id; };
const AZ = {
  giorno: (b) => { giorno = b.dataset.v; disegna(); },
  segna: (b) => {
    const k = `d-${giorno}`, r = { ...(doc(k)?.r || {}) }, g = b.dataset.g, v = +b.dataset.v;
    if (r[g]?.v === v) delete r[g]; else r[g] = { ...r[g], v };
    metti(k, { r }); disegna();
  },
  ideaG: (b) => { bozzaG = b.dataset.v; apri("g-nuovo"); },
  chiudiG: (b) => { const k = `g-${b.dataset.v}`; metti(k, { chiuso: 1 }); apri("oggi"); toast("Obiettivo tolto. I risultati restano nel diario.", () => { metti(k, { chiuso: 0 }); ridisegna(); }); },
  altro: (b) => { const m = prossimo(b.dataset.v); ricorda(m.s); disegna(); },
  pratica: (b) => crea("p", { d: oggi(), ...(b.dataset.v ? { m: b.dataset.v } : {}) }),
  nuovaN: (b) => crea("n", { a: b.dataset.v || "", b: b.dataset.b || "", d: oggi() }),
  nuovaC: (b) => crea("c", { f: "", r: "", ...(b.dataset.v ? { m: b.dataset.v } : {}), box: 0, due: piu(oggi(), 1), n: 0 }),
  nuovoM: () => { const id = `mio-${nuovoId()}`; metti(`m-${id}`, { mio: 1, t: "Modello nuovo", disc: "" }); apri(`m-${id}`); },
  serv: (b) => { const k = b.dataset.k; scrivi(k, "serv", +b.dataset.v); disegna(); },
  elimina: (b) => { const k = b.dataset.k; if (!doc(k)) { delete nuove[k]; return apri(b.dataset.v); } const v = togli(k); apri(b.dataset.v); toast("Eliminato", () => { metti(k, v); ridisegna(); }); },
  cambiaM: (b) => { const { k, c } = b.dataset; if (doc(k)) metti(k, { [c]: "" }); else if (nuove[k]) nuove[k][c] = ""; disegna(); document.getElementById(`${k}_${c}`)?.focus(); },
  scegliM: (b) => { const d = b.dataset; if (d.k === "mappa") return apri(`mappa-${d.v}`); const [k, c] = d.k.split(":"), altro = { a: "b", b: "a" }[c];
    if (k[0] === "n" && val(k, altro) === d.v) return toast("Scegli due modelli diversi");
    if (doc(k)) metti(k, { [c]: d.v });
    else if (nuove[k]) { nuove[k][c] = d.v; if (k[0] === "n" && nuove[k].a && nuove[k].b) { metti(k, nuove[k]); delete nuove[k]; } }
    disegna(); },
  filtro: (b) => { filtro = b.dataset.v; cerca = ""; mostra = 60; disegna(); },
  ancora: () => { mostra += 100; disegna(); },
  apri: (b) => { aperti.add(b.dataset.v); const id = b.dataset.v.replace(":", "_"); disegna(); document.getElementById(id)?.focus(); },
  chiedi: () => apriTutor(),
  ripassa: () => { R = { fila: daRipassare().slice(0, 20).map((x) => x.k), i: 0, ok: 0 }; disegna(); scrollTo(0, 0); },
  allena: () => { const st = studiati(), base = st.length >= 5 ? st : [...new Set([...st, ...ESS.map((m) => m.s)])]; R = { libera: 1, i: 0, ok: 0, fila: mescola(base, Date.now()).slice(0, 5).map((s) => `r-${s}`) }; disegna(); scrollTo(0, 0); },
  rispondi: (b) => { if (R.scelta !== undefined) return; R.scelta = +b.dataset.v; const ok = R.scelta === R.dom.si; if (ok) R.ok++; if (!R.libera) R.torna = esito(R.fila[R.i], ok); disegna(); $('[data-a="avanti"]').focus({ preventScroll: true }); },
  gira: () => { R.girata = true; disegna(); },
  so: (b) => { const ok = b.dataset.v === "1"; if (ok) R.ok++; esito(R.fila[R.i], ok); AZ.avanti(); },
  avanti: () => { R.i++; R.dom = R.scelta = R.torna = undefined; R.girata = false; disegna(); scrollTo(0, 0); },
  fineR: () => { R = null; disegna(); },
  mese: (b) => { const [a, m] = mese.split("-").map(Number); mese = iso(new Date(a, m - 1 + +b.dataset.v, 1, 12)).slice(0, 7); disegna(); },
  zoom: (b) => zoom(+b.dataset.v),
  tema: (b) => { try { localStorage.setItem("diario-mm-tema", b.dataset.v); } catch {} document.documentElement.dataset.tema = b.dataset.v; app.querySelectorAll('[data-a="tema"]').forEach((x) => x.setAttribute("aria-pressed", x === b)); },
  esporta: (b) => b.dataset.v === "md" ? salvaFile(`diario-modelli-mentali-${oggi()}.md`, testoMd()) : salvaFile(`diario-copia-${oggi()}.json`, JSON.stringify({ diario: 1, docs: A.docs })),
  copiaMd: async () => { try { await navigator.clipboard.writeText(testoMd()); toast("Testo copiato"); } catch { toast("Non riesco a copiare: scarica il file"); } },
  importa: () => { const m = importa($("#imp").value.trim()); $("#impE").textContent = m; if (m.startsWith("Ho")) $("#imp").value = ""; },
};
app.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) AZ[b.dataset.a](b); });
app.addEventListener("input", (e) => {
  const t = e.target; if (t.tagName === "TEXTAREA") alza(t);
  if (t.dataset.f) { const i = t.dataset.f.lastIndexOf(":"); scrivi(t.dataset.f.slice(0, i), t.dataset.f.slice(i + 1), t.value); }
  else if (t.dataset.nota) { const k = `d-${t.dataset.g}`, r = { ...(doc(k)?.r || {}) }, g = t.dataset.nota; if (r[g]) { r[g] = { ...r[g], n: t.value }; metti(k, { r }); } }
  else if ("cerca" in t.dataset) { cerca = t.value; mostra = 60; if (pagina === "diario") { const d = document.createElement("div"); d.innerHTML = pDiario(); $("#esiti").innerHTML = $("#esiti", d).innerHTML; } else $("#esiti").innerHTML = pagina === "cerca" ? esitiCerca() : elencoModelli(); }
  else if (t.dataset.scegli) { const xs = trovaModelli(t.value), s = t.parentElement.querySelector(".sugg"); s.hidden = !xs.length; s.innerHTML = xs.map((m) => `<button type="button" data-a="scegliM" data-k="${t.dataset.scegli}" data-v="${m.s}">${esc(m.t)}</button>`).join(""); }
});
app.addEventListener("change", (e) => { if (e.target.id === "impF" && e.target.files[0]) e.target.files[0].text().then((x) => { $("#impE").textContent = importa(x); }, () => { $("#impE").textContent = "Non riesco a leggere il file."; }); });
app.addEventListener("submit", (e) => {
  e.preventDefault(); const f = e.target; if (f.dataset.form !== "obiettivo") return;
  const t = $("#gt").value.trim(), per = $("#gp").value.trim(), id = f.dataset.id; if (!t) return;
  if (id === "nuovo") metti(`g-${nuovoId()}`, { t, per, da: piu(oggi(), -6), ord: Date.now(), chiuso: 0 });
  else {
    metti(`g-${id}`, { t, per, ...($("#gr")?.checked ? { da: oggi() } : {}) });
    const k = `d-${oggi()}`; if ($("#gr")?.checked && doc(k)?.r[id]) { const r = { ...doc(k).r }; delete r[id]; metti(k, { r }); }
  }
  bozzaG = ""; apri("oggi"); toast("Obiettivo salvato");
});
addEventListener("hashchange", vai);
let wPrec = innerWidth; addEventListener("resize", () => { if (innerWidth !== wPrec) { wPrec = innerWidth; if (!scrivendo() && (pagina === "mappa" || pagina === "oggi")) disegna(); } });
addEventListener("pagehide", scriviLocale);
document.addEventListener("visibilitychange", () => { if (document.hidden) { if (tSalva) scriviLocale(); if (nube.db) svuota(); } else if (giornoVisto !== oggi()) { giorno = ""; ridisegna(); } });

function avvia(prec) {
  A = leggiLocale();
  for (const [k, v] of Object.entries(prec?.docs || {})) if (docOk(k, v) && (v.u || 0) >= (A.docs[k]?.u || 0)) { A.docs[k] = v; A.coda[k] = 1; }
  document.documentElement.dataset.tema = tema();
  if (location.hash.length < 2 && prec?.h) history.replaceState(null, "", prec.h);
  [pagina, arg] = leggiHash(); disegna(); if (pagina === "cerca") $("#cercaT").focus();
  collega(ridisegna);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ h: location.hash, docs: Object.fromEntries(Object.keys(A.coda).filter((k) => A.docs[k]).map((k) => [k, A.docs[k]])) }));
if (hot?.ready) hot.ready(avvia); else avvia(hot?.data);
