/* Simulatori dell'Atlante, parte 5: sistemi, dinamiche ed ecosistemi. Stessi aiuti di sim-1.js. */

SIMS.push({
  id: "swiss", m: "Il modello del formaggio svizzero", t: "Quante barriere servono?", rand: true,
  intro: "Ogni barriera di sicurezza ha dei buchi, come una fetta di formaggio. Un errore attraversa tutto solo quando i buchi di tutte le barriere sono allineati. Con più barriere l'allineamento diventa molto più raro, anche se ogni barriera è piena di buchi.",
  ctl: [
    { k: "l", l: "Barriere sovrapposte", min: 1, max: 10, step: 1, v: 4, fmt: (v) => v + "" },
    { k: "p", l: "Buchi in ogni barriera", min: 5, max: 50, step: 5, v: 20, fmt: (v) => v + "%" }],
  run: ({ l, p }, st) => {
    const f = p / 100, R = seeded(st.seed * 7919 + 3), trials = 4000;
    let hits = 0;
    for (let t = 0; t < trials; t++) {
      let all = true;
      for (let j = 0; j < l; j++) {
        if (R() >= f) { all = false; break; }
      }
      if (all) hits++;
    }
    const pts = [];
    for (let j = 1; j <= 10; j++) pts.push([j, 100 * Math.pow(f, j)]);
    return simChart([{ pts, c: "c1" }], { x0: 1, x1: 10, y0: 0, y1: Math.max(5, Math.ceil(100 * f)), xl: "1 barriera", xr: "10 barriere", alt: "Probabilità che un errore attraversi tutte le barriere" })
      + simStats([["Probabilità con " + (l === 1 ? "una barriera" : l + " barriere") + " (calcolo)", fmtP(Math.pow(f, l), 3)], ["Quota che passa in " + fmtN(trials) + " prove simulate", fmtP(hits / trials, 3)], ["Ogni barriera in più divide il rischio per", "×" + fmtN(1 / f, 1)]]);
  }
});

SIMS.push({
  id: "domino", m: "Reazione a catena ed effetto domino", t: "Quante tessere cadono?", rand: true,
  intro: "Spingi la prima tessera di una fila. Ognuna fa cadere la successiva solo con una certa probabilità: se la catena si spezza, le tessere dopo restano in piedi. Più la fila è lunga, più è improbabile che cada tutta.",
  ctl: [
    { k: "n", l: "Tessere in fila", min: 5, max: 60, step: 1, v: 20, fmt: (v) => v + "" },
    { k: "p", l: "Probabilità che una tessera faccia cadere la successiva", min: 50, max: 100, step: 1, v: 90, fmt: (v) => v + "%" }],
  run: ({ n, p }, st) => {
    const q = p / 100, R = seeded(st.seed * 104729 + 11), trials = 2000;
    let sum = 0;
    for (let t = 0; t < trials; t++) {
      let k = 1;
      while (k < n && R() < q) k++;
      sum += k;
    }
    const pts = [];
    for (let j = 1; j <= n; j++) pts.push([j, 100 * Math.pow(q, j - 1)]);
    const ev = q === 1 ? n : (1 - Math.pow(q, n)) / (1 - q);
    return simChart([{ pts, c: "c1" }], { x0: 1, x1: n, y0: 0, y1: 100, xl: "1 tessera", xr: n + " tessere", alt: "Probabilità che la caduta raggiunga almeno ogni tessera" })
      + simStats([["Tessere cadute in media (calcolo)", fmtN(ev, 1)], ["Tessere cadute in media (" + fmtN(trials) + " prove)", fmtN(sum / trials, 1)], ["Probabilità che cada tutta la fila", fmtP(Math.pow(q, n - 1), 2)]]);
  }
});

