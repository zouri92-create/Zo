/* Simulatori dell'Atlante, parte 6: fisica, decisioni, apprendimento e abitudini. Stessi aiuti di sim-1.js. */

SIMS.push({
  id: "inertia", m: "Inerzia", t: "Quanto spazio serve per fermarsi?",
  intro: "Un corpo in movimento tende a continuare a muoversi. Se nessuno lo spinge, a fermarlo sono solo gli attriti: più il corpo è pesante, più a lungo continua. Regola la massa e l'attrito e guarda quanta strada fa prima di fermarsi.",
  ctl: [
    { k: "m", l: "Massa", min: 100, max: 3000, step: 100, v: 1500, fmt: (v) => fmtN(v) + " kg" },
    { k: "v", l: "Velocità iniziale", min: 5, max: 40, step: 1, v: 25, fmt: (v) => v + " m/s" },
    { k: "k", l: "Attrito", min: 20, max: 400, step: 10, v: 150, fmt: (v) => v + " kg/s" }],
  run: ({ m, v, k }) => {
    const tau = m / k, dist = m * v / k, pts = [];
    for (let j = 0; j <= 60; j++) {
      const t = 5 * tau * j / 60;
      pts.push([t, v * Math.exp(-t / tau)]);
    }
    return simChart([{ pts, c: "c1" }], { x0: 0, x1: 5 * tau, y0: 0, y1: v, xl: "0 s", xr: fmtN(5 * tau, 0) + " s", alt: "Velocità che cala nel tempo senza spinta" })
      + simStats([["Strada percorsa fino a fermarsi", fmtN(dist, 0) + " m"], ["Tempo per perdere quasi tutta la velocità", fmtN(3 * tau, 0) + " s"]]);
  }
});

SIMS.push({
  id: "catalysis", m: "Catalizzatori", t: "Quanto accelera il catalizzatore?",
  intro: "Un catalizzatore apre una strada alternativa con una barriera più bassa: la reazione avviene molto più spesso, e il catalizzatore alla fine resta com'era. La velocità dipende in modo esponenziale dalla barriera, quindi anche un piccolo abbassamento produce un effetto enorme.",
  ctl: [
    { k: "e", l: "Barriera senza catalizzatore (kJ/mol)", min: 40, max: 120, step: 5, v: 80, fmt: (v) => v + "" },
    { k: "r", l: "Riduzione della barriera con il catalizzatore", min: 0, max: 90, step: 5, v: 50, fmt: (v) => v + "%" },
    { k: "t", l: "Temperatura", min: 0, max: 100, step: 5, v: 25, fmt: (v) => v + " °C" }],
  run: ({ e, r, t }) => {
    const R = 8.314, ratio = (tc) => Math.exp(e * (r / 100) * 1000 / (R * (273.15 + tc)));
    const pts = [];
    for (let tc = 0; tc <= 100; tc += 5) pts.push([tc, Math.log10(ratio(tc))]);
    const top = Math.max(...pts.map((p) => p[1]), 1);
    const here = ratio(t);
    const txt = here < 1e4 ? "×" + fmtN(here, 1) : "circa ×10^" + fmtN(Math.log10(here), 1);
    return simChart([{ pts, c: "c1" }], { x0: 0, x1: 100, y0: 0, y1: Math.ceil(top), xl: "0 °C", xr: "100 °C", alt: "Accelerazione con il catalizzatore al variare della temperatura" })
      + simStats([["Quante volte più veloce, con il catalizzatore", txt], ["Barriera con il catalizzatore (kJ/mol)", fmtN(e * (1 - r / 100), 0)]])
      + `<p class="small muted">Il grafico è in scala logaritmica: sull'asse verticale ogni unità è una potenza di dieci.</p>`;
  }
});

