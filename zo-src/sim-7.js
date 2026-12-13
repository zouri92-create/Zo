/* Simulatori dell'Atlante, parte 7: giudizio, decisioni sociali e organizzazione. Stessi aiuti di sim-1.js. */

SIMS.push({
  id: "anchoring", m: "Euristica dell'ancoraggio", t: "Il primo numero conta davvero?", rand: true,
  intro: "Quando stimiamo un valore, il primo numero che sentiamo fa da ancora: le nostre stime si spostano verso di lui, anche se è casuale. Qui 200 persone stimano lo stesso valore dopo aver visto un'ancora diversa.",
  ctl: [
    { k: "a", l: "Numero che vedono prima (ancora)", min: 100, max: 5000, step: 100, v: 2000, fmt: (v) => fmtE(v) },
    { k: "w", l: "Quanto pesa l'ancora nella stima", min: 0, max: 90, step: 5, v: 40, fmt: (v) => v + "%" },
    { k: "s", l: "Variabilità dei giudizi", min: 0, max: 60, step: 5, v: 30, fmt: (v) => v + "%" }],
  run: ({ a, w, s }, st) => {
    const T = 1000, R = seeded(st.seed * 6151 + 29), N = 200, wt = w / 100, sd = s / 100;
    const est = [];
    for (let i = 0; i < N; i++) {
      est.push(Math.exp((1 - wt) * Math.log(T) + wt * Math.log(a) + sd * gauss(R)));
    }
    est.sort((x, y) => x - y);
    const med = est[Math.floor(N / 2)], top = Math.max(T, a, med);
    const pct = Math.round((med / T - 1) * 100) || 0;
    return simBars([["Valore vero", T / top, fmtE(T), ""], ["Ancora", a / top, fmtE(a), ""], ["Stima mediana", med / top, fmtE(med, 0), "o"]])
      + simStats([["Stima mediana delle persone", fmtE(med, 0)], ["Scostamento dal valore vero", (pct > 0 ? "+" : "") + fmtN(pct, 0) + "%"]]);
  }
});

SIMS.push({
  id: "satisficing", m: "Satisficing: una scelta abbastanza buona", t: "Quando smettere di cercare?", rand: true,
  intro: "Puoi cercare l'opzione perfetta, oppure fermarti alla prima che supera la soglia che ti basta. Chi si accontenta spende molto meno tempo, e spesso ottiene un risultato quasi uguale a quello di chi cerca in eterno.",
  ctl: [
    { k: "n", l: "Opzioni disponibili", min: 5, max: 200, step: 5, v: 50, fmt: (v) => v + "" },
    { k: "a", l: "Soglia che ti basta (su 100)", min: 50, max: 99, step: 1, v: 80, fmt: (v) => v + "" }],
  run: ({ n, a }, st) => {
    const R = seeded(st.seed * 8191 + 7), trials = 2000;
    let satSum = 0, satLook = 0, optSum = 0;
    for (let t = 0; t < trials; t++) {
      const qs = [];
      for (let i = 0; i < n; i++) qs.push(R() * 100);
      let chosen = null, looked = 0;
      for (let i = 0; i < n; i++) {
        looked++;
        if (qs[i] >= a) {
          chosen = qs[i];
          break;
        }
      }
      if (chosen === null) chosen = Math.max(...qs);
      satSum += chosen;
      satLook += looked;
      optSum += Math.max(...qs);
    }
    const sat = satSum / trials, opt = optSum / trials, look = satLook / trials;
    return simBars([["Qualità con la soglia", sat / 100, fmtN(sat, 1), ""], ["Qualità con la migliore", opt / 100, fmtN(opt, 1), "o"]])
      + simStats([["Opzioni esaminate con la soglia", fmtN(look, 1) + " su " + fmtN(n)], ["Opzioni esaminate da chi cerca la migliore", fmtN(n)]]);
  }
});

