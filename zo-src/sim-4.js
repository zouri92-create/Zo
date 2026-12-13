/* Simulatori dell'Atlante, parte 4: economia, reti e decisioni. Stessi aiuti di sim-1.js. */

SIMS.push({
  id: "network", m: "Effetti di rete", t: "Quanto vale una rete?",
  intro: "Un servizio con effetti di rete vale di più quanti più utenti ha. Con il modello di Metcalfe il valore cresce più in fretta degli utenti, perché aumentano i collegamenti possibili; con un modello più prudente cresce in proporzione agli utenti.",
  ctl: [{ k: "n", l: "Utenti", min: 10, max: 1000, step: 10, v: 100, fmt: (v) => fmtN(v) }],
  run: ({ n }) => {
    const links = (u) => u * (u - 1) / 2, pts = [], lin = [];
    for (let u = 0; u <= 1000; u += 10) {
      pts.push([u, 100 * links(u) / links(1000)]);
      lin.push([u, u / 10]);
    }
    return simChart([{ pts, c: "c1" }, { pts: lin, c: "c3" }], { x0: 0, x1: 1000, y0: 0, y1: 100, xl: "0 utenti", xr: "1.000 utenti", alt: "Valore della rete in funzione degli utenti" })
      + simStats([["Collegamenti possibili", fmtN(links(n))], ["Con il doppio di utenti, i collegamenti crescono di ×", fmtN(links(2 * n) / links(n), 1)], ["Valore relativo (1.000 utenti = 100)", fmtN(100 * links(n) / links(1000), 1)]])
      + `<p class="small muted">Curve in percentuale del valore con 1.000 utenti. Linea tratteggiata: valore proporzionale agli utenti.</p>`;
  }
});

SIMS.push({
  id: "hillclimb", m: "Massimi locali e globali", t: "Salire la collina sbagliata",
  intro: "Chi sale guardando solo il passo successivo si ferma sulla prima cima che trova, anche se un'altra è più alta. Il paesaggio ha due colline: cambia il punto di partenza e l'ampiezza del passo, e guarda dove arriva chi sale.",
  ctl: [
    { k: "s", l: "Punto di partenza", min: 0, max: 100, step: 1, v: 30, fmt: (v) => v + "" },
    { k: "p", l: "Ampiezza del passo", min: 1, max: 10, step: 1, v: 3, fmt: (v) => v + "" }],
  run: ({ s, p }) => {
    const f = (x) => 60 * Math.exp(-Math.pow((x - 25) / 12, 2)) + 100 * Math.exp(-Math.pow((x - 75) / 12, 2));
    const path = [s];
    let x = s;
    for (let it = 0; it < 300; it++) {
      const left = Math.max(0, x - p), right = Math.min(100, x + p);
      const best = f(left) >= f(right) ? left : right;
      if (f(best) <= f(x)) break;
      x = best;
      path.push(x);
    }
    const pts = [];
    for (let u = 0; u <= 100; u += 1) pts.push([u, f(u)]);
    const base = simChart([{ pts, c: "c1" }], { x0: 0, x1: 100, y0: 0, y1: 100, xl: "0", xr: "100", alt: "Paesaggio con una cima bassa e una alta" });
    const marks = path.map((u) => `<circle class="dot2" cx="${(44 + u * 3.08).toFixed(1)}" cy="${(146 - f(u) * 1.32).toFixed(1)}" r="3"/>`).join("");
    return base.replace("</svg>", marks + "</svg>")
      + simStats([["Punto di arrivo", fmtN(x)], ["Altezza raggiunta", fmtN(f(x))], ["È arrivato alla cima più alta?", f(x) >= 95 ? "sì" : "no, si è fermato prima"]]);
  }
});

