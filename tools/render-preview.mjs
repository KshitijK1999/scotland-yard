// Renders a board preview SVG mirroring the client's drawing logic (shared city model).
// Usage: node tools/render-preview.mjs [london|mumbai] [out.svg]
import fs from "node:fs";
import { STATIONS, EDGES, BOARD_WIDTH, BOARD_HEIGHT } from "../shared/board.js";
import { MAPS } from "../shared/maps/index.js";
import { edgeCurve, buildCityModel } from "../shared/boardgeo.js";
import { landmarkSVG } from "../shared/landmarks.js";

const M = MAPS[process.argv[2] || "mumbai"];
const out = process.argv[3] || "/tmp/board-preview.svg";
const D = M.decor;
const VB = M.viewBox || { x: 0, y: 0, w: BOARD_WIDTH, h: BOARD_HEIGHT };
const COL = { taxi: M.modes.taxi.color, bus: M.modes.bus.color, underground: M.modes.underground.color, ferry: M.modes.ferry.color };
const W = M.railStyle
  ? { taxi: 4.4, bus: 5, underground: 6, ferry: 4 }
  : { taxi: 2.5, bus: 3.5, underground: 5, ferry: 4 };
const OFF = { underground: -5, bus: 4, taxi: 0, ferry: 0 };
const hubs = new Set(D?.hubs || []);
const p = [];
p.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VB.x} ${VB.y} ${VB.w} ${VB.h}">`);
p.push(`<rect x="${VB.x}" y="${VB.y}" width="${VB.w}" height="${VB.h}" fill="${M.boardBg}"/>`);
if (D) {
  p.push(`<path d="${D.landPath}" fill="none" stroke="#7fb0d4" stroke-width="16" opacity=".3"/>`);
  p.push(`<path d="${D.landPath}" fill="${D.landColor}" stroke="${D.landStroke}" stroke-width="3"/>`);
}

