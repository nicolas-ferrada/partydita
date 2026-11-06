# Architecture

**Marks:** **[M]** measured or verified · **[P]** proposal, to be validated in T0 · **[I]** inference.

## 1. Stack

- **Strict TypeScript, with Vite.**
- **Three.js for the plaza,** with the WebGL2 renderer [M]:
  - WebGL2 is on ~99% of phones;
  - WebGPU can't be a requirement, because ~27% of Android devices lack it.
- **UI in HTML and CSS.** That way the app gets the system keyboard, accents and the browser's accessibility, which matter in typing games. The UI framework is still to be decided (`decisions.md`).
- **Packaging** [P]:
  - Capacitor for Android and iOS;
  - Electron for Steam (Windows and, later, Linux and Steam Deck).
- **The server** is authoritative and lives elsewhere. The app knows only its API, over HTTPS and a WebSocket with JSON messages, as defined in `packages/protocol` (`AGENTS.md`, rule 2).

## 2. Layers

The layers and their dependency rules are in `AGENTS.md` § Layers, and an automated check enforces them on every PR. The order, from the bottom up:
1. `protocol`
2. `core`
3. `ui`
4. `game-kit` and `plaza`
5. `games/<id>` and `platform/<id>`
6. `apps/client`

## 3. Contracts

### 3.1 `Platform` (in `core`)

It is what each platform offers. Any capability can come back as "unavailable", and nobody asks which platform the app runs on: they ask whether the capability exists.

- **Identity:** the login and the session token for the server.
- **Invite and share.**
- **Local storage** on the device, for preferences only.
- **Lifecycle:** pause, return to the foreground and close.
- **On-screen keyboard,** for the Steam Deck controller.
- **Thermal state,** to lower the quality: Discord reports it on Android.
- **Purchases,** later.

**Implementations:** `web` and `discord` from day one, then `capacitor` and `electron`.

### 3.2 `GameModule` (in `game-kit`)

A game declares:

- **Its id and its texts,** as translation keys.
- **How to load,** with a deferred import: a game adds nothing to the entry.
- **`mount(container, ctx)` and `unmount()`.** The context gives it:
  - the public state and its player's private view;
  - a function to send intents;
  - the translations;
  - the platform capabilities it may use;
  - the cues for the plaza [P]: who each player points at, and the end-of-round moment, requested by name from the catalog of moments (reveal someone, celebrate, tie). The app passes them to the plaza. A game never imports the plaza or Three.js, and when the plaza is hidden or has fallen back to 2D, the cues are ignored or shown in 2D.
- **What it needs:** the minimum number of players, and whether it supports an audience and stream mode.

### 3.3 Protocol (`packages/protocol`)

- **Content:** the server's API as the app consumes it: the types and the validation of every request, message and error code.
- **Changes:** an API change is agreed with the server before it lands here.
- **Validation:** everything that arrives from the server is validated before it is used.

## 4. Loading

1. **The entry:** a minimal shell, without the plaza, interactive as soon as possible.
2. **The plaza:** its code, models and textures download after the first frame.
3. **Each game:** loads when its table opens.

## 5. Quality and fallback

- **Plaza quality levels** (high, medium and low), picked per device and adjusted live:
  - dynamic resolution;
  - optional shadows and outlines;
  - fewer visible avatars.
- **During a game** [P]:
  - with the strip visible, the plaza renders only when something changes;
  - with the plaza hidden, it renders nothing;
  - on slow devices, the plaza starts hidden.
- **3D portraits** are images rendered once, when the player changes their character, not live 3D [P]. Storing the chosen character needs a new field in the API [I].
- **Without WebGL2, or if 3D fails,** the plaza falls back to a 2D view and the games keep working.

## 6. Budgets [P]

These are initial targets, adjusted with the first measurements in T0:

- **Entry size:** ≤ 250 KB brotli until interactive, without the plaza.
- **Plaza size:** ≤ 1.5 MB more (code, models and textures), loaded afterwards.
- **Smoothness:** ≥ 30 fps sustained in the plaza with 30 avatars on the reference devices. No drops inside Discord on iPhone, which is capped at 30 fps.
- **No WebAssembly** unless justified, because compiling it stalls old iPhones.

## 7. What has been measured

There were three throwaway prototypes of the plaza: all web, pre-rendered in Flutter, and a hybrid. The figures are from the all-web prototype (Three.js and an HTML UI), with 30 avatars, and at night with 60 [M]:

- **iPhone 7, iOS 15, Safari:** 60 fps in the plaza and at the table, and 46 fps at night with 60 avatars.
- **Low-end Android tablet (Chrome):** 45 fps at full resolution, 70 fps at 1× resolution, and 33 fps at night with 60.
- **Size to the first frame:** ~0.2 MB, Three.js included.

None of the prototypes was tested inside Discord.