SIMS.push({
  id: "worstday", m: "Vali quanto il tuo giorno peggiore", t: "Chi è davvero affidabile?", rand: true,
  intro: "Due persone o prodotti possono avere la stessa media e comportarsi in modo molto diverso nei giorni storti. Guardare solo i buoni giorni premia chi è bravo per caso; il giorno peggiore dice quanto ci si può fidare.",
  ctl: [
    { k: "ma", l: "A: rendimento medio", min: 60, max: 100, step: 1, v: 90, fmt: (v) => v + "" },
    { k: "sa", l: "A: variabilità", min: 0, max: 30, step: 1, v: 20, fmt: (v) => v + "" },
    { k: "mb", l: "B: rendimento medio", min: 60, max: 100, step: 1, v: 80, fmt: (v) => v + "" },
    { k: "sb", l: "B: variabilità", min: 0, max: 30, step: 1, v: 3, fmt: (v) => v + "" }],
  run: ({ ma, sa, mb, sb }, st) => {
    const R = seeded(st.seed * 2654435 + 17), D = 365;
    const simulate = (mu, sd) => {
      let sum = 0, worst = Infinity;
      for (let d = 0; d < D; d++) {
        const x = Math.max(0, Math.min(100, mu + sd * gauss(R)));
        sum += x;
        worst = Math.min(worst, x);
      }
      return { avg: sum / D, worst };
    };
    const A = simulate(ma, sa), B = simulate(mb, sb);
    const byAvg = A.avg >= B.avg ? "A" : "B", bySafe = A.worst >= B.worst ? "A" : "B";
    return simBars([["A: media dell'anno", A.avg / 100, fmtN(A.avg, 1), ""], ["B: media dell'anno", B.avg / 100, fmtN(B.avg, 1), ""], ["A: giorno peggiore", A.worst / 100, fmtN(A.worst, 1), "o"], ["B: giorno peggiore", B.worst / 100, fmtN(B.worst, 1), "o"]])
      + simStats([["Chi sembra migliore guardando la media", byAvg], ["Chi regge meglio il giorno peggiore", bySafe]]);
  }
});

SIMS.push({
  id: "hyperbolic", m: "Lo sconto iperbolico", t: "Subito o di più dopo?",
  intro: "Il valore di una ricompensa futura scende in modo iperbolico: cala molto nei primi giorni e poi quasi non cala più. Per questo, da lontano, preferiamo la ricompensa più grande; ma quando la scelta diventa immediata, preferiamo quella che arriva subito.",
  ctl: [
    { k: "S", l: "Premio piccolo", min: 10, max: 200, step: 5, v: 50, fmt: (v) => fmtE(v) },
    { k: "L", l: "Premio grande", min: 20, max: 300, step: 5, v: 100, fmt: (v) => fmtE(v) },
    { k: "D", l: "Giorni tra i due premi", min: 1, max: 365, step: 1, v: 30, fmt: (v) => v + " giorni" },
    { k: "k", l: "Ripidità dello sconto (per giorno)", min: 0.005, max: 0.2, step: 0.005, v: 0.05, fmt: (v) => fmtN(v, 3) }],
  run: ({ S, L, D, k }) => {
    const VS = (x) => S / (1 + k * x), VL = (x) => L / (1 + k * (x + D));
    const xmax = Math.max(60, 2 * D), a = [], b = [];
    for (let j = 0; j <= 60; j++) {
      const x = xmax * j / 60;
      a.push([x, VS(x)]);
      b.push([x, VL(x)]);
    }
    const now = S * (1 + k * D) > L;
    const cross = L > S && now ? (S * (1 + k * D) - L) / (k * (L - S)) : null;
    return simChart([{ pts: a, c: "c2" }, { pts: b, c: "c1" }], { x0: 0, x1: xmax, y0: 0, y1: Math.ceil(Math.max(S, L) / 10) * 10, xl: "subito", xr: fmtN(xmax, 0) + " giorni", alt: "Valore di due premi in base alla distanza nel tempo" })
      + simStats([["Oggi preferisci", now ? "il premio piccolo" : "il premio grande"], ["Cambio di preferenza", cross !== null ? "quando il piccolo dista più di " + fmtN(cross, 0) + " giorni" : (now ? "non avviene: scegli sempre il piccolo" : "non avviene: scegli sempre il grande")]])
      + `<p class="small muted">Arancio: premio piccolo. Teal: premio grande. Il punto in cui le curve si incrociano è il cambio di preferenza.</p>`;
  }
});

