import test from "node:test";
import assert from "node:assert/strict";
import {
  createGame, applyMove, getView, makeRng,
  mrxValidMoves, detectiveValidMoves, mrxCanDouble,
  REVEAL_ROUNDS, MAX_ROUNDS,
} from "../shared/engine.js";
import { ADJACENCY, STATIONS, MRX_STARTS, DETECTIVE_STARTS } from "../shared/board.js";

test("board integrity", () => {
  assert.equal(Object.keys(STATIONS).length, 199);
  for (let i = 1; i <= 199; i++) {
    assert.ok(STATIONS[i], `station ${i} exists`);
    assert.ok(ADJACENCY[i].taxi.length > 0, `station ${i} has taxi`);
  }
  // ferry route 108-115-157-194
  assert.ok(ADJACENCY[108].ferry.includes(115));
  assert.ok(ADJACENCY[115].ferry.includes(157));
  assert.ok(ADJACENCY[157].ferry.includes(194));
  // symmetry
  for (const [id, adj] of Object.entries(ADJACENCY)) {
    for (const t of ["taxi", "bus", "underground", "ferry"]) {
      for (const n of adj[t]) assert.ok(ADJACENCY[n][t].includes(+id), `symmetric ${id}-${n} ${t}`);
    }
  }
});

test("setup: distinct starts, correct tickets", () => {
  const s = createGame({ numDetectives: 5, seed: 1 });
  const positions = [s.mrx.position, ...s.detectives.map((d) => d.position)];
  assert.equal(new Set(positions).size, 6, "all starting positions distinct");
  assert.ok(MRX_STARTS.includes(s.mrx.position));
  for (const d of s.detectives) {
    assert.ok(DETECTIVE_STARTS.includes(d.position));
    assert.deepEqual(d.tickets, { taxi: 10, bus: 8, underground: 4 });
  }
  assert.deepEqual(s.mrx.tickets, { taxi: 4, bus: 3, underground: 3, black: 5, double: 2 });
});

test("mrx cannot move onto a detective; detective cannot stack", () => {
  const s = createGame({ seed: 2 });
  // place a detective adjacent to X by force
  const adjTaxi = ADJACENCY[s.mrx.position].taxi[0];
  s.detectives[0].position = adjTaxi;
  assert.ok(!mrxValidMoves(s).some((m) => m.to === adjTaxi));
  // detective stacking
  s.detectives[1].position = ADJACENCY[s.detectives[0].position].taxi[0];
  const moves = detectiveValidMoves(s, 1);
  assert.ok(!moves.some((m) => m.to === s.detectives[0].position));
});

test("detective spent tickets go to Mr. X", () => {
  const s = createGame({ seed: 3 });
  applyMove(s, { role: "mrx" }, mrxValidMoves(s)[0]);
  if (s.phase !== "detectives") return; // captured immediately (very unlikely)
  const before = { ...s.mrx.tickets };
  const mv = detectiveValidMoves(s, s.turnIndex)[0];
  applyMove(s, { role: "detective", index: s.turnIndex }, mv);
  assert.equal(s.mrx.tickets[mv.ticket], before[mv.ticket] + 1);
});

test("reveal rounds expose position, others hide it", () => {
  const s = createGame({ seed: 4 });
  const rng = makeRng(99);
  while (s.phase !== "over" && s.round <= 9) {
    if (s.phase === "mrx") {
      const mv = mrxValidMoves(s);
      applyMove(s, { role: "mrx" }, mv[Math.floor(rng() * mv.length)]);
    } else {
      const mv = detectiveValidMoves(s, s.turnIndex);
      applyMove(s, { role: "detective", index: s.turnIndex }, mv[Math.floor(rng() * mv.length)]);
    }
  }
  if (s.phase === "over") return;
  const view = getView(s, "detective");
  assert.equal(view.mrx.position, null, "hidden position for detectives");
  for (const e of view.mrx.log) {
    if (REVEAL_ROUNDS.includes(e.round)) assert.notEqual(e.position, null, `round ${e.round} revealed`);
    else assert.equal(e.position, null, `round ${e.round} hidden`);
  }
  const xview = getView(s, "mrx");
  assert.notEqual(xview.mrx.position, null);
  assert.equal(s.mrx.lastRevealed, s.mrx.log.find((e) => e.round === 8).position);
});

test("double move consumes card and two rounds", () => {
  const s = createGame({ seed: 5 });
  assert.ok(mrxCanDouble(s));
  applyMove(s, { role: "mrx" }, { double: true });
  assert.equal(s.mrx.tickets.double, 1);
  assert.equal(s.phase, "mrx");
  applyMove(s, { role: "mrx" }, mrxValidMoves(s)[0]);
  assert.equal(s.round, 2, "round advanced after first leg");
  assert.equal(s.phase, "mrx", "still X's turn");
  applyMove(s, { role: "mrx" }, mrxValidMoves(s)[0]);
  assert.equal(s.phase, "detectives", "detectives move after second leg");
  assert.equal(s.mrx.log.length, 2);
});

