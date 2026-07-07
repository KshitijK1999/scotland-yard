# Scotland Yard — Online Multiplayer

The classic Scotland Yard board game, playable in the browser with friends. One player is the fugitive **Mr. X**, moving in secret across London; the others are detectives trying to corner him within 24 rounds.

## Quick start

```bash
npm install
npm start          # http://localhost:3000
```

Open the URL, create a room, share the 4-letter code. 2–6 players (1 Mr. X + up to 5 detectives; with fewer players, detective pieces are shared round-robin).

## Rules implemented (full classic)

- 199-station London board with taxi / bus / underground / ferry routes
- 24 rounds; Mr. X's position revealed on rounds **3, 8, 13, 18, 24**
- Tickets — detectives: 10 taxi, 8 bus, 4 underground; Mr. X: 4/3/3 plus black tickets (one per detective) and 2 double-move cards
- Detectives' spent tickets are handed to Mr. X
- Black tickets: travel by any route, including the Thames ferry
- Double move: Mr. X moves twice in one turn (consumes two log spaces)
- Detectives win by landing on Mr. X or cornering him; Mr. X wins by surviving all 24 rounds or if every detective is stuck

## Project layout

```
shared/board.js     board graph + coordinates (generated — do not edit)
shared/engine.js    game rules, pure logic, no I/O
server/server.js    HTTP static server + WebSocket rooms
client/index.html   single-file browser client (SVG board, lobby, chat)
data/*.txt          source board data
tools/build-board.mjs  regenerates shared/board.js from data/
test/               unit tests (npm test) + integration test (node test/integration.mjs)
```

## Maps

Two boards, selectable by the host in the lobby:

- **London — Classic**: numbered stations, taxi/bus/underground/ferry.
- **Mumbai Chase**: the same graph re-skinned as a vintage Mumbai city map — Arabian Sea and parchment land, Sanjay Gandhi National Park in green, Powai lake, railway-style Local Train lines, and name plates on the major junctions. Auto/Kaali-Peeli (yellow), BEST Bus (red), Local Train (blue), Launch (harbour ferry). All 199 stations carry real Mumbai locality names — Colaba bottom-left, Borivali–Thane along the top (the Ghodbunder arc), Navi Mumbai across Thane Creek. The launch route runs Gateway of India → Ferry Wharf → Vikhroli Jetty → Retibunder.

Because the Mumbai map is a pure overlay (identical stations, connections, tickets and reveal rounds — see `shared/maps/mumbai.js`), game balance is provably identical to the original board. New overlays only need a `names` table and a theme.

## Features

- Room codes, host settings (detective count, who plays Mr. X)
- Hidden information handled server-side — detectives' clients never receive Mr. X's position
- Automatic reconnect (session token in localStorage) — refresh mid-game and resume
- Pan/zoom map, click-to-move with ticket picker, Mr. X travel log, in-game chat
- Play-again from the same lobby

## Deploying to your website

The server is a single Node process (only dependency: `ws`).

- **Node hosting / VPS**: `PORT=80 node server/server.js` (or behind nginx with WebSocket proxying: `proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection "upgrade";`)
- **Render / Railway / Fly.io**: point at this repo, start command `npm start` — WebSockets work out of the box
- **Static-only hosting**: not sufficient alone; host the client statically and run the server piece on a free Node service, then change the WebSocket URL in `client/index.html` (`connect()`) to point at it

HTTPS note: the client auto-selects `wss://` when served over HTTPS.

## Board data

Station positions and connections from [AlexElvers/scotland-yard-data](https://github.com/AlexElvers/scotland-yard-data) (corrected community dataset of the original board).