SIMS.push({
  id: "leitner", m: "Il sistema Leitner", t: "Quante carte arrivano in fondo?", rand: true,
  intro: "Ogni carta sta in uno dei cinque cassetti. Una risposta giusta la sposta nel cassetto successivo, quindi la ripassi meno spesso; un errore la rimanda al primo, da ripassare ogni giorno. Così ripassi di più ciò che non sai ancora.",
  ctl: [
    { k: "p", l: "Probabilità di rispondere bene", min: 30, max: 99, step: 1, v: 70, fmt: (v) => v + "%" },
    { k: "D", l: "Giorni di studio", min: 10, max: 120, step: 5, v: 60, fmt: (v) => v + " giorni" }],
  run: ({ p, D }, st) => {
    const R = seeded(st.seed * 9973 + 1), N = 100, q = p / 100;
    const box = new Array(N).fill(1);
    let reviews = 0, right = 0;
    for (let day = 1; day <= D; day++) {
      for (let i = 0; i < N; i++) {
        const every = Math.pow(2, box[i] - 1);
        if (day % every !== 0) continue;
        reviews++;
        if (R() < q) {
          right++;
          box[i] = Math.min(5, box[i] + 1);
        } else {
          box[i] = 1;
        }
      }
    }
    const count = [0, 0, 0, 0, 0, 0];
    box.forEach((b) => { count[b]++; });
    const bars = [1, 2, 3, 4, 5].map((b) => ["Cassetto " + b, count[b] / N, fmtN(count[b]) + " carte", b === 5 ? "o" : ""]);
    return simBars(bars)
      + simStats([["Ripassi fatti in tutto", fmtN(reviews / N, 1) + " per carta"], ["Risposte giuste", fmtP(reviews ? right / reviews : 0, 0)]]);
  }
});

SIMS.push({
  id: "learning", m: "Le prime ore di una nuova abilità", t: "Quanto migliora la pratica?",
  intro: "All'inizio ogni tentativo porta un grande miglioramento; poi, anche con molta pratica, il progresso rallenta. Il tempo per un compito cala in modo regolare, sempre più piano, come mostra una legge di potenza. Per questo i primi tentativi valgono più di tutti.",
  ctl: [
    { k: "b", l: "Velocità di apprendimento", min: 0.1, max: 1, step: 0.05, v: 0.4, fmt: (v) => fmtN(v, 2) },
    { k: "n", l: "Tentativi", min: 5, max: 200, step: 5, v: 50, fmt: (v) => v + "" }],
  run: ({ b, n }) => {
    const T = (j) => 10 * Math.pow(j, -b), pts = [];
    let total = 0;
    for (let j = 1; j <= n; j++) {
      total += T(j);
      pts.push([j, T(j)]);
    }
    return simChart([{ pts, c: "c1" }], { x0: 1, x1: n, y0: 0, y1: 10, xl: "1° tentativo", xr: n + "° tentativo", alt: "Minuti per tentativo al crescere della pratica" })
      + simStats([["Minuti al primo tentativo", fmtN(T(1), 1)], ["Minuti all'ultimo tentativo", fmtN(T(n), 1)], ["Tempo totale speso", fmtN(total, 0) + " min"]]);
  }
});