// ---- shared city model ----
const model = buildCityModel(M, VB);
if (model) {
  for (const g of D?.greens || []) p.push(`<path d="${g.path}" fill="#a9bd8f" stroke="#87a468" stroke-width="1.5"/>`);
  for (const q of model.parks) {
    const d = "M " + q.outline.map((pt) => pt.map((n) => n.toFixed(1)).join(",")).join(" L ") + " Z";
    p.push(`<path d="${d}" fill="#a5c185" stroke="#87a468" stroke-width="1.5"/>`);
  }
  for (const pt of model.paths) p.push(`<path d="${pt.d}" fill="none" stroke="#ece4cd" stroke-width="3"/>`);
  for (const [x1, y1, x2, y2] of model.lanes) p.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#efe7d2" stroke-width="7" stroke-linecap="round"/>`);
  for (const s of model.squares) p.push(`<rect x="${(s.x - s.s / 2).toFixed(1)}" y="${(s.y - s.s / 2).toFixed(1)}" width="${s.s.toFixed(1)}" height="${s.s.toFixed(1)}" fill="#a5c185" stroke="#87a468" stroke-width="1.2"/>`);
  for (const pd of model.ponds) p.push(`<ellipse cx="${pd.cx.toFixed(1)}" cy="${pd.cy.toFixed(1)}" rx="${pd.rx.toFixed(1)}" ry="${pd.ry.toFixed(1)}" fill="#6fa3c4" stroke="#54809c" stroke-width="1.2"/>`);
  for (const b of model.blocks) {
    p.push(`<g transform="translate(${b.x.toFixed(1)},${b.y.toFixed(1)}) rotate(${b.rot.toFixed(1)})">` +
      `<rect x="${(-b.w / 2).toFixed(1)}" y="${(-b.h / 2).toFixed(1)}" width="${b.w.toFixed(1)}" height="${b.h.toFixed(1)}" fill="${b.color}"/>` +
      `<rect x="${(-b.w / 2).toFixed(1)}" y="0" width="${b.w.toFixed(1)}" height="${(b.h / 2).toFixed(1)}" fill="rgba(90,70,45,.16)"/>` +
      `<rect x="${(-b.w / 2).toFixed(1)}" y="${(b.h / 2 - 2).toFixed(1)}" width="${b.w.toFixed(1)}" height="2" fill="rgba(90,70,45,.35)"/>` +
      `<rect x="${(b.w / 2 - 2).toFixed(1)}" y="${(-b.h / 2).toFixed(1)}" width="2" height="${b.h.toFixed(1)}" fill="rgba(90,70,45,.35)"/>` +
      `<line x1="${(-b.w / 2 + 2).toFixed(1)}" y1="0" x2="${(b.w / 2 - 2).toFixed(1)}" y2="0" stroke="rgba(60,45,25,.3)" stroke-width="1"/>` +
      (b.big ? `<rect x="${(-b.w / 2 + 1.2).toFixed(1)}" y="${(-b.h / 2 + 1.2).toFixed(1)}" width="${(b.w - 2.4).toFixed(1)}" height="${(b.h - 2.4).toFixed(1)}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.4"/>` : "") +
      (b.chim ? `<rect x="${(-b.w / 4 - 1).toFixed(1)}" y="${(-b.h / 4 - 1).toFixed(1)}" width="2.6" height="2.6" fill="rgba(70,50,30,.55)"/>` : "") +
      `</g>`);
  }
  for (const t of model.trees) {
    p.push(`<circle cx="${(t.x + 0.8).toFixed(1)}" cy="${(t.y + 0.8).toFixed(1)}" r="${t.r.toFixed(1)}" fill="rgba(60,90,40,.45)"/>` +
      `<circle cx="${t.x.toFixed(1)}" cy="${t.y.toFixed(1)}" r="${t.r.toFixed(1)}" fill="${t.dark ? "#5f8c48" : "#6f9c53"}"/>`);
  }
}
for (const q of M.fabric?.parks || []) {
  if (q.label) p.push(`<text x="${q.cx}" y="${q.cy + q.ry + 16}" fill="#5d7247" font-family="Georgia,serif" font-weight="700" font-size="13" letter-spacing="2" text-anchor="middle">${q.label}</text>`);
}
// green labels from decor
for (const g of D?.greens || []) {
  if (!g.label) continue;
  const words = g.label.text.split(" "), lh = (g.label.size || 15) + 4;
  words.forEach((w, i) =>
    p.push(`<text x="${g.label.x}" y="${g.label.y + i * lh - ((words.length - 1) * lh) / 2}" fill="#5d7247" font-family="Georgia,serif" font-weight="700" font-size="${g.label.size || 15}" letter-spacing="2" text-anchor="middle">${w}</text>`));
}
for (const l of D?.lakes || []) p.push(`<ellipse cx="${l.cx}" cy="${l.cy}" rx="${l.rx}" ry="${l.ry}" fill="${M.boardBg}" opacity=".9"/>`);
if (M.water) p.push(`<path d="${M.water.path}" fill="${D ? M.boardBg : "#4a7d9e"}" opacity="${D ? 1 : 0.55}" stroke="#8fb6cc" stroke-width="2.5" stroke-opacity=".6"/>`);
// bridges over water
for (const br of model?.bridges || []) {
  const d = "M " + br.pts.map((pt) => pt.map((n) => n.toFixed(1)).join(" ")).join(" L ");
  p.push(`<path d="${d}" stroke="#877c64" stroke-width="27" fill="none"/>`);
  p.push(`<path d="${d}" stroke="#ded3b4" stroke-width="22" fill="none"/>`);
}
// boats
for (const bt of model?.boats || []) {
  p.push(`<g transform="translate(${bt.x.toFixed(1)},${bt.y.toFixed(1)}) rotate(${bt.rot.toFixed(1)})" opacity=".9">` +
    `<rect x="${(-bt.len / 2).toFixed(1)}" y="-2.6" width="${bt.len.toFixed(1)}" height="5.2" rx="2.6" fill="#e9e4d8" stroke="#5b5142" stroke-width="1"/>` +
    `<rect x="${(-bt.len / 6).toFixed(1)}" y="-1.4" width="${(bt.len / 3).toFixed(1)}" height="2.8" rx="1.2" fill="#8a8073"/>` +
    `<line x1="${(-bt.len / 2 - 8).toFixed(1)}" y1="0" x2="${(-bt.len / 2 - 2.5).toFixed(1)}" y2="0" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/></g>`);
}
// waves
for (const wv of model?.waves || []) {
  p.push(`<path d="M ${(wv.x - wv.w).toFixed(1)} ${wv.y.toFixed(1)} q ${wv.w.toFixed(1)} -5 ${(wv.w * 2).toFixed(1)} 0" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.6" stroke-linecap="round"/>`);
}
// landmarks
for (const lm of D?.landmarks || []) {
  p.push(`<g transform="translate(${lm.x},${lm.y}) scale(${lm.scale || 1})" opacity=".95">${landmarkSVG(lm.type)}</g>`);
}
for (const L of [...(M.water?.labels || []), ...(D?.labels || [])]) {
  p.push(`<g transform="translate(${L.x},${L.y}) rotate(${L.rotate || 0})"><text fill="#cfe0ec" font-family="Georgia,serif" font-style="italic" font-size="${L.size || 26}" letter-spacing="3" opacity=".85">${L.text}</text></g>`);
}
if (D?.compass) {
  const { x, y, r } = D.compass;
  p.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#efe9d6" stroke-width="1.5" opacity=".8"/>`);
  p.push(`<path d="M ${x},${y - r + 4} L ${x + 5},${y} L ${x},${y + r - 4} L ${x - 5},${y} Z" fill="#efe9d6"/>`);
  p.push(`<text x="${x}" y="${y - r - 6}" fill="#efe9d6" font-size="14" font-weight="700" text-anchor="middle">N</text>`);
}
if (D?.cartouche) {
  const { x, y, w, h } = D.cartouche;
  p.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#f3ecd7" stroke="#8a7b57" stroke-width="2.5"/>`);
  p.push(`<text x="${x + w / 2}" y="${y + h / 2 + 6}" font-family="Georgia,serif" font-weight="800" font-size="32" fill="#2b2f38" text-anchor="middle">${M.title.toUpperCase()}</text>`);
}
// streets + routes (curved)
const casing = D ? "rgba(84,68,40,.4)" : "rgba(0,0,0,.55)";
const casingW = { underground: 8, bus: 6, taxi: 4.5, ferry: 7 };
if (D) for (const [a, b, t] of EDGES) { if (t !== "ferry") p.push(`<path d="${edgeCurve(a, b, 0).d}" fill="none" stroke="#f7f0df" stroke-width="19" stroke-linecap="round"/>`); }
for (const type of ["underground", "bus", "ferry", "taxi"]) {
  for (const [a, b, t] of EDGES) if (t === type) p.push(`<path d="${edgeCurve(a, b, OFF[t]).d}" fill="none" stroke="${casing}" stroke-width="${casingW[t]}" stroke-linecap="round"/>`);
  for (const [a, b, t] of EDGES) {
    if (t !== type) continue;
    p.push(`<path d="${edgeCurve(a, b, OFF[t]).d}" fill="none" stroke="${COL[t]}" stroke-width="${W[t]}" stroke-linecap="round"${t === "ferry" ? ` stroke-dasharray="10 7"` : ""}/>`);
    const tick = M.modes[t]?.tick;
    if (tick && M.railStyle) p.push(`<path d="${edgeCurve(a, b, OFF[t]).d}" fill="none" stroke="${tick}" stroke-width="${t === "underground" ? 2.2 : 1.8}" stroke-dasharray="8 8"/>`);
  }
}
// station lozenges with per-mode bands
p.push(`<defs><clipPath id="st-clip"><ellipse cx="0" cy="0" rx="16.5" ry="12.5"/></clipPath></defs>`);
const FERRY_STATIONS = new Set(EDGES.filter(([, , t]) => t === "ferry").flatMap(([a, b]) => [a, b]));
for (const [id, st] of Object.entries(STATIONS)) {
  const hasBus = st.types.includes("bus"), hasRail = st.types.includes("underground");
  const main = hasRail ? ["taxi", "underground", "bus"] : hasBus ? ["taxi", "bus"] : ["taxi"];
  const ferry = FERRY_STATIONS.has(+id);
  const mainH = ferry ? 19 : 25;
  const segs = main.map((m, i) => ({ c: COL[m], y: -12.5 + (i * mainH) / main.length, h: mainH / main.length + 0.4 }));
  if (ferry) segs.push({ c: COL.ferry, y: -12.5 + mainH, h: 6.4 });
  p.push(`<g transform="translate(${st.x},${st.y})">`);
  p.push(`<ellipse cx="0" cy="0" rx="19.5" ry="15.5" fill="#fdfaf0" stroke="rgba(0,0,0,.4)"/>`);
  p.push(`<g clip-path="url(#st-clip)">` + segs.map((s) =>
    `<rect x="-17" y="${s.y.toFixed(2)}" width="34" height="${s.h.toFixed(2)}" fill="${s.c}"/>`).join("") + `</g>`);
  p.push(`<ellipse cx="0" cy="0" rx="16.5" ry="12.5" fill="none" stroke="#3c382e" stroke-width="2.2"/>`);
  p.push(`<text x="0" y="4.5" font-size="13" font-weight="700" fill="#241f14" stroke="rgba(255,252,240,.9)" stroke-width="3" paint-order="stroke" text-anchor="middle" font-family="Georgia,serif">${id}</text>`);
  p.push(`</g>`);
  const nm = M.names?.[id] ?? "";
  if (hubs.has(+id) && nm) {
    const name = nm.toUpperCase(), w = name.length * 7.5 + 16;
    p.push(`<rect x="${st.x - w / 2}" y="${st.y + 22}" width="${w}" height="18" rx="3" fill="#1d2733" opacity=".93"/>`);
    p.push(`<text x="${st.x}" y="${st.y + 35}" fill="#f3f0e6" font-size="11" font-weight="800" text-anchor="middle" font-family="sans-serif">${name}</text>`);
  } else if (nm) {
    p.push(`<text x="${st.x}" y="${st.y + 31}" font-size="9.5" font-weight="600" fill="#3a4351" opacity=".85" text-anchor="middle" font-family="sans-serif">${nm}</text>`);
  }
}
// grid-referenced navy frame
if (M.frame && D) {
  const fw = 34;
  p.push(`<g>`);
  p.push(`<rect x="${VB.x}" y="${VB.y}" width="${VB.w}" height="${fw}" fill="#1e3450"/>`);
  p.push(`<rect x="${VB.x}" y="${VB.y + VB.h - fw}" width="${VB.w}" height="${fw}" fill="#1e3450"/>`);
  p.push(`<rect x="${VB.x}" y="${VB.y}" width="${fw}" height="${VB.h}" fill="#1e3450"/>`);
  p.push(`<rect x="${VB.x + VB.w - fw}" y="${VB.y}" width="${fw}" height="${VB.h}" fill="#1e3450"/>`);
  p.push(`<rect x="${VB.x + fw}" y="${VB.y + fw}" width="${VB.w - 2 * fw}" height="${VB.h - 2 * fw}" fill="none" stroke="#d8b45a" stroke-width="1.6" opacity=".8"/>`);
  const cell = 120;
  for (let i = 0; i * cell < VB.w - fw; i++) {
    const cx = VB.x + fw + i * cell + cell / 2;
    if (cx > VB.x + VB.w - fw) break;
    const ch = String.fromCharCode(65 + i);
    p.push(`<text x="${cx}" y="${VB.y + fw / 2 + 5}" fill="#d8b45a" font-size="14" font-weight="700" font-family="Georgia,serif" text-anchor="middle">${ch}</text>`);
    p.push(`<text x="${cx}" y="${VB.y + VB.h - fw / 2 + 5}" fill="#d8b45a" font-size="14" font-weight="700" font-family="Georgia,serif" text-anchor="middle">${ch}</text>`);
  }
  for (let i = 0; i * cell < VB.h - fw; i++) {
    const cy = VB.y + fw + i * cell + cell / 2 + 5;
    if (cy > VB.y + VB.h - fw) break;
    p.push(`<text x="${VB.x + fw / 2}" y="${cy}" fill="#d8b45a" font-size="14" font-weight="700" font-family="Georgia,serif" text-anchor="middle">${i + 1}</text>`);
    p.push(`<text x="${VB.x + VB.w - fw / 2}" y="${cy}" fill="#d8b45a" font-size="14" font-weight="700" font-family="Georgia,serif" text-anchor="middle">${i + 1}</text>`);
  }
  p.push(`</g>`);
}
p.push("</svg>");
fs.writeFileSync(out, p.join("\n"));
console.log("written", out, model ? `(blocks: ${model.blocks.length}, trees: ${model.trees.length}, bridges: ${model.bridges.length})` : "");