SIMS.push({
  id: "monopoly", m: "Monopolio e concorrenza", t: "Quante aziende ci sono?",
  intro: "Con un solo venditore il prezzo è alto; con molti concorrenti scende verso il costo di produzione. Il modello è semplificato: ogni azienda sceglie quanto produrre sapendo che le altre fanno lo stesso.",
  ctl: [
    { k: "n", l: "Aziende", min: 1, max: 10, step: 1, v: 1, fmt: (v) => v + "" },
    { k: "c", l: "Costo di produzione per pezzo", min: 0, max: 50, step: 1, v: 20, fmt: (v) => fmtE(v) },
    { k: "a", l: "Prezzo massimo che i clienti pagano", min: 50, max: 150, step: 5, v: 100, fmt: (v) => fmtE(v) }],
  run: ({ n, c, a }) => {
    const q = (a - c) / (n + 1), Q = n * q, P = a - Q, profit = (P - c) * q, pts = [], cost = [];
    for (let j = 1; j <= 10; j++) {
      const qj = (a - c) / (j + 1);
      pts.push([j, a - j * qj]);
      cost.push([j, c]);
    }
    return simChart([{ pts, c: "c1" }, { pts: cost, c: "c3" }], { x0: 1, x1: 10, y0: 0, y1: Math.ceil(a / 10) * 10, xl: "1 azienda", xr: "10 aziende", alt: "Prezzo al variare del numero di aziende" })
      + simStats([["Prezzo di mercato", fmtE(P, 1)], ["Profitto di ogni azienda", fmtE(profit, 1)], ["Pezzi venduti in tutto", fmtN(Q, 1)]])
      + `<p class="small muted">Teal: prezzo. Tratteggiata: costo di produzione.</p>`;
  }
});

SIMS.push({
  id: "optimum", m: "Ottimizzazione", t: "Il prezzo che guadagna di più",
  intro: "Alzare il prezzo fa guadagnare di più a pezzo, ma fa vendere di meno. Il guadagno è massimo dove queste due forze si bilanciano: il prezzo migliore non è né il più basso né il più alto.",
  ctl: [
    { k: "a", l: "Clienti a prezzo zero", min: 100, max: 1000, step: 50, v: 500, fmt: (v) => fmtN(v) },
    { k: "b", l: "Clienti persi per ogni euro in più", min: 1, max: 20, step: 1, v: 10, fmt: (v) => v + "" },
    { k: "c", l: "Costo per pezzo", min: 0, max: 100, step: 1, v: 20, fmt: (v) => fmtE(v) },
    { k: "p", l: "Prezzo che scegli", min: 0, max: 200, step: 1, v: 40, fmt: (v) => fmtE(v) }],
  run: ({ a, b, c, p }) => {
    if (a - b * c <= 0) return `<p class="note">Con questi numeri non si guadagna a nessun prezzo: ogni pezzo costa più di quanto i clienti sono disposti a spendere.</p>`;
    const Q = (pr) => Math.max(0, a - b * pr), gain = (pr) => (pr - c) * Q(pr);
    const pstar = (a / b + c) / 2, best = gain(pstar), xmax = Math.ceil(a / b);
    const pts = [];
    let lo = 0, hi = 0;
    for (let j = 0; j <= 60; j++) {
      const pr = xmax * j / 60, g = gain(pr);
      pts.push([pr, g]);
      lo = Math.min(lo, g);
      hi = Math.max(hi, g);
    }
    return simChart([{ pts, c: "c1" }], { x0: 0, x1: xmax, y0: Math.floor(lo / 100) * 100, y1: Math.ceil(hi / 100) * 100, hline: 0, xl: "0 €", xr: fmtN(xmax) + " €", alt: "Guadagno al variare del prezzo" })
      + simStats([["Prezzo migliore", fmtE(pstar, 1)], ["Guadagno massimo", fmtE(best, 0)], ["Pezzi venduti al prezzo migliore", fmtN(Q(pstar), 1)], ["Guadagno al prezzo che scegli", fmtE(gain(p), 0)]]);
  }
});

SIMS.push({
  id: "externality", m: "Esternalità", t: "Chi paga l'inquinamento?",
  intro: "Una fabbrica decide quanto produrre guardando i suoi costi, e il danno che fa agli altri non lo paga. Una tassa pari al danno per unità fa scegliere la produzione giusta per tutta la società. Per semplicità il prezzo di vendita è fisso a 100 €.",
  ctl: [
    { k: "c", l: "Costo che cresce con la produzione", min: 0.5, max: 3, step: 0.1, v: 1, fmt: (v) => fmtN(v, 1) },
    { k: "d", l: "Danno per unità agli altri", min: 0, max: 80, step: 1, v: 40, fmt: (v) => fmtE(v) },
    { k: "t", l: "Tassa per unità", min: 0, max: 80, step: 1, v: 0, fmt: (v) => fmtE(v) }],
  run: ({ c, d, t }) => {
    const price = 100, qf = (price - t) / c, qs = Math.max(0, (price - d) / c), mx = Math.max(qf, qs, 1e-9);
    const unpaid = Math.max(0, d - t) * qf, diff = qf - qs;
    return simBars([["Produzione della fabbrica", qf / mx, fmtN(qf, 1), ""], ["Produzione giusta per la società", qs / mx, fmtN(qs, 1), "o"]])
      + simStats([["Danno agli altri non compensato", fmtE(unpaid)], ["Differenza rispetto al giusto", (diff >= 0 ? "+" : "") + fmtN(diff, 1)]])
      + `<p class="small muted">Il danno per unità non entra nei costi della fabbrica: la tassa lo fa entrare.</p>`;
  }
});

