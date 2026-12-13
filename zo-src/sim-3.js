/* Simulatori dell'Atlante, parte 3: probabilità e statistica. Stessi aiuti di sim-1.js. */

SIMS.push({
  id: "expected", m: "Il valore atteso", t: "Una scommessa conviene?", rand: true,
  intro: "Puntando una somma, vinci con una certa probabilità e perdi la posta altrimenti. Il valore atteso è il guadagno medio a ogni giocata: se è positivo, la scommessa conviene nel lungo periodo, anche se una singola giocata può andare male.",
  ctl: [
    { k: "p", l: "Probabilità di vincere", min: 5, max: 95, step: 5, v: 40, fmt: (v) => v + "%" },
    { k: "w", l: "Vincita", min: 10, max: 500, step: 10, v: 100, fmt: (v) => fmtE(v) },
    { k: "l", l: "Posta persa", min: 10, max: 500, step: 10, v: 50, fmt: (v) => fmtE(v) }],
  run: ({ p, w, l }, st) => {
    const R = seeded(st.seed * 2654435 + 17), N = 300, q = p / 100, ev = q * w - (1 - q) * l;
    const pts = [], all = [0, ev];
    let tot = 0, wins = 0;
    for (let i = 1; i <= N; i++) {
      if (R() < q) { tot += w; wins++; } else tot -= l;
      pts.push([i, tot / i]);
      all.push(tot / i);
    }
    const y0 = Math.floor(Math.min(...all) / 10) * 10, y1 = Math.max(Math.ceil(Math.max(...all) / 10) * 10, y0 + 10);
    return simChart([{ pts, c: "c1" }], { x0: 1, x1: N, y0, y1, hline: ev, xl: "giocata 1", xr: "giocata " + N, alt: "Guadagno medio per giocata nel tempo" })
      + simStats([["Valore atteso per giocata", fmtE(ev, 1)], ["Media delle " + N + " giocate", fmtE(tot / N, 1)], ["Giocate vinte", fmtP(wins / N, 0)]])
      + `<p class="small muted">Linea tratteggiata: il valore atteso. Linea piena: il guadagno medio delle giocate simulate.</p>`;
  }
});

SIMS.push({
  id: "crowd", m: "La saggezza della folla", t: "Quanto vale la media di molte stime?", rand: true,
  intro: "Ognuno stima un numero e sbaglia in modo diverso, spesso in direzioni opposte: nella media gli errori si compensano. Ma se tutti hanno lo stesso pregiudizio, la folla sbaglia insieme.",
  ctl: [
    { k: "n", l: "Persone che stimano", min: 1, max: 500, step: 1, v: 50, fmt: (v) => fmtN(v) },
    { k: "e", l: "Dispersione delle stime", min: 5, max: 100, step: 5, v: 40, fmt: (v) => v + "%" },
    { k: "b", l: "Pregiudizio comune", min: 0, max: 30, step: 1, v: 0, fmt: (v) => v + "%" }],
  run: ({ n, e, b }, st) => {
    const R = seeded(st.seed * 48271 + 11), T = 1000, s = e / 100, bias = 1 + b / 100;
    let indErr = 0, sum = 0;
    for (let i = 0; i < n; i++) {
      const g = T * bias * Math.exp(s * gauss(R) - s * s / 2);
      indErr += Math.abs(g - T) / T;
      sum += g;
    }
    indErr /= n;
    const mean = sum / n, crowdErr = Math.abs(mean - T) / T;
    return simBars([["Una persona, in media", Math.min(1, indErr), fmtP(indErr, 1), ""], ["La media del gruppo", Math.min(1, crowdErr), fmtP(crowdErr, 1), "o"]])
      + simStats([["Valore vero", fmtN(T)], ["Stima media del gruppo", fmtN(mean)], ["Persone che stimano", fmtN(n)]])
      + `<p class="small muted">L'errore è la distanza dal valore vero, in percentuale.</p>`;
  }
});

