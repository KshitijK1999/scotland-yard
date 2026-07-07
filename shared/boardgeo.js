// Shared board geometry + procedural city model.
// Used by BOTH the browser client (canvas renderer) and tools/render-preview.mjs
// (SVG renderer) so previews match the game exactly.
import { STATIONS, EDGES } from "./board.js";

export function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- curved edges ----------
export function edgeCurve(a, b, offset = 0) {
  const s = Math.min(a, b), t = Math.max(a, b);
  const A = STATIONS[s], B = STATIONS[t];
  const dx = B.x - A.x, dy = B.y - A.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const r = mulberry(s * 977 + t * 131)();
  const bow = (r - 0.5) * 2 * Math.min(20, len * 0.14);
  const ax = A.x + nx * offset, ay = A.y + ny * offset;
  const bx = B.x + nx * offset, by = B.y + ny * offset;
  const cx = (ax + bx) / 2 + nx * bow, cy = (ay + by) / 2 + ny * bow;
  const d = a === s ? `M ${ax} ${ay} Q ${cx} ${cy} ${bx} ${by}` : `M ${bx} ${by} Q ${cx} ${cy} ${ax} ${ay}`;
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10, v = 1 - u;
    pts.push([v * v * ax + 2 * v * u * cx + u * u * bx, v * v * ay + 2 * v * u * cy + u * u * by]);
  }
  return { d, pts };
}

// ---------- path helpers ----------
export function polygonize(d) {
  const nums = (s) => s.trim().split(/[\s,]+/).map(Number);
  const tokens = d.match(/[MLCZ][^MLCZ]*/gi) || [];
  const poly = [];
  let cur = [0, 0];
  for (const tk of tokens) {
    const cmd = tk[0].toUpperCase();
    const a = cmd === "Z" ? [] : nums(tk.slice(1));
    if (cmd === "M" || cmd === "L") {
      for (let i = 0; i < a.length; i += 2) { cur = [a[i], a[i + 1]]; poly.push(cur); }
    } else if (cmd === "C") {
      for (let i = 0; i < a.length; i += 6) {
        const [x1, y1, x2, y2, x3, y3] = a.slice(i, i + 6);
        const [x0, y0] = cur;
        for (let sp = 1; sp <= 8; sp++) {
          const u = sp / 8, v = 1 - u;
          poly.push([
            v * v * v * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3,
            v * v * v * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3,
          ]);
        }
        cur = [x3, y3];
      }
    }
  }
  return poly;
}

export function inPoly(poly, x, y) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}

// segment set with bbox-accelerated distance query
function segSet() {
  const segs = [];
  return {
    add(x1, y1, x2, y2) {
      segs.push([x1, y1, x2, y2, Math.min(x1, x2), Math.max(x1, x2), Math.min(y1, y2), Math.max(y1, y2)]);
    },
    near(x, y, r) {
      for (const [x1, y1, x2, y2, bx1, bx2, by1, by2] of segs) {
        if (x < bx1 - r || x > bx2 + r || y < by1 - r || y > by2 + r) continue;
        const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1;
        let u = ((x - x1) * dx + (y - y1) * dy) / L2; u = u < 0 ? 0 : u > 1 ? 1 : u;
        if ((x - (x1 + u * dx)) ** 2 + (y - (y1 + u * dy)) ** 2 < r * r) return true;
      }
      return false;
    },
    nearestAngle(x, y, maxR) {
      let best = maxR * maxR, ang = null;
      for (const [x1, y1, x2, y2, bx1, bx2, by1, by2] of segs) {
        if (x < bx1 - maxR || x > bx2 + maxR || y < by1 - maxR || y > by2 + maxR) continue;
        const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1;
        let u = ((x - x1) * dx + (y - y1) * dy) / L2; u = u < 0 ? 0 : u > 1 ? 1 : u;
        const d2 = (x - (x1 + u * dx)) ** 2 + (y - (y1 + u * dy)) ** 2;
        if (d2 < best) { best = d2; ang = Math.atan2(dy, dx); }
      }
      return ang;
    },
    segs,
  };
}

