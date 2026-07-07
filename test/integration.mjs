// Integration test: spins up the real server, connects 3 WebSocket clients,
// plays a complete game with random moves, and checks the hidden-info rules.
import { spawn } from "node:child_process";
import WebSocket from "ws";

const PORT = 3999;
const server = spawn("node", ["server/server.js"], { env: { ...process.env, PORT }, stdio: "pipe" });
await new Promise((res, rej) => {
  server.stdout.on("data", (d) => d.toString().includes("running") && res());
  server.on("error", rej);
  setTimeout(() => rej(new Error("server did not start")), 5000);
});

function client(name) {
  const ws = new WebSocket(`ws://localhost:${PORT}`);
  const c = { name, ws, state: null, lobby: null, joined: null, errors: [], queue: [] };
  ws.on("message", (raw) => {
    const msg = JSON.parse(raw);
    if (msg.type === "joined") c.joined = msg;
    if (msg.type === "lobby") c.lobby = msg;
    if (msg.type === "state") c.state = msg;
    if (msg.type === "error") c.errors.push(msg.message);
    c.queue.forEach((f) => f(msg));
  });
  c.send = (m) => ws.send(JSON.stringify(m));
  c.until = (pred, ms = 4000) => new Promise((res, rej) => {
    if (pred(c)) return res();
    const t = setTimeout(() => rej(new Error(`${name}: timeout waiting`)), ms);
    const f = () => { if (pred(c)) { clearTimeout(t); c.queue.splice(c.queue.indexOf(f), 1); res(); } };
    c.queue.push(f);
  });
  return new Promise((res) => ws.on("open", () => res(c)));
}

const A = await client("Alice"), B = await client("Bob"), C = await client("Cara");

A.send({ type: "create", name: "Alice" });
await A.until((c) => c.joined);
const code = A.joined.code;
B.send({ type: "join", code, name: "Bob" });
C.send({ type: "join", code, name: "Cara" });
await B.until((c) => c.joined);
await C.until((c) => c.joined);
await A.until((c) => c.lobby?.players.length === 3);
console.log("✓ lobby: 3 players in room", code);

// non-host cannot start
B.send({ type: "start" });
await B.until((c) => c.errors.length > 0);
console.log("✓ non-host start rejected:", B.errors[0]);

A.send({ type: "settings", numDetectives: 4, mrxChoice: A.joined.playerId });
await A.until((c) => c.lobby?.numDetectives === 4);
A.send({ type: "start" });
await Promise.all([A, B, C].map((c) => c.until((x) => x.state)));
console.log("✓ game started");

const clients = [A, B, C];
const xClient = clients.find((c) => c.state.you.role === "mrx");
const detClients = clients.filter((c) => c.state.you.role === "detective");
if (xClient !== A) throw new Error("mrxChoice not honored");
const pieceCount = detClients.reduce((n, c) => n + c.state.you.pieces.length, 0);
if (pieceCount !== 4) throw new Error(`expected 4 detective pieces, got ${pieceCount}`);
console.log(`✓ roles: ${xClient.name} is Mr. X; pieces split ${detClients.map((c) => c.state.you.pieces.length).join("+")}`);

// hidden info check helper
function checkHidden() {
  for (const c of detClients) {
    const v = c.state.view;
    if (v.phase === "over") continue;
    if (v.mrx.position !== null) throw new Error("detective can see Mr. X position!");
    for (const e of v.mrx.log) {
      if (!e.revealed && e.position !== null) throw new Error("hidden log entry leaked position");
      if (e.revealed && e.position === null) throw new Error("reveal round missing position");
    }
  }
}

// play a full game — wait for all clients to converge before each move
const sig = (c) => c.state ? `${c.state.view.round}|${c.state.view.phase}|${c.state.view.turnIndex}|${c.state.view.mrx.log.length}` : "none";
const converged = () => clients.every((c) => sig(c) === sig(clients[0]));
let moves = 0;
while (true) {
  for (let w = 0; !converged(); w++) {
    if (w > 200) throw new Error("clients never converged");
    await new Promise((r) => setTimeout(r, 20));
  }
  if (clients[0].state.view.phase === "over") break;
  checkHidden();
  const actor = clients.find((c) => c.state.validMoves && c.state.active?.playerId === c.state.you.playerId);
  if (!actor) throw new Error("no client has the turn after convergence");
  const before = sig(actor);
  const mv = actor.state.validMoves[Math.floor(Math.random() * actor.state.validMoves.length)];
  actor.send({ type: "move", move: mv });
  moves++;
  if (moves > 400) throw new Error("game did not terminate");
  await actor.until((c) => sig(c) !== before, 4000);
}
const result = A.state.view;
console.log(`✓ full game completed in ${moves} moves — winner: ${result.winner} (${result.winReason})`);

// after game over, everyone sees X's position and full log
for (const c of detClients) {
  if (c.state.view.mrx.position === null) throw new Error("post-game X position hidden");
  if (c.state.view.mrx.log.some((e) => e.position === null)) throw new Error("post-game log hidden");
}
console.log("✓ post-game reveal OK");

// cheating attempt: move out of turn
const cheater = detClients[0];
cheater.errors.length = 0;
cheater.send({ type: "move", move: { to: 1, ticket: "taxi" } });
await cheater.until((c) => c.errors.length > 0);
console.log("✓ out-of-turn move rejected:", cheater.errors[0]);

// reconnect test
const token = B.joined.token;
B.ws.close();
const B2 = await client("Bob2");
B2.send({ type: "rejoin", code, token });
await B2.until((c) => c.joined?.rejoined && c.state);
console.log("✓ reconnect with token restores game state");

console.log("\nALL INTEGRATION CHECKS PASSED");
server.kill();
process.exit(0);