SIMS.push({
  id: "moore", m: "La legge di Moore", t: "Quanto cresce un raddoppio regolare?",
  intro: "Quando una quantità raddoppia a intervalli regolari, per molto tempo la crescita sembra lenta, poi diventa enorme. Il grafico mostra come la stessa regola produca risultati molto diversi a seconda di quanto tempo passa.",
  ctl: [
    { k: "t", l: "Anni", min: 2, max: 30, step: 1, v: 20, fmt: (v) => v + " anni" },
    { k: "d", l: "Anni per raddoppiare", min: 1, max: 4, step: 0.5, v: 2, fmt: (v) => fmtN(v, 1) + " anni" }],
  run: ({ t, d }) => {
    const top = Math.pow(2, t / d), pts = [];
    for (let j = 0; j <= 60; j++) {
      const x = t * j / 60;
      pts.push([x, Math.pow(2, x / d)]);
    }
    return simChart([{ pts, c: "c1" }], { x0: 0, x1: t, y0: 0, y1: top, xl: "oggi", xr: "tra " + t + " anni", alt: "Crescita a raddoppi regolari nel tempo" })
      + simStats([["Raddoppi nel periodo", fmtN(t / d, 1)], ["Crescita totale", "×" + fmtN(top, 0)], ["Crescita fino a metà periodo", "×" + fmtN(Math.pow(2, t / (2 * d)), 0)]]);
  }
});

SIMS.push({
  id: "goodhart", m: "La legge di Goodhart", t: "Il numero sale, il valore scende?",
  intro: "Quando una misura diventa un obiettivo, chi lavora trova il modo di farla salire anche senza migliorare ciò che la misura doveva indicare. Il grafico mostra la misura, che sale sempre, e il valore reale, che cresce solo finché la misura è un buon riflesso di ciò che conta.",
  ctl: [
    { k: "x", l: "Impegno sulla misura", min: 0, max: 100, step: 5, v: 60, fmt: (v) => v + "%" },
    { k: "g", l: "Quanto il gioco danneggia il valore reale", min: 0, max: 2, step: 0.1, v: 1, fmt: (v) => fmtN(v, 1) }],
  run: ({ x, g }) => {
    const V = (u) => u - g * u * u / 100;
    const best = g > 0 ? Math.min(100, 50 / g) : 100;
    const meas = [], real = [];
    for (let u = 0; u <= 100; u += 2) {
      meas.push([u, u]);
      real.push([u, V(u)]);
    }
    const lo = Math.min(0, V(100));
    return simChart([{ pts: meas, c: "c3" }, { pts: real, c: "c1" }], { x0: 0, x1: 100, y0: Math.floor(lo / 10) * 10, y1: 100, hline: 0, xl: "0%", xr: "100%", alt: "Misura e valore reale al crescere dell'impegno" })
      + simStats([["Misura raggiunta", fmtN(x, 0) + " su 100"], ["Valore reale", fmtN(V(x), 1)], ["Impegno che dà il valore reale più alto", fmtN(best, 0) + "%"], ["Valore reale più alto", fmtN(V(best), 1)]])
      + `<p class="small muted">Tratteggiata: la misura. Teal: il valore reale.</p>`;
  }
});