// ---------- the city model ----------
const PALETTE = ["#d9cdb8", "#cfc3ae", "#d7c2a8", "#c9bfae", "#dcc9b2", "#d3bcab", "#c6c2b4", "#d8cab9", "#d1bfa4", "#ccc0a6"];
const ACCENT = ["#8ba0bd", "#c09a93", "#a9b39a", "#9a8560"];

export function buildCityModel(theme, VB) {
  const F = theme.fabric, D = theme.decor;
  if (!F) return null;
  const rng = mulberry(F.seed || 7);
  const land = D?.landPath ? polygonize(D.landPath) : null;
  const water = theme.water ? polygonize(theme.water.path) : null;
  const greens = (D?.greens || []).map((g) => polygonize(g.path));
  const parks = F.parks || [];
  const HALF = 16;

  // game-route streets (curved)
  const routes = segSet();
  for (const [a, b, t] of EDGES) {
    if (t === "ferry") continue;
    const pts = edgeCurve(a, b).pts;
    for (let i = 0; i < pts.length - 1; i++) routes.add(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  }
  const sts = Object.values(STATIONS);
  const nearStation = (x, y, r) => sts.some((s) => (x - s.x) ** 2 + (y - s.y) ** 2 < r * r);
  const inPark = (x, y, pad = 0) => parks.some((q) => ((x - q.cx) / (q.rx + pad)) ** 2 + ((y - q.cy) / (q.ry + pad)) ** 2 < 1);
  const inGreen = (x, y) => greens.some((g) => inPoly(g, x, y));
  const onLand = (x, y) => (!land || inPoly(land, x, y)) && !(water && inPoly(water, x, y));

  const model = { lanes: [], blocks: [], trees: [], parks: [], ponds: [], paths: [], bridges: [], boats: [], squares: [], waves: [] };

  // ---- secondary lane network (minor streets buildings align to) ----
  const lanes = segSet();
  const laneStep = 78, ptStep = 52;
  for (let x0 = VB.x + laneStep / 2 + (rng() - 0.5) * 20; x0 < VB.x + VB.w; x0 += laneStep) {
    let prev = null, drift = (rng() - 0.5) * 30;
    for (let y = VB.y; y <= VB.y + VB.h; y += ptStep) {
      const px = x0 + drift + Math.sin(y * 0.011 + x0) * 14 + (rng() - 0.5) * 8;
      if (prev) lanes.add(prev[0], prev[1], px, y);
      prev = [px, y];
    }
  }
  for (let y0 = VB.y + laneStep / 2 + (rng() - 0.5) * 20; y0 < VB.y + VB.h; y0 += laneStep) {
    let prev = null, drift = (rng() - 0.5) * 30;
    for (let x = VB.x; x <= VB.x + VB.w; x += ptStep) {
      const py = y0 + drift + Math.sin(x * 0.012 + y0) * 14 + (rng() - 0.5) * 8;
      if (prev) lanes.add(prev[0], prev[1], x, py);
      prev = [x, py];
    }
  }
  // visible lane segments (skip water/parks/near routes)
  for (const [x1, y1, x2, y2] of lanes.segs) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    if (!onLand(mx, my) || inPark(mx, my, 4) || inGreen(mx, my) || routes.near(mx, my, HALF - 4)) continue;
    model.lanes.push([x1, y1, x2, y2]);
  }

  // ---- garden squares (small green pockets in the city) ----
  for (let i = 0; i < 90 && model.squares.length < 26; i++) {
    const x = VB.x + 30 + rng() * (VB.w - 60), y = VB.y + 30 + rng() * (VB.h - 60);
    if (!onLand(x, y) || inPark(x, y, 20) || inGreen(x, y) || nearStation(x, y, 42) || routes.near(x, y, HALF + 14) || lanes.near(x, y, 12)) continue;
    if (model.squares.some((s) => (x - s.x) ** 2 + (y - s.y) ** 2 < 130 ** 2)) continue;
    const s = 20 + rng() * 12;
    model.squares.push({ x, y, s });
    const n = 1 + (rng() * 3 | 0);
    for (let k = 0; k < n; k++) model.trees.push({ x: x + (rng() - 0.5) * s * 0.7, y: y + (rng() - 0.5) * s * 0.7, r: 3 + rng() * 2, dark: rng() < 0.3, park: true });
  }
  const inSquare = (x, y, pad = 0) => model.squares.some((s) => Math.abs(x - s.x) < s.s / 2 + pad && Math.abs(y - s.y) < s.s / 2 + pad);

  const buildable = (x, y) => onLand(x, y) && !inPark(x, y, 6) && !inGreen(x, y) && !inSquare(x, y, 5) && !nearStation(x, y, 27);

  // ---- pass 1: terraced buildings + avenue trees fronting the game routes ----
  for (const [a, b, t] of EDGES) {
    if (t === "ferry") continue;
    const pts = edgeCurve(a, b).pts;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const segLen = Math.hypot(x2 - x1, y2 - y1);
      const steps = Math.max(1, Math.round(segLen / 19));
      for (let sIdx = 0; sIdx < steps; sIdx++) {
        const u = (sIdx + 0.5) / steps;
        const px = x1 + (x2 - x1) * u, py = y1 + (y2 - y1) * u;
        const ang = Math.atan2(y2 - y1, x2 - x1);
        for (const side of [1, -1]) {
          if (rng() < 0.18) continue;
          const big = rng() < 0.045;
          const depth = big ? 19 + rng() * 6 : 11 + rng() * 6;
          const off = HALF + depth / 2 + 1.5 + rng() * 2.5;
          const bx = px + Math.cos(ang + (Math.PI / 2) * side) * off;
          const by = py + Math.sin(ang + (Math.PI / 2) * side) * off;
          if (!buildable(bx, by) || routes.near(bx, by, HALF - 3)) continue;
          if (rng() < 0.16) {
            model.trees.push({ x: bx, y: by, r: 3.2 + rng() * 1.8, dark: rng() < 0.3 });
            continue;
          }
          const w = big ? 24 + rng() * 9 : 13 + rng() * 8;
          const color = big ? ACCENT[(rng() * ACCENT.length) | 0] : PALETTE[(rng() * PALETTE.length) | 0];
          model.blocks.push({ x: bx, y: by, w, h: depth, rot: ang * (180 / Math.PI), color, big, chim: rng() < 0.3 });
        }
      }
    }
  }

  // ---- pass 2: packed interior blocks aligned to the lanes ----
  for (let gy = VB.y + 10; gy < VB.y + VB.h - 10; gy += 20) {
    for (let gx = VB.x + 10; gx < VB.x + VB.w - 10; gx += 20) {
      const x = gx + (rng() - 0.5) * 7, y = gy + (rng() - 0.5) * 7;
      if (!buildable(x, y) || routes.near(x, y, HALF + 9) || lanes.near(x, y, 7)) continue;
      if (rng() < 0.1) { model.trees.push({ x, y, r: 2.8 + rng() * 2, dark: rng() < 0.3 }); continue; }
      if (rng() < 0.06) continue;
      const angNear = lanes.nearestAngle(x, y, 46);
      const rot = angNear !== null ? angNear * (180 / Math.PI) + (rng() - 0.5) * 8 : (rng() - 0.5) * 24;
      const w = 12 + rng() * 8, h = 10 + rng() * 6;
      const color = rng() < 0.03 ? ACCENT[(rng() * ACCENT.length) | 0] : PALETTE[(rng() * PALETTE.length) | 0];
      model.blocks.push({ x, y, w, h, rot, color, chim: rng() < 0.25 });
    }
  }

  // ---- parks ----
  for (const q of parks) {
    const outline = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI * 2, wob = 1 + (rng() - 0.5) * 0.16;
      outline.push([q.cx + Math.cos(a) * q.rx * wob, q.cy + Math.sin(a) * q.ry * wob]);
    }
    model.parks.push({ outline, label: q.label, cx: q.cx, cy: q.cy, ry: q.ry });
    if (q.rx > 55 && rng() < 0.9) {
      model.ponds.push({ cx: q.cx + (rng() - 0.5) * q.rx * 0.5, cy: q.cy + (rng() - 0.5) * q.ry * 0.5, rx: q.rx * 0.3, ry: q.ry * 0.28 });
    }
    const p0 = [q.cx - q.rx * 0.9, q.cy + (rng() - 0.5) * q.ry];
    const p1 = [q.cx + (rng() - 0.5) * q.rx * 0.6, q.cy + (rng() - 0.5) * q.ry * 0.9];
    const p2 = [q.cx + q.rx * 0.9, q.cy + (rng() - 0.5) * q.ry];
    model.paths.push({ d: `M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}` });
    const count = Math.max(10, (q.rx * q.ry) / 160);
    for (let i = 0; i < count; i++) {
      const a = rng() * Math.PI * 2, rr = 0.3 + Math.sqrt(rng()) * 0.6;
      model.trees.push({ x: q.cx + Math.cos(a) * q.rx * rr, y: q.cy + Math.sin(a) * q.ry * rr, r: 3.5 + rng() * 2.5, dark: rng() < 0.3, park: true });
    }
  }

  // ---- forests ----
  greens.forEach((g) => {
    let placed = 0, tries = 0;
    while (placed < 110 && tries++ < 700) {
      const x = VB.x + rng() * VB.w, y = VB.y + rng() * VB.h;
      if (inPoly(g, x, y) && !routes.near(x, y, HALF) && !nearStation(x, y, 26)) {
        model.trees.push({ x, y, r: 3 + rng() * 2.8, dark: rng() < 0.35, park: true });
        placed++;
      }
    }
  });

  // ---- bridges ----
  if (water) {
    for (const [a, b, t] of EDGES) {
      if (t === "ferry") continue;
      const pts = edgeCurve(a, b).pts;
      let run = [];
      const runs = [];
      pts.forEach((p, i) => {
        if (inPoly(water, p[0], p[1])) run.push(i);
        else if (run.length) { runs.push(run); run = []; }
      });
      if (run.length) runs.push(run);
      for (const r of runs) {
        const i0 = Math.max(0, r[0] - 1), i1 = Math.min(pts.length - 1, r[r.length - 1] + 1);
        model.bridges.push({ pts: pts.slice(i0, i1 + 1) });
      }
    }
    // ---- boats on open water ----
    let tries = 0;
    while (model.boats.length < 10 && tries++ < 900) {
      const x = VB.x + rng() * VB.w, y = VB.y + rng() * VB.h;
      if (!inPoly(water, x, y)) continue;
      if (routes.near(x, y, 22)) continue; // keep clear of bridges
      if (model.boats.some((bt) => (x - bt.x) ** 2 + (y - bt.y) ** 2 < 65 ** 2)) continue;
      model.boats.push({ x, y, rot: rng() * 360, len: 13 + rng() * 8 });
    }
    // wave strokes on open water AND the outer sea (anywhere off-land)
    tries = 0;
    while (model.waves.length < 46 && tries++ < 1200) {
      const x = VB.x + 20 + rng() * (VB.w - 40), y = VB.y + 20 + rng() * (VB.h - 40);
      if (onLand(x, y)) continue;
      if (model.waves.some((w) => (x - w.x) ** 2 + (y - w.y) ** 2 < 70 ** 2)) continue;
      model.waves.push({ x, y, w: 7 + rng() * 6 });
    }
  }
  return model;
}
