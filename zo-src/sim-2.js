/* Simulatori dell'Atlante, parte 2: gli ultimi nove. Stessi aiuti di sim-1.js. */

SIMS.push({
  id: "thermostat", m: "Circuiti di retroazione", t: "Il termostato",
  intro: "Un termostato misura la temperatura, la confronta con l'obiettivo e accende o spegne il riscaldamento. Se reagisce troppo forte o con ritardo, la temperatura oscilla invece di fermarsi, e può sfuggire di mano.",
  ctl: [
    { k: "g", l: "Forza della correzione", min: 5, max: 100, step: 5, v: 20, fmt: (v) => fmtN(v / 100, 2) },
    { k: "d", l: "Ritardo della misura (passi)", min: 0, max: 10, step: 1, v: 0, fmt: (v) => v + "" }],
  run: ({ g, d }) => {
    const goal = 20, steps = 60, k = g / 100, T = [15];
    let out = 0;
    for (let t = 0; t < steps; t++) {
      const next = T[t] + k * (goal - T[Math.max(0, t - d)]);
      if (next < 0 || next > 40) { out = t + 1; break; }
      T.push(next);
    }
    const tail = T.slice(-20), amp = Math.max(...tail) - Math.min(...tail);
    const stats = out
      ? [["Obiettivo", "20 °C"], ["Stato", "fuori controllo dal passo " + out], ["Limiti della stanza", "0–40 °C"]]
      : [["Obiettivo", "20 °C"], ["Temperatura più alta", fmtN(Math.max(...T), 1) + " °C"], ["Oscillazione negli ultimi passi", fmtN(amp, 1) + " °C"]];
    return simChart([{ pts: T.map((y, t) => [t, y]), c: "c1" }], { x0: 0, x1: steps, y0: 0, y1: 40, hline: goal, xl: "passo 0", xr: "passo " + steps, alt: "Temperatura nel tempo" })
      + simStats(stats)
      + (out ? `<p class="note">La correzione arriva quando non serve più e la temperatura esce dai limiti: nella realtà il riscaldamento si spegnerebbe o il sistema si guasterebbe.</p>` : "");
  }
});

SIMS.push({
  id: "forgetting", m: "Recupero distribuito nel tempo", t: "Studiare una volta o ripassare",
  intro: "Dimenticare è normale: la memoria perde terreno in fretta. Ogni ripasso fatto quando stai per dimenticare rende il ricordo più durevole. Il modello è semplificato e non riproduce con precisione i dati di Ebbinghaus, ma mostra lo stesso effetto.",
  ctl: [{ k: "n", l: "Giorni da guardare", min: 7, max: 60, step: 1, v: 30, fmt: (v) => v + " giorni" }],
  run: ({ n }) => {
    const reviews = [1, 3, 7, 14, 30].filter((d) => d <= n);
    const curve = (times) => {
      const pts = [];
      for (let t = 0; t <= n; t += 0.5) {
        let last = 0, S = 1;
        times.forEach((rt, j) => { if (rt <= t) { last = rt; S = 2.5 ** (j + 1); } });
        pts.push([t, 100 * Math.exp(-(t - last) / S)]);
      }
      return pts;
    };
    const once = curve([]), spaced = curve(reviews), avgOf = (pts) => pts.reduce((s, p) => s + p[1], 0) / pts.length;
    return simChart([{ pts: once, c: "c3" }, { pts: spaced, c: "c1" }], { x0: 0, x1: n, y0: 0, y1: 100, xl: "giorno 0", xr: "giorno " + n, alt: "Ricordo nel tempo, con o senza ripassi" })
      + simStats([["Un solo studio: ricordo medio", fmtP(avgOf(once) / 100, 0)], ["Con i ripassi: ricordo medio", fmtP(avgOf(spaced) / 100, 0)], ["Giorni dei ripassi", reviews.join(", ")]]);
  }
});