SIMS.push({
  id: "equilibrium", m: "Equilibrio", t: "Torna al centro o se ne va?",
  intro: "Un sistema in equilibrio stabile, se lo spostiamo, cerca di tornare al suo punto di riposo. Se invece la forza spinge via dal centro, lo spostamento cresce. Regola la forza e l'attrito e guarda cosa succede dopo lo spostamento iniziale.",
  ctl: [
    { k: "x", l: "Spostamento iniziale", min: 0.2, max: 3, step: 0.1, v: 1, fmt: (v) => fmtN(v, 1) },
    { k: "s", l: "Forza che riporta al centro (negativa = spinge via)", min: -1, max: 1, step: 0.1, v: 0.5, fmt: (v) => fmtN(v, 1) },
    { k: "g", l: "Attrito", min: 0, max: 1, step: 0.05, v: 0.2, fmt: (v) => fmtN(v, 2) }],
  run: ({ x, s, g }) => {
    const dt = 0.02, steps = 1500, pts = [];
    let p = x, v = 0;
    for (let i = 0; i <= steps; i++) {
      if (i % 10 === 0) pts.push([i * dt, Math.max(-3, Math.min(3, p))]);
      if (Math.abs(p) > 1e3) break;
      const acc = -s * p - g * v;
      v += acc * dt;
      p += v * dt;
    }
    let esito;
    if (Math.abs(p) > 3) esito = "si allontana dal centro";
    else if (Math.abs(p) < 0.05 && Math.abs(v) < 0.05) esito = "tornato al centro";
    else if (Math.abs(v) < 0.05) esito = "fermo lontano dal centro";
    else esito = "ancora in movimento";
    return simChart([{ pts, c: "c1" }], { x0: 0, x1: 30, y0: -3, y1: 3, hline: 0, xl: "0 s", xr: "30 s", alt: "Posizione nel tempo dopo uno spostamento" })
      + simStats([["Posizione dopo 30 secondi", Math.abs(p) > 1e3 ? "più di 1.000" : fmtN(p, 2)], ["Esito", esito]]);
  }
});

SIMS.push({
  id: "bottleneck", m: "Colli di bottiglia", t: "Dove si ferma la catena?",
  intro: "In un processo a più fasi, la velocità è decisa dalla fase più lenta. Potenziare le altre non serve a nulla: il collo di bottiglia si sposta solo quando lo allarghi, e allora compare quello successivo.",
  ctl: [
    { k: "a", l: "Taglio: pezzi all'ora", min: 10, max: 100, step: 5, v: 70, fmt: (v) => v + "" },
    { k: "b", l: "Cucitura: pezzi all'ora", min: 10, max: 100, step: 5, v: 45, fmt: (v) => v + "" },
    { k: "c", l: "Controllo: pezzi all'ora", min: 10, max: 100, step: 5, v: 60, fmt: (v) => v + "" },
    { k: "x", l: "Potenziamento del collo di bottiglia", min: 0, max: 100, step: 5, v: 30, fmt: (v) => "+" + v + "%" }],
  run: ({ a, b, c, x }) => {
    const names = ["Taglio", "Cucitura", "Controllo"], caps = [a, b, c];
    const idx = caps.indexOf(Math.min(...caps));
    const after = caps.slice();
    after[idx] = caps[idx] * (1 + x / 100);
    const newMin = Math.min(...after), newIdx = after.indexOf(newMin);
    const next = newIdx === idx ? "ancora " + names[idx] : names[newIdx];
    return simBars(caps.map((v, i) => [names[i], v / 100, fmtN(v) + " pezzi/ora", i === idx ? "o" : ""]))
      + simStats([["Ritmo del processo", fmtN(caps[idx]) + " pezzi/ora"], ["Collo di bottiglia", names[idx]], ["Ritmo dopo il potenziamento", fmtN(newMin, 0) + " pezzi/ora"], ["Nuovo collo di bottiglia", next]]);
  }
});

SIMS.push({
  id: "scale", m: "Scala", t: "Più persone, più produzione?",
  intro: "Quando un gruppo cresce, aumentano anche i collegamenti da tenere in ordine: riunioni, passaggi di consegne, richieste. Il tempo speso a coordinarsi cresce più in fretta delle persone, così la produzione totale arriva a un massimo e poi cala.",
  ctl: [
    { k: "n", l: "Persone nel gruppo", min: 1, max: 200, step: 1, v: 20, fmt: (v) => v + "" },
    { k: "m", l: "Minuti di coordinamento per ogni collegamento a settimana", min: 1, max: 60, step: 1, v: 10, fmt: (v) => v + " min" }],
  run: ({ n, m }) => {
    const WEEK = 2400, share = (k) => Math.max(0, 1 - m * (k - 1) / WEEK);
    const total = (k) => k * share(k);
    const pts = [];
    let best = 1;
    for (let k = 1; k <= 200; k++) {
      pts.push([k, total(k)]);
      if (total(k) > total(best)) best = k;
    }
    const top = Math.max(...pts.map((p) => p[1]), 1);
    return simChart([{ pts, c: "c1" }], { x0: 1, x1: 200, y0: 0, y1: Math.ceil(top / 10) * 10, xl: "1 persona", xr: "200 persone", alt: "Produzione totale del gruppo al crescere delle persone" })
      + simStats([["Produzione di ogni persona", fmtP(share(n), 0)], ["Produzione totale (in persone-equivalenti)", fmtN(total(n), 1)], ["Gruppo che produce di più", fmtN(best) + " persone"]]);
  }
});

