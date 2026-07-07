// Audits every message a detective client receives for Mr. X position leaks.
const { spawn } = require("child_process");
const s = spawn("node", ["server/server.js"], { env: { ...process.env, PORT: 3995 } });
setTimeout(async () => {
  const WebSocket = require("ws");
  const mk = () => new Promise((r) => { const w = new WebSocket("ws://localhost:3995"); w.msgs = []; w.on("message", (m) => w.msgs.push(JSON.parse(m))); w.on("open", () => r(w)); });
  const a = await mk(), b = await mk();
  const send = (w, m) => w.send(JSON.stringify(m));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  send(a, { type: "create", name: "A" }); await sleep(150);
  const code = a.msgs.find((m) => m.type === "joined").code;
  send(b, { type: "join", code, name: "B" }); await sleep(150);
  send(a, { type: "settings", mrxChoice: a.msgs.find((m) => m.type === "joined").playerId }); await sleep(100);
  send(a, { type: "start" }); await sleep(200);
  for (let i = 0; i < 40; i++) {
    for (const w of [a, b]) {
      const st = w.msgs.filter((m) => m.type === "state").pop();
      if (st && st.validMoves && st.active && st.active.playerId === st.you.playerId) {
        send(w, { type: "move", move: st.validMoves[0] });
      }
    }
    await sleep(60);
  }
  let leaks = 0, ghosts = 0, audited = 0;
  for (const m of b.msgs.filter((m) => m.type === "state")) {
    if (m.view.phase === "over") continue;
    audited++;
    if (m.view.mrx.position !== null) leaks++;
    for (const e of m.view.mrx.log) if (!e.revealed && e.position !== null) leaks++;
    if (m.view.mrx.lastRevealed !== null) ghosts++;
  }
  console.log("detective state messages audited:", audited);
  console.log("actual position leaks:", leaks, leaks === 0 ? "-- CLEAN, server never sent X position" : "-- REAL LEAK");
  console.log("messages carrying lastRevealed (ghost marker source):", ghosts);
  s.kill(); process.exit(leaks === 0 ? 0 : 1);
}, 700);
