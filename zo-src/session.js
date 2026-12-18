/* ====================================================================
   La sessione di oggi: circa 10 minuti, una schermata alla volta.
   1. Ripasso: richiami a memoria i modelli già visti (è così che restano).
   2. Lezione (con una storia da ricordare), pratica o allenamento sul modello in corso.
   3. Missione: lo usi nella vita vera; la sera ZO chiede com'è andata.
   Ogni scelta segue ciò che funziona per ricordare: provare prima di leggere,
   collegare a un ricordo personale, richiamare invece di rileggere,
   scrivere una regola «quando… mi chiedo…», ripassare a intervalli crescenti.
   ==================================================================== */
const REV_MAX = 5;
const KIND = { lezione: "Lezione", pratica: "Pratica", allenamento: "Allenamento" };
const KIND_DESC = {
  lezione: "una storia da ricordare, l'idea, come riconoscerla e la tua regola",
  pratica: "la richiami a memoria, vai più a fondo e la usi su un caso tuo",
  allenamento: "la richiami, la riconosci in situazioni nuove",
};
const sessionsDone = (m) => S.prog[m.slug] | 0;
const kindOf = (m) => ["lezione", "pratica"][sessionsDone(m)] || "allenamento";
const isLast = (m) => sessionsDone(m) + 1 >= span();
const lc = (t) => String(t).replace(/^([A-ZÀ-Ý])(?=[a-zà-ÿ ])/, (c) => c.toLowerCase());
const rule = (m) => (S.rules[m.slug] ||= {});
const ruleText = (r) => `Quando ${lc(r.when)}, mi chiedo: «${String(r.ask).replace(/^«|»$/g, "")}»`;
function ruleHTML(m, label = "La tua regola") {
  const r = S.rules[m.slug]; if (!r || !r.when) return "";
  return `<div class="rule"><span class="eyebrow">${esc(label)}</span><p>${esc(ruleText(r))}</p></div>`;
}

function dayState() {
  if (!S.day || S.day.date !== today()) S.day = { date: today(), done: false, sessions: 0, missions: [], sera: null };
  return S.day;
}
function bumpStreak() {
  const st = S.streak; if (st.last === today()) return;
  st.n = st.last === addDays(today(), -1) ? (st.n | 0) + 1 : 1; st.last = today(); st.best = Math.max(st.best | 0, st.n);
}
const streakNow = () => (S.streak.last === today() || S.streak.last === addDays(today(), -1)) ? S.streak.n | 0 : 0;
/* Ripasso a tre livelli: «Lo sapevo» allunga l'intervallo, «Più o meno» lo mantiene, «Non lo ricordavo» lo riporta a domani. */
function grade3(slug, v) {
  if (v !== "quasi") return grade(slug, v === "si");
  const r = S.rev[slug]; if (!r) return; r.due = addDays(today(), INTERVALS[r.box]); r.n = (r.n | 0) + 1; save();
}
function markDone(m) {
  S.done[m.slug] = today(); if (S.current === m.slug) S.current = null; schedule(m.slug);
  const n = currentModel(); if (n && !S.startedAt[n.slug]) S.startedAt[n.slug] = today();
}

/* ---------- mattoncini delle schermate ---------- */
const actions = (label, hidden) => `<div class="actions" id="actions"${hidden ? " hidden" : ""}><button class="primary big" id="go">${esc(label)}</button></div>`;
function go(next, before) { $("#go").onclick = () => { if (before && before() === false) return; next(); }; }

