/* Atlante visivo, parte 2: le altre forme e la scelta della forma per ogni diagramma. */

/* curva: L[0] è il tipo di curva; con una curva le altre etichette sono annotazioni, con più curve sono la legenda */
DG.curva = (L) => {
  const shape = L[0], ann = L.slice(1), X0 = 34, X1 = 384, Y0 = 18, Y1 = 170;
  const px = (t) => X0 + t * (X1 - X0), py = (v) => Y1 - v * (Y1 - Y0);
  const g = (t, c, s) => Math.exp(-((t - c) ** 2) / (2 * s * s));
  const CURVES = {
    campana: [(t) => 0.75 * g(t, 0.5, 0.12)],
    coda: [(t) => 0.75 * g(t, 0.5, 0.09), (t) => 0.85 * (0.7 * g(t, 0.5, 0.09) + 0.3 * Math.exp(-Math.abs(t - 0.5) * 5))],
    perdita: [(t) => { const x = (t - 0.5) * 2; return x >= 0 ? 0.5 + 0.3 * x ** 0.8 : 0.5 - 0.45 * (-x) ** 0.6; }],
    barriera: [(t) => 0.12 + 0.12 * t + 0.62 * g(t, 0.5, 0.12), (t) => 0.12 + 0.12 * t + 0.3 * g(t, 0.5, 0.12)],
    equilibrio: [(t) => 0.12 + 3.2 * (t - 0.5) ** 2],
    salita: [(t) => 0.05 + 0.9 / (1 + Math.exp(-10 * (t - 0.5)))],
    kano: [(t) => 0.25 + 0.45 * (1 - Math.exp(-4 * t)), (t) => 0.1 + 0.8 * t, (t) => 0.05 + 0.85 * t ** 3],
    antifragile: [(t) => 0.85 - 0.6 * t, () => 0.5, (t) => 0.12 + 0.7 * t * t],
  };
  const fs = CURVES[shape] || CURVES.campana;
  let s = `<line class="fine" x1="${X0}" y1="${Y1}" x2="${X1}" y2="${Y1}"/><line class="fine" x1="${X0}" y1="${Y0}" x2="${X0}" y2="${Y1}"/>`;
  fs.forEach((f, k) => {
    const pts = Array.from({ length: 61 }, (_, i) => `${px(i / 60).toFixed(1)},${py(f(i / 60)).toFixed(1)}`).join(" ");
    s += `<polyline class="c${k + 1}" points="${pts}"/>`;
  });
  if (shape === "equilibrio") s += `<circle class="t-or" cx="${px(0.5)}" cy="${py(0.12)}" r="7"/>`;
  if (fs.length > 1) {
    ann.forEach((t, k) => {
      const y = 186 + k * 16;
      s += `<line class="c${k + 1}" x1="${X0}" y1="${y - 4}" x2="${X0 + 22}" y2="${y - 4}"/><text class="sm" x="${X0 + 30}" y="${y}">${esc(t)}</text>`;
    });
  } else {
    const POS = { campana: [[200, 36, "middle"], [92, 152, "start"]], perdita: [[300, 40, "middle"], [60, 60, "start"]],
      equilibrio: [[200, 130, "middle"], [200, 50, "middle"]], salita: [[200, 192, "middle"], [54, 40, "start"]] }[shape] || [];
    ann.forEach((t, k) => {
      const p = POS[k] || [200, 20 + 16 * k, "middle"];
      s += `<text class="sm" text-anchor="${p[2]}" x="${p[0]}" y="${p[1]}">${esc(t)}</text>`;
    });
  }
  return s;
};

/* linea: punti su una retta, etichette alternate sopra e sotto */
DG.linea = (L) => {
  const n = L.length, xs = L.map((_, i) => 60 + i * (280 / Math.max(1, n - 1)));
  let s = `<line class="ln" x1="30" y1="128" x2="372" y2="128"/>`;
  L.forEach((t, i) => {
    s += `<circle class="${i === n - 1 ? "dot2" : "dot"}" cx="${xs[i]}" cy="128" r="7"/>`;
    s += dgText(xs[i], i % 2 === 0 ? 88 : 180, dgWrap(t, n > 3 ? 12 : 14), "", 15);
  });
  return s;
};

/* colonne: una lavagna con una colonna per stato e le schede dentro */
DG.colonne = (L) => {
  const n = L.length, gap = 12, w = (360 - (n - 1) * gap) / n; let s = "";
  L.forEach((t, i) => {
    const x = 20 + i * (w + gap);
    s += `<rect class="t-acc" x="${x}" y="18" width="${w}" height="44" rx="10"/>` + dgText(x + w / 2, 40, dgWrap(t, Math.floor(w / 8)), "", 15);
    [0, 1, 2].forEach((k) => { s += `<rect class="t-box" x="${x + 6}" y="${76 + k * 46}" width="${w - 12}" height="34" rx="8"/>`; });
  });
  return s;
};

