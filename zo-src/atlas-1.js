/* Atlante visivo, parte 1: aiuti per il disegno e le forme base.
   Ogni diagramma è un SVG con viewBox 400x240: si ridimensiona da solo in ogni schermo. */
let dgCur = "ah", dgSeq = 0;
const dgWrap = (text, max) => {
  const out = []; let cur = "";
  for (const w of String(text).split(" ")) {
    const next = cur ? cur + " " + w : w;
    if (cur && next.length > max) { out.push(cur); cur = w; } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
};
const dgText = (x, y, lines, cls = "", lh = 16) => {
  const y0 = y - (lines.length - 1) * lh / 2;
  return `<text${cls ? ` class="${cls}"` : ""} text-anchor="middle" x="${x}" y="${y0}">${lines.map((l, i) => `<tspan x="${x}" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join("")}</text>`;
};
const dgBox = (x, y, w, h, label, cls = "t-box", max = 18, lh = 16) =>
  `<rect class="${cls}" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="10"/>` + dgText(x, y, dgWrap(label, max), "", lh);
const dgEdge = (c, w, h, ux, uy) => {
  const t = Math.min(ux ? w / 2 / Math.abs(ux) : Infinity, uy ? h / 2 / Math.abs(uy) : Infinity);
  return [c[0] + ux * t, c[1] + uy * t];
};
/* Freccia dal bordo della scatola a al bordo della scatola b (centri e dimensioni dati). */
const dgArrow = (a, b, wa, ha, wb = wa, hb = ha) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
  const [x1, y1] = dgEdge(a, wa, ha, ux, uy), [x2, y2] = dgEdge(b, wb, hb, -ux, -uy), g = 4;
  return `<line class="ln" marker-end="url(#${dgCur})" x1="${(x1 + ux * g).toFixed(1)}" y1="${(y1 + uy * g).toFixed(1)}" x2="${(x2 - ux * g).toFixed(1)}" y2="${(y2 - uy * g).toFixed(1)}"/>`;
};
const dgDefs = () => `<defs><marker id="${dgCur}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path class="ah" d="M0 0L10 5L0 10z"/></marker></defs>`;

/* Forme base. Ogni funzione riceve le etichette e restituisce gli elementi SVG. */
const DG = {};

/* ciclo: passi in tondo, ultimo torna al primo */
DG.ciclo = (L) => {
  const n = L.length, w = 120, h = 54;
  const pts = L.map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [200 + 135 * Math.cos(a), 120 + 80 * Math.sin(a)]; });
  let s = "";
  for (let i = 0; i < n; i++) s += dgArrow(pts[i], pts[(i + 1) % n], w, h);
  pts.forEach((p, i) => { s += dgBox(p[0], p[1], w, h, L[i], i === 0 ? "t-acc" : "t-box", 15); });
  return s;
};

/* flusso: passi in sequenza; tre in fila, quattro a serpente, cinque o più in colonna */
DG.flusso = (L) => {
  const n = L.length; let P, w, h, max;
  if (n <= 3) { w = Math.min(124, (360 - (n - 1) * 24) / n); h = 80; max = Math.floor(w / 7.6); P = L.map((_, i) => [200 + (i - (n - 1) / 2) * (w + 24), 120]); }
  else if (n === 4) { w = 150; h = 62; max = 20; P = [[115, 62], [285, 62], [285, 178], [115, 178]]; }
  else { w = 280; h = 34; max = 40; const gap = (224 - n * h) / (n - 1); P = L.map((_, i) => [200, 8 + h / 2 + i * (h + gap)]); }
  let s = "";
  for (let i = 0; i < n - 1; i++) s += dgArrow(P[i], P[i + 1], w, h);
  P.forEach((p, i) => { s += dgBox(p[0], p[1], w, h, L[i], i === 0 ? "t-acc" : "t-box", max, 15); });
  return s;
};

/* scala: gradini che salgono, l'ultimo è il più alto */
DG.scala = (L) => {
  const n = L.length, bw = 360 / n, base = 230, small = n >= 6 ? "sm" : "";
  return L.map((t, i) => {
    const h = 44 + i * (168 / Math.max(1, n - 1)), x = 20 + i * bw;
    return `<rect class="${i === n - 1 ? "t-acc" : "t-box"}" x="${x + 3}" y="${base - h}" width="${bw - 6}" height="${h}" rx="6"/>`
      + dgText(x + bw / 2, base - h + 24, dgWrap(t, Math.max(6, Math.floor(bw / 8))), small, 15);
  }).join("");
};

/* imbuto: largo in alto, stretto in basso; il livello centrale è evidenziato */
DG.imbuto = (L) => {
  const n = L.length, band = 210 / n;
  return L.map((t, i) => {
    const w = 340 - i * (240 / Math.max(1, n - 1)), y = 14 + i * band, hh = band - 8;
    return `<rect class="${i === Math.floor(n / 2) ? "t-or" : "t-acc"}" x="${200 - w / 2}" y="${y}" width="${w}" height="${hh}" rx="8"/>`
      + dgText(200, y + hh / 2, dgWrap(t, Math.floor(w / 8)), "", 16);
  }).join("");
};