SIMS.push({
  id: "arrhenius", m: "Energia di attivazione", t: "Quanto accelera il calore",
  intro: "Molte reazioni hanno bisogno di una spinta iniziale: più è alta la barriera, più la temperatura fa la differenza. Con barriere di 50–80 kJ/mol, comuni in molte reazioni, salire di 10 °C raddoppia o triplica la velocità.",
  ctl: [
    { k: "e", l: "Altezza della barriera", min: 20, max: 120, step: 5, v: 50, fmt: (v) => v + " kJ/mol" },
    { k: "t", l: "Temperatura", min: 0, max: 60, step: 1, v: 20, fmt: (v) => v + " °C" }],
  run: ({ e, t }) => {
    const A = e * 1000 / 8.314, rel = (T) => Math.exp(A * (1 / 273.15 - 1 / (273.15 + T)));
    const f10 = Math.exp(A * (1 / (273.15 + t) - 1 / (283.15 + t)));
    const pts = []; for (let T = 0; T <= 80; T += 2) pts.push([T, rel(T)]);
    return simChart([{ pts, c: "c1" }], { x0: 0, x1: 80, y0: 1, y1: Math.ceil(rel(80) / 10) * 10, xl: "0 °C", xr: "80 °C", alt: "Velocità della reazione in funzione della temperatura" })
      + simStats([["Se sali di 10 °C, la velocità cresce di", "×" + fmtN(f10, 1)], ["Riferimento", "velocità a 0 °C = 1"]]);
  }
});

SIMS.push({
  id: "lever", m: "Leva", t: "Quanto solleva una leva",
  intro: "In una leva ideale, senza attriti, uno sforzo piccolo solleva un peso grande, se il braccio dello sforzo è più lungo di quello del carico. Il vantaggio è il rapporto tra i due bracci.",
  ctl: [
    { k: "f", l: "Sforzo", min: 10, max: 500, step: 10, v: 100, fmt: (v) => v + " N" },
    { k: "a", l: "Braccio dello sforzo", min: 20, max: 300, step: 10, v: 150, fmt: (v) => v + " cm" },
    { k: "b", l: "Braccio del carico", min: 10, max: 100, step: 5, v: 30, fmt: (v) => v + " cm" }],
  run: ({ f, a, b }) => {
    const load = f * a / b, fx = 20 + 360 * (b / (a + b));
    const svg = `<svg class="dg" viewBox="0 0 400 110" role="img" aria-label="Leva con sforzo e carico">`
      + `<line class="lev-bar" x1="20" y1="58" x2="380" y2="58"/>`
      + `<polygon class="tri" points="${fx.toFixed(1)},58 ${(fx - 16).toFixed(1)},96 ${(fx + 16).toFixed(1)},96"/>`
      + `<rect class="t-or" x="6" y="18" width="52" height="34" rx="6"/><text class="sm" text-anchor="middle" x="32" y="39">carico</text>`
      + `<line class="ln" x1="360" y1="20" x2="360" y2="50"/><text class="sm" text-anchor="middle" x="360" y="14">sforzo</text></svg>`;
    return svg + simStats([["Carico che puoi sollevare", fmtN(load) + " N"], ["Vantaggio della leva", "×" + fmtN(a / b, 1)]]);
  }
});

SIMS.push({
  id: "logistic", m: "Dinamiche caotiche", t: "Piccole differenze, grandi effetti",
  intro: "A ogni passo la crescita dipende da quanto è già grande, e un limite la frena. Con alcuni valori l'andamento è stabile; con altri, due punti di partenza quasi identici si allontanano senza più ritrovarsi.",
  ctl: [
    { k: "r", l: "Velocità di crescita (r)", min: 2.5, max: 4, step: 0.01, v: 3.7, fmt: (v) => fmtN(v, 2) },
    { k: "d", l: "Differenza di partenza", min: 0, max: 100, step: 1, v: 1, fmt: (v) => fmtN(v / 10000, 4) }],
  run: ({ r, d }) => {
    const steps = 60, A = [0.2], B = [0.2 + d / 10000];
    for (let t = 1; t <= steps; t++) { A.push(r * A[t - 1] * (1 - A[t - 1])); B.push(r * B[t - 1] * (1 - B[t - 1])); }
    return simChart([{ pts: A.map((y, t) => [t, y]), c: "c1" }, { pts: B.map((y, t) => [t, y]), c: "c2" }], { x0: 0, x1: steps, y0: 0, y1: 1, dec: 1, xl: "passo 0", xr: "passo " + steps, alt: "Due traiettorie che partono quasi uguali" })
      + simStats([["Distanza finale tra le due", fmtN(Math.abs(A[steps] - B[steps]), 3)], ["Valore finale della prima", fmtN(A[steps], 3)]]);
  }
});