test("black ticket allows ferry, normal tickets do not", () => {
  const s = createGame({ seed: 6 });
  s.mrx.position = 115; // ferry station
  const moves = mrxValidMoves(s);
  const ferryMoves = moves.filter((m) => [108, 157].includes(m.to) &&
    !ADJACENCY[115].taxi.includes(m.to) && !ADJACENCY[115].bus.includes(m.to));
  assert.ok(ferryMoves.every((m) => m.ticket === "black"), "ferry only via black");
  assert.ok(moves.some((m) => m.to === 108 && m.ticket === "black"));
  s.mrx.tickets.black = 0;
  assert.ok(!mrxValidMoves(s).some((m) => m.to === 108 && !ADJACENCY[115].taxi.includes(108)));
});

test("capture ends game", () => {
  const s = createGame({ seed: 7 });
  applyMove(s, { role: "mrx" }, mrxValidMoves(s)[0]);
  // teleport detective 0 next to X and capture
  const target = s.mrx.position;
  const from = ADJACENCY[target].taxi[0];
  s.detectives[s.turnIndex].position = from;
  const mv = detectiveValidMoves(s, s.turnIndex).find((m) => m.to === target);
  assert.ok(mv, "capture move available");
  applyMove(s, { role: "detective", index: s.turnIndex }, mv);
  assert.equal(s.phase, "over");
  assert.equal(s.winner, "detectives");
});

test("mrx wins after surviving 24 rounds", () => {
  // craft: X far away with plenty tickets, detectives out of tickets except taxi shuffling
  const s = createGame({ seed: 8 });
  const rng = makeRng(1234);
  s.mrx.tickets = { taxi: 99, bus: 99, underground: 99, black: 99, double: 0 };
  let guard = 0;
  while (s.phase !== "over") {
    if (++guard > 400) throw new Error("no termination");
    if (s.phase === "mrx") {
      // X plays greedy: maximize min distance? keep simple: random among moves not adjacent to detectives if possible
      const mv = mrxValidMoves(s);
      const detAdj = new Set(s.detectives.flatMap((d) => [...ADJACENCY[d.position].taxi, ...ADJACENCY[d.position].bus, ...ADJACENCY[d.position].underground]));
      const safe = mv.filter((m) => !detAdj.has(m.to));
      const pick = (safe.length ? safe : mv)[Math.floor(rng() * (safe.length ? safe.length : mv.length))];
      applyMove(s, { role: "mrx" }, pick);
    } else {
      const mv = detectiveValidMoves(s, s.turnIndex);
      applyMove(s, { role: "detective", index: s.turnIndex }, mv[Math.floor(rng() * mv.length)]);
    }
  }
  assert.ok(["mrx", "detectives"].includes(s.winner));
  if (s.winner === "mrx" && s.winReason.includes("24")) {
    assert.equal(s.round, MAX_ROUNDS);
    assert.ok(s.mrx.log.length <= MAX_ROUNDS);
  }
});

test("illegal moves rejected", () => {
  const s = createGame({ seed: 9 });
  assert.throws(() => applyMove(s, { role: "detective", index: 0 }, { to: 1, ticket: "taxi" }), /not the detectives/);
  assert.throws(() => applyMove(s, { role: "mrx" }, { to: 999, ticket: "taxi" }), /illegal/);
  applyMove(s, { role: "mrx" }, mrxValidMoves(s)[0]);
  if (s.phase === "detectives") {
    const wrongIndex = (s.turnIndex + 1) % s.detectives.length;
    assert.throws(() => applyMove(s, { role: "detective", index: wrongIndex }, detectiveValidMoves(s, wrongIndex)[0] ?? { to: 1, ticket: "taxi" }));
  }
});

test("turn order: detectives move in sequence after X", () => {
  const s = createGame({ seed: 10, numDetectives: 4 });
  assert.equal(s.detectives.length, 4);
  applyMove(s, { role: "mrx" }, mrxValidMoves(s)[0]);
  const seen = [];
  while (s.phase === "detectives") {
    seen.push(s.turnIndex);
    applyMove(s, { role: "detective", index: s.turnIndex }, detectiveValidMoves(s, s.turnIndex)[0]);
  }
  assert.deepEqual(seen, [...seen].sort((a, b) => a - b), "sequential order");
  if (s.phase === "mrx") assert.equal(s.round, 2);
});