/* piramide: il messaggio sta in cima (stretto), le ragioni sotto (larghe) */
DG.piramide = (L) => {
  const n = L.length, band = 210 / n;
  return L.map((t, i) => {
    const w = 110 + i * (250 / Math.max(1, n - 1)), y = 15 + i * band, hh = band - 8;
    return `<rect class="${i === 0 ? "t-acc" : "t-box"}" x="${200 - w / 2}" y="${y}" width="${w}" height="${hh}" rx="8"/>`
      + dgText(200, y + hh / 2, dgWrap(t, Math.floor(w / 8)), "", 16);
  }).join("");
};

/* matrice 2x2: L = [alto-sinistra, alto-destra, basso-sinistra, basso-destra, asse x, asse y] */
DG.matrice = (L) => {
  const x0 = 62, x1 = 392, y0 = 14, y1 = 204, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const cell = (x, y, label) => `<rect class="t-box" x="${x + 3}" y="${y + 3}" width="${(x1 - x0) / 2 - 6}" height="${(y1 - y0) / 2 - 6}" rx="8"/>`
    + dgText((x + x + (x1 - x0) / 2) / 2, (y + y + (y1 - y0) / 2) / 2, dgWrap(label, 17), "", 16);
  return cell(x0, y0, L[0]) + cell(mx, y0, L[1]) + cell(x0, my, L[2]) + cell(mx, my, L[3])
    + `<text class="sm" text-anchor="middle" x="${(x0 + x1) / 2}" y="236">${esc(L[4] || "")}</text>`
    + `<text class="sm" text-anchor="middle" transform="translate(16 ${(y0 + y1) / 2}) rotate(-90)">${esc(L[5] || "")}</text>`;
};

/* bersaglio: cerchi concentrici; L[0] al centro, poi verso l'esterno. Le etichette stanno a destra, ognuna unita con una linea al suo anello */
DG.bersaglio = (L) => {
  const n = L.length, R = 96, cx = 108, cy = 122, X = 246, y0 = 34, y1 = 206, lh = 15, a = -40 * Math.PI / 180;
  let s = "";
  for (let k = n - 1; k >= 0; k--) s += `<circle class="${k === 0 ? "t-acc" : "t-box"}" cx="${cx}" cy="${cy}" r="${(R * (k + 1) / n).toFixed(1)}"/>`;
  for (let j = 0; j < n; j++) {
    const yl = n > 1 ? y0 + (n - 1 - j) * (y1 - y0) / (n - 1) : (y0 + y1) / 2;
    const m = j === 0 ? 0 : R * (2 * j + 1) / (2 * n);
    const ax = (cx + m * Math.cos(a)).toFixed(1), ay = (cy + m * Math.sin(a)).toFixed(1);
    const lines = dgWrap(L[j], 16), yb = yl - (lines.length - 1) * lh / 2 + 4;
    s += `<line class="ln" x1="${ax}" y1="${ay}" x2="${X}" y2="${yl}"/><circle class="dot" cx="${ax}" cy="${ay}" r="3"/>`
      + `<text x="${X + 5}" y="${yb}">${lines.map((l, i) => `<tspan x="${X + 5}" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join("")}</text>`;
  }
  return s;
};

/* contrasto: due lati a confronto; L[2] (facoltativa) è il legame tra loro */
DG.contrasto = (L) => {
  const c = L[2] || "vs", short = c.length <= 2;
  let s = `<rect class="t-acc" x="18" y="46" width="164" height="128" rx="12"/>` + dgText(100, 110, dgWrap(L[0], 19), "", 17)
    + `<rect class="t-or" x="218" y="46" width="164" height="128" rx="12"/>` + dgText(300, 110, dgWrap(L[1], 19), "", 17)
    + `<circle class="t-box" cx="200" cy="110" r="17"/><text class="sm" text-anchor="middle" x="200" y="115">${esc(short ? c : "vs")}</text>`;
  if (!short) s += dgText(200, 206, dgWrap(c, 30), "sm", 14);
  return s;
};

/* venn: due cerchi che si sovrappongono; L = [solo a sinistra, solo a destra, al centro] */
DG.venn = (L) => `<circle class="t-acc" cx="150" cy="120" r="92"/><circle class="t-or" cx="250" cy="120" r="92"/>`
  + dgText(104, 120, dgWrap(L[0], 13), "", 16) + dgText(296, 120, dgWrap(L[1], 13), "", 16) + dgText(200, 120, dgWrap(L[2] || "", 10), "", 15);

/* centro: un elemento al centro collegato a quelli intorno */
DG.centro = (L) => {
  const n = L.length - 1, rx = 138, ry = 84, w = 116, h = 46;
  const P = L.slice(1).map((_, i) => {
    const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [200 + rx * Math.cos(a), 120 + ry * Math.sin(a)];
  });
  return P.map((p) => `<line class="ln" x1="200" y1="120" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}"/>`).join("")
    + dgBox(200, 120, 120, 58, L[0], "t-acc", 16)
    + P.map((p, i) => dgBox(p[0], p[1], w, h, L[i + 1], "t-box", 15)).join("");
};