SIMS.push({
  id: "ecosystem", m: "Ecosistema", t: "Prede e predatori si inseguono?",
  intro: "In un ecosistema semplice, le prede crescono e i predatori aumentano quando le prede sono abbondanti. Più predatori mangiano più prede, che diminuiscono, e a quel punto anche i predatori calano: il sistema oscilla. Il modello di Lotka e Volterra mostra questo ciclo.",
  ctl: [
    { k: "a", l: "Crescita delle prede", min: 0.1, max: 1, step: 0.05, v: 0.5, fmt: (v) => fmtN(v, 2) },
    { k: "b", l: "Incontri prede-predatori", min: 0.005, max: 0.05, step: 0.001, v: 0.02, fmt: (v) => fmtN(v, 3) },
    { k: "d", l: "Mortalità dei predatori", min: 0.1, max: 1, step: 0.05, v: 0.4, fmt: (v) => fmtN(v, 2) },
    { k: "x0", l: "Prede all'inizio", min: 5, max: 200, step: 5, v: 50, fmt: (v) => v + "" },
    { k: "y0", l: "Predatori all'inizio", min: 1, max: 60, step: 1, v: 10, fmt: (v) => v + "" }],
  run: ({ a, b, d, x0, y0 }) => {
    const f = (x, y) => [a * x - b * x * y, b * x * y - d * y];
    const dt = 0.05, steps = 4000, px = [], py = [];
    let x = x0, y = y0, mx = x0, my = y0, mnx = x0, mny = y0;
    for (let i = 0; i <= steps; i++) {
      if (i % 20 === 0) {
        px.push([i * dt, x]);
        py.push([i * dt, y]);
      }
      const k1 = f(x, y);
      const k2 = f(x + dt / 2 * k1[0], y + dt / 2 * k1[1]);
      const k3 = f(x + dt / 2 * k2[0], y + dt / 2 * k2[1]);
      const k4 = f(x + dt * k3[0], y + dt * k3[1]);
      x = Math.max(0, x + dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]));
      y = Math.max(0, y + dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]));
      mx = Math.max(mx, x);
      my = Math.max(my, y);
      mnx = Math.min(mnx, x);
      mny = Math.min(mny, y);
    }
    const top = Math.max(mx, my, 10);
    const esito = Math.min(mnx, mny) < 1 ? "una specie scende quasi a zero" : "le due specie oscillano";
    return simChart([{ pts: px, c: "c1" }, { pts: py, c: "c2" }], { x0: 0, x1: steps * dt, y0: 0, y1: Math.ceil(top / 10) * 10, xl: "0", xr: fmtN(steps * dt, 0), alt: "Prede e predatori nel tempo" })
      + simStats([["Equilibrio delle prede", fmtN(d / b, 0)], ["Equilibrio dei predatori", fmtN(a / b, 0)], ["Massimo delle prede", fmtN(mx, 0)], ["Massimo dei predatori", fmtN(my, 0)], ["Esito alla fine", esito]])
      + `<p class="small muted">Teal: prede. Arancio: predatori. Il tempo è in unità arbitrarie.</p>`;
  }
});

