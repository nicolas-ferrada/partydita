# Partydita

![Partydita](apps/client/public/og.png)

The app of **Partydita**: short games to play with friends, on Discord, in the browser, on phones and on Steam, from a 3D plaza. **[Play it at partydita.com](https://partydita.com)**, or as an Activity in a Discord call.

**Motto: works everywhere.** It has to run on as many platforms and devices as possible, a cheap phone inside Discord included. When in doubt between something flashier and something that runs on more devices, the second one wins.

## What it is

- **One strict TypeScript codebase for every platform:** today a Discord Activity and the browser, behind a `Platform` interface that the phone and Steam builds implement next. Friends on different platforms play in the same room.
- **A 3D plaza in Three.js** (WebGL2) where players gather and from which the games start. Without WebGL2, low on memory or on a hot device, it lowers its quality or falls back to a 2D view, and the games can always be played.
- **Nine games, each a Svelte 5 module** behind one `GameModule` contract: the Impostor, Hidden Word, Tutti Frutti, Trivia, Rate, Dilemma, 21, the Zapping and the awards. Adding a game doesn't touch the core.
- **An authoritative server.** Rules, timers, scores and secrets live on the server. The app shows the state and sends intents, and knows the server only through its typed API in `packages/protocol`, over HTTPS and a WebSocket.
- **For everyone at the table:** English and Spanish from day one, touch, mouse, keyboard and controller, an audience that votes, and a streamer mode that keeps the secrets that would break a game face down.

## How it is built

- **Layers that only depend downward:** `protocol` → `core` → `ui` → `game-kit` and `plaza` → `games/<id>` and `platform/<id>` → `apps/client`. A check enforces it on every PR, and platform-specific code lives only behind the `Platform` interface.
- **Budgets** ([`docs/architecture.md` § 6](docs/architecture.md#6-budgets-p)): the entry at 250.5 KB brotli at most, the plaza at 1.5 MB more, 30 fps with 30 avatars on the reference devices, and the first screen within 2.5 s on a throttled low-end phone. The reference devices are an old iPhone with iOS 15, a 4 GB Android tablet, a PC without a dedicated GPU, and Discord on desktop, Android and iPhone.
- **Checks on every PR:** types and lint, the unit tests, the layer check, the size budget, and the app in headless Chromium under Discord's CSP. Before every merge, an accessibility audit walks every screen state, and a performance soak fails on a memory leak.
- **The workflow** ([`AGENTS.md`](AGENTS.md#workflow)): the work comes in thresholds, each a milestone that ends with a manual test. Every PR has a ticket, acceptance criteria and an automated code review, and every decision is recorded with the alternatives it beat.

## Docs

- **What it is:** [`docs/product.md`](docs/product.md)
- **How it is built:** [`docs/architecture.md`](docs/architecture.md)
- **What was decided and why:** [`docs/decisions.md`](docs/decisions.md)
- **The plan, threshold by threshold:** [`docs/plan.md`](docs/plan.md)
- **What changed in each release:** [`CHANGELOG.md`](CHANGELOG.md)
- **Rules for anyone working in the repo, AI agents included:** [`AGENTS.md`](AGENTS.md)
- **Reporting a security issue:** [`SECURITY.md`](SECURITY.md)

## Running it

With Node 24: `npm install`, then `npm run dev`. The other commands are in [`AGENTS.md`](AGENTS.md#commands).

## License

The code is published to be read. All rights are reserved, and the name, logo and art of Partydita are not licensed for use ([`LICENSE`](LICENSE)).
