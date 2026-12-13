/* Simulatori dell'Atlante, parte 1: aiuti per i grafici e i primi nove simulatori.
   Ogni simulatore ha: i comandi (ctl), un testo (intro) e una funzione run(valori, stato) che restituisce HTML.
   Se rand è vero, il simulatore ha il pulsante «Nuova simulazione» e usa il seme in stato.seed. */
const SIMS = [];
const fmtN = (x, d = 0) => Number(x).toLocaleString("it-IT", { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtP = (x, d = 0) => fmtN(100 * x, d) + "%";
const fmtE = (x, d = 0) => fmtN(x, d) + " €";
const gauss = (R) => Math.sqrt(-2 * Math.log(R() || 1e-9)) * Math.cos(2 * Math.PI * R());
const simStats = (items) => `<div class="sim-stats">${items.map(([k, v]) => `<div><span class="small muted">${esc(k)}</span><strong>${esc(v)}</strong></div>`).join("")}</div>`;
const simBars = (items) => `<div class="bars">${items.map(([l, v, t, c]) => `<div class="bar"><span>${esc(l)}</span><div class="track"><i class="${c || ""}" style="width:${Math.max(0, Math.min(100, 100 * v)).toFixed(1)}%"></i></div><b>${esc(t)}</b></div>`).join("")}</div>`;

/* Grafico a linee: series = [{pts: [[x, y], ...], c: "c1" | "c2" | "c3"}], o = limiti e etichette */
function simChart(series, o) {
  const X0 = 44, X1 = 352, Y0 = 14, Y1 = 146, dx = (o.x1 - o.x0) || 1, dy = (o.y1 - o.y0) || 1;
  const sx = (x) => X0 + (x - o.x0) / dx * (X1 - X0), sy = (y) => Y1 - (y - o.y0) / dy * (Y1 - Y0);
  let s = `<line class="fine" x1="${X0}" y1="${Y1}" x2="${X1}" y2="${Y1}"/><line class="fine" x1="${X0}" y1="${Y0}" x2="${X0}" y2="${Y1}"/>`;
  if (o.hline != null) s += `<line class="fine dash" x1="${X0}" y1="${sy(o.hline).toFixed(1)}" x2="${X1}" y2="${sy(o.hline).toFixed(1)}"/>`;
  series.forEach((se) => { s += `<polyline class="${se.c}" points="${se.pts.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(" ")}"/>`; });
  s += `<text class="sm" text-anchor="end" x="${X0 - 6}" y="${Y0 + 4}">${esc(fmtN(o.y1, o.dec || 0))}</text>`
    + `<text class="sm" text-anchor="end" x="${X0 - 6}" y="${Y1}">${esc(fmtN(o.y0, o.dec || 0))}</text>`
    + `<text class="sm" text-anchor="start" x="${X0}" y="170">${esc(o.xl || "")}</text>`
    + `<text class="sm" text-anchor="end" x="${X1}" y="170">${esc(o.xr || "")}</text>`;
  return `<svg class="dg sc" viewBox="0 0 360 180" role="img" aria-label="${esc(o.alt || "Grafico")}">${s}</svg>`;
}

SIMS.push({
  id: "compound", m: "Crescita composta", t: "Interesse semplice o composto",
  intro: "Partono entrambi da 1.000 €. Con l'interesse semplice ogni anno guadagni sempre la stessa cifra; con quello composto guadagni anche sui guadagni precedenti.",
  ctl: [{ k: "r", l: "Tasso annuo", min: 1, max: 15, step: 1, v: 7, fmt: (v) => v + "%" }, { k: "n", l: "Anni", min: 1, max: 40, step: 1, v: 20, fmt: (v) => v + " anni" }],
  run: ({ r, n }) => {
    const i = r / 100, P = 1000, simple = [], comp = [];
    for (let t = 0; t <= n; t++) { simple.push([t, P * (1 + i * t)]); comp.push([t, P * (1 + i) ** t]); }
    const a = P * (1 + i * n), b = P * (1 + i) ** n;
    return simChart([{ pts: simple, c: "c3" }, { pts: comp, c: "c1" }], { x0: 0, x1: n, y0: P, y1: Math.ceil(b / 500) * 500, xl: "anno 0", xr: "anno " + n, alt: "Crescita semplice e composta" })
      + simStats([["Interesse semplice", fmtE(a)], ["Interesse composto", fmtE(b)], ["Differenza", fmtE(b - a)]]);
  }
});

SIMS.push({
  id: "regression", m: "Regressione verso la media", t: "Il peso della fortuna", rand: true,
  intro: "Ogni persona ha una capacità costante più una parte di fortuna che cambia a ogni prova. Chi vince il primo turno, in gran parte, ha avuto fortuna: al secondo la fortuna torna normale.",
  ctl: [{ k: "w", l: "Peso della fortuna", min: 0, max: 100, step: 5, v: 50, fmt: (v) => v + "%" }],
  run: ({ w }, st) => {
    const R = seeded(st.seed * 7919 + 13), N = 2000, sd = w / 50, people = [];
    for (let i = 0; i < N; i++) { const skill = gauss(R); people.push([skill + sd * gauss(R), skill + sd * gauss(R)]); }
    const top = [...people].sort((a, b) => b[0] - a[0]).slice(0, N / 10);
    const m1 = top.reduce((s, p) => s + p[0], 0) / top.length, m2 = top.reduce((s, p) => s + p[1], 0) / top.length;
    return simBars([["Primo turno", 1, fmtN(m1, 2), ""], ["Secondo turno", Math.max(0, m2) / m1, fmtN(m2, 2), "o"]])
      + `<p class="small">I migliori 10% al primo turno valgono in media ${fmtN(m1, 2)} punti; al secondo scendono a ${fmtN(m2, 2)}, cioè il ${fmtP(Math.max(0, m2) / m1)} del primo, verso la media (0).</p>`;
  }
});

SIMS.push({
  id: "pareto", m: "Principio di Pareto", t: "Quanto pesa il 20% più forte",
  intro: "In una distribuzione di Pareto il risultato si concentra su pochi casi. Più α è vicino a 1, più il risultato è concentrato: con α ≈ 1,16 il 20% produce circa l'80%.",
  ctl: [{ k: "a", l: "Concentrazione (α)", min: 1.1, max: 3, step: 0.02, v: 1.16, fmt: (v) => fmtN(v, 2) }],
  run: ({ a }) => {
    const e = (a - 1) / a, t20 = 0.2 ** e, t1 = 0.01 ** e;
    return simBars([["Il 20% più forte ha", t20, fmtP(t20), ""], ["L'1% più forte ha", t1, fmtP(t1), "o"]])
      + simStats([["Il restante 80% ha", fmtP(1 - t20)], ["Formula", "quota = p^((α−1)/α)"]]);
  }
});

SIMS.push({
  id: "bayes", m: "Il pensiero probabilistico", t: "Un test positivo vuol dire malattia?",
  intro: "Un test riconosce il 90% dei malati e lascia liberi il 90% dei sani. Ti sembra affidabile? Dipende da quanto è diffusa la malattia: cambia il valore e vedi cosa succede.",
  ctl: [
    { k: "p", l: "Quanto è diffusa (su 100 persone)", min: 0.1, max: 20, step: 0.1, v: 1, fmt: (v) => fmtN(v, 1) + "%" },
    { k: "s", l: "Il test trova i malati", min: 50, max: 100, step: 1, v: 90, fmt: (v) => v + "%" },
    { k: "c", l: "Il test lascia liberi i sani", min: 50, max: 100, step: 1, v: 90, fmt: (v) => v + "%" }],
  run: ({ p, s, c }) => {
    const sick = 1000 * p / 100, tp = sick * s / 100, fp = (1000 - sick) * (1 - c / 100), pos = tp + fp, post = pos ? tp / pos : 0;
    return simBars([["Malati tra i positivi", tp / pos, fmtN(tp), ""], ["Sani tra i positivi (falsi allarmi)", fp / pos, fmtN(fp), "o"]])
      + simStats([["Su 1.000 persone, positivi", fmtN(pos)], ["Un positivo è davvero malato nel", fmtP(post)]]);
  }
});

const PAY = { CC: [3, 3], CD: [0, 5], DC: [5, 0], DD: [1, 1] };
const STRAT = ["Collabori sempre", "Tradisci sempre", "Occhio per occhio"];
SIMS.push({
  id: "prisoner", m: "Il dilemma del prigioniero", t: "Giocare più turni",
  intro: "Ogni strategia decide la mossa a ogni turno: collaborare sempre, tradire sempre, oppure «occhio per occhio» (collabora al primo turno, poi ripete la mossa precedente dell'altro). Tradire rende di più nel singolo turno, ma se collaborate entrambi ottenete di più. Con più turni conta la reputazione.",
  ctl: [
    { k: "n", l: "Turni", min: 1, max: 50, step: 1, v: 10, fmt: (v) => v + "" },
    { k: "s", l: "Tu", min: 0, max: 2, step: 1, v: 2, fmt: (v) => STRAT[v] },
    { k: "o", l: "L'altro", min: 0, max: 2, step: 1, v: 1, fmt: (v) => STRAT[v] }],
  run: ({ n, s, o }) => {
    const move = (strat, theirs) => strat === 0 ? "C" : strat === 1 ? "D" : (theirs.length ? theirs[theirs.length - 1] : "C");
    const mine = [], his = []; let A = 0, B = 0;
    for (let t = 0; t < n; t++) {
      const a = move(s, his), b = move(o, mine);
      A += PAY[a + b][0]; B += PAY[a + b][1];
      mine.push(a); his.push(b);
    }
    return simBars([["Tu", A / (5 * n), fmtN(A), ""], ["L'altro", B / (5 * n), fmtN(B), "o"]])
      + simStats([["Se collaborate sempre, ciascuno", fmtN(3 * n)], ["Il massimo possibile per te", fmtN(5 * n)]]);
  }
});

SIMS.push({
  id: "sampling", m: "Campionamento", t: "Quante persone servono per stimare", rand: true,
  intro: "Nella realtà il 30% delle persone è d'accordo. Ne intervistiamo un campione: quanto è affidabile la stima? Premi «Nuova simulazione» per un altro campione.",
  ctl: [{ k: "n", l: "Persone intervistate", min: 10, max: 2000, step: 10, v: 100, fmt: (v) => fmtN(v) }],
  run: ({ n }, st) => {
    const R = seeded(st.seed * 104729 + 3); let k = 0;
    for (let i = 0; i < n; i++) if (R() < 0.3) k++;
    const est = k / n, m = 1.96 * Math.sqrt(est * (1 - est) / n), lo = Math.max(0, est - m), hi = Math.min(1, est + m);
    const at = (x) => (x / 0.6 * 100).toFixed(1) + "%";
    return `<div class="rng" role="img" aria-label="Intervallo di stima da 0 a 60 per cento"><i style="left:${at(lo)};width:${((hi - lo) / 0.6 * 100).toFixed(1)}%"></i><em style="left:${at(0.3)}"></em><b style="left:${at(est)}"></b></div>`
      + `<p class="small muted">Scala da 0% a 60%. Il segno arancio è la stima; la linea scura è il 30% reale.</p>`
      + simStats([["Stima", fmtP(est, 1)], ["Margine di errore", "±" + fmtN(100 * m, 1) + " punti"], ["Con 2.000 persone", "±" + fmtN(100 * 1.96 * Math.sqrt(0.21 / 2000), 1) + " punti"]]);
  }
});

const ARMS = [0.3, 0.5, 0.7];
SIMS.push({
  id: "bandit", m: "Esplorare o sfruttare", t: "Tre macchinette", rand: true,
  intro: "Tre macchinette pagano con probabilità diverse, che all'inizio non conosci. Ogni giro scegli: provare una macchina poco usata (esplorare) o giocare quella che sembra migliore (sfruttare).",
  ctl: [
    { k: "e", l: "Quanto esplori", min: 0, max: 100, step: 5, v: 10, fmt: (v) => v + "%" },
    { k: "t", l: "Giri", min: 50, max: 1000, step: 50, v: 300, fmt: (v) => fmtN(v) }],
  run: ({ e, t }, st) => {
    const R = seeded(st.seed * 31337 + 5), cnt = [0, 0, 0], sum = [0, 0, 0], pts = [[0, 0]]; let tot = 0, best = 0;
    for (let i = 0; i < t; i++) {
      let arm;
      if (i < 3) arm = i;
      else if (R() < e / 100) arm = Math.floor(R() * 3);
      else arm = sum.map((x, j) => x / cnt[j]).reduce((b, v, j, a) => v > a[b] ? j : b, 0);
      const win = R() < ARMS[arm] ? 1 : 0;
      cnt[arm]++; sum[arm] += win; tot += win; best += arm === 2 ? 1 : 0;
      pts.push([i + 1, tot]);
    }
    const optimal = 0.7 * t;
    return simChart([{ pts, c: "c1" }, { pts: [[0, 0], [t, optimal]], c: "c3" }], { x0: 0, x1: t, y0: 0, y1: Math.ceil(optimal / 10) * 10, xl: "giro 0", xr: "giro " + fmtN(t), alt: "Vincite cumulate nel tempo" })
      + simStats([["Vincite totali", fmtN(tot)], ["Con la macchina migliore sempre", fmtN(optimal)], ["Giri sulla macchina migliore", fmtP(best / t)]])
      + `<p class="small muted">Le tre macchine pagavano il 30%, il 50% e il 70% dei giri.</p>`;
  }
});

SIMS.push({
  id: "diversify", m: "Diversificazione", t: "Quanti titoli nel paniere",
  intro: "Ogni titolo oscilla del 20% all'anno. Mescolarne di più riduce l'oscillazione del paniere, ma meno se i titoli si muovono insieme (correlazione alta).",
  ctl: [
    { k: "n", l: "Numero di titoli", min: 1, max: 30, step: 1, v: 1, fmt: (v) => v + "" },
    { k: "c", l: "Correlazione tra i titoli (0 = indipendenti, 1 = insieme)", min: 0, max: 100, step: 5, v: 20, fmt: (v) => fmtN(v / 100, 2) }],
  run: ({ n, c }) => {
    const sig = (N) => 20 * Math.sqrt((1 + (N - 1) * c / 100) / N), pts = [];
    for (let N = 1; N <= 30; N++) pts.push([N, sig(N)]);
    const cur = sig(n);
    return simChart([{ pts, c: "c1" }], { x0: 1, x1: 30, y0: 0, y1: 20, hline: 20, xl: "1 titolo", xr: "30 titoli", alt: "Oscillazione del paniere in base al numero di titoli" })
      + simStats([["Oscillazione del paniere", fmtN(cur, 1) + "%"], ["Un solo titolo", "20%"], ["Riduzione", fmtP(1 - cur / 20)]]);
  }
});

SIMS.push({
  id: "critical", m: "Massa critica", t: "Il passaparola", rand: true,
  intro: "Ogni adottante contatta alcune persone e ogni contatto può convincerle. Se in media ne convince più di una, il fenomeno cresce da solo; altrimenti cresce poco e si ferma.",
  ctl: [
    { k: "k", l: "Contatti per persona a ogni passo", min: 1, max: 10, step: 1, v: 3, fmt: (v) => v + "" },
    { k: "p", l: "Probabilità di convincere un contatto", min: 0, max: 100, step: 5, v: 15, fmt: (v) => v + "%" }],
  run: ({ k, p }, st) => {
    const R = seeded(st.seed * 65537 + 9), N = 500, steps = 20, pts = [];
    let on = new Set([0, 1, 2, 3, 4]);
    pts.push([0, on.size / N * 100]);
    for (let t = 1; t <= steps; t++) {
      const next = new Set(on);
      on.forEach(() => { for (let j = 0; j < k; j++) { const q = Math.floor(R() * N); if (!next.has(q) && R() < p / 100) next.add(q); } });
      on = next; pts.push([t, on.size / N * 100]);
    }
    return simChart([{ pts, c: "c1" }], { x0: 0, x1: steps, y0: 0, y1: 100, xl: "passo 0", xr: "passo " + steps, alt: "Quota di adottanti nel tempo" })
      + simStats([["Adottanti dopo " + steps + " passi", fmtN(on.size / N * 100) + "%"], ["Nuovi convinti per adottante a ogni passo", fmtN(k * p / 100, 2)]]);
  }
});