SIMS.push({
  id: "minihabits", m: "Le mini-abitudini", t: "Grande e a sprazzi, o piccolo ma costante?",
  intro: "Un obiettivo grande richiede energia, e nei giorni stanchi lo salti. Un obiettivo piccolo si fa quasi sempre e tiene viva l'abitudine. Confronta le pagine lette in un mese: il grande rende di più finché lo mantieni, ma se un giorno mancato ti fa mollare, il piccolo può vincere.",
  ctl: [
    { k: "s", l: "Obiettivo grande (pagine al giorno)", min: 5, max: 50, step: 1, v: 30, fmt: (v) => v + "" },
    { k: "ps", l: "Probabilità di farlo in un giorno qualsiasi", min: 5, max: 100, step: 5, v: 40, fmt: (v) => v + "%" },
    { k: "qb", l: "Probabilità di mollare dopo un giorno mancato", min: 0, max: 100, step: 5, v: 40, fmt: (v) => v + "%" },
    { k: "g", l: "Obiettivo piccolo (pagine al giorno)", min: 1, max: 10, step: 1, v: 2, fmt: (v) => v + "" },
    { k: "pg", l: "Probabilità di farlo in un giorno qualsiasi (piccolo)", min: 5, max: 100, step: 5, v: 95, fmt: (v) => v + "%" }],
  run: ({ s, ps, qb, g, pg }) => {
    const D = 30, quitSmall = 0.02;
    const plan = (size, p, quit) => {
      const pts = [[0, 0]];
      let alive = 1, total = 0;
      for (let t = 1; t <= D; t++) {
        total += alive * p * size;
        alive *= 1 - (1 - p) * quit;
        pts.push([t, total]);
      }
      return { total, pts };
    };
    const big = plan(s, ps / 100, qb / 100), small = plan(g, pg / 100, quitSmall);
    const top = Math.max(big.total, small.total, 1);
    return simChart([{ pts: big.pts, c: "c2" }, { pts: small.pts, c: "c1" }], { x0: 0, x1: D, y0: 0, y1: Math.ceil(top / 10) * 10, xl: "giorno 0", xr: "giorno 30", alt: "Pagine lette in un mese con i due approcci" })
      + simStats([["Obiettivo grande: pagine nel mese (in media)", fmtN(big.total, 0)], ["Obiettivo piccolo: pagine nel mese (in media)", fmtN(small.total, 0)], ["Chi rende di più", big.total >= small.total ? "l'obiettivo grande" : "l'obiettivo piccolo"]])
      + `<p class="small muted">Arancio: obiettivo grande. Teal: obiettivo piccolo, che si abbandona nel 2% dei casi dopo un giorno mancato.</p>`;
  }
});

SIMS.push({
  id: "habitloop", m: "Il ciclo dell'abitudine", t: "Quanto ci vuole a diventare automatico?",
  intro: "Ogni volta che ripeti un comportamento in un contesto stabile, il collegamento tra segnale e routine si rafforza. Se salti dei giorni, si indebolisce un po'. Il modello mostra quanto serve, in media, perché un gesto diventi automatico.",
  ctl: [
    { k: "a", l: "Forza di ogni ripetizione", min: 0.02, max: 0.3, step: 0.01, v: 0.1, fmt: (v) => fmtN(v, 2) },
    { k: "r", l: "Giorni in cui lo ripeti", min: 30, max: 100, step: 5, v: 80, fmt: (v) => v + "%" },
    { k: "D", l: "Giorni", min: 10, max: 180, step: 5, v: 90, fmt: (v) => v + "" }],
  run: ({ a, r, D }) => {
    const q = r / 100, pts = [[0, 0]];
    let h = 0, reach = null;
    for (let t = 1; t <= D; t++) {
      h = h + q * a * (1 - h) - (1 - q) * a * 0.5 * h;
      pts.push([t, 100 * h]);
      if (reach === null && h >= 0.8) reach = t;
    }
    return simChart([{ pts, c: "c1" }], { x0: 0, x1: D, y0: 0, y1: 100, hline: 80, xl: "giorno 0", xr: "giorno " + D, alt: "Forza dell'abitudine nel tempo" })
      + simStats([["Forza dell'abitudine alla fine", fmtP(h, 0)], ["Giorni per arrivare all'80%", reach !== null ? fmtN(reach, 0) : "non ci arriva"]])
      + `<p class="small muted">La linea orizzontale segna l'80%: il punto in cui il gesto diventa quasi automatico.</p>`;
  }
});

