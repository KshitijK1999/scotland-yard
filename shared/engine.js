// Scotland Yard game engine — pure logic, no I/O. Runs in Node and the browser.
// Full classic rules: 24 rounds, reveals at 3/8/13/18/24, black tickets,
// double moves, ferry (black ticket only), detectives' spent tickets go to Mr. X.

import { ADJACENCY, MRX_STARTS, DETECTIVE_STARTS } from "./board.js";

export const REVEAL_ROUNDS = [3, 8, 13, 18, 24];
export const MAX_ROUNDS = 24;
export const TICKETS = ["taxi", "bus", "underground", "black"];

export const MRX = "mrx";
export const DETECTIVES = "detectives";

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Mulberry32 — seedable RNG so games are reproducible in tests.
export function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Create a new game.
 * numDetectives: 3–5 (classic is 5).
 */
export function createGame({ numDetectives = 5, seed = Date.now() & 0xffffffff } = {}) {
  if (numDetectives < 3 || numDetectives > 5) throw new Error("numDetectives must be 3-5");
  const rng = makeRng(seed);
  const mrxPos = shuffle(MRX_STARTS, rng)[0];
  const detPositions = shuffle(DETECTIVE_STARTS, rng).slice(0, numDetectives);

  return {
    seed,
    round: 1,                 // Mr. X's upcoming/current move number (1..24)
    phase: MRX,               // "mrx" | "detectives" | "over"
    turnIndex: 0,             // whose detective turn during "detectives" phase
    winner: null,             // null | "mrx" | "detectives"
    winReason: null,
    mrx: {
      position: mrxPos,
      lastRevealed: null,     // last publicly known position
      tickets: { taxi: 4, bus: 3, underground: 3, black: numDetectives, double: 2 },
      log: [],                // [{round, ticket, position, revealed}]
      doubleMovesLeft: 0,     // >0 while a double move is in progress
    },
    detectives: detPositions.map((p, i) => ({
      id: i,
      position: p,
      tickets: { taxi: 10, bus: 8, underground: 4 },
    })),
  };
}

function detectivePositions(state) {
  return state.detectives.map((d) => d.position);
}

function connectionsFrom(pos) {
  return ADJACENCY[pos];
}

/** Valid moves for Mr. X: [{to, ticket}]. Excludes stations occupied by detectives. */
export function mrxValidMoves(state) {
  const moves = [];
  const occupied = new Set(detectivePositions(state));
  const adj = connectionsFrom(state.mrx.position);
  const t = state.mrx.tickets;
  for (const [mode, ticketNeeded] of [["taxi", "taxi"], ["bus", "bus"], ["underground", "underground"]]) {
    for (const to of adj[mode]) {
      if (occupied.has(to)) continue;
      if (t[ticketNeeded] > 0) moves.push({ to, ticket: ticketNeeded });
      if (t.black > 0) moves.push({ to, ticket: "black" });
    }
  }
  if (t.black > 0) {
    for (const to of adj.ferry) {
      if (!occupied.has(to)) moves.push({ to, ticket: "black" });
    }
  }
  return moves;
}

/** Whether Mr. X may start a double move right now. */
export function mrxCanDouble(state) {
  return (
    state.phase === MRX &&
    state.mrx.doubleMovesLeft === 0 &&
    state.mrx.tickets.double > 0 &&
    state.round < MAX_ROUNDS && // needs two log spaces
    mrxValidMoves(state).length > 0
  );
}

/** Valid moves for detective with index i: [{to, ticket}]. */
export function detectiveValidMoves(state, i) {
  const det = state.detectives[i];
  const occupied = new Set(detectivePositions(state));
  occupied.delete(det.position);
  const adj = connectionsFrom(det.position);
  const moves = [];
  for (const [mode, ticket] of [["taxi", "taxi"], ["bus", "bus"], ["underground", "underground"]]) {
    if (det.tickets[ticket] <= 0) continue;
    for (const to of adj[mode]) {
      if (!occupied.has(to)) moves.push({ to, ticket });
    }
  }
  return moves;
}

function isRevealRound(round) {
  return REVEAL_ROUNDS.includes(round);
}

function endGame(state, winner, reason) {
  state.phase = "over";
  state.winner = winner;
  state.winReason = reason;
}

function checkCapture(state) {
  if (detectivePositions(state).includes(state.mrx.position)) {
    endGame(state, DETECTIVES, "Mr. X was captured");
    return true;
  }
  return false;
}

/** Advance to detectives phase, or straight through if X is mid-double. */
function afterMrxMove(state) {
  if (checkCapture(state)) return;
  if (state.mrx.doubleMovesLeft > 0) {
    // still Mr. X's turn (second leg of double move)
    if (mrxValidMoves(state).length === 0) {
      // cornered mid-double: he cannot complete the move
      endGame(state, DETECTIVES, "Mr. X is cornered");
    }
    return;
  }
  state.phase = DETECTIVES;
  state.turnIndex = 0;
  skipStuckDetectives(state);
}

