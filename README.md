# Breach: Night Shift

An original, browser-based top-down zombie survival game. Fight through escalating waves in **Cold Dock**, an open industrial arena with two offset entry gates. This is a standalone original game, not a reconstruction of another game's levels, artwork, characters, or code.

## Run locally

Requires Node.js 22.18+ (Node 24 recommended) and pnpm.

```bash
pnpm install
pnpm dev
```

Open the URL Vite prints (usually http://localhost:5173). No account, external assets, or game server required. The installed production build is entirely static.

```bash
pnpm test
pnpm build
pnpm preview
```

## Controls

| Key / action | Effect |
|---|---|
| WASD or arrow keys | Move |
| Mouse | Aim |
| Left click or Space | Fire (without mouse aim, Space auto-targets nearest enemy) |
| 1–4 | Select unlocked weapon |
| R | Reload (firing an empty magazine also reloads) |
| F | Deploy proximity charge |
| Esc | Pause / resume |

Touch devices have two virtual sticks for movement and aim/fire, and tappable weapon/charge controls. The desktop layout is the primary v1 experience.

- Walkers pursue and attack in melee; spitters keep their distance and fire acid.
- Four weapons unlock at waves 1, 2, 3 and 5. The sidearm has unlimited reserve.
- Enemies occasionally drop ammo or medical supplies. Proximity charges replenish between waves.
- Consecutive kills build the score multiplier. Your high score and sound setting are stored locally.

## Modular architecture

```text
src/
  core/
    types.ts        Data contracts (commands, plain state, snapshots, events)
    config.ts       Arena, fixed tick, weapon settings
    math.ts         Vector and collision helpers, seeded RNG
    players.ts      Movement, inventory, reload, charges
    enemies.ts      AI, targeting and attacks
    combat.ts       Projectiles, damage, scoring, pickups, explosions
    waves.ts        Spawn director and unlocks
    simulation.ts   Public createGame / step / snapshot
    index.ts        Shared core API
  client/
    input.ts        Keyboard, mouse and touch commands
    renderer.ts     Canvas 2D original procedural artwork and effects
    audio.ts        Procedural sound effects (Web Audio)
    session.ts      Local simulation adapter / future remote session boundary
    main.ts         Game loop, HUD, pause, persistence
    style.css       Responsive interface
tests/
  simulation.test.ts
```

The core requires no browser, Canvas, DOM, Web Audio, storage or network APIs. It advances exactly one fixed 60 Hz tick per call, accepts commands keyed by player ID, and has a seeded random generator. All authoritative state is JSON-serializable. Its events are consumed by the client for presentation only.

```ts
import { createGame, step, snapshot } from './src/core/index.ts';

const game = createGame(['player-1', 'player-2'], 12345);
step(game, new Map([
  ['player-1', { move: { x: 1, y: 0 }, aim: { x: 0, y: -1 }, fire: true, reload: false }],
]));
const state = snapshot(game); // serializable full state
```

## Future cooperative multiplayer

The simulation supports 1–5 players from initialization. The first release intentionally exposes only a local solo client. A future authoritative Node.js server can import the same core, own the simulation clock, validate and rate-limit client commands, and broadcast snapshots/events to clients. The browser will replace the local simulation driver with a networking adapter while keeping the input, rendering and audio layers.

Still needed for multiplayer: room/lobby and transport, joining/reconnection policy, snapshot protocol and bandwidth optimization, prediction/reconciliation, identity, security, and multiplayer playtesting. The current core does not claim to implement any of these network features.

## Static deployment

Serve `dist/` with any static HTTP server. Vite uses a relative base path so the production bundle can be served from a subdirectory or IPFS gateway. The development server is not intended for public production use.