SIMS.push({
  id: "supply", m: "Domanda e offerta", t: "Dove si incontrano",
  intro: "Il prezzo si ferma dove la quantità che i compratori vogliono è uguale a quella che i venditori offrono. Sposta una delle due curve e vedrai il prezzo cambiare.",
  ctl: [
    { k: "a", l: "Domanda: prezzo massimo che accettano", min: 50, max: 150, step: 5, v: 100, fmt: (v) => v + " €" },
    { k: "b", l: "Domanda: quanto scende il prezzo", min: 0.5, max: 3, step: 0.1, v: 1, fmt: (v) => fmtN(v, 1) },
    { k: "c", l: "Offerta: prezzo minimo per vendere", min: 0, max: 100, step: 5, v: 20, fmt: (v) => v + " €" },
    { k: "d", l: "Offerta: quanto sale il prezzo", min: 0.5, max: 3, step: 0.1, v: 1, fmt: (v) => fmtN(v, 1) }],
  run: ({ a, b, c, d }) => {
    const Q = (a - c) / (b + d), P = a - b * Q, qmax = a / b, top = Math.max(a, c + d * qmax);
    if (Q <= 0) return `<p class="note">Qui il prezzo minimo per vendere è più alto di quello che i compratori accettano: non c'è scambio.</p>`;
    return simChart([{ pts: [[0, a], [qmax, 0]], c: "c1" }, { pts: [[0, c], [qmax, c + d * qmax]], c: "c2" }], { x0: 0, x1: qmax, y0: 0, y1: Math.ceil(top / 10) * 10, xl: "0 unità", xr: fmtN(qmax, 0) + " unità", alt: "Curve di domanda e offerta" })
      + simStats([["Prezzo di equilibrio", fmtN(P) + " €"], ["Quantità scambiata", fmtN(Q, 1) + " unità"]])
      + `<p class="small muted">Teal: domanda. Arancio: offerta.</p>`;
  }
});

SIMS.push({
  id: "loan", m: "Debito", t: "Quanto ti costa davvero",
  intro: "Il debito ti dà subito quello che vuoi e ti chiede di restituire di più. Scegli quanto prendi, a che tasso e quanto paghi ogni mese: vedrai per quanto tempo pagherai e quanto ti costa.",
  ctl: [
    { k: "p", l: "Quanto prendi in prestito", min: 1000, max: 50000, step: 500, v: 10000, fmt: (v) => fmtE(v) },
    { k: "r", l: "Tasso annuo", min: 0, max: 20, step: 0.5, v: 8, fmt: (v) => fmtN(v, 1) + "%" },
    { k: "q", l: "Rata mensile", min: 50, max: 1000, step: 10, v: 300, fmt: (v) => fmtE(v) }],
  run: ({ p, r, q }) => {
    const i = r / 100 / 12;
    if (q <= p * i) return `<p class="note">Con questa rata non ripaghi mai il debito: ogni mese gli interessi superano quanto versi.</p>`;
    const n = i ? -Math.log(1 - p * i / q) / Math.log(1 + i) : p / q;
    const bal = (t) => i ? p * (1 + i) ** t - q * ((1 + i) ** t - 1) / i : p - q * t;
    const full = Math.floor(n + 1e-9), rest = Math.max(0, bal(full)) * (1 + i), months = rest > 0.005 ? full + 1 : full, total = q * full + rest;
    const pts = []; for (let t = 0; t <= months; t++) pts.push([t, Math.max(0, bal(t))]);
    return simChart([{ pts, c: "c1" }], { x0: 0, x1: months, y0: 0, y1: p, xl: "mese 0", xr: "mese " + months, alt: "Debito residuo nel tempo" })
      + simStats([["Mesi per restituire", fmtN(months)], ["Interessi pagati", fmtE(total - p)], ["Totale restituito", fmtE(total)]]);
  }
});