SIMS.push({
  id: "planning", m: "La fallacia della pianificazione", t: "Quanto ci mette davvero?",
  intro: "Quando pianifichiamo immaginiamo lo scenario migliore e sottovalutiamo i ritardi, come capita a quasi tutti i progetti. Il grafico mostra come la probabilità di rispettare i tempi dipenda da quanto è stato sottostimato il lavoro e dal margine che hai messo.",
  ctl: [
    { k: "m", l: "Ritardo tipico rispetto al piano", min: 1, max: 2, step: 0.05, v: 1.4, fmt: (v) => "×" + fmtN(v, 2) },
    { k: "b", l: "Margine aggiunto al piano", min: 0, max: 100, step: 5, v: 0, fmt: (v) => "+" + v + "%" }],
  run: ({ m, b }) => {
    const plan = 10, sig = 0.3, target = plan * (1 + b / 100), typical = plan * m;
    const prob = Phi((Math.log(target) - Math.log(typical)) / sig);
    const q90 = typical * Math.exp(1.2816 * sig);
    const pts = [];
    for (let j = 0; j <= 50; j++) {
      const mg = j * 2;
      pts.push([mg, 100 * Phi((Math.log(plan * (1 + mg / 100)) - Math.log(typical)) / sig)]);
    }
    return simChart([{ pts, c: "c1" }], { x0: 0, x1: 100, y0: 0, y1: 100, xl: "0% di margine", xr: "100% di margine", alt: "Probabilità di rispettare i tempi al crescere del margine" })
      + simStats([["Probabilità di finire in tempo", fmtP(prob, 0)], ["Durata tipica reale", fmtN(typical, 1) + " settimane"], ["Tempo per essere sicuri al 90%", fmtN(q90, 1) + " settimane"]])
      + `<p class="small muted">Piano: 10 settimane. Il ritardo segue una distribuzione con dispersione moderata.</p>`;
  }
});

SIMS.push({
  id: "silence", m: "La spirale del silenzio", t: "Chi parla e chi tace?", rand: true,
  intro: "Chi pensa di essere in minoranza tende a tacere, e così la maggioranza sembra ancora più forte. Ognuno guarda chi parla intorno a sé e decide se esprimersi. Il grafico mostra come l'opinione visibile si allontani da quella reale.",
  ctl: [
    { k: "p", l: "Quanti la pensano come la minoranza", min: 10, max: 50, step: 5, v: 30, fmt: (v) => v + "%" },
    { k: "c", l: "Coraggio medio di esprimersi", min: 10, max: 100, step: 5, v: 60, fmt: (v) => v + "%" }],
  run: ({ p, c }, st) => {
    const R = seeded(st.seed * 4099 + 13), N = 200, rounds = 15, S = 10, cour = c / 100;
    const op = [];
    for (let i = 0; i < N; i++) op.push(R() < p / 100 ? 0 : 1);
    const realMin = op.filter((o) => o === 0).length / N;
    let spk = new Array(N).fill(-1);
    const pts = [];
    let visLast = 0, silentLast = 0;
    for (let r = 1; r <= rounds; r++) {
      const next = new Array(N).fill(-1);
      for (let i = 0; i < N; i++) {
        let same = 0, seen = 0;
        for (let j = 0; j < S; j++) {
          const q = Math.floor(R() * N);
          if (spk[q] >= 0) {
            seen++;
            if (spk[q] === op[i]) same++;
          }
        }
        const support = (same + 1) / (seen + 2);
        next[i] = R() < cour * support ? op[i] : -1;
      }
      spk = next;
      const spoken = spk.filter((o) => o >= 0).length, minority = spk.filter((o) => o === 0).length;
      visLast = spoken ? minority / spoken : 0;
      silentLast = N - spoken;
      pts.push([r, 100 * visLast]);
    }
    return simChart([{ pts, c: "c1" }, { pts: [[1, 100 * realMin], [rounds, 100 * realMin]], c: "c3" }], { x0: 1, x1: rounds, y0: 0, y1: 100, xl: "1° giro", xr: rounds + " giri", alt: "Quota di minoranza visibile nei giri di conversazione" })
      + simStats([["Minoranza nella realtà", fmtP(realMin, 0)], ["Minoranza visibile nell'ultimo giro", fmtP(visLast, 0)], ["Persone che tacciono nell'ultimo giro", fmtP(silentLast / N, 0)]])
      + `<p class="small muted">Tratteggiata: la minoranza reale. Teal: la minoranza visibile in ogni giro.</p>`;
  }
});