function quizStep(tag, m, q, i, title, intro, onAnswer) {
  return { tag, run(el, next) {
    const items = [{ m, q, i }];
    el.innerHTML = `<h2>${esc(title)}</h2>${intro ? `<p class="muted">${esc(intro)}</p>` : ""}${quizHTML(items, "")}${actions("Avanti", true)}`;
    bindQuiz(items, (ok) => { onAnswer?.(ok === 1); $("#actions").hidden = false; $("#actions").scrollIntoView({ block: "nearest", behavior: "smooth" }); });
    go(next);
  } };
}
function whichStep(tag, m, k, onAnswer) {
  const ws = whichQuestions(m); const w = ws[k % ws.length];
  return quizStep(tag, m, w.q, w.i, "Quale modello?", "Una situazione reale: scegli il modello che ti aiuta.", onAnswer);
}
/* Richiamo a memoria: prima provi a ricordare, poi controlli. */
function recallStep(tag, m, onRate) {
  return { tag, run(el, next) {
    const r = S.rules[m.slug] || {};
    el.innerHTML = `<div class="recall"><span class="eyebrow">Ricordi?</span><h1>${esc(m.title)}</h1>
        <p class="muted">Cosa dice questo modello? Dillo a mente, con parole tue e un esempio. Poi controlla.</p></div>
      ${m.st ? `<div class="stack" id="hintBox"><button class="ghost small" id="hint" style="align-self:center">Non ti viene? Un indizio: la sua storia</button></div>` : ""}
      <div id="ans" class="stack" hidden>
        <div class="motto"><span class="eyebrow">L'idea</span><p>${esc(m.tag)}</p></div>
        ${ruleHTML(m)}
        ${r.es ? `<div class="note"><strong>Il tuo esempio:</strong> ${esc(r.es)}</div>` : ""}
        <p style="font-weight:600">Com'è andata?</p>
        <div class="fc-rate"><button data-r="no">Non lo ricordavo</button><button data-r="quasi">Più o meno</button><button data-r="si" class="primary">Lo sapevo</button></div>
      </div>
      <div class="actions" id="reveal"><button class="primary big" id="show">Mostra la risposta</button></div>`;
    $("#show").onclick = () => { $("#ans").hidden = false; $("#reveal").hidden = true; $("#hint")?.remove(); };
    $("#hint")?.addEventListener("click", () => { $("#hintBox").innerHTML = storyHTML(m, "Un indizio: la storia"); });
    el.querySelectorAll("[data-r]").forEach((b) => b.addEventListener("click", () => { onRate?.(b.dataset.r); next(); }));
  } };
}
/* Una storia vera (o una leggenda dichiarata come tale) prima della definizione: il concreto si ricorda meglio dell'astratto. */
function storyStep(tag, m) {
  return { tag, run(el, next) {
    el.innerHTML = `<span class="eyebrow">Una storia per ricordarlo</span><h1>${esc(m.title)}</h1>
      <div class="story"><p>${esc(m.st)}</p></div>
      <p class="hint">Le storie restano in mente più delle definizioni. Quando ripenserai a questo modello, parti dalla storia: l'idea verrà dietro.</p>${actions("Avanti")}`;
    go(next);
  } };
}
function ideaStep(tag, m) {
  return { tag, run(el, next) {
    el.innerHTML = `<span class="eyebrow">${esc(CATS[m.cat])}</span><h1>${esc(m.title)}</h1>
      <div class="motto"><span class="eyebrow">La frase da ricordare</span><p>${esc(m.tag)}</p></div>
      <p class="lead">${esc(m.sp)}</p>
      <p class="hint">Ripeti la frase ad alta voce, una volta. Dirla con la tua voce aiuta a fissarla.</p>${actions("Ho capito")}`;
    go(next);
  } };
}
function examplesStep(tag, m) {
  return { tag, run(el, next) {
    el.innerHTML = `<h2>Ti è mai capitato?</h2>
      <div class="ex">${m.es.map(([a, b]) => `<article><span class="eyebrow">${esc(a)}</span><p>${esc(b)}</p></article>`).join("")}</div>
      <label class="field" for="mine">Un esempio tuo, anche piccolo (facoltativo)<textarea id="mine" style="min-height:76px" placeholder="Mi è successo quando…">${esc(S.rules[m.slug]?.es || "")}</textarea></label>
      <p class="hint">Collegare un'idea a un tuo ricordo è il modo più forte per non dimenticarla. Te lo mostrerò nei ripassi.</p>${actions("Avanti")}`;
    go(next, () => { const t = $("#mine").value.trim().slice(0, 1000); if (t) { rule(m).es = t; save(); } });
  } };
}
function signalsStep(tag, m) {
  return { tag, run(el, next) {
    el.innerHTML = `<h2>Come lo riconosci</h2>
      <p class="muted">Tre segnali che ti dicono: «qui mi serve questo modello».</p>
      <div class="signals">${m.ri.map(([a, b], i) => `<article><b>${i + 1}</b><div><strong>${esc(a)}</strong><p class="muted">${esc(b)}</p></div></article>`).join("")}</div>
      <div class="trap"><span class="eyebrow">La trappola da evitare</span><p>${esc(m.er)}</p></div>${actions("Avanti")}`;
    go(next);
  } };
}
/* La regola «quando… mi chiedo…»: il ponte tra sapere una cosa e usarla davvero. */
function ruleStep(tag, m) {
  return { tag, run(el, next) {
    const r = rule(m); let when = r.when || m.ri[0][0]; let ask = r.ask || m.q[0];
    const own = !m.ri.some(([a]) => a === when);
    el.innerHTML = `<h2>La tua regola</h2>
      <p class="muted">Decidi adesso quando userai questo modello. Chi stabilisce in anticipo «quando succede X, faccio Y» lo applica molto più spesso.</p>
      <div class="field"><span>Quando noto…</span>
        <div class="pick" id="pWhen">${m.ri.map(([a]) => `<button data-v="${esc(a)}" aria-pressed="${a === when}">${esc(a)}</button>`).join("")}</div>
        <input type="text" id="whenOwn" aria-label="Oppure scrivi tu la situazione" placeholder="…oppure scrivi tu la situazione" value="${own ? esc(when) : ""}"></div>
      <div class="field"><span>…mi chiedo:</span>
        <div class="pick" id="pAsk">${m.q.map((a) => `<button data-v="${esc(a)}" aria-pressed="${a === ask}">${esc(a)}</button>`).join("")}</div></div>
      <div class="rule" id="preview"></div>${actions("Salva la mia regola")}`;
    const draw = () => { $("#preview").innerHTML = `<span class="eyebrow">Ecco la tua regola</span><p>${esc(ruleText({ when, ask }))}</p>`; };
    const press = (box, v) => box.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.v === v));
    $("#pWhen").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { when = b.dataset.v; $("#whenOwn").value = ""; press($("#pWhen"), when); draw(); }));
    $("#pAsk").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { ask = b.dataset.v; press($("#pAsk"), ask); draw(); }));
    $("#whenOwn").addEventListener("input", (e) => { const v = e.target.value.trim(); when = v || m.ri[0][0]; press($("#pWhen"), v ? null : when); draw(); });
    draw();
    go(next, () => { r.when = when.slice(0, 300); r.ask = ask; r.data = today(); save(); });
  } };
}
function deeperStep(tag, m) {
  return { tag, run(el, next) {
    el.innerHTML = `<h2>Più a fondo</h2>
      <div class="prose"><h3>Come funziona</h3><p>${esc(m.ap[0])}</p><h3>Come usarlo, e i suoi limiti</h3><p>${esc(m.ap[1])}</p></div>
      ${evHTML(m)}${actions("Avanti")}`;
    go(next);
  } };
}
function applyStep(tag, m) {
  return { tag, once: true, run(el, next) {
    const ask = S.rules[m.slug]?.ask || m.q[0];
    el.innerHTML = `<h2>Usalo su una cosa vera</h2>
      <p class="muted">Pensa a una situazione di questi giorni: lavoro, casa, soldi, una persona. Bastano due righe.</p>
      <label class="field" for="apSit">La situazione<textarea id="apSit" style="min-height:76px" placeholder="Es. Devo decidere se…"></textarea></label>
      <label class="field" for="apAns">${esc(ask)}<textarea id="apAns" style="min-height:76px"></textarea></label>
      <label class="field" for="apAct">Quindi farò…<input type="text" id="apAct" placeholder="Il primo passo, e quando"></label>
      <div class="actions"><button class="primary big" id="go">Salva nel diario e continua</button><button class="ghost" id="skip">Salta: oggi non mi viene in mente niente</button></div>`;
    $("#go").onclick = () => {
      const sit = $("#apSit").value.trim(); if (!sit) { toast("Scrivi la situazione, oppure salta."); return $("#apSit").focus(); }
      const ans = $("#apAns").value.trim().slice(0, 1500);
      S.journal.push({ id: Date.now().toString(36), slug: m.slug, data: today(), tipo: "scheda", testo: sit.slice(0, 2000), risposte: ans ? [[ask, ans]] : [], azione: $("#apAct").value.trim().slice(0, 1500) });
      save(); toast("Salvato nel diario"); next();
    };
    $("#skip").onclick = next;
  } };
}
function missionStep(tag, m) {
  const i = sessionsDone(m) % 3; const last = isLast(m);
  return { tag, run(el, next) {
    el.innerHTML = `<span class="eyebrow">Da portare con te oggi</span><h2>${esc(m.title)}</h2>
      <div class="motto"><p>${esc(m.tag)}</p></div>
      ${ruleHTML(m)}
      <div class="mission"><span class="eyebrow">La tua missione di oggi</span><p>${esc(m.ex[i])}</p></div>
      <p class="hint">Stasera ZO ti chiederà com'è andata.${last ? " Con questo passo il modello è completo: da domani entra nel ripasso, che te lo riproporrà dopo 1, 3, 7, 14, 30 e 60 giorni." : ""}</p>
      ${actions("Accetto la missione")}`;
    go(next, () => {
      const ds = dayState(); ds.missions.push({ slug: m.slug, i }); ds.sera = null;
      S.prog[m.slug] = sessionsDone(m) + 1; if (last) markDone(m); save();
    });
  } };
}