SIMS.push({
  id: "competition", m: "Competizione", t: "Chi resta in campo?",
  intro: "Due specie che usano le stesse risorse si fanno concorrenza. Ogni individuo pesa sull'altra specie più o meno che sulla propria. Se ognuna pesa meno su se stessa, possono convivere; altrimenti una delle due prevale.",
  ctl: [
    { k: "a", l: "Peso della specie 2 sulla specie 1", min: 0, max: 2, step: 0.05, v: 0.6, fmt: (v) => fmtN(v, 2) },
    { k: "b", l: "Peso della specie 1 sulla specie 2", min: 0, max: 2, step: 0.05, v: 0.7, fmt: (v) => fmtN(v, 2) }],
  run: ({ a, b }) => {
    const K = 100, r1 = 0.5, r2 = 0.4, dt = 0.1, steps = 1000, p1 = [], p2 = [];
    const f = (x, y) => [r1 * x * (1 - (x + a * y) / K), r2 * y * (1 - (y + b * x) / K)];
    let n1 = 10, n2 = 10, top = K;
    for (let i = 0; i <= steps; i++) {
      if (i % 10 === 0) {
        p1.push([i * dt, n1]);
        p2.push([i * dt, n2]);
      }
      const k1 = f(n1, n2);
      const k2 = f(n1 + dt / 2 * k1[0], n2 + dt / 2 * k1[1]);
      const k3 = f(n1 + dt / 2 * k2[0], n2 + dt / 2 * k2[1]);
      const k4 = f(n1 + dt * k3[0], n2 + dt * k3[1]);
      n1 = Math.max(0, n1 + dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]));
      n2 = Math.max(0, n2 + dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]));
      top = Math.max(top, n1, n2);
    }
    let esito;
    if (a < 1 && b < 1) esito = "convivono";
    else if (a < 1) esito = "vince la specie 1";
    else if (b < 1) esito = "vince la specie 2";
    else esito = "dipende dalle condizioni di partenza";
    const coex = a < 1 && b < 1 ? "1: " + fmtN(K * (1 - a) / (1 - a * b), 0) + ", 2: " + fmtN(K * (1 - b) / (1 - a * b), 0) : "non c'è convivenza stabile";
    return simChart([{ pts: p1, c: "c1" }, { pts: p2, c: "c2" }], { x0: 0, x1: steps * dt, y0: 0, y1: Math.ceil(top / 10) * 10, xl: "0", xr: fmtN(steps * dt, 0), alt: "Due specie che competono nel tempo" })
      + simBars([["Specie 1 alla fine", n1 / K, fmtN(n1, 0), ""], ["Specie 2 alla fine", n2 / K, fmtN(n2, 0), "o"]])
      + simStats([["Esito", esito], ["Convivenza prevista dalla teoria", coex]]);
  }
});

SIMS.push({
  id: "friction", m: "Attrito e viscosità", t: "Quante ore ti rubano i piccoli attriti?",
  intro: "Un grande ostacolo si nota e si affronta. I piccoli attriti, invece, sembrano innocui: una notifica, un passaggio in più, un modulo da ricompilare. Ripetuti ogni giorno si sommano, e a fine anno possono pesare più di un grande ostacolo.",
  ctl: [
    { k: "n", l: "Piccoli attriti al giorno", min: 1, max: 50, step: 1, v: 10, fmt: (v) => v + "" },
    { k: "s", l: "Minuti persi per ognuno", min: 1, max: 15, step: 1, v: 2, fmt: (v) => v + " min" },
    { k: "b", l: "Grande ostacolo (ore, una volta sola)", min: 1, max: 40, step: 1, v: 8, fmt: (v) => v + " h" }],
  run: ({ n, s, b }) => {
    const yearH = n * s * 365 / 60, top = Math.max(yearH, b);
    return simBars([["Piccoli attriti in un anno", yearH / top, fmtN(yearH, 0) + " ore", ""], ["Grande ostacolo", b / top, fmtN(b, 0) + " ore", "o"]])
      + simStats([["Ore perse in un anno con i piccoli attriti", fmtN(yearH, 0)], ["Grandi ostacoli equivalenti", fmtN(yearH / b, 1)]])
      + `<p class="small muted">Ipotesi: gli attriti si ripetono ogni giorno dell'anno.</p>`;
  }
});
