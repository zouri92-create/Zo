/* ====================================================================
   Pagine. Ogni pagina è una funzione che restituisce HTML; i pulsanti hanno
   data-a="azione" (vedi AZ) e i campi data-f="chiaveDocumento:campo": si salvano da soli.
   ==================================================================== */
const app = $("#app");
const TABS = [["oggi", "Oggi", '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>'],
  ["diario", "Diario", '<path d="M6 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1zM5 17a2 2 0 0 1 2-1h12M9 8h6M9 11h4"/>'],
  ["modelli", "Modelli", '<circle cx="6" cy="7" r="2.5"/><circle cx="18" cy="9" r="2.5"/><circle cx="10" cy="18" r="2.5"/><path d="m8.4 7.4 7.2 1.2M7 9.3l2.3 6.3M16.3 10.8l-4.6 5.4"/>'],
  ["ripasso", "Ripasso", '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5"/>'],
  ["progressi", "Progressi", '<path d="M5 20v-6M12 20V9M19 20V4"/>']];
let pagina = "oggi", arg = "", giorno = "", cerca = "", filtro = "", sporca = false, mostra = 60;
const nuove = Object.create(null);           /* pratiche e flashcard aperte ma non ancora scritte */

const val = (k, c) => (doc(k) || nuove[k])?.[c] ?? "";
const area = (k, c, et, aiuto = "", ph = "") => `<div class="campo"><label for="${k}_${c}">${et}</label>${aiuto ? `<small id="${k}_${c}_a">${aiuto}</small>` : ""}<textarea id="${k}_${c}" data-f="${k}:${c}" rows="2" maxlength="8000" ${aiuto ? `aria-describedby="${k}_${c}_a"` : ""} placeholder="${esc(ph)}">${esc(val(k, c))}</textarea></div>`;
const riga = (k, c, et, ph = "", max = 160) => `<div class="campo"><label for="${k}_${c}">${et}</label><input id="${k}_${c}" data-f="${k}:${c}" maxlength="${max}" placeholder="${esc(ph)}" value="${esc(val(k, c))}"></div>`;
const taglia = (s, n) => { s = String(s || "").trim().replace(/\s+/g, " "); return s.length > n ? s.slice(0, n).replace(/\s\S*$/, "") + "…" : s; };
const pallino = (n) => `<i class="liv n${n}" role="img" aria-label="${LIV[n]}"></i>`;
const segno = (v) => v === undefined ? '<span class="seg"></span>' : `<span class="seg v${v}">${RISP[v][0]}</span>`;
const vocePratica = (p) => `<li><a class="v" href="#p-${p.id}"><span>${esc(taglia(p.sit || p.dec || "Pratica senza testo", 90))}<small>${esc(p.m ? tit(p.m) : "Modello da scegliere")} · ${esc(dBreve(p.d))}${chiusa(p) ? "" : " · manca il risultato"}</small></span></a></li>`;
const voceModello = (m, tab) => `<li><a class="v" href="#m-${m.s}"><span>${esc(m.t)}<small>${esc(m.g)}</small></span>${pallino(livello(m.s, tab).n)}</a></li>`;