/* ---------- le tre sessioni di un modello ---------- */
function lessonSteps(m) {
  const T = "Lezione";
  return [
    quizStep(T, m, m.qz[0], 0, "Prima, prova a indovinare", "Non hai ancora letto niente: rispondi d'istinto. Provare prima, anche sbagliando, fa ricordare meglio la risposta giusta."),
    ...(m.st ? [storyStep(T, m)] : []), ideaStep(T, m), examplesStep(T, m), signalsStep(T, m),
    quizStep(T, m, m.qz[1], 1, "Verifica", "Una domanda per vedere se l'idea è chiara."),
    ruleStep(T, m), missionStep(T, m),
  ];
}
function practiceSteps(m) {
  const T = "Pratica";
  return [recallStep(T, m), deeperStep(T, m), whichStep(T, m, hash(m.slug)), applyStep(T, m), missionStep(T, m)];
}
function trainingSteps(m) {
  const T = "Allenamento"; const n = sessionsDone(m);
  return [recallStep(T, m), whichStep(T, m, n + 1), quizStep(T, m, m.qz[n % 2], n % 2, "Verifica", ""), missionStep(T, m)];
}
function reviewCard(m) {
  const n = S.rev[m.slug]?.n | 0;
  if (n % 2 === 0) return recallStep("Ripasso", m, (v) => grade3(m.slug, v));
  return whichStep("Ripasso", m, n >> 1, (ok) => grade3(m.slug, ok ? "si" : "no"));
}