SIMS.push({
  id: "option", m: "Preservare l'opzionalità", t: "Meglio tenere più strade aperte?", rand: true,
  intro: "Quando il futuro è incerto, avere più opzioni aperte conta: puoi scegliere la migliore quando i risultati sono noti. Ogni opzione ha un esito incerto; vedi quanto guadagni scegliendo la migliore tra quelle che tieni aperte.",
  ctl: [
    { k: "k", l: "Opzioni tenute aperte", min: 1, max: 30, step: 1, v: 3, fmt: (v) => v + "" },
    { k: "s", l: "Incertezza di ciascuna opzione", min: 5, max: 100, step: 5, v: 40, fmt: (v) => v + "%" }],
  run: ({ k, s }, st) => {
    const bestAvg = (kk, trials, seed) => {
      const R = seeded(seed);
      let sum = 0;
      for (let i = 0; i < trials; i++) {
        let best = -Infinity;
        for (let j = 0; j < kk; j++) best = Math.max(best, 100 + s * gauss(R));
        sum += best;
      }
      return sum / trials;
    };
    const sd = st.seed * 1299709 + 19, avg = bestAvg(k, 800, sd), pts = [];
    for (let kk = 1; kk <= 30; kk++) pts.push([kk, bestAvg(kk, 800, sd)]);
    const top = Math.max(...pts.map((p) => p[1]), 100);
    return simChart([{ pts, c: "c1" }], { x0: 1, x1: 30, y0: 90, y1: Math.ceil(top / 10) * 10, hline: 100, xl: "1 opzione", xr: "30 opzioni", alt: "Risultato medio scegliendo la migliore tra le opzioni aperte" })
      + simStats([["Valore medio con una sola opzione", fmtN(100)], ["Valore medio scegliendo la migliore tra " + k, fmtN(avg, 1)], ["Vantaggio rispetto a una sola opzione", "+" + fmtN(avg - 100, 1)]]);
  }
});

SIMS.push({
  id: "fans", m: "Mille sostenitori autentici", t: "Quanti fan ti bastano?",
  intro: "Per vivere del tuo lavoro creativo non servono milioni di clienti: bastano alcune migliaia di persone davvero affezionate. Scegli quanto vuoi guadagnare e quanto spende ognuna in un anno.",
  ctl: [
    { k: "r", l: "Guadagno annuo che ti serve", min: 10000, max: 100000, step: 1000, v: 36000, fmt: (v) => fmtE(v) },
    { k: "s", l: "Spesa annua di ogni sostenitore", min: 20, max: 1000, step: 10, v: 120, fmt: (v) => fmtE(v) },
    { k: "c", l: "Costi di produzione (in % dei ricavi)", min: 0, max: 80, step: 5, v: 30, fmt: (v) => v + "%" }],
  run: ({ r, s, c }) => {
    const net = s * (1 - c / 100), need = Math.ceil(r / net), mx = Math.max(need, 1000);
    return simBars([["Sostenitori che ti servono", need / mx, fmtN(need), ""], ["Mille sostenitori autentici", 1000 / mx, "1.000", "o"]])
      + simStats([["Guadagno netto per sostenitore", fmtE(net, 0)], ["Ricavo lordo ogni anno", fmtE(need * s)]]);
  }
});