SIMS.push({
  id: "abtest", m: "Test A/B e confronti controllati", t: "B è davvero meglio di A?", rand: true,
  intro: "Due gruppi scelti a caso vedono due versioni: A è quella attuale, B ha una sola modifica. Se la differenza è grande rispetto alla variabilità del caso, probabilmente è reale. Con pochi visitatori anche una differenza vera può passare inosservata.",
  ctl: [
    { k: "a", l: "Quanti in A arrivano all'obiettivo", min: 1, max: 30, step: 1, v: 10, fmt: (v) => v + "%" },
    { k: "l", l: "Miglioramento vero di B (relativo)", min: 0, max: 50, step: 5, v: 20, fmt: (v) => v + "%" },
    { k: "n", l: "Visitatori per gruppo", min: 100, max: 20000, step: 100, v: 1000, fmt: (v) => fmtN(v) }],
  run: ({ a, l, n }, st) => {
    const R = seeded(st.seed * 9973 + 5), pA = a / 100, pB = Math.min(0.99, pA * (1 + l / 100));
    let cA = 0, cB = 0;
    for (let i = 0; i < n; i++) {
      if (R() < pA) cA++;
      if (R() < pB) cB++;
    }
    const rA = cA / n, rB = cB / n, pool = (cA + cB) / (2 * n);
    const se = Math.sqrt(pool * (1 - pool) * 2 / n), z = se > 0 ? (rB - rA) / se : 0;
    const seTrue = Math.sqrt(pA * (1 - pA) / n + pB * (1 - pB) / n);
    const power = Phi(Math.abs(pB - pA) / seTrue - 1.96);
    const mx = Math.max(rA, rB, 1e-9);
    const esito = Math.abs(z) >= 1.96 ? (z > 0 ? "B è meglio di A" : "A è meglio di B") : "Non abbastanza prove";
    return simBars([["Gruppo A", rA / mx, fmtP(rA, 1), ""], ["Gruppo B", rB / mx, fmtP(rB, 1), "o"]])
      + simStats([["Differenza osservata", (rB >= rA ? "+" : "") + fmtN(100 * (rB - rA), 1) + " punti"], ["Esito del test", esito], ["Probabilità di trovare la differenza vera", fmtP(power, 0)]]);
  }
});

SIMS.push({
  id: "multitest", m: "La significatività statistica", t: "Quanti falsi allarmi?", rand: true,
  intro: "Un risultato è «significativo» quando, con una soglia del 5%, il caso lo produrrebbe solo raramente. Ma se fai molti confronti, per caso ne trovi quasi sempre qualcuno: con venti confronti, più di sei volte su dieci, anche se non c'è nessun effetto vero.",
  ctl: [
    { k: "k", l: "Confronti fatti", min: 1, max: 50, step: 1, v: 20, fmt: (v) => v + "" },
    { k: "a", l: "Soglia di significatività", min: 1, max: 10, step: 1, v: 5, fmt: (v) => v + "%" }],
  run: ({ k, a }, st) => {
    const R = seeded(st.seed * 7907 + 1), al = a / 100, studies = 1000;
    let hit = 0;
    for (let s = 0; s < studies; s++) {
      let any = false;
      for (let j = 0; j < k; j++) if (R() < al) any = true;
      if (any) hit++;
    }
    const pAny = 1 - (1 - al) ** k, pts = [];
    for (let j = 1; j <= 50; j++) pts.push([j, 100 * (1 - (1 - al) ** j)]);
    return simChart([{ pts, c: "c1" }], { x0: 1, x1: 50, y0: 0, y1: 100, xl: "1 confronto", xr: "50 confronti", alt: "Probabilità di almeno un falso allarme" })
      + simBars([["Teoria: almeno un risultato «significativo»", pAny, fmtP(pAny), ""], ["Simulazione su 1.000 studi senza effetto", hit / studies, fmtP(hit / studies), "o"]]);
  }
});

SIMS.push({
  id: "blackswan", m: "Il cigno nero", t: "Quanto spesso capita l'evento estremo?",
  intro: "Confronta due mondi. Nel primo le variazioni seguono una curva a campana: eventi molto grandi sono rarissimi. Nel secondo la coda è lunga: eventi enormi capitano molto più spesso. Scegli quanto è grande l'evento, misurato in variazioni tipiche.",
  ctl: [
    { k: "k", l: "Grandezza dell'evento (in variazioni tipiche)", min: 2, max: 10, step: 0.5, v: 4, fmt: (v) => fmtN(v, 1) },
    { k: "a", l: "Coda lunga (α, più basso = coda più lunga)", min: 1.5, max: 4, step: 0.1, v: 3, fmt: (v) => fmtN(v, 1) }],
  run: ({ k, a }) => {
    const cN = 10000 * (1 - Phi(k)), cP = 10000 * Math.pow(k, -a), mx = Math.max(cN, cP, 1e-12);
    return simBars([["Mondo a campana", cN / mx, fmtN(cN, 2), ""], ["Mondo con coda lunga", cP / mx, fmtN(cP, 1), "o"]])
      + simStats([["Eventi così grandi su 10.000 (campana)", fmtN(cN, 2)], ["Eventi così grandi su 10.000 (coda lunga)", fmtN(cP, 1)]])
      + `<p class="small muted">Confronto su 10.000 casi. Nel mondo a campana l'evento è quasi impossibile; con la coda lunga non lo è.</p>`;
  }
});