/* ---------- il lettore: una schermata alla volta ---------- */
let SES = null;
function buildSession() {
  const ds = dayState();
  const due = ds.sessions ? [] : dueList().slice(0, REV_MAX); // il ripasso entra solo nella prima sessione del giorno
  const m = currentModel(); const kind = m && kindOf(m);
  const steps = due.map((slug) => reviewCard(BY[slug]));
  if (m) steps.push(...{ lezione: lessonSteps, pratica: practiceSteps, allenamento: trainingSteps }[kind](m));
  return { steps, idx: 0, m, kind, nrev: due.length, date: today(), over: false };
}
function renderSession() {
  if (!SES || SES.over || SES.date !== today()) SES = buildSession();
  if (!SES.steps.length) { location.hash = "piano"; return; }
  setTop(`<button class="iconbtn ghost" id="close" aria-label="Chiudi e torna a Oggi"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`);
  $("#close").onclick = () => { location.hash = "piano"; };
  $("#topRight").innerHTML = aiTopBtn(); /* il tutor AI anche durante la sessione */
  drawStep();
}
function drawStep() {
  window.scrollTo(0, 0);
  const s = SES.steps[SES.idx]; if (!s) return finishSession();
  /* Indietro: solo verso passi che si possono ripetere senza effetti (niente ripassi già valutati, niente diario già salvato). */
  const prev = SES.steps[SES.idx - 1];
  const back = prev && !prev.once && prev.tag !== "Ripasso" ? `<button class="ghost small" id="prevStep">← Indietro</button>` : "";
  app.innerHTML = `<div class="player">
    <div class="pbar" role="progressbar" aria-valuemin="0" aria-valuemax="${SES.steps.length}" aria-valuenow="${SES.idx}"><i style="width:${Math.round(SES.idx / SES.steps.length * 100)}%"></i></div>
    <div class="step-top"><span>${back}</span><span class="eyebrow" style="color:var(--muted)">${esc(s.tag)} · ${SES.idx + 1} di ${SES.steps.length}</span></div>
    <div class="stage" id="stage"></div></div>`;
  $("#prevStep")?.addEventListener("click", () => { SES.idx--; drawStep(); });
  s.run($("#stage"), () => { SES.idx++; drawStep(); });
}
function finishSession() {
  const ds = dayState(); ds.done = true; ds.sessions = (ds.sessions | 0) + 1; bumpStreak(); save();
  sysAuto("zo"); /* il sistema «La sessione di ZO», se c'è, si segna da solo */
  SES.over = true;
  const n = streakNow(); const mis = ds.missions[ds.missions.length - 1]; const mm = mis && BY[mis.slug];
  const colors = ["#f08a54", "#62c2b7", "#ffb48a", "#0f4c4a", "#aa4719"];
  app.innerHTML = `<div class="burst" aria-hidden="true">${Array.from({ length: 22 }, (_, k) => `<i style="left:${(k * 37) % 100}%;background:${colors[k % 5]};animation-delay:${(k % 7) * 0.08}s"></i>`).join("")}</div>
  <div class="player">
    <div class="pbar"><i style="width:100%"></i></div>
    <div class="recall"><span class="eyebrow">Sessione completata</span><h1>Fatto per oggi</h1>
      <p class="streak-big">${n} ${n === 1 ? "giorno" : "giorni"} di fila</p>
      <p class="muted">${SES.nrev ? `Hai ripassato ${SES.nrev} ${SES.nrev === 1 ? "modello" : "modelli"}. ` : ""}${SES.m ? `${KIND[SES.kind]} di «${esc(SES.m.title)}» fatta.` : ""}</p></div>
    ${mm ? `<div class="mission"><span class="eyebrow">La tua missione di oggi</span><p>${esc(mm.ex[mis.i])}</p></div>` : ""}
    <p class="hint">Domani ti aspetta la prossima sessione. Ripassare un po' ogni giorno funziona molto più che tanto in un giorno solo.</p>
    <div class="actions"><a class="btn primary big" href="#piano">Torna a Oggi</a></div>
  </div>`;
}

