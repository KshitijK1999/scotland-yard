// Scotland Yard — game server.
// Serves the client as static files and runs rooms over WebSockets.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import {
  createGame, applyMove, getView,
  mrxValidMoves, detectiveValidMoves, mrxCanDouble, MRX,
} from "../shared/engine.js";

const PORT = process.env.PORT || 3000;
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

// ---------- static file server ----------
const MIME = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".ico": "image/x-icon",
};

const httpServer = http.createServer((req, res) => {
  let urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (urlPath === "/") urlPath = "/client/index.html";
  // only serve from client/ and shared/
  if (!urlPath.startsWith("/client/") && !urlPath.startsWith("/shared/")) {
    res.writeHead(404); res.end("not found"); return;
  }
  const file = path.join(ROOT, urlPath);
  if (!file.startsWith(ROOT) || file.includes("..")) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end("not found"); return; }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
});

// ---------- rooms ----------
const rooms = new Map(); // code -> room

function makeCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I/O to avoid confusion
  let code;
  do {
    code = Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join("");
  } while (rooms.has(code));
  return code;
}

function makeRoom(hostName, ws) {
  const room = {
    code: makeCode(),
    players: [],       // {id, name, token, ws, connected, role: null|"mrx"|"detective", pieces: []}
    hostId: null,
    numDetectives: 5,
    map: "london",       // "london" | "mumbai" — cosmetic overlay, same graph
    mrxChoice: "random", // "random" | playerId
    state: null,        // engine state once started
    lastActivity: Date.now(),
  };
  rooms.set(room.code, room);
  const p = addPlayer(room, hostName, ws);
  room.hostId = p.id;
  return { room, player: p };
}

function addPlayer(room, name, ws) {
  const p = {
    id: crypto.randomUUID().slice(0, 8),
    name: String(name || "Player").slice(0, 20),
    token: crypto.randomUUID(),
    ws, connected: true, role: null, pieces: [],
  };
  room.players.push(p);
  return p;
}

function send(ws, msg) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
}

function broadcastLobby(room) {
  const lobby = {
    type: "lobby",
    code: room.code,
    hostId: room.hostId,
    numDetectives: room.numDetectives,
    map: room.map,
    mrxChoice: room.mrxChoice,
    started: !!room.state,
    players: room.players.map((p) => ({
      id: p.id, name: p.name, connected: p.connected, role: p.role, pieces: p.pieces,
    })),
  };
  for (const p of room.players) send(p.ws, lobby);
}

function activeInfo(room) {
  const s = room.state;
  if (!s || s.phase === "over") return null;
  if (s.phase === MRX) {
    const p = room.players.find((x) => x.role === "mrx");
    return { playerId: p?.id, role: "mrx", pieceIndex: null };
  }
  const p = room.players.find((x) => x.role === "detective" && x.pieces.includes(s.turnIndex));
  return { playerId: p?.id, role: "detective", pieceIndex: s.turnIndex };
}

function broadcastState(room) {
  const s = room.state;
  if (!s) return;
  const active = activeInfo(room);
  for (const p of room.players) {
    const role = p.role === "mrx" ? "mrx" : "detective";
    const msg = {
      type: "state",
      view: getView(s, role),
      you: { playerId: p.id, role: p.role, pieces: p.pieces, name: p.name },
      active,
      validMoves: null,
      canDouble: false,
    };
    if (active && active.playerId === p.id) {
      if (active.role === "mrx") {
        msg.validMoves = mrxValidMoves(s);
        msg.canDouble = mrxCanDouble(s);
      } else {
        msg.validMoves = detectiveValidMoves(s, active.pieceIndex);
      }
    }
    send(p.ws, msg);
  }
}

function startGame(room) {
  const n = room.players.length;
  if (n < 2) throw new Error("need at least 2 players");
  // pick Mr. X
  let mrxPlayer;
  if (room.mrxChoice !== "random") mrxPlayer = room.players.find((p) => p.id === room.mrxChoice);
  if (!mrxPlayer) mrxPlayer = room.players[Math.floor(Math.random() * n)];
  const detPlayers = room.players.filter((p) => p !== mrxPlayer);
  const numDet = Math.max(room.numDetectives, detPlayers.length);
  if (numDet > 5) throw new Error("too many players: max 6 (1 Mr. X + 5 detectives)");

  for (const p of room.players) { p.role = null; p.pieces = []; }
  mrxPlayer.role = "mrx";
  detPlayers.forEach((p) => (p.role = "detective"));
  // distribute detective pieces round-robin
  for (let i = 0; i < numDet; i++) detPlayers[i % detPlayers.length].pieces.push(i);

  room.state = createGame({ numDetectives: numDet });
  broadcastLobby(room);
  broadcastState(room);
}