SIMS.push({
  id: "lindy", m: "L'effetto Lindy", t: "Quanto resta da vivere?",
  intro: "Per le cose che non deperiscono (libri, idee, tecnologie) la durata passata è un indicatore di quella futura: più a lungo sono durate, più a lungo probabilmente dureranno. Per le cose che deperiscono, invece, la vita che resta non dipende da quanto sono già durate.",
  ctl: [
    { k: "t", l: "Da quanti anni esiste", min: 1, max: 100, step: 1, v: 40, fmt: (v) => v + " anni" },
    { k: "a", l: "Coda della durata (α)", min: 1.2, max: 4, step: 0.1, v: 2, fmt: (v) => fmtN(v, 1) }],
  run: ({ t, a }) => {
    const pts = [], dep = [];
    for (let x = 1; x <= 100; x++) {
      pts.push([x, x / (a - 1)]);
      dep.push([x, 10]);
    }
    const y1 = Math.ceil(Math.max(100 / (a - 1), 10) / 10) * 10;
    return simChart([{ pts, c: "c1" }, { pts: dep, c: "c3" }], { x0: 1, x1: 100, y0: 0, y1, xl: "1 anno", xr: "100 anni", alt: "Vita residua attesa in funzione dell'età" })
      + simStats([["Vita residua attesa (idea o libro)", fmtN(t / (a - 1), 1) + " anni"], ["Vita residua di una cosa che deperisce", "10 anni"], ["Probabilità di durare altri 10 anni", fmtP(Math.pow(t / (t + 10), a))]])
      + `<p class="small muted">Linea tratteggiata: una cosa che deperisce, con 10 anni attesi a ogni età.</p>`;
  }
});

SIMS.push({
  id: "chain", m: "L'ottimismo verso gli eventi concatenati", t: "Quanto è probabile che tutto vada bene?",
  intro: "Un progetto richiede che molti eventi vadano bene insieme. Ogni passo può sembrare sicuro, ma la probabilità che tutti vadano bene è il prodotto delle singole probabilità, e scende in fretta.",
  ctl: [
    { k: "k", l: "Passaggi che devono riuscire", min: 1, max: 15, step: 1, v: 6, fmt: (v) => v + "" },
    { k: "p", l: "Probabilità di ciascun passaggio", min: 50, max: 99, step: 1, v: 90, fmt: (v) => v + "%" }],
  run: ({ k, p }) => {
    const q = p / 100, tot = Math.pow(q, k), pts = [];
    for (let j = 0; j <= 15; j++) pts.push([j, 100 * Math.pow(q, j)]);
    return simChart([{ pts, c: "c1" }], { x0: 0, x1: 15, y0: 0, y1: 100, xl: "0 passaggi", xr: "15 passaggi", alt: "Probabilità che tutti i passaggi riescano" })
      + simStats([["Probabilità che tutto vada bene", fmtP(tot, 1)], ["Un solo passaggio", fmtP(q, 0)], ["Dieci passaggi al 90%", fmtP(Math.pow(0.9, 10), 0)]]);
  }
});