SIMS.push({
  id: "cba", m: "Analisi costi-benefici", t: "Ne vale la pena?",
  intro: "Un investimento costa subito e rende negli anni. Per confrontare il futuro con il presente, ogni beneficio futuro vale un po' meno: il tasso di sconto dice quanto. Se il valore dei benefici supera il costo, conviene.",
  ctl: [
    { k: "c", l: "Costo iniziale", min: 1000, max: 100000, step: 1000, v: 20000, fmt: (v) => fmtE(v) },
    { k: "b", l: "Beneficio ogni anno", min: 500, max: 30000, step: 500, v: 6000, fmt: (v) => fmtE(v) },
    { k: "n", l: "Anni", min: 1, max: 30, step: 1, v: 5, fmt: (v) => v + " anni" },
    { k: "r", l: "Tasso di sconto", min: 0, max: 15, step: 0.5, v: 4, fmt: (v) => fmtN(v, 1) + "%" }],
  run: ({ c, b, n, r }) => {
    const i = r / 100, pts = [[0, -c]];
    let pv = 0, cum = -c;
    for (let t = 1; t <= n; t++) {
      const d = b / Math.pow(1 + i, t);
      pv += d;
      cum += d;
      pts.push([t, cum]);
    }
    const vals = pts.map((p) => p[1]).concat([0]), lo = Math.min(...vals), hi = Math.max(...vals);
    const y0 = Math.floor(lo / 1000) * 1000, y1 = Math.max(Math.ceil(hi / 1000) * 1000, y0 + 1000);
    return simChart([{ pts, c: "c1" }], { x0: 0, x1: n, y0, y1, hline: 0, xl: "oggi", xr: "anno " + n, alt: "Guadagno netto attualizzato nel tempo" })
      + simStats([["Valore attuale dei benefici", fmtE(pv)], ["Guadagno netto", fmtE(pv - c)], ["Rapporto benefici/costi", "×" + fmtN(pv / c, 2)]]);
  }
});

SIMS.push({
  id: "zopa", m: "BATNA e ZOPA", t: "Dove si incontrano?",
  intro: "Compratore e venditore hanno un prezzo limite, oltre il quale preferiscono non trattare: lo spazio tra i due limiti è la ZOPA, dove un accordo conviene a entrambi. Dentro quello spazio, il prezzo finale dipende da quanto è forte la tua alternativa.",
  ctl: [
    { k: "b", l: "Massimo che il compratore pagherebbe", min: 50, max: 200, step: 5, v: 120, fmt: (v) => fmtE(v) },
    { k: "s", l: "Minimo che il venditore accetta", min: 30, max: 180, step: 5, v: 80, fmt: (v) => fmtE(v) },
    { k: "x", l: "Forza del compratore nella trattativa", min: 0, max: 100, step: 5, v: 50, fmt: (v) => v + "%" }],
  run: ({ b, s, x }) => {
    if (b < s) return `<p class="note">Non c'è ZOPA: il massimo del compratore è sotto il minimo del venditore. Nessun accordo conviene a entrambi.</p>`;
    const price = b - (x / 100) * (b - s), X = (v) => 20 + (v / 200) * 360;
    const svg = `<svg class="dg" viewBox="0 0 400 70" role="img" aria-label="Zona di possibile accordo">`
      + `<line class="ln" x1="20" y1="40" x2="380" y2="40"/>`
      + `<rect class="t-acc" x="${X(s).toFixed(1)}" y="26" width="${(X(b) - X(s)).toFixed(1)}" height="28" rx="6"/>`
      + `<circle class="dot2" cx="${X(price).toFixed(1)}" cy="40" r="6"/>`
      + `<text class="sm" text-anchor="middle" x="${X(s).toFixed(1)}" y="18">${fmtN(s)} €</text>`
      + `<text class="sm" text-anchor="middle" x="${X(b).toFixed(1)}" y="18">${fmtN(b)} €</text></svg>`;
    return svg + simStats([["ZOPA", fmtE(s) + " – " + fmtE(b)], ["Prezzo probabile", fmtE(price)], ["Guadagno del compratore", fmtE(b - price)], ["Guadagno del venditore", fmtE(price - s)]]);
  }
});

SIMS.push({
  id: "tullock", m: "La competizione che spreca", t: "Quanto si spende per vincere?",
  intro: "Quando un premio va a uno solo tra molti concorrenti, e più si spende più si hanno possibilità di vincere, ognuno spende per superare gli altri. Il premio va a uno solo, ma tutti hanno speso: lo spreco cresce con il numero di concorrenti.",
  ctl: [
    { k: "n", l: "Concorrenti", min: 2, max: 50, step: 1, v: 5, fmt: (v) => v + "" },
    { k: "v", l: "Valore del premio", min: 100, max: 10000, step: 100, v: 1000, fmt: (v) => fmtE(v) }],
  run: ({ n, v }) => {
    const each = v * (n - 1) / (n * n), total = n * each, pts = [];
    for (let j = 2; j <= 50; j++) pts.push([j, v * (j - 1) / j]);
    return simChart([{ pts, c: "c1" }], { x0: 2, x1: 50, y0: 0, y1: v, hline: v, xl: "2 concorrenti", xr: "50 concorrenti", alt: "Spesa totale per il premio al crescere dei concorrenti" })
      + simStats([["Spesa di ciascuno", fmtE(each)], ["Spesa totale", fmtE(total)], ["Quota del premio bruciata", fmtP((n - 1) / n)]]);
  }
});