/* ---------- Oggi ---------- */
function modelloOggi() {
  let x = null; try { x = JSON.parse(localStorage.getItem("diario-mm-giorno")); } catch {}
  if (x?.d === oggi() && L[x.s]) return L[x.s];
  const m = prossimo(); if (m) ricorda(m.s); return m;
}
const ricorda = (s) => { try { localStorage.setItem("diario-mm-giorno", JSON.stringify({ d: oggi(), s })); } catch {} };
function prossimo(dopo) {
  const fila = [...ESS, ...LIB.filter((m) => m.f && !m.e), ...LIB.filter((m) => !m.f && !m.e)].filter((m) => !pieno(doc(`m-${m.s}`)?.parole));
  if (!fila.length) return LIB[Math.floor(Math.random() * LIB.length)];
  return fila[(fila.findIndex((m) => m.s === dopo) + 1) % fila.length];
}
const IDEE_G = ["Studio un modello per 10 minuti", "Cammino 30 minuti", "Faccio la cosa più importante prima delle 11", "Scrivo una pratica nel diario"];
function schedaObiettivo(g) {
  const d = giorno, x = risp(g.id, d), j = giudizio(g);
  const sett = Array.from({ length: 7 }, (_, i) => piu(oggi(), i - 6)).map((s) => {
    const v = risp(g.id, s)?.v, et = `${dLunga(s)}: ${v === undefined ? "non segnato" : RISP[v][1]}`;
    return `<button data-a="giorno" data-v="${s}" class="${s === d ? "qui" : ""}" aria-label="${esc(et)}">${segno(v)}<span>${s === oggi() ? "oggi" : fmt(s, { weekday: "short" })}</span></button>`;
  }).join("");
  return `<div class="card"><div class="h2r" style="margin:0"><h3 style="flex:1">${esc(g.t)}</h3><a class="btn txt" href="#g-${g.id}">Modifica</a></div>
    ${pieno(g.per) ? `<p class="sub">Per ottenere: ${esc(g.per)}</p>` : ""}
    <p style="margin:14px 0 8px"><b>${d === oggi() ? "Com'è andata oggi?" : `Com'è andata ${esc(dLunga(d))}?`}</b></p>
    <div class="risp" style="margin:0">${[2, 1, 0].map((v) => `<button data-a="segna" data-g="${g.id}" data-v="${v}" aria-pressed="${x?.v === v}">${RISP[v][1]}</button>`).join("")}</div>
    ${x ? `<div style="margin-top:12px"><label for="nota_${g.id}">Qual è stato il risultato? <span class="sub" style="font-weight:400">(se vuoi)</span></label><input id="nota_${g.id}" data-nota="${g.id}" data-g="${d}" maxlength="300" value="${esc(x.n || "")}" placeholder="In poche parole"></div>` : ""}
    <div class="sett">${sett}</div>
    <div class="giud"><b>${j.t}.</b> <span class="sub">${j.x}</span>${j.k === "cambia" || j.k === "piccolo" ? `<div style="margin-top:8px"><a class="btn" href="#g-${g.id}">${j.k === "piccolo" ? "Rendilo più piccolo" : "Cambialo"}</a></div>` : ""}</div></div>`;
}
function pOggi() {
  if (!giorno || giorno < piu(oggi(), -6) || giorno > oggi()) giorno = oggi();
  const gs = obiettivi(), fatti = gs.filter((g) => risp(g.id, oggi())).length, rip = daRipassare().length;
  const aperte = pratiche().filter((p) => !chiusa(p)), m = modelloOggi(), sett = lun(oggi()), dom = dt(oggi()).getDay();
  const wDa = dom === 0 || dom === 6 ? sett : dom === 1 ? piu(sett, -7) : "";
  const frasi = [];
  if (gs.length) frasi.push(fatti === gs.length ? "Obiettivi di oggi segnati" : `${n1(gs.length - fatti, "obiettivo", "obiettivi")} da segnare`);
  if (aperte.length) frasi.push(`${n1(aperte.length, "pratica aspetta", "pratiche aspettano")} il risultato`);
  if (rip) frasi.push(n1(rip, "ripasso", "ripassi"));
  const scritteOggi = tutti("p").filter((p) => p.d === oggi() && !p.nota).length;
  const inizio = !Object.keys(A.docs).length;
  return `<div class="hero"><div class="wrap"><h1>${esc(dLunga(oggi()).replace(/^./, (c) => c.toUpperCase()))}</h1>
    <p>${inizio ? "Capisci un modello, usalo in una situazione vera, scrivi com'è andata, rifletti. Bastano pochi minuti al giorno." : esc(frasi.join(", ") || "Tutto a posto per oggi") + "."}</p>
    ${stelle()}</div></div><div class="wrap">
  <section class="b"><div class="h2r" style="margin-bottom:12px"><h2>Obiettivi di oggi</h2>${gs.length && gs.length < 3 ? '<a class="btn" href="#g-nuovo">Aggiungi</a>' : ""}</div>
    ${gs.length ? gs.map(schedaObiettivo).join("") : `<div class="card"><h3>Scegli una cosa piccola da fare ogni giorno</h3><p class="sub">La sera segni com'è andata con un tocco. Dopo tre giorni ti dico se funziona, se è troppo grande o se serve poco.</p>
      <div class="chips" style="margin:14px 0 6px">${IDEE_G.map((t) => `<button data-a="ideaG" data-v="${esc(t)}">${t}</button>`).join("")}</div><a class="btn pri" href="#g-nuovo">Scrivo il mio</a></div>`}</section>
  ${wDa && !scritta(wDa) ? `<section class="b"><div class="card" style="background:var(--campo)"><h2>Rifletti sulla settimana</h2><p style="margin-top:6px">Cinque domande, con quello che hai scritto già davanti.</p><div class="row"><a class="btn pri" href="#w-${wDa}">Inizia</a></div></div></section>` : ""}
  ${aperte.length ? `<section class="b"><h2>Com'è andata a finire?</h2><ul class="lista">${aperte.slice(0, 3).map(vocePratica).join("")}</ul>${aperte.length > 3 ? '<p style="margin-top:8px"><a href="#diario">Vedi tutte</a></p>' : ""}</section>` : ""}
  ${m ? `<section class="b"><div class="h2r"><h2>Modello di oggi</h2><button class="txt" data-a="altro" data-v="${m.s}">Un altro</button></div>
    <div class="card"><h3>${esc(m.t)}</h3><p>${esc(m.g)}</p><div class="row"><a class="btn pri" href="#m-${m.s}">Studialo</a><button data-a="pratica" data-v="${m.s}">Usalo ora</button></div></div></section>` : ""}
  <section class="b"><h2>Diario e ripasso</h2><div class="row"><button class="pri" data-a="pratica">Scrivi una pratica</button><a class="btn" href="#ripasso">${rip ? `Ripassa (${rip})` : "Ripasso"}</a></div>
    ${scritteOggi ? `<p class="sub" style="margin-top:10px">Oggi hai scritto ${n1(scritteOggi, "pratica", "pratiche")}.</p>` : ""}</section></div>`;
}

/* ---------- obiettivo ---------- */
function pObiettivo(id) {
  const g = doc(`g-${id}`);
  if (id !== "nuovo" && !g) return vuota("Questo obiettivo non c'è più.", "oggi");
  const j = g && giudizio({ id, ...g }), storia = g && tutti("d").some((d) => d.r[id]);
  return `<div class="wrap" style="padding-top:26px"><h1 style="margin-bottom:20px">${g ? "Modifica l'obiettivo" : "Nuovo obiettivo"}</h1>
  <form data-form="obiettivo" data-id="${id}"><div class="campo"><label for="gt">Cosa faccio ogni giorno?</label><small>Una sola azione, piccola e chiara: la sera devi poter dire «fatto» o «non fatto».</small><input id="gt" required maxlength="120" value="${esc(g?.t || bozzaG)}" placeholder="Cammino 30 minuti dopo pranzo"></div>
  <div class="campo"><label for="gp">Che risultato voglio ottenere?</label><small>Serve a capire se l'azione è utile.</small><input id="gp" maxlength="160" value="${esc(g?.per || "")}" placeholder="Più energia nel pomeriggio"></div>
  ${storia ? `<label class="chk" style="margin-bottom:14px"><input type="checkbox" id="gr" ${["cambia", "piccolo"].includes(j.k) ? "checked" : ""}>Azzera il giudizio e riparti da oggi</label>` : ""}
  <div class="row"><button class="pri">Salva</button><a class="btn" href="#oggi">Annulla</a>${g ? '<button type="button" class="txt" data-a="chiudiG" data-v="' + id + '">Togli dagli obiettivi</button>' : ""}</div></form></div>`;
}
let bozzaG = "";

/* ---------- diario ---------- */
const interruttore = (voci, qui) => `<div class="seg2">${voci.map(([h, t]) => `<a href="#${h}" ${h === qui ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</div>`;
const testata = (t, sotto = "") => `<div class="wrap" style="padding-top:26px"><h1 style="margin-bottom:${sotto ? 8 : 18}px">${t}</h1>${sotto ? `<p class="sub" style="margin-bottom:18px">${sotto}</p>` : ""}`;
const vuota = (t, h) => `${testata("Non trovato", t)}<a class="btn" href="#${h}">Torna indietro</a></div>`;
function pDiario() {
  const tutte = pratiche(), q = norm(cerca), ps = q ? tutte.filter((p) => norm([p.sit, p.come, p.dec, p.att, p.ott, p.fun, p.imp, p.div, p.m ? tit(p.m) : ""].join(" ")).includes(q)) : tutte;
  let mese = "", h = "";
  for (const p of ps.slice(0, mostra)) { const x = fmt(p.d, { month: "long", year: "numeric" }); if (x !== mese) { h += `${mese ? "</ul>" : ""}<h3 style="margin:22px 0 8px">${esc(x)}</h3><ul class="lista">`; mese = x; } h += vocePratica(p); }
  return `${testata("Diario")}${interruttore([["diario", "Pratiche"], ["settimane", "Settimane"]], "diario")}
    <div class="row" style="margin-bottom:16px"><button class="pri" data-a="pratica">Scrivi una pratica</button></div>
    ${tutte.length > 4 ? `<input type="search" id="cercaD" data-cerca aria-label="Cerca nelle pratiche" placeholder="Cerca nelle pratiche" value="${esc(cerca)}">` : ""}
    <div id="esiti">${h ? h + "</ul>" + (ps.length > mostra ? '<p style="margin-top:14px"><button data-a="ancora">Mostra altre</button></p>' : "") : tutte.length ? '<p class="sub" style="margin-top:16px">Nessuna pratica con queste parole.</p>'
      : '<div class="card"><h3>Qui racconti come usi i modelli nella vita vera</h3><p class="sub">Prima scrivi la situazione, la decisione e cosa ti aspetti. Quando sai com\'è andata, torni e confronti. È in quel confronto che si impara.</p></div>'}</div></div>`;
}
const sceltaModello = (k, c, et) => { const s = val(k, c); return `<div class="campo scelta"><label for="${k}_${c}">${et}</label>${s && esiste(s)
  ? `<div class="row"><a class="mod" href="#m-${s}" style="flex:1">${esc(tit(s))}</a><button type="button" data-a="cambiaM" data-k="${k}" data-c="${c}">Cambia</button></div>`
  : `<input id="${k}_${c}" data-scegli="${k}:${c}" autocomplete="off" placeholder="Scrivi il nome o il problema"><div class="sugg" hidden></div>`}</div>`; };
function trovaModelli(q, n = 6) {
  const ps = norm(q).split(/\s+/).filter((x) => x.length > 1); if (!ps.length) return [];
  return catalogo().map((m) => { const t = norm(m.t), a = norm(m.g), b = m.mio ? "" : norm(m.sp + " " + m.ri.map((r) => r.join(" ")).join(" "));
    let v = 0; for (const p of ps) { if (t.startsWith(p)) v += 9; else if (t.includes(p)) v += 6; else if (a.includes(p)) v += 3; else if (b.includes(p)) v += 1; else return null; }
    return [v + (m.e ? .5 : 0), m]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]);
}
const AIUTO3 = [[2, "Molto"], [1, "Un po'"], [0, "Per niente"]];
function pPratica(id) {
  const k = `p-${id}`, p = doc(k) || nuove[k];
  if (!p) return vuota("Questa pratica non c'è più.", "diario");
  const m = L[p.m];
  return `${testata(doc(k) ? "Pratica" : "Nuova pratica", "Si salva da sola mentre scrivi.")}
  <div class="campo"><label for="${k}_d">Data</label><input type="date" id="${k}_d" data-f="${k}:d" value="${esc(p.d)}" style="max-width:220px"></div>
  ${sceltaModello(k, "m", "Quale modello uso?")}
  ${m ? `<div class="card"><p>${esc(m.g)}</p><p class="sub">Chiediti: ${esc(m.q[0])}</p></div>` : ""}
  ${area(k, "sit", "Quale situazione o problema affronto?")}
  ${area(k, "come", "Come applico il modello?")}
  ${area(k, "dec", "Quale decisione prendo?")}
  ${area(k, "att", "Quale risultato mi aspetto?", "Scrivilo ora: dopo, la memoria lo cambia.")}
  <div class="fasi"><h2 style="margin-bottom:6px">Dopo</h2><p class="sub" style="margin-bottom:18px">Quando sai com'è andata, torna qui. Fino ad allora la pratica ti aspetta nella pagina Oggi.</p>
  ${area(k, "ott", "Quale risultato ho ottenuto?")}
  <div class="campo"><span class="lab">Il modello mi ha aiutato?</span><div class="risp">${AIUTO3.map(([v, t]) => `<button data-a="serv" data-k="${k}" data-v="${v}" aria-pressed="${p.serv === v}">${t}</button>`).join("")}</div></div>
  ${area(k, "fun", "Cosa ha funzionato e cosa no?")}
  ${area(k, "imp", "Cosa ho imparato?")}
  ${area(k, "div", "Cosa farei diversamente?")}</div>
  <div class="row"><a class="btn pri" href="#diario">Fatto</a><button data-a="elimina" data-k="${k}" data-v="diario">Elimina</button><button class="txt" data-a="chiedi">Chiedi a Claude</button></div></div>`;
}

/* ---------- settimane ---------- */
const nomeSett = (w) => `${fmt(w, { day: "numeric", ...(w.slice(0, 7) === piu(w, 6).slice(0, 7) ? {} : { month: "long" }) })}–${fmt(piu(w, 6), { day: "numeric", month: "long", year: "numeric" })}`;
function pSettimane() {
  const q = lun(oggi()), set = new Set([q, piu(q, -7), ...tutti("w").map((w) => w.id), ...tutti("p").map((p) => lun(p.d))]);
  return `${testata("Diario")}${interruttore([["diario", "Pratiche"], ["settimane", "Settimane"]], "settimane")}
  <ul class="lista">${[...set].filter((w) => w <= q).sort().reverse().map((w) => { const s = settimana(w); return `<li><a class="v" href="#w-${w}"><span>${w === q ? "Questa settimana" : esc(nomeSett(w))}<small>${n1(s.ps.length, "pratica", "pratiche")} · ${scritta(w) ? "riflessione scritta" : "riflessione da scrivere"}</small></span></a></li>`; }).join("")}</ul></div>`;
}
function pSettimana(w) {
  if (!isData(w) || lun(w) !== w) return vuota("Questa settimana non esiste.", "settimane");
  const s = settimana(w), k = `w-${w}`, el = (a) => a.length ? `<ul class="p">${a.join("")}</ul>` : "";
  const fun = s.ps.filter((p) => pieno(p.fun) || pieno(p.div));
  const aiuti = {
    usati: s.uso.length ? el(s.uso.map((u) => `<li><a href="#m-${u.s}">${esc(tit(u.s))}</a>, ${n1(u.n, "volta", "volte")}</li>`)) : '<p class="sub">In questa settimana non ci sono pratiche con un modello.</p>',
    aiuto: el(s.uso.filter((u) => u.a > 0).sort((a, b) => b.a - a.a).slice(0, 3).map((u) => `<li>${esc(tit(u.s))}</li>`)),
    errori: el(fun.map((p) => `<li>${esc(taglia(p.fun || p.div, 160))} <a href="#p-${p.id}">Apri</a></li>`)),
    conn: el(s.con.map((c) => `<li>${esc(tit(c.a))} e ${esc(tit(c.b))}</li>`)),
    migl: el(tutti("g").map((g) => ({ g, j: giudizio(g, s.fine > oggi() ? oggi() : s.fine) })).filter((x) => x.j.n >= 3).map((x) => `<li>${esc(x.g.t)}: ${x.j.t.toLowerCase()}</li>`)),
  };
  return `${testata("Riflessione della settimana", esc(nomeSett(w)))}
  ${CAMPI_W.map(([c, t]) => `<div class="campo"><label for="${k}_${c}">${t}</label>${aiuti[c]}<textarea id="${k}_${c}" data-f="${k}:${c}" rows="2" maxlength="8000">${esc(val(k, c))}</textarea></div>`).join("")}
  <div class="row"><a class="btn pri" href="#settimane">Fatto</a><button class="txt" data-a="chiedi">Chiedi a Claude</button></div></div>`;
}

/* ---------- modelli ---------- */
function pModelli() {
  return `${testata("Modelli")}${interruttore([["modelli", "Elenco"], ["mappa", "Mappa"]], "modelli")}
  <input type="search" id="cercaM" data-cerca aria-label="Cerca un modello" placeholder="Nome o problema: «rimando sempre»" value="${esc(cerca)}">
  <div class="chips scorri" style="margin-top:12px">${[["", "Essenziali"], ["studio", "I miei"], ...Object.entries(AREE), ["tutti", "Tutti"]].map(([v, t]) => `<button data-a="filtro" data-v="${v}" aria-pressed="${filtro === v}">${t}</button>`).join("")}</div>
  <div id="esiti">${elencoModelli()}</div>
  <p style="margin-top:20px"><button data-a="nuovoM">Aggiungi un modello tuo</button></p></div>`;
}
function elencoModelli() {
  const tab = livelli();
  const xs = cerca.trim().length > 1 ? trovaModelli(cerca, 40) : filtro === "" ? ESS : filtro === "tutti" ? catalogo() : filtro === "studio" ? catalogo().filter((m) => doc(`m-${m.s}`) || tab[m.s]) : LIB.filter((m) => m.c === filtro);
  if (!xs.length) return `<p class="sub">${cerca ? "Nessun modello con queste parole. Prova con una parola più semplice." : "Qui trovi i modelli che hai studiato o usato. Per ora nessuno."}</p>`;
  return `<ul class="lista">${xs.slice(0, mostra).map((m) => voceModello(m, tab)).join("")}</ul>${xs.length > mostra ? '<p style="margin-top:14px"><button data-a="ancora">Mostra altri</button></p>' : ""}`;
}
const aperti = new Set();
function mia(k, c, et, ph = "") {
  return pieno(val(k, c)) || aperti.has(`${k}:${c}`)
    ? `<div class="mio"><label for="${k}_${c}">${et}</label><textarea id="${k}_${c}" data-f="${k}:${c}" rows="2" maxlength="8000" placeholder="${esc(ph)}">${esc(val(k, c))}</textarea></div>`
    : `<button class="txt" style="padding-left:0" data-a="apri" data-v="${k}:${c}">${et}</button>`;
}
function pModello(s) {
  const m = L[s], k = `m-${s}`, own = doc(k);
  if (!m && !own?.mio) return vuota("Questo modello non c'è.", "modelli");
  const lv = livello(s), ps = pratiche().filter((p) => p.m === s), cs = connDi(s), fc = tutti("c").filter((c) => c.m === s);
  const sez = (t, x) => `<section class="b"><h2>${t}</h2>${x}</section>`;
  const testa = `<div class="hero"><div class="wrap"><p class="sub">${esc(disciplina(s))}</p><h1>${esc(tit(s))}</h1>${m ? `<p class="mod">${esc(m.g)}</p>` : ""}
    <p class="row" style="gap:10px;margin-top:16px;flex-wrap:nowrap">${pallino(lv.n)}<span><b>${LIV[lv.n]}</b>${lv.manca ? `. Per salire: ${esc(lv.manca)}.` : "."}</span></p>
    <div class="row" style="margin-top:16px"><button class="pri" data-a="pratica" data-v="${s}">Usalo in una pratica</button><button data-a="chiedi">Chiedi a Claude</button></div></div></div><div class="wrap">`;
  const parole = sez("Con parole mie", area(k, "parole", "Come lo spiegheresti a qualcuno che non lo conosce?", "Se ti blocchi, hai trovato il punto da rileggere."));
  const corpo = m ? `${sez("Principio", `<p>${esc(m.sp)}</p>${mia(k, "princ", "Scrivi il principio a modo tuo")}`)}${parole}
    ${sez("Esempi", `<ul class="p">${m.es.map(([a, t]) => `<li><b>${esc(a)}.</b> ${esc(t)}</li>`).join("")}</ul>${mia(k, "esempi", "Aggiungi un esempio tuo")}`)}
    ${sez("Quando usarlo", `<ul class="p">${m.ri.map(([a, t]) => `<li><b>${esc(a)}.</b> ${esc(t)}</li>`).join("")}</ul>${mia(k, "quando", "Aggiungi quando lo useresti tu")}`)}
    ${sez("Limiti", `<p>${esc(m.lim)}</p><p><b>Errore comune.</b> ${esc(m.er)}</p>${mia(k, "limiti", "Aggiungi un limite che hai trovato")}`)}
    <section class="b"><details><summary>Una storia per ricordarlo</summary><div><p>${esc(m.st)}</p></div></details><details><summary>Approfondisci</summary><div>${m.ap.map((x) => `<p>${esc(x)}</p>`).join("")}</div></details>
    <details><summary>Idee per usarlo oggi</summary><div><ul class="p">${m.ex.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></details></section>`
    : `<section class="b">${riga(k, "t", "Nome del modello")}${riga(k, "disc", "Disciplina di origine", "Psicologia, fisica, economia…")}${area(k, "princ", "Principio fondamentale")}</section>${parole}
    <section class="b">${area(k, "esempi", "Esempi concreti")}${area(k, "quando", "Quando usarlo")}${area(k, "limiti", "Limiti e situazioni in cui non funziona")}</section>`;
  const legami = m ? Object.keys(REL).map((r) => { const xs = m.l.filter((x) => x[1] === r); return xs.length ? `<h3 style="margin:14px 0 4px">${REL[r]}</h3><ul class="lista">${xs.map(([o]) => `<li><a class="v" href="#m-${o}"><span>${esc(tit(o))}<small>${esc(idea(o))}</small></span></a></li>`).join("")}</ul>` : ""; }).join("") : "";
  return `${testa}${corpo}
  <section class="b"><h2>Connessioni</h2>
    ${cs.map((n) => `<div class="card"><h3><a href="#m-${n.o}">${esc(tit(n.o))}</a></h3>${pieno(n.come) ? `<p>${esc(n.come)}</p>` : ""}${pieno(n.quando) ? `<p><b>Insieme quando:</b> ${esc(n.quando)}</p>` : ""}<div class="row"><a class="btn" href="#n-${n.id}">Modifica</a></div></div>`).join("")}
    <div class="row"><button data-a="nuovaN" data-v="${s}">Collega un modello</button><a class="btn" href="#mappa-${s}">Vedi sulla mappa</a></div>${legami}</section>
  <section class="b"><h2>Le mie pratiche</h2>${ps.length ? `<ul class="lista">${ps.slice(0, 20).map(vocePratica).join("")}</ul>` : '<p class="sub">Non l\'hai ancora usato in una situazione vera.</p>'}</section>
  <section class="b"><h2>Le mie flashcard</h2>${fc.length ? `<ul class="lista">${fc.map((c) => `<li><a class="v" href="#c-${c.id}"><span>${esc(taglia(c.f, 100) || "Flashcard vuota")}</span></a></li>`).join("")}</ul>` : ""}<p style="margin-top:12px"><button data-a="nuovaC" data-v="${s}">Crea una flashcard</button></p></section>
  ${own ? `<p>${own.mio ? `<button data-a="elimina" data-k="${k}" data-v="modelli">Elimina questo modello</button>` : ""}</p>` : ""}</div>`;
}
function pConnessione(id) {
  const k = `n-${id}`, n = doc(k) || nuove[k];
  if (!n) return vuota("Questa connessione non c'è più.", "mappa");
  return `${testata("Connessione", "Due modelli insieme spiegano più di uno solo.")}${sceltaModello(k, "a", "Primo modello")}${sceltaModello(k, "b", "Secondo modello")}
  ${area(k, "come", "Come si completano?", "Cosa vede uno che l'altro non vede?")}${area(k, "quando", "In quali situazioni li uso insieme?")}
  <div class="row"><a class="btn pri" href="#${n.a ? `m-${n.a}` : "mappa"}">Fatto</a><button data-a="elimina" data-k="${k}" data-v="mappa">Elimina</button><button class="txt" data-a="chiedi">Chiedi a Claude</button></div></div>`;
}

/* ---------- ripasso ---------- */
let R = null;   /* sessione in corso: { fila, i, dom, scelta, girata, ok } */
const mescola = (a, seme) => { let x = seme >>> 0 || 1; const r = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function scenario(m, seme) {
  const nome = norm(m.t), ex = m.es.filter((e) => !norm(e[1]).includes(nome)); if (!ex.length) return null;
  const vicini = new Set([m.s, ...m.l.map((x) => x[0])]), conosco = new Set(studiati());
  const rosa = mescola(LIB.filter((x) => x.f && !vicini.has(x.s)), seme).sort((a, b) => conosco.has(b.s) - conosco.has(a.s));
  const op = mescola([m, ...rosa.slice(0, 3)], seme + 7), e = ex[seme % ex.length];
  return { tipo: "Quale modello spiega meglio questa situazione?", q: e[1], op: op.map((x) => x.t), si: op.indexOf(m), pe: `${m.t}: ${m.g}`, m: m.s };
}
function domanda(k, libera) {
  if (k[0] === "c") return { carta: doc(k) };
  const m = L[k.slice(2)], n = libera ? Math.floor(Math.random() * 1e6) : (doc(k)?.n || 0), seme = m.t.length * 7919 + n * 104729 + m.t.charCodeAt(0);
  const giro = n % 3; if (libera || giro === 1) { const s = scenario(m, seme); if (s) return s; }
  const z = m.qz[giro === 0 ? 0 : m.qz.length - 1], ord = mescola(z[1].map((_, i) => i), seme);
  return { tipo: `Domanda su «${m.t}»`, q: z[0], op: ord.map((i) => z[1][i]), si: ord.indexOf(z[2]), pe: z[3], m: m.s };
}
function pRipasso() {
  if (R) return pSessione();
  const due = daRipassare(), cs = tutti("c"), prossimi = [...cs.map((c) => c.due), ...studiati().map((s) => doc(`r-${s}`)?.due || "")].filter((d) => d > oggi()).sort();
  return `${testata("Ripasso")}<div class="card" style="background:var(--campo)"><h2>${due.length ? `${n1(due.length, "carta", "carte")} per oggi` : "Niente da ripassare oggi"}</h2>
    <p style="margin-top:6px">${due.length ? "Domande sui modelli che studi e le tue flashcard. Quelle che sai tornano sempre più tardi: dopo 3, 7, 14, 30 e 60 giorni." : prossimi.length ? `La prossima carta arriva ${esc(dBreve(prossimi[0]) === fmt(piu(oggi(), 1), { day: "numeric", month: "long" }) ? "domani" : `il ${dBreve(prossimi[0])}`)}.` : "Studia o usa un modello e le domande arrivano qui da sole."}</p>
    <div class="row">${due.length ? '<button class="pri" data-a="ripassa">Inizia</button>' : ""}<button data-a="allena">Allenati con 5 scenari</button></div></div>
  <section class="b" style="margin-top:32px"><div class="h2r"><h2>Le mie flashcard</h2><button data-a="nuovaC">Crea</button></div>
  ${cs.length ? `<ul class="lista">${cs.sort((a, b) => (b.u || 0) - (a.u || 0)).map((c) => `<li><a class="v" href="#c-${c.id}"><span>${esc(taglia(c.f, 100) || "Flashcard vuota")}<small>${c.m ? esc(tit(c.m)) + " · " : ""}${c.due <= oggi() ? "da ripassare oggi" : `torna il ${esc(fmt(c.due, { day: "numeric", month: "long" }))}`}</small></span></a></li>`).join("")}</ul>` : '<p class="sub">Scrivi tu la domanda e la risposta: funziona meglio di quelle già pronte.</p>'}</section></div>`;
}
function pSessione() {
  if (R.i >= R.fila.length) return `${testata("Fatto", `${R.libera ? "Risposte giuste" : "Le sapevi"}: ${R.ok} su ${R.fila.length}.${R.libera ? "" : " Quelle sbagliate tornano domani."}`)}<div class="row"><button class="pri" data-a="fineR">Chiudi</button></div></div>`;
  const d = R.dom ||= domanda(R.fila[R.i], R.libera);
  const capo = `<div class="wrap" style="padding-top:26px"><div class="row" style="margin-bottom:10px"><span class="sub" style="flex:1">${R.i + 1} di ${R.fila.length}</span><button class="txt" data-a="fineR">Esci</button></div><div class="prog"><i style="width:${100 * R.i / R.fila.length}%"></i></div>`;
  if ("carta" in d) { const c = d.carta;
    if (!c) return `${capo}<p>Questa carta non c'è più.</p><button class="pri" data-a="avanti">Avanti</button></div>`;
    return `${capo}<div class="card fc">${esc(c.f)}</div>${R.girata ? `<div class="card fc" style="background:var(--campo)">${esc(c.r)}</div><div class="risp" style="grid-template-columns:1fr 1fr"><button data-a="so" data-v="0">Non ancora</button><button data-a="so" data-v="1">La sapevo</button></div>` : '<button class="pri" data-a="gira">Mostra la risposta</button>'}</div>`; }
  const r = R.scelta;
  return `${capo}<p class="sub">${esc(d.tipo)}</p><p class="mod">${esc(d.q)}</p><div class="opz">${d.op.map((o, i) => `<button data-a="rispondi" data-v="${i}" ${r === undefined ? "" : "disabled"} class="${r === undefined ? "" : i === d.si ? "si" : i === r ? "no" : ""}">${esc(o)}</button>`).join("")}</div>
  ${r === undefined ? "" : `<div class="card" style="margin-top:16px" role="status"><p><b>${r === d.si ? "Giusto." : "Non è questa."}</b> ${esc(d.pe)}</p>${R.torna ? `<p class="sub">Torna ${R.torna === 1 ? "domani" : `fra ${R.torna} giorni`}.</p>` : ""}<div class="row"><button class="pri" data-a="avanti">Avanti</button><a class="btn" href="#m-${d.m}">Apri il modello</a></div></div>`}</div>`;
}
function pCarta(id) {
  const k = `c-${id}`, c = doc(k) || nuove[k]; if (!c) return vuota("Questa flashcard non c'è più.", "ripasso");
  return `${testata("Flashcard", "Una domanda sola, con una risposta breve.")}${area(k, "f", "Domanda")}${area(k, "r", "Risposta")}${sceltaModello(k, "m", "Modello collegato (se vuoi)")}
  <div class="row"><a class="btn pri" href="#ripasso">Fatto</a><button data-a="elimina" data-k="${k}" data-v="ripasso">Elimina</button></div></div>`;
}

/* ---------- progressi ---------- */
let mese = "";
function pProgressi() {
  const tab = livelli(), vals = Object.entries(tab), ps = tutti("p").filter((p) => pieno(p.ott) && p.m), stu = tutti("m").filter((m) => pieno(m.parole) || m.letto).length;
  const conta = [0, 1, 2, 3].map((n) => vals.filter(([, x]) => x.n === n).length); const tot = catalogo().length; conta[0] = tot - conta[1] - conta[2] - conta[3];
  const uso = Object.create(null); for (const p of ps) uso[p.m] = (uso[p.m] || 0) + 1;
  const top = Object.entries(uso).sort((a, b) => b[1] - a[1]).slice(0, 8), max = top[0]?.[1] || 1, mx = Math.max(1, conta[1], conta[2], conta[3]);
  const cammino = vals.filter(([s, x]) => x.n > 0 && x.n < 3 && esiste(s)).sort((a, b) => b[1].n - a[1].n || b[1].usi - a[1].usi).slice(0, 6);
  mese ||= oggi().slice(0, 7);
  return `${testata("Progressi")}<div class="due"><div><b>${stu}</b>${stu === 1 ? "modello studiato" : "modelli studiati"}</div><div><b>${top.length ? Object.keys(uso).length : 0}</b>${Object.keys(uso).length === 1 ? "modello applicato" : "modelli applicati"}</div><div><b>${tutti("n").length}</b>${tutti("n").length === 1 ? "connessione mia" : "connessioni mie"}</div></div>
  <section class="b" style="margin-top:32px"><h2>Livelli di padronanza</h2><div class="scala">${[3, 2, 1].map((n) => `<div><span>${LIV[n]}<small class="sub pic" style="display:block">${["", "l'hai spiegato con parole tue", "l'hai usato e hai scritto il risultato", "5 pratiche in 3 settimane diverse e ripasso solido"][n]}</small></span><span class="num">${conta[n]}</span><i>${conta[n] ? `<b style="width:${100 * conta[n] / mx}%;background:var(--l${n})"></b>` : ""}</i></div>`).join("")}</div>
  <p class="sub" style="margin-top:12px">Ancora da scoprire: ${conta[0]}. Non serve impararli tutti: contano quelli che usi.</p></section>
  ${cammino.length ? `<section class="b"><h2>Il prossimo passo</h2><ul class="lista">${cammino.map(([s, x]) => `<li><a class="v" href="#m-${s}"><span>${esc(tit(s))}<small>${esc(x.manca.replace(/^./, (c) => c.toUpperCase()))}</small></span>${pallino(x.n)}</a></li>`).join("")}</ul></section>` : ""}
  <section class="b"><h2>I modelli che uso di più</h2>${top.length ? `<div class="scala">${top.map(([s, n]) => `<div><a href="#m-${s}">${esc(tit(s))}</a><span class="num">${n1(n, "volta", "volte")}</span><i><b style="width:${100 * n / max}%;background:var(--l2)"></b></i></div>`).join("")}</div>` : '<p class="sub">Compaiono qui quando scrivi il risultato di una pratica.</p>'}</section>
  <section class="b"><h2>Calendario delle riflessioni</h2>${calendario()}</section></div>`;
}
function calendario() {
  const [a, m] = mese.split("-").map(Number), primo = iso(new Date(a, m - 1, 1, 12)), ult = iso(new Date(a, m, 0, 12)); let h = "";
  const per = Object.create(null); for (const p of tutti("p")) per[p.d] = (per[p.d] || 0) + 1; for (const d of tutti("d")) if (Object.keys(d.r).length) per[d.id] = (per[d.id] || 0) + 1;
  for (let w = lun(primo); w <= ult; w = piu(w, 7)) {
    for (let i = 0; i < 7; i++) { const d = piu(w, i), n = per[d] || 0; h += d.slice(0, 7) === mese ? `<span class="${n > 1 ? "g2" : n ? "g1" : "g"} ${d === oggi() ? "ogg" : ""}" title="${esc(dLunga(d))}: ${n ? "hai scritto" : "niente"}">${+d.slice(8)}</span>` : "<span></span>"; }
    h += w <= oggi() ? `<a href="#w-${w}" class="${scritta(w) ? "ok" : ""}" aria-label="Riflessione della settimana ${esc(nomeSett(w))}: ${scritta(w) ? "scritta" : "da scrivere"}">${scritta(w) ? "✓" : "+"}</a>` : "<span></span>";
  }
  return `<div class="h2r"><button data-a="mese" data-v="-1" aria-label="Mese precedente">‹</button><b>${esc(fmt(primo, { month: "long", year: "numeric" }))}</b><button data-a="mese" data-v="1" aria-label="Mese successivo" ${mese >= oggi().slice(0, 7) ? "disabled" : ""}>›</button></div>
  <div class="cal">${["lun", "mar", "mer", "gio", "ven", "sab", "dom", "sett."].map((x) => `<span class="h">${x}</span>`).join("")}${h}</div><p class="sub pic" style="margin-top:10px">I giorni colorati sono quelli in cui hai scritto qualcosa. L'ultima colonna apre la riflessione della settimana.</p>`;
}

/* ---------- cerca ---------- */
function pCerca() { return `${testata("Cerca")}<input type="search" id="cercaT" data-cerca aria-label="Cerca in tutto il diario" placeholder="Una parola da cercare nei tuoi appunti e nei modelli" value="${esc(cerca)}"><div id="esiti" style="margin-top:18px">${esitiCerca()}</div></div>`; }
function trovaAppunti(q) {
  const out = [], vai = (h, t, xs) => { const x = xs.find((y) => norm(y).includes(q)); if (x !== undefined || norm(t).includes(q)) { const i = Math.max(0, norm(x || "").indexOf(q) - 40); out.push([h, t, x ? (i ? "…" : "") + taglia(String(x).slice(i), 130) : ""]); } };
  const s = (o, ...c) => c.map((y) => o[y]).filter(pieno);
  for (const p of pratiche()) vai(`p-${p.id}`, `Pratica: ${p.m ? tit(p.m) : dBreve(p.d)}`, s(p, "sit", "come", "dec", "att", "ott", "fun", "imp", "div"));
  for (const m of tutti("m")) if (esiste(m.id)) vai(`m-${m.id}`, `Studio: ${tit(m.id)}`, s(m, "parole", "princ", "esempi", "quando", "limiti", "disc"));
  for (const n of tutti("n")) vai(`n-${n.id}`, `Connessione: ${tit(n.a)} e ${tit(n.b)}`, s(n, "come", "quando"));
  for (const w of tutti("w")) vai(`w-${w.id}`, `Settimana ${nomeSett(w.id)}`, CAMPI_W.map(([c]) => w[c]).filter(pieno));
  for (const c of tutti("c")) vai(`c-${c.id}`, "Flashcard", [c.f, c.r]);
  for (const g of tutti("g")) vai(g.chiuso ? "oggi" : `g-${g.id}`, `Obiettivo: ${g.t}`, [...s(g, "per"), ...tutti("d").map((d) => d.r[g.id]?.n).filter(pieno)]);
  return out;
}
function esitiCerca() {
  const q = norm(cerca).trim(); if (q.length < 2) return '<p class="sub">Cerca fra pratiche, studio, connessioni, riflessioni, flashcard e obiettivi.</p>';
  const a = trovaAppunti(q), m = trovaModelli(cerca, 12), tab = livelli();
  return `<h2>I miei appunti</h2>${a.length ? `<ul class="lista" style="margin:10px 0 28px">${a.slice(0, 60).map(([h, t, x]) => `<li><a class="v" href="#${h}"><span>${esc(t)}<small>${esc(x)}</small></span></a></li>`).join("")}</ul>` : '<p class="sub" style="margin:8px 0 28px">Nessun appunto con queste parole.</p>'}
  ${m.length ? `<h2>Modelli</h2><ul class="lista" style="margin-top:10px">${m.map((x) => voceModello(x, tab)).join("")}</ul>` : ""}`;
}

/* ---------- opzioni ---------- */
const tema = () => { try { return localStorage.getItem("diario-mm-tema") || ""; } catch { return ""; } };
function pOpzioni() {
  return `${testata("Opzioni")}<section class="b"><h2>Aspetto</h2><div class="chips">${[["", "Automatico"], ["chiaro", "Chiaro"], ["scuro", "Scuro"]].map(([v, t]) => `<button data-a="tema" data-v="${v}" aria-pressed="${tema() === v}">${t}</button>`).join("")}</div></section>
  <section class="b"><h2>Dove sono i miei dati</h2><p id="stato">${esc(statoTesto())}</p></section>
  <section class="b"><h2>Esporta tutto</h2><p class="sub">Il testo si legge ovunque. La copia di sicurezza serve per ricaricare il diario qui.</p><div class="row"><button class="pri" data-a="esporta" data-v="md">Scarica il testo</button><button data-a="esporta" data-v="json">Scarica la copia</button><button data-a="copiaMd">Copia il testo</button></div></section>
  <section class="b"><h2>Porta qui i dati</h2><p class="sub">Vale per una copia di questo diario o per i dati di ZO (in ZO: Opzioni, poi «Copia i dati»). Quello che hai già scritto qui resta.</p>
    <div class="campo"><label for="impF">Scegli il file</label><input type="file" id="impF" accept=".json,.txt,application/json,text/plain"></div>
    <div class="campo"><label for="imp">Oppure incolla il testo</label><textarea id="imp" rows="3"></textarea></div><button data-a="importa">Porta qui</button><p id="impE" role="status" style="margin-top:12px"></p></section>
  <section class="b"><h2>Come funziona</h2><ul class="p"><li><b>Capisci:</b> scegli un modello e spiegalo con parole tue.</li><li><b>Applica:</b> usalo in una situazione vera e scrivi cosa ti aspetti.</li><li><b>Confronta:</b> torna a scrivere com'è andata.</li><li><b>Rifletti:</b> una volta a settimana, cinque domande.</li></ul></section></div>`;
}
function testoMd() {
  const o = [`# Diario dei Modelli Mentali`, `Esportato: ${fmt(oggi(), { day: "numeric", month: "long", year: "numeric" })}`], v = (t, x) => pieno(x) && o.push(`**${t}** ${x.trim()}`);
  const ms = tutti("m").filter((m) => esiste(m.id)); if (ms.length) o.push("## Studio dei modelli");
  for (const m of ms) { const l = L[m.id]; o.push(`### ${tit(m.id)}`); v("Disciplina:", disciplina(m.id)); v("Principio:", m.princ || l?.g); v("Con parole mie:", m.parole); v("Esempi:", m.esempi); v("Quando usarlo:", m.quando); v("Limiti:", m.limiti); }
  const ns = tutti("n"); if (ns.length) o.push("## Connessioni"); for (const n of ns) { o.push(`### ${tit(n.a)} + ${tit(n.b)}`); v("Come si completano:", n.come); v("Insieme quando:", n.quando); }
  const ps = pratiche(); if (ps.length) o.push("## Diario della pratica");
  for (const p of ps) { o.push(`### ${fmt(p.d, { day: "numeric", month: "long", year: "numeric" })}: ${p.m ? tit(p.m) : "senza modello"}`); v("Situazione:", p.sit); v("Come ho applicato il modello:", p.come); v("Decisione:", p.dec); v("Risultato atteso:", p.att); v("Risultato ottenuto:", p.ott); if (typeof p.serv === "number") v("Mi ha aiutato:", AIUTO3.find((x) => x[0] === p.serv)?.[1]); v("Cosa ha funzionato e cosa no:", p.fun); v("Cosa ho imparato:", p.imp); v("Cosa farei diversamente:", p.div); }
  const ws = tutti("w").sort((a, b) => b.id.localeCompare(a.id)); if (ws.length) o.push("## Riflessioni settimanali"); for (const w of ws) { o.push(`### ${nomeSett(w.id)}`); for (const [c, t] of CAMPI_W) v(t, w[c]); }
  const gs = tutti("g"); if (gs.length) o.push("## Obiettivi del giorno");
  for (const g of gs) { o.push(`### ${g.t}${g.chiuso ? " (chiuso)" : ""}`); v("Risultato voluto:", g.per); const r = tutti("d").filter((d) => d.r[g.id]).sort((a, b) => b.id.localeCompare(a.id)).map((d) => `- ${fmt(d.id, { day: "numeric", month: "long", year: "numeric" })}: ${RISP[d.r[g.id].v][1]}${d.r[g.id].n ? `. ${d.r[g.id].n}` : ""}`); if (r.length) o.push(r.join("\n")); }
  const cs = tutti("c"); if (cs.length) o.push("## Flashcard"); for (const c of cs) o.push(`- **${c.f}** ${c.r}`);
  return o.join("\n\n") + "\n";
}
async function salvaFile(filename, data) {
  let d = null; try { d = window.claude?.use ? await claude.use("downloads") : null; } catch {}
  if (d) { try { await d.save({ filename, data }); toast("File salvato"); } catch (e) { toast(e?.code === "declined" ? "Non salvato" : "Qui non riesco a scaricare il file: usa «Copia il testo»"); } return; }
  if (window.claude?.use) return toast("Qui non riesco a scaricare il file: usa «Copia il testo»");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast("File scaricato");
}
/* Aggiunge senza cancellare: vince sempre quello che c'è già qui, salvo una copia più recente dello stesso appunto */
function importa(testo) {
  let x; try { x = JSON.parse(testo); } catch { return "Non riconosco questo testo. Copialo di nuovo per intero."; }
  let n = 0; const met = (k, v) => { const mio = A.docs[k]; if (!docOk(k, v) || (mio && (mio.u || 0) >= (v.u || 0))) return; A.docs[k] = v; A.coda[k] = 1; n++; };
  if (x?.docs && typeof x.docs === "object") for (const [k, v] of Object.entries(x.docs)) met(k, v);
  else if (x && typeof x === "object" && x.done && typeof x.done === "object") {
    const D = (d) => isData(d) ? d : oggi(), T = (s) => typeof s === "string" ? s.slice(0, 8000) : "";
    const st = Object.create(null); const di = (s) => st[s] ||= {};
    for (const [s, d] of Object.entries(x.done)) if (L[s]) di(s).letto = D(d);
    for (const [s, f] of Object.entries(x.fey || {})) if (L[s] && pieno(f?.txt)) di(s).parole = T(f.txt);
    for (const [s, r] of Object.entries(x.rules || {})) if (L[s] && pieno(r?.when)) di(s).quando = T(`Quando ${r.when.trim().replace(/^quando\s+/i, "")}${pieno(r.ask) ? `: ${r.ask.trim()}` : ""}`);
    for (const [s, v] of Object.entries(st)) if (!doc(`m-${s}`)) met(`m-${s}`, { ...v, u: 1 });
    for (const [s, r] of Object.entries(x.rev || {})) if (L[s] && isData(r?.due) && !doc(`r-${s}`)) met(`r-${s}`, { box: Math.max(0, Math.min(5, r.box | 0)), due: r.due, n: r.n | 0, u: 1 });
    for (const [i, e] of (Array.isArray(x.journal) ? x.journal : []).entries()) if (pieno(e?.testo)) met(`p-zo${String(e.id || i).replace(/[^A-Za-z0-9]/g, "").slice(0, 40)}`, { d: D(e.data), ...(L[e.slug] ? { m: e.slug } : {}), sit: T(e.testo), ...(Array.isArray(e.risposte) && e.risposte.length ? { come: T(e.risposte.map((r) => [].concat(r).join(" ")).join("\n")) } : {}), ...(pieno(e.azione) ? { dec: T(e.azione) } : {}), nota: 1, u: 1 });
    const posti = 3 - obiettivi().length; let o = 0;
    for (const g of (Array.isArray(x.sys?.list) ? x.sys.list : [])) if (g?.on && pieno(g.cosa) && o < posti) { const k = `g-zo${String(g.id || o).replace(/[^A-Za-z0-9]/g, "").slice(0, 40)}`; if (!doc(k)) { met(k, { t: g.cosa.slice(0, 120), per: T(g.obiettivo).slice(0, 160), da: oggi(), ord: Date.now() + o, u: 1 }); o++; } }
  } else return "Non riconosco questo testo. Copialo di nuovo per intero.";
  if (n) { scriviLocale(); spingi(); }
  return n ? `Ho portato qui ${n1(n, "elemento", "elementi")}.` : "Era già tutto qui: non ho cambiato nulla.";
}