SIMS.push({
  id: "breakeven", m: "Costi fissi e variabili", t: "Il punto di pareggio",
  intro: "I costi fissi ci sono comunque, quelli variabili crescono con ogni pezzo venduto. Il punto di pareggio è quanti pezzi devi vendere perché ricavi e costi si equivalgano.",
  ctl: [
    { k: "f", l: "Costi fissi al mese", min: 0, max: 10000, step: 100, v: 2000, fmt: (v) => fmtE(v) },
    { k: "v", l: "Costo variabile per pezzo", min: 0, max: 50, step: 1, v: 10, fmt: (v) => fmtE(v) },
    { k: "p", l: "Prezzo di vendita", min: 1, max: 100, step: 1, v: 25, fmt: (v) => fmtE(v) }],
  run: ({ f, v, p }) => {
    if (p <= v) return `<p class="note">Ogni pezzo costa più di quanto rende: non c'è pareggio. Alza il prezzo o abbassa il costo variabile.</p>`;
    const Q = f / (p - v), xmax = Math.max(10, Math.ceil(2 * Q));
    return simChart([{ pts: [[0, 0], [xmax, p * xmax]], c: "c1" }, { pts: [[0, f], [xmax, f + v * xmax]], c: "c2" }], { x0: 0, x1: xmax, y0: 0, y1: Math.ceil(p * xmax / 100) * 100, xl: "0 pezzi", xr: fmtN(xmax) + " pezzi", alt: "Ricavi e costi al variare dei pezzi venduti" })
      + simStats([["Pareggio a", fmtN(Math.ceil(Q)) + " pezzi"], ["Ricavo di pareggio", fmtE(Q * p)], ["Guadagno per pezzo", fmtE(p - v)]])
      + `<p class="small muted">Teal: ricavi. Arancio: costi totali.</p>`;
  }
});

/* Funzione degli errori e distribuzione normale, per il margine di sicurezza */
const erf = (x) => {
  const sgn = x < 0 ? -1 : 1, t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return sgn * y;
};
const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));

SIMS.push({
  id: "safety", m: "Margine di sicurezza", t: "Quando il carico supera la capacità",
  intro: "Carico e capacità reali oscillano attorno alla media. Il cedimento avviene quando il carico supera la capacità. Più margine c'è tra le medie, e meno variano, più raramente succede.",
  ctl: [
    { k: "L", l: "Carico medio", min: 50, max: 150, step: 5, v: 100, fmt: (v) => v + "" },
    { k: "C", l: "Capacità media", min: 100, max: 200, step: 5, v: 150, fmt: (v) => v + "" },
    { k: "sL", l: "Variabilità del carico", min: 0, max: 50, step: 1, v: 15, fmt: (v) => v + "" },
    { k: "sC", l: "Variabilità della capacità", min: 0, max: 50, step: 1, v: 15, fmt: (v) => v + "" }],
  run: ({ L, C, sL, sC }) => {
    const sd = Math.sqrt(sL * sL + sC * sC), z = sd ? (C - L) / sd : (C >= L ? Infinity : -Infinity), pf = 1 - Phi(z);
    const spread = Math.max(10, 4 * Math.max(sL, sC)), lo = Math.min(L, C) - spread, hi = Math.max(L, C) + spread;
    const curve = (mu, s0) => {
      const s = Math.max(s0, 1), pts = [];
      for (let i = 0; i <= 80; i++) { const x = lo + (hi - lo) * i / 80; pts.push([x, 100 * Math.exp(-((x - mu) ** 2) / (2 * s * s))]); }
      return pts;
    };
    return simChart([{ pts: curve(C, sC), c: "c1" }, { pts: curve(L, sL), c: "c2" }], { x0: lo, x1: hi, y0: 0, y1: 100, xl: fmtN(lo), xr: fmtN(hi), alt: "Distribuzioni di carico e capacità" })
      + simStats([["Probabilità di cedimento", fmtP(pf, 2)], ["Margine tra le medie", fmtN(C - L)], ["Variabilità combinata", fmtN(sd, 1)]])
      + `<p class="small muted">Teal: capacità. Arancio: carico.</p>`;
  }
});