SIMS.push({
  id: "diffusion", m: "Perché le cose si diffondono", t: "Quante persone raggiunge un'idea?",
  intro: "Un contenuto si diffonde se ogni persona che lo riceve lo passa ad abbastanza altre. Quante persone ne contagia una dipende da quante ne incontra, da quanto è facile che lo condivida e da quanto a lungo lo fa. Il modello è semplificato, come un'epidemia.",
  ctl: [
    { k: "c", l: "Persone con cui si entra in contatto al giorno", min: 1, max: 20, step: 1, v: 5, fmt: (v) => v + "" },
    { k: "p", l: "Probabilità di passarlo a ognuna", min: 1, max: 30, step: 1, v: 5, fmt: (v) => v + "%" },
    { k: "D", l: "Giorni in cui la persona lo condivide", min: 1, max: 30, step: 1, v: 7, fmt: (v) => v + " giorni" }],
  run: ({ c, p, D }) => {
    const N = 1000, beta = c * p / 100, gamma = 1 / D, dt = 0.1, steps = 1200;
    let S = N - 5, I = 5, Rr = 0, peak = I, peakDay = 0;
    const pi = [], pr = [];
    for (let i = 0; i <= steps; i++) {
      const t = i * dt;
      if (i % 10 === 0) {
        pi.push([t, I]);
        pr.push([t, Rr]);
      }
      if (I > peak) {
        peak = I;
        peakDay = t;
      }
      const newInf = beta * S * I / N * dt, rec = gamma * I * dt;
      S = Math.max(0, S - newInf);
      I = Math.max(0, I + newInf - rec);
      Rr += rec;
    }
    const R0 = beta * D;
    return simChart([{ pts: pi, c: "c2" }, { pts: pr, c: "c1" }], { x0: 0, x1: 120, y0: 0, y1: N, xl: "giorno 0", xr: "giorno 120", alt: "Persone attive e già raggiunte nel tempo" })
      + simStats([["Quante persone passa ognuno (R0)", fmtN(R0, 2)], ["Picco di persone attive nello stesso momento", fmtN(peak, 0)], ["Giorno del picco", fmtN(peakDay, 0)], ["Persone raggiunte in tutto", fmtN(Rr + I, 0)]])
      + `<p class="small muted">Arancio: persone che lo stanno condividendo. Teal: persone che hanno smesso. Su 1.000 persone.</p>`;
  }
});

SIMS.push({
  id: "checklist", m: "Le checklist", t: "Quanti errori eviti con una lista?",
  intro: "Anche chi sa fare bene il proprio lavoro dimentica un passo ogni tanto. Una checklist breve non sostituisce la competenza, ma riduce la probabilità di errore su ogni passo. Su molti passaggi, anche un piccolo errore per passo fa fallire una parte consistente dei compiti.",
  ctl: [
    { k: "n", l: "Passaggi del compito", min: 5, max: 50, step: 1, v: 20, fmt: (v) => v + "" },
    { k: "e", l: "Errore per ogni passaggio", min: 0.5, max: 10, step: 0.5, v: 2, fmt: (v) => fmtN(v, 1) + "%" },
    { k: "r", l: "Errori evitati con la checklist", min: 0, max: 90, step: 5, v: 60, fmt: (v) => v + "%" }],
  run: ({ n, e, r }) => {
    const q = e / 100, q2 = q * (1 - r / 100);
    const ok1 = Math.pow(1 - q, n), ok2 = Math.pow(1 - q2, n);
    const pts1 = [], pts2 = [];
    for (let j = 1; j <= 50; j++) {
      pts1.push([j, 100 * Math.pow(1 - q, j)]);
      pts2.push([j, 100 * Math.pow(1 - q2, j)]);
    }
    return simChart([{ pts: pts1, c: "c3" }, { pts: pts2, c: "c1" }], { x0: 1, x1: 50, y0: 0, y1: 100, xl: "1 passaggio", xr: "50 passaggi", alt: "Probabilità di completare il compito senza errori" })
      + simStats([["Compiti senza errori, senza checklist", fmtP(ok1, 0)], ["Compiti senza errori, con la checklist", fmtP(ok2, 0)], ["Compiti sbagliati in meno su 100", fmtN(100 * (ok2 - ok1), 0)]])
      + `<p class="small muted">Tratteggiata: senza checklist. Teal: con la checklist.</p>`;
  }
});