/* albero: una radice e le sue parti, collegate a gomito */
DG.albero = (L) => {
  const kids = L.slice(1), k = kids.length, w = Math.min(124, 360 / k - 10), h = 58;
  const xs = kids.map((_, i) => 200 + (i - (k - 1) / 2) * (360 / k));
  let s = "";
  xs.forEach((x) => { s += `<path class="ln" d="M200 66 V108 H${x.toFixed(1)} V121"/>`; });
  s += dgBox(200, 40, 150, 52, L[0], "t-acc", 22);
  kids.forEach((t, i) => { s += dgBox(xs[i], 150, w, h, t, "t-box", Math.floor(w / 8)); });
  return s;
};

/* triangolo: tre vertici che si richiamano l'un l'altro */
DG.triangolo = (L) => `<polygon class="tri" points="200,40 72,200 328,200"/>`
  + dgBox(200, 40, 132, 50, L[0], "t-acc", 20) + dgBox(72, 200, 132, 50, L[1], "t-box", 20) + dgBox(328, 200, 132, 50, L[2], "t-box", 20);

/* elenco: righe numerate, una per punto */
DG.elenco = (L) => {
  const n = L.length, rh = Math.min(44, 216 / n);
  return L.map((t, i) => {
    const y = 12 + i * rh, cy = y + rh / 2;
    return `<rect class="t-box" x="8" y="${y + 3}" width="384" height="${rh - 6}" rx="10"/>`
      + `<circle class="t-acc" cx="34" cy="${cy}" r="13"/><text class="num" text-anchor="middle" x="34" y="${cy + 5}">${i + 1}</text>`
      + `<text text-anchor="start" x="58" y="${cy + 5}">${esc(t)}</text>`;
  }).join("");
};

/* strati: livelli sovrapposti con buchi sfalsati, come il formaggio svizzero */
DG.strati = (L) => {
  const n = L.length, gap = 8, bh = (216 - (n - 1) * gap) / n;
  return L.map((t, i) => {
    const y = 12 + i * (bh + gap), mid = y + bh / 2;
    return `<rect class="${i % 2 ? "t-or" : "t-acc"}" x="18" y="${y}" width="364" height="${bh}" rx="10"/>`
      + `<text text-anchor="start" x="32" y="${mid + 5}">${esc(t)}</text>`
      + `<ellipse class="hole" cx="${262 + ((i * 47) % 70)}" cy="${mid}" rx="13" ry="${Math.min(10, bh / 2 - 4)}"/>`;
  }).join("");
};

/* formula: la formula in alto, poi le sue parti */
DG.formula = (L) => `<text class="fx" text-anchor="middle" x="200" y="58">${esc(L[0])}</text>`
  + L.slice(1).map((t, i) => `<text text-anchor="start" x="40" y="${100 + i * 30}">• ${esc(t)}</text>`).join("");

/* T: una barra in alto (ampiezza) e un gambo (profondità) */
DG.T = (L) => `<rect class="t-acc" x="36" y="16" width="328" height="64" rx="12"/>` + dgText(200, 48, dgWrap(L[0], 30), "", 16)
  + `<rect class="t-or" x="158" y="86" width="84" height="136" rx="12"/>` + dgText(200, 154, dgWrap(L[1], 10), "", 15);

/* rete: ogni elemento è collegato a tutti gli altri */
DG.rete = (L) => {
  const n = L.length, P = L.map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [200 + 140 * Math.cos(a), 120 + 84 * Math.sin(a)]; });
  let s = "";
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    s += `<line class="ln" x1="${P[i][0].toFixed(1)}" y1="${P[i][1].toFixed(1)}" x2="${P[j][0].toFixed(1)}" y2="${P[j][1].toFixed(1)}"/>`;
  }
  P.forEach((p, i) => { s += dgBox(p[0], p[1], 104, 40, L[i], i % 2 ? "t-box" : "t-acc", 13); });
  return s;
};

/* Un diagramma completo (SVG autonomo). entry = [titolo, forma, etichette] */
function diagramSVG(entry) {
  dgCur = "ah" + (++dgSeq);
  const draw = DG[entry[1]] || DG.elenco;
  return `<svg class="dg" viewBox="0 0 400 240" role="img" aria-label="${esc(entry[0])}">${dgDefs()}${draw(entry[2])}</svg>`;
}