function handleMove(room, player, move) {
  const s = room.state;
  if (!s) throw new Error("game not started");
  const active = activeInfo(room);
  if (!active || active.playerId !== player.id) throw new Error("not your turn");
  const actor = active.role === "mrx" ? { role: "mrx" } : { role: "detective", index: active.pieceIndex };
  applyMove(s, actor, move);
  broadcastState(room);
}

// ---------- websocket wiring ----------
const wss = new WebSocketServer({ server: httpServer });

wss.on("connection", (ws) => {
  let room = null;
  let player = null;

  ws.on("message", (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    try {
      switch (msg.type) {
        case "create": {
          ({ room, player } = makeRoom(msg.name, ws));
          send(ws, { type: "joined", code: room.code, playerId: player.id, token: player.token });
          broadcastLobby(room);
          break;
        }
        case "join": {
          const r = rooms.get(String(msg.code || "").toUpperCase());
          if (!r) throw new Error("room not found");
          if (r.state) throw new Error("game already started — use the same browser to rejoin");
          if (r.players.length >= 6) throw new Error("room is full (6 players max)");
          room = r; player = addPlayer(r, msg.name, ws);
          send(ws, { type: "joined", code: room.code, playerId: player.id, token: player.token });
          broadcastLobby(room);
          break;
        }
        case "rejoin": {
          const r = rooms.get(String(msg.code || "").toUpperCase());
          if (!r) throw new Error("room not found");
          const p = r.players.find((x) => x.token === msg.token);
          if (!p) throw new Error("unknown player token");
          room = r; player = p;
          p.ws = ws; p.connected = true;
          send(ws, { type: "joined", code: room.code, playerId: p.id, token: p.token, rejoined: true });
          broadcastLobby(room);
          if (room.state) broadcastState(room);
          break;
        }
        case "settings": {
          if (!room || player.id !== room.hostId) throw new Error("host only");
          if (room.state && room.state.phase !== "over") throw new Error("game in progress");
          if (msg.numDetectives) room.numDetectives = Math.min(5, Math.max(3, +msg.numDetectives));
          if (msg.mrxChoice) room.mrxChoice = msg.mrxChoice;
          if (msg.map && ["london", "mumbai"].includes(msg.map)) room.map = msg.map;
          broadcastLobby(room);
          break;
        }
        case "start": {
          if (!room || player.id !== room.hostId) throw new Error("host only");
          if (room.state) throw new Error("already started");
          startGame(room);
          break;
        }
        case "move": {
          if (!room) throw new Error("not in a room");
          handleMove(room, player, msg.move);
          break;
        }
        case "again": {
          if (!room || player.id !== room.hostId) throw new Error("host only");
          if (room.state && room.state.phase !== "over") throw new Error("game in progress");
          startGame(room);
          break;
        }
        case "chat": {
          if (!room) break;
          const text = String(msg.text || "").slice(0, 300);
          if (!text.trim()) break;
          for (const p of room.players) send(p.ws, { type: "chat", from: player.name, text });
          break;
        }
      }
      if (room) room.lastActivity = Date.now();
    } catch (e) {
      send(ws, { type: "error", message: e.message });
    }
  });

  ws.on("close", () => {
    if (room && player) {
      player.connected = false;
      broadcastLobby(room);
    }
  });
});

// drop rooms idle for 6+ hours
setInterval(() => {
  const cutoff = Date.now() - 6 * 60 * 60 * 1000;
  for (const [code, r] of rooms) if (r.lastActivity < cutoff) rooms.delete(code);
}, 10 * 60 * 1000).unref();

httpServer.listen(PORT, () => {
  console.log(`Scotland Yard server running at http://localhost:${PORT}`);
});