SIMS.push({
  id: "trust", m: "L'equazione della fiducia", t: "Quanto ti fidi di chi ti aiuta?",
  intro: "La fiducia cresce con la competenza, la coerenza e la vicinanza, e cala quando chi parla pensa soprattutto a sé. Nell'equazione proposta da Maister, Green e Galford il denominatore è l'autoreferenzialità: anche una grande competenza crolla se a contare è solo chi parla.",
  ctl: [
    { k: "c", l: "Credibilità (sa di cosa parla)", min: 1, max: 10, step: 1, v: 8, fmt: (v) => v + "" },
    { k: "r", l: "Affidabilità (fa ciò che dice)", min: 1, max: 10, step: 1, v: 7, fmt: (v) => v + "" },
    { k: "ii", l: "Intimità (ti senti al sicuro)", min: 1, max: 10, step: 1, v: 6, fmt: (v) => v + "" },
    { k: "s", l: "Autoreferenzialità (parla soprattutto di sé)", min: 1, max: 10, step: 1, v: 3, fmt: (v) => v + "" }],
  run: ({ c, r, ii, s }) => {
    const t = (c + r + ii) / s;
    return simBars([["Credibilità", c / 10, fmtN(c, 0) + "/10", ""], ["Affidabilità", r / 10, fmtN(r, 0) + "/10", ""], ["Intimità", ii / 10, fmtN(ii, 0) + "/10", ""], ["Autoreferenzialità", s / 10, fmtN(s, 0) + "/10", "o"]])
      + simStats([["Indice di fiducia", fmtN(t, 1)], ["Con autoreferenzialità 1, l'indice sarebbe", fmtN(c + r + ii, 1)]])
      + `<p class="small muted">Fiducia = (credibilità + affidabilità + intimità) ÷ autoreferenzialità.</p>`;
  }
});

SIMS.push({
  id: "kanban", m: "Kanban: rendere visibile il lavoro", t: "Quanto aspetta un compito?",
  intro: "Quando si tengono aperti troppi compiti insieme, ognuno impiega più tempo a essere completato: il lavoro si accumula e nulla finisce. Con un limite sui compiti in corso, ognuno esce prima. È la legge di Little: tempo = compiti aperti ÷ ritmo di completamento.",
  ctl: [
    { k: "L", l: "Compiti aperti insieme", min: 1, max: 30, step: 1, v: 8, fmt: (v) => v + "" },
    { k: "r", l: "Compiti completati a settimana", min: 1, max: 20, step: 1, v: 4, fmt: (v) => v + "" }],
  run: ({ L, r }) => {
    const W = (k) => k / r, pts = [];
    for (let k = 1; k <= 30; k++) pts.push([k, W(k)]);
    return simChart([{ pts, c: "c1" }], { x0: 1, x1: 30, y0: 0, y1: Math.ceil(W(30) / 2) * 2, xl: "1 compito", xr: "30 compiti aperti", alt: "Settimane per completare un compito al crescere dei compiti aperti" })
      + simStats([["Tempo per completare un compito", fmtN(W(L), 1) + " settimane"], ["Con il doppio dei compiti aperti", fmtN(W(2 * L), 1) + " settimane"], ["Con un limite di 3 compiti aperti", fmtN(W(3), 1) + " settimane"]]);
  }
});