SIMS.push({
  id: "lossaversion", m: "Avversione alla perdita", t: "Accetteresti una scommessa 50 e 50?",
  intro: "Perdere pesa psicologicamente più di quanto pesi guadagnare la stessa cifra. Per questo spesso rifiutiamo scommesse equilibrate: serve un guadagno molto più grande della perdita possibile per farci accettare il rischio.",
  ctl: [
    { k: "G", l: "Guadagno possibile", min: 10, max: 500, step: 10, v: 100, fmt: (v) => fmtE(v) },
    { k: "L", l: "Perdita possibile", min: 10, max: 500, step: 10, v: 100, fmt: (v) => fmtE(v) },
    { k: "la", l: "Peso della perdita (λ)", min: 1, max: 3, step: 0.05, v: 2.25, fmt: (v) => fmtN(v, 2) }],
  run: ({ G, L, la }) => {
    const e = 0.88;
    const val = (x) => x >= 0 ? Math.pow(x, e) : -la * Math.pow(-x, e);
    const pts = [];
    for (let j = 0; j <= 80; j++) {
      const x = -L + (G + L) * j / 80;
      pts.push([x, val(x)]);
    }
    const ys = pts.map((p) => p[1]);
    const bet = 0.5 * Math.pow(G, e) - 0.5 * la * Math.pow(L, e);
    const minGain = L * Math.pow(la, 1 / e);
    return simChart([{ pts, c: "c1" }], { x0: -L, x1: G, y0: Math.floor(Math.min(...ys) / 10) * 10, y1: Math.ceil(Math.max(...ys) / 10) * 10, hline: 0, xl: "−" + fmtE(L), xr: "+" + fmtE(G), alt: "Valore soggettivo di guadagni e perdite" })
      + simStats([["Valore soggettivo della scommessa 50/50", fmtN(bet, 1)], ["Accetti la scommessa?", bet >= 0 ? "sì" : "no"], ["Guadagno minimo per accettarla", fmtE(minGain, 0)]]);
  }
});

SIMS.push({
  id: "peakend", m: "L'euristica del picco e del finale", t: "Quanto conta come finisce?",
  intro: "Ricordiamo un'esperienza soprattutto per il suo momento più intenso e per come finisce, non per la sua durata. Una tortura più lunga che finisce con un dolore più lieve può essere ricordata meglio di una più breve che finisce male.",
  ctl: [
    { k: "d", l: "Minuti di dolore crescente", min: 1, max: 30, step: 1, v: 10, fmt: (v) => v + " min" },
    { k: "e", l: "Minuti finali più leggeri", min: 0, max: 30, step: 1, v: 0, fmt: (v) => v + " min" }],
  run: ({ d, e }) => {
    const peak = 8, endP = e > 0 ? 2 : peak;
    const real = (5.5 * d + 2 * e) / (d + e);
    const remembered = (peak + endP) / 2;
    const pts = [[0, 3], [d, peak]];
    if (e > 0) pts.push([d, endP], [d + e, endP]);
    return simChart([{ pts, c: "c1" }], { x0: 0, x1: d + e, y0: 0, y1: 10, xl: "inizio", xr: (d + e) + " min", alt: "Livello di dolore nel tempo" })
      + simStats([["Dolore vissuto in media (0–10)", fmtN(real, 1)], ["Dolore ricordato (0–10)", fmtN(remembered, 1)], ["Durata totale", (d + e) + " min"]])
      + `<p class="small muted">Il ricordo tiene conto del momento più intenso (8) e del finale, non della durata.</p>`;
  }
});