function skipStuckDetectives(state) {
  while (
    state.phase === DETECTIVES &&
    state.turnIndex < state.detectives.length &&
    detectiveValidMoves(state, state.turnIndex).length === 0
  ) {
    state.turnIndex++;
  }
  if (state.phase === DETECTIVES && state.turnIndex >= state.detectives.length) {
    endDetectivePhase(state);
  }
}

function endDetectivePhase(state) {
  // Round complete. Game over checks, then next round.
  if (state.round >= MAX_ROUNDS) {
    endGame(state, MRX, "Mr. X evaded capture for 24 rounds");
    return;
  }
  // if every detective is stuck for good (no tickets), Mr. X wins
  const anyMobile = state.detectives.some((_, i) => detectiveValidMoves(state, i).length > 0);
  if (!anyMobile) {
    endGame(state, MRX, "All detectives are stuck");
    return;
  }
  state.round++;
  state.phase = MRX;
  if (mrxValidMoves(state).length === 0) {
    endGame(state, DETECTIVES, "Mr. X is cornered");
  }
}

/**
 * Apply a move. actor: {role:"mrx"} or {role:"detective", index:i}
 * move for mrx: {to, ticket} or {double:true} to activate a double move.
 * move for detective: {to, ticket}.
 * Mutates and returns state. Throws on illegal moves.
 */
export function applyMove(state, actor, move) {
  if (state.phase === "over") throw new Error("game is over");

  if (actor.role === MRX) {
    if (state.phase !== MRX) throw new Error("not Mr. X's turn");

    if (move.double) {
      if (!mrxCanDouble(state)) throw new Error("double move not available");
      state.mrx.tickets.double--;
      state.mrx.doubleMovesLeft = 2;
      return state;
    }

    const legal = mrxValidMoves(state).some((m) => m.to === move.to && m.ticket === move.ticket);
    if (!legal) throw new Error(`illegal Mr. X move to ${move.to} via ${move.ticket}`);

    state.mrx.tickets[move.ticket]--;
    state.mrx.position = move.to;
    const revealed = isRevealRound(state.round);
    state.mrx.log.push({ round: state.round, ticket: move.ticket, position: move.to, revealed });
    if (revealed) state.mrx.lastRevealed = move.to;

    if (state.mrx.doubleMovesLeft > 0) {
      state.mrx.doubleMovesLeft--;
      if (state.mrx.doubleMovesLeft > 0) {
        // first leg done — round advances, X moves again immediately
        if (checkCapture(state)) return state;
        if (state.round >= MAX_ROUNDS) {
          // log full after first leg — double ends the game early
          endGame(state, MRX, "Mr. X evaded capture for 24 rounds");
          return state;
        }
        state.round++;
        afterMrxMove(state);
        return state;
      }
    }
    afterMrxMove(state);
    return state;
  }

  if (actor.role === "detective") {
    if (state.phase !== DETECTIVES) throw new Error("not the detectives' turn");
    if (actor.index !== state.turnIndex) throw new Error(`it is detective ${state.turnIndex}'s turn`);

    const legal = detectiveValidMoves(state, actor.index).some(
      (m) => m.to === move.to && m.ticket === move.ticket
    );
    if (!legal) throw new Error(`illegal detective move to ${move.to} via ${move.ticket}`);

    const det = state.detectives[actor.index];
    det.tickets[move.ticket]--;
    state.mrx.tickets[move.ticket]++; // spent tickets go to Mr. X (classic rule)
    det.position = move.to;

    if (checkCapture(state)) return state;

    state.turnIndex++;
    skipStuckDetectives(state);
    return state;
  }

  throw new Error("unknown actor role");
}

/**
 * Per-player filtered view. role: "mrx" | "detective" | "spectator".
 * Detectives never see Mr. X's true position unless revealed or game over.
 */
export function getView(state, role) {
  const over = state.phase === "over";
  const showX = role === MRX || over;
  return {
    round: state.round,
    phase: state.phase,
    turnIndex: state.turnIndex,
    winner: state.winner,
    winReason: state.winReason,
    revealRounds: REVEAL_ROUNDS,
    maxRounds: MAX_ROUNDS,
    mrx: {
      position: showX ? state.mrx.position : null,
      lastRevealed: state.mrx.lastRevealed,
      tickets: state.mrx.tickets,
      doubleMovesLeft: state.mrx.doubleMovesLeft,
      log: state.mrx.log.map((e) => ({
        round: e.round,
        ticket: e.ticket,
        revealed: e.revealed,
        position: showX || e.revealed ? e.position : null,
      })),
    },
    detectives: state.detectives.map((d) => ({
      id: d.id,
      position: d.position,
      tickets: d.tickets,
    })),
  };
}