SIMS.push({
  id: "coinstreak", m: "Casualità", t: "Serie di teste per caso", rand: true,
  intro: "Lanciando una moneta cento volte, serie di sei teste (o sei croci) di fila capitano più di una volta su due. Il caso produce strisce che sembrano significative, ma non lo sono.",
  ctl: [
    { k: "n", l: "Lanci", min: 10, max: 500, step: 10, v: 100, fmt: (v) => fmtN(v) },
    { k: "k", l: "Teste di fila da cercare", min: 2, max: 10, step: 1, v: 6, fmt: (v) => v + "" }],
  run: ({ n, k }, st) => {
    const R = seeded(st.seed * 15485863 + 7), seq = [];
    let run = 0, best = 0;
    for (let i = 0; i < n; i++) {
      const h = R() < 0.5;
      seq.push(h ? "T" : "C");
      run = h ? run + 1 : 0;
      best = Math.max(best, run);
    }
    const pk = k > n ? 0 : Math.min(1, Math.max(0, 1 - Math.exp(-(n - k + 1) / Math.pow(2, k + 1))));
    return `<p class="small" style="font-family:monospace;word-break:break-all;line-height:1.6">${seq.slice(0, 200).join("")}${n > 200 ? "…" : ""}</p>`
      + `<p class="small muted">T = testa, C = croce (primi ${fmtN(Math.min(n, 200))} lanci).</p>`
      + simStats([["Serie più lunga di teste", fmtN(best)], ["Probabilità (approssimata) di almeno " + k + " teste di fila", fmtP(pk)], ["Nella tua simulazione", best >= k ? "sì" : "no"]]);
  }
});

SIMS.push({
  id: "confound", m: "Correlazione e causalità", t: "Due cose insieme per colpa di una terza", rand: true,
  intro: "Due grandezze possono muoversi insieme perché dipendono entrambe da una stessa causa, senza che una causi l'altra. Aumenta il peso della causa comune e guarda come cambia la correlazione tra A e B.",
  ctl: [
    { k: "w", l: "Peso della causa comune", min: 0, max: 100, step: 5, v: 70, fmt: (v) => v + "%" },
    { k: "n", l: "Persone osservate", min: 50, max: 1000, step: 50, v: 300, fmt: (v) => fmtN(v) }],
  run: ({ w, n }, st) => {
    const R = seeded(st.seed * 999983 + 3), s = w / 100, e = Math.sqrt(1 - s * s), xs = [], ys = [];
    for (let i = 0; i < n; i++) {
      const z = gauss(R);
      xs.push(s * z + e * gauss(R));
      ys.push(s * z + e * gauss(R));
    }
    const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i < n; i++) {
      const dx = xs[i] - mx, dy = ys[i] - my;
      sxy += dx * dy;
      sxx += dx * dx;
      syy += dy * dy;
    }
    const r = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
    const dots = xs.map((x, i) => `<circle class="dot" cx="${(100 + 25 * x).toFixed(1)}" cy="${(100 - 25 * ys[i]).toFixed(1)}" r="2"/>`).join("");
    return `<svg class="dg" viewBox="0 0 200 200" role="img" aria-label="Dispersione di A e B"><line class="fine" x1="20" y1="180" x2="190" y2="180"/><line class="fine" x1="20" y1="10" x2="20" y2="180"/>${dots}</svg>`
      + `<p class="small muted">Ogni punto è una persona: in orizzontale A, in verticale B.</p>`
      + simStats([["Correlazione osservata", fmtN(r, 2)], ["Correlazione teorica", fmtN(s * s, 2)], ["Causa diretta tra A e B", "nessuna"]]);
  }
});

SIMS.push({
  id: "diminishing", m: "Rendimenti decrescenti", t: "Quanto rende lo sforzo in più?",
  intro: "All'inizio ogni ora di sforzo porta grandi risultati, ma oltre un certo punto ogni ora in più rende sempre meno. Qui il risultato cresce come una potenza dello sforzo: più l'esponente è basso, più i rendimenti calano in fretta.",
  ctl: [
    { k: "x", l: "Ore di sforzo", min: 1, max: 100, step: 1, v: 20, fmt: (v) => v + " h" },
    { k: "a", l: "Forza dei rendimenti (esponente)", min: 0.2, max: 0.95, step: 0.05, v: 0.5, fmt: (v) => fmtN(v, 2) }],
  run: ({ x, a }) => {
    const pts = [];
    for (let h = 0; h <= 100; h += 2) pts.push([h, Math.pow(h, a)]);
    return simChart([{ pts, c: "c1" }], { x0: 0, x1: 100, y0: 0, y1: Math.ceil(Math.pow(100, a) / 5) * 5, xl: "0 h", xr: "100 h", alt: "Risultato in funzione dello sforzo" })
      + simStats([["Risultato con " + x + " ore", fmtN(Math.pow(x, a), 1)], ["Guadagno dell'ora successiva", fmtN(a * Math.pow(x, a - 1), 2)], ["Con il doppio dello sforzo, il risultato è ×", fmtN(Math.pow(2, a), 2)]]);
  }
});