/* ---------- Oggi ---------- */
function renderPlan() {
  setTop();
  const ds = dayState(); const m = currentModel(); const due = dueList();
  if (m && !S.startedAt[m.slug]) { S.startedAt[m.slug] = today(); save(); }
  const st = streakNow(); const nrev = ds.sessions ? 0 : Math.min(due.length, REV_MAX);
  const kind = m && kindOf(m); const tot = span(); const step = m ? Math.min(sessionsDone(m) + 1, tot) : 0;
  const mins = nrev + (kind === "lezione" ? 8 : kind === "pratica" ? 6 : 4);
  const mis = ds.missions[ds.missions.length - 1]; const mm = mis && BY[mis.slug];
  const resume = SES && !SES.over && SES.date === today() && SES.idx > 0;
  const ess = m && ESSENTIAL_SET.has(m.slug) && S.order === "essenziale" ? ` · Essenziale ${ESSENTIAL.indexOf(m) + 1} di ${ESSENTIAL.length}` : "";
  const intro = !S.introSeen ? `<div class="sheet intro">
      <span class="eyebrow">Come funziona ZO</span>
      <h2>10 minuti al giorno, un modello alla volta</h2>
      <ol class="how">
        <li><strong>Ripassi.</strong> Richiami a memoria i modelli già visti, prima di guardare la risposta. È così che restano in testa.</li>
        <li><strong>Impari.</strong> Un modello nuovo in pochi passi: indovini, leggi una storia che lo fa ricordare, capisci l'idea, impari a riconoscerla e scrivi la tua regola.</li>
        <li><strong>Lo usi.</strong> Ogni sessione finisce con una missione da fare nella giornata. La sera mi dici com'è andata.</li>
      </ol>
      <p class="small muted">Ogni modello ha una lezione e una pratica, poi torna nel ripasso dopo 1, 3, 7, 14, 30 e 60 giorni.</p>
      <div><button id="introOk">Ho capito, cominciamo</button></div></div>` : "";

  const todo = m || nrev ? `<div class="hero">
      <span class="eyebrow">La tua sessione di oggi · circa ${Math.max(10, Math.round(mins / 5) * 5)} minuti</span>
      ${m ? `<h1>${esc(m.title)}</h1><p>${esc(m.tag)}</p>` : `<h1>Ripasso di oggi</h1><p>Hai completato il percorso: tieni vivi i modelli con il ripasso.</p>`}
      <ol class="plan">
        ${nrev ? `<li><strong>Ripasso</strong> · ${nrev} ${nrev === 1 ? "modello" : "modelli"} da richiamare a memoria</li>` : ""}
        ${m ? `<li><strong>${KIND[kind]}</strong> · ${KIND_DESC[kind]}</li><li><strong>Missione</strong> · da fare nella giornata</li>` : ""}
      </ol>
      ${m ? `<div class="days" aria-label="Giorno ${step} di ${tot}">${Array.from({ length: tot }, (_, k) => `<i class="${k < step ? "on" : ""}"></i>`).join("")}</div>
      <p class="small">Giorno ${step} di ${tot} su questo modello${ess}</p>` : ""}
      <button class="big" id="start">${resume ? "Riprendi da dove eri" : "Inizia"}</button>
    </div>` : `<div class="hero"><span class="eyebrow">Percorso completato</span><h1>Hai studiato tutti i modelli del piano</h1>
      <p>Oggi niente da ripassare. Continua con le flashcard; i modelli rari li trovi nella Biblioteca.</p></div>`;

  const sera = mm ? `<div class="sheet">
      <span class="eyebrow">La tua missione di oggi · ${esc(mm.title)}</span>
      <p style="font-size:1.08rem">${esc(mm.ex[mis.i])}</p>
      ${ruleHTML(mm)}
      ${ds.sera === "si" ? `<p class="ok-line">Fatto. Una volta usato davvero, un modello non si dimentica più.</p>`
        : ds.sera === "no" ? `<p class="muted">Va bene: la missione vale anche domani. Tienila in mente.</p>`
        : `<p style="font-weight:600">Stasera: l'hai fatta? Dove hai visto questo modello in azione?</p>
          <div class="row" id="seraBtns"><button class="primary" id="seraSi">Sì, l'ho fatta</button><button id="seraNo">Non ancora</button></div>
          <div id="seraBox" class="stack" hidden><textarea id="seraTxt" aria-label="Cosa è successo" placeholder="Oggi ho…"></textarea><div><button class="primary" id="seraSave">Salva nel diario</button></div></div>`}
    </div>` : "";

  app.innerHTML = `<div class="stack">
    ${S.nome || st ? `<div class="row" style="justify-content:space-between">${S.nome ? `<p class="muted">Ciao ${esc(S.nome)}.</p>` : "<span></span>"}
      ${st ? `<span class="streak" title="Giorni di fila con la sessione fatta">${FLAME} ${st} ${st === 1 ? "giorno" : "giorni"}</span>` : ""}</div>` : ""}
    ${intro}
    ${!intro && noProgress() ? `<a class="sheet" href="#percorso" style="display:block;text-decoration:none;color:inherit"><span class="eyebrow">Prima volta?</span><p><strong>Segui il percorso per chi parte da zero</strong>: sette modelli, uno alla volta, nell'ordine già pronto.</p></a>` : ""}
    ${intro ? "" : sysMattinoCard()}
    ${ds.done ? `<div class="hero"><span class="eyebrow">Oggi</span><h1>Fatto per oggi ✓</h1>
        <p>${st} ${st === 1 ? "giorno" : "giorni"} di fila${S.streak.best > st ? ` · il tuo record è ${S.streak.best}` : ""}. Ci vediamo domani.</p></div>${sera}` : todo}
    ${intro ? "" : objCard() + sysTodayCard() + sysSeraCard() + sysRevCard()}
  </div>
  <section class="block" style="margin-top:18px">
    ${ds.done && m ? `<button id="more" style="justify-content:center">Hai ancora tempo? ${KIND[kind]}: ${esc(m.title)}</button>` : ""}
    <a class="btn" href="#decisione" style="justify-content:center">Ho una decisione da prendere</a>
    <a class="btn" href="#regole" style="justify-content:center">Le mie regole · ${Object.values(S.rules).filter((r) => r.when).length}</a>
    <a class="btn" href="#sistemi" style="justify-content:center">I miei sistemi${sysActiveCount() ? ` · ${sysActiveCount()}` : ""}</a>
  </section>`;
  $("#introOk")?.addEventListener("click", () => { S.introSeen = true; save(); renderPlan(); });
  sysBind(renderPlan);
  $("#start")?.addEventListener("click", () => { if (!S.introSeen) { S.introSeen = true; save(); } location.hash = "sessione"; });
  $("#more")?.addEventListener("click", () => { SES = null; location.hash = "sessione"; });
  $("#seraSi")?.addEventListener("click", () => { $("#seraBtns").hidden = true; $("#seraBox").hidden = false; $("#seraTxt").focus(); });
  $("#seraNo")?.addEventListener("click", () => { ds.sera = "no"; save(); renderPlan(); });
  $("#seraSave")?.addEventListener("click", () => {
    const t = $("#seraTxt").value.trim().slice(0, 3000);
    S.journal.push({ id: Date.now().toString(36), slug: mm.slug, data: today(), tipo: "uso", testo: t || mm.ex[mis.i] });
    const a = S.ex[mm.slug] || [false, false, false]; a[mis.i] = true; S.ex[mm.slug] = a;
    ds.sera = "si"; save(); toast("Salvato nel diario"); renderPlan();
  });
}
const FLAME = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c1 3.5-1.5 5.5-3 7.5S6 13.5 6 15a6 6 0 0 0 12 0c0-2.2-1-4-2.2-5.4-.3 1.6-1.1 2.6-2.3 3 .8-3.6-.3-7.5-1.5-10.6z"/></svg>';

/* ---------- Le mie regole: il manuale personale ---------- */
function renderRules() {
  setTop(backBtn()); bindBack();
  const list = Object.entries(S.rules).filter(([s, r]) => BY[s] && r.when).sort((a, b) => (b[1].data || "").localeCompare(a[1].data || ""));
  app.innerHTML = `<div class="stack"><span class="eyebrow">Il tuo manuale</span><h1>Le mie regole</h1>
    <p class="muted">${list.length ? `${list.length === 1 ? "La regola che hai scritto" : `Le ${list.length} regole che hai scritto`}. Rileggile prima di una decisione importante: sono il tuo manuale personale per pensare meglio.`
      : "Qui raccogli le regole «quando… mi chiedo…» che scrivi alla fine di ogni lezione. Diventeranno il tuo manuale personale."}</p>
    <div class="stack">${list.map(([s, r]) => `<a class="rule" href="#m-${s}"><span class="eyebrow">${esc(BY[s].title)}</span><p>${esc(ruleText(r))}</p>${r.es ? `<p class="small muted">Il tuo esempio: ${esc(r.es)}</p>` : ""}</a>`).join("")}</div></div>`;
}

/* ---------- Padronanza: quando un modello è davvero tuo ---------- */
function mastery() {
  const used = new Set(S.journal.filter((e) => ["uso", "scheda", "decisione"].includes(e.tipo)).flatMap((e) => e.slug ? [e.slug] : e.modelli || []));
  const studied = MODELS.filter((m) => S.prog[m.slug] || S.done[m.slug]);
  const box = (m) => S.rev[m.slug]?.box | 0;
  return {
    studied: studied.length,
    remembered: studied.filter((m) => box(m) >= 2).length,
    used: studied.filter((m) => used.has(m.slug)).length,
    mastered: studied.filter((m) => box(m) >= 3 && used.has(m.slug)).length,
  };
}

/* ---------- boot ---------- */
load();
window.addEventListener("hashchange", route);
route();
