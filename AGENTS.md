# Partydita · agent guide

The source of truth for any AI agent working in this repo. If anything conflicts with this file, this file wins.

**Motto: works everywhere.** Partydita has to run on as many platforms and devices as possible, including a cheap phone inside Discord. When in doubt between something flashier and something that runs on more devices, the second one wins.

## What it is

The app of **Partydita**, a pack of short games to play with friends. It is a single TypeScript codebase that runs as a Discord Activity, in the browser and, packaged, as an Android app, an iOS app and a desktop app for Steam. It has two parts:

- **The plaza:** a 3D space (Three.js) where players gather and from which the games are launched.
- **The games:** 2D modules (HTML and CSS), one per game.

Rules, timers, scores and secrets live on **the server**, which is authoritative and lives elsewhere. The app knows it only through its API, defined in `packages/protocol`.

**Before changing anything, read:**
- `docs/product.md`: what it is and how it should feel;
- `docs/architecture.md`: how it is built;
- `docs/decisions.md`: what was decided and why.
- `docs/plan.md`: the thresholds and where the work stands.

## Source precedence

1. **`AGENTS.md`**: the workflow and the discipline.
2. **`docs/decisions.md`**: what was decided, why, and against which alternatives.
3. **`docs/product.md`**: what it is and how it should feel.
4. **`docs/architecture.md`**: how it is built.
5. **The code**: what it actually does.

If a doc and the code disagree, stop and flag it before changing either.

## Languages

- **Everything committed or visible on GitHub is in English:**
  - code, identifiers and comments;
  - docs;
  - commits and branch names;
  - PRs, issues, reviews and their comments.

  Nothing is kept translated into another language.
- **The one exception is the player-facing UI.** It ships in English and Spanish (neutral Latin American), always and from day one.
  - Every text a player sees comes from a translation key; there is never a loose string in the code.
  - Each language's text lives only in its own locale files, in one of two parts. A text the entry's code shows goes in `packages/core/src/i18n/<locale>.ts`, which the first screen waits for; one that only a screen fetched after it shows goes in `packages/core/src/i18n/later/<locale>.ts`, which comes with that screen's code. A chunk the entry fetches that shows a later text is fetched through `withLaterTexts` (`ui`'s i18n), so that its place waits for them as for its code. `npm run check:size` fails if the entry's code names a later text.
  - **Brazilian Portuguese is carried too, and offered only where a build turns it on** (`VITE_EXTRA_LOCALES`: the test build and the dev server; production until the founder turns it on). The types and the tests require every key in it as in English and Spanish, so every new text brings its Portuguese. A Portuguese text that is the English one is a filler, unless it's named as the same on purpose (`tools/i18n/sameOnPurpose.ts`), as "Host" is: a test counts them (`tools/i18n`), and fails if production offers Portuguese while any is left.
- **Agents reply to people in the person's language.** That is conversation, not committed text.

## Hard rules

1. **The server decides.** The app shows the state and sends intents. It never decides rules, timers, scores or outcomes, and it never holds a secret that isn't the player's own.
2. **The app knows the server only through its API.** The app is deliberately ignorant of the backend: it knows the endpoints, messages and error codes it consumes (`packages/protocol`), and nothing else.
   - Nothing about the backend goes into this repo: not its secrets, architecture, hosting, storage, internal names or deployment, and not its limits or anti-abuse thresholds.
   - When the app needs a server behavior, such as a limit or a timeout, it learns it from the API's responses and error codes, never from a copied number.
   - The values the API's contract documents for what a client sends, such as a game's options and their ranges, are part of the contract, and the app may use them to offer its choices: the server still refuses what it doesn't take. What stays out is what only the server's inside knows: its acceptance limits beyond the documented ones, its rate limits and its anti-abuse thresholds.
   - Docs say *the server* and describe only the contract.
3. **Private stays with its owner.**
   - A private view is drawn only on its owner's screen: a player's on their own, the audience's on its members'.
   - In streamer mode, the secrets that would break a game if a viewer saw them (a role, a secret word or number, a hand) stay face down in the secret card until the player turns it up.
   - No log, error or metric carries player data.
4. **Layers only depend downward** (§ Layers). An automated check enforces it on every PR.
5. **Platform-specific code is avoided.**
   - When it is unavoidable, it lives in `platform/<id>/` behind the `Platform` interface, and nothing outside `platform/` asks which platform it runs on.
   - A new capability enters the interface with its implementation on every platform, or with an explicit "unavailable".
6. **A game is a module.**
   - It lives in `games/<id>/` and meets the `GameModule` contract.
   - It imports only `@partydita/game-kit`, `@partydita/protocol`, its own files, `svelte` and `svelte/*`, and its tests (`*.test.ts`) also `vitest`.
   - No game imports another game or the app's assembly.
   - Adding a game doesn't touch the core. If it has to, an extension point is missing.
7. **The size and smoothness budgets hold** (`docs/architecture.md` § Budgets). A PR that breaks them isn't merged.
   - Size is checked on every PR.
   - Smoothness is measured on the reference devices.
8. **The web build must be Discord-compatible.**
   - No inline scripts, no runtime CDNs and no service worker.
   - No `SharedArrayBuffer` and no multithreaded WebAssembly.
   - The dev server and the tests use Discord's CSP.
9. **If 3D can't, the app goes on.** Without WebGL2, low on memory or on a hot device, the plaza lowers its quality or falls back to a 2D view, and the games can always be played.
10. **Nothing internal goes to GitHub.** This repo will be made public with all its history, issues, PRs and comments, and history can't be cleaned without rewriting it. Write everything as if it were public today. Never write:
    - **the business:** revenue, costs, contracts, commercial plans, or numbers from private dashboards (usage, sales, traffic);
    - **people's data:** names beyond a public credit, personal emails (GitHub's noreply and the project's public contact addresses, as published on partydita.com, are fine), phone numbers, addresses, or the identity of testers. Say *the founder*, *a player*, *a tester*;
    - **secrets:** keys, tokens, passwords, or store and Discord credentials. The apps' public ids may be written;
    - **legal matters**, or remarks against real people, studios or games. A neutral design reference is fine;
    - **unannounced projects, or links to private repos,** including the server's. Say *the server*;
    - **conversations:** chats, links to AI sessions, or paths on someone's machine.

    All of that goes to the founder's private notes. If something internal was already pushed, tell the founder: rewriting history is their call.
11. **No AI attribution.** Commits and PRs carry no AI `Co-Authored-By` and no "Generated with" line. `.claude/settings.json` turns it off for everyone.
12. **No secrets in the repo.**
    - gitleaks scans every commit (`.githooks/pre-commit`; enable it once per clone with `git config core.hooksPath .githooks`).
    - Public values go in versioned config files.
    - Secrets live only in the environment or in CI.
13. **Every new dependency is justified** with one line in the PR: what it solves, how much it adds to the load, whether it is maintained and whether its license is compatible. None is better.
14. **Everything works with touch, mouse, keyboard and controller.** No action depends on hover or on a gesture a controller lacks (Steam Deck).

## Layers

```
apps/client         assembles everything: picks the platform, loads the plaza and registers the games
  ├─ platform/<id>  web, discord, capacitor (iOS), electron (Steam)
  ├─ games/<id>     one game per folder, in HTML and CSS
  └─ packages/
       plaza        the 3D scene (Three.js)
       game-kit     the GameModule contract and the pieces games share
       ui           shared components, theme and styles
       core         session, connection, i18n and the Platform interface; no DOM or Three.js
       protocol     the server's API as the app consumes it: types and validation; no dependencies

apps/android        the Android app: a Trusted Web Activity that opens the site, with no code of the client's
```

- Each package imports only the ones **below** it in this order:
  1. `protocol`
  2. `core`
  3. `ui`
  4. `game-kit` and `plaza`
  5. `games/<id>` and `platform/<id>`
  6. `apps/client`
- Nothing imports `apps/client`, and no package imports a game.
- Only `packages/plaza` imports Three.js.
- `packages/protocol` imports only its own files. Its tests (`*.test.ts`) also import `vitest`.
- A game imports only `@partydita/game-kit`, `@partydita/protocol`, its own files, `svelte` and `svelte/*`. Its tests (`*.test.ts`) also import `vitest`.
- Only `platform/<id>` imports a platform SDK (Discord, Capacitor, Electron).
- `apps/client` is the only place that knows the concrete platforms and the list of games.
- Each folder is an npm workspace named after it: `@partydita/client`, `@partydita/discord`, `@partydita/game-kit`…

## Commands

Node 24 (`.nvmrc`) and npm, from the repo root:

```sh
npm install     # once per clone, and whenever a package.json changes
npm test        # every check, stopping at the first failure: layers, types, svelte-check, lint, formatting, unit tests
npm run dev     # the client with hot reload; add -- --host to open it from a phone on the same network
npm run build   # the client's production build, with apps/client/.env.production, in apps/client/dist
```

- `npm run format` applies Prettier, and `npm run lint -- --fix` fixes what ESLint can.
- `npm run dev` forwards `/api/…`, the room socket included, and the terms and the privacy policy (`/terms`, `/privacy`), to the server's API at the origin in `apps/client/.env.development` (`API_PROXY_TARGET`, which only the dev server reads), so the page calls the API on its own origin, from `localhost` or a phone. The web sign-in by redirect works only on the API's own origin, so not locally.
- `npm run build:event` adds an event's page (`docs/architecture.md` § 3.32) to what `npm run build` left in `apps/client/dist`, so it runs after it and in the same `--mode`. The dev server serves the page at `/e/CODE` by itself.
- `npm run check:size` builds the client as production does, its build number pinned (`PARTYDITA_BUILD_NUMBER`) so that two runs on the same checkout weigh the same files, prints each built file's size, and fails if the entry or the plaza (its code and assets) is over its brotli budget (`tools/size/budget.ts`), or if the entry's code names a text that comes after the first screen (§ Languages). It stays out of `npm test` because it builds.
- `npm run check:csp` builds the client as production does, serves it under Discord's CSP (`tools/csp/policy.ts`, which `npm run dev` sends too) and opens it in headless Chromium, as a desktop browser, as Discord on a phone, and as Discord on a phone without WebGL2. It fails on any CSP violation, console error or uncaught exception, or if the first screen doesn't show or the plaza doesn't: the 3D plaza's first frame, or without WebGL2 the 2D plaza, with none of the 3D plaza's files requested. Before opening it, it fails if the page lacks the two tags a shared room's link gets its preview written into, or carries one twice or in another shape than the API contract's invite links ask for (`tools/csp/previewTags.ts`), and if the built entry doesn't name the app's version and the checkout's commit (`tools/csp/build.ts`). It stays out of `npm test` because it builds, and it needs Playwright's Chromium once per machine (`npx playwright-core install --only-shell chromium`), or an installed Chrome with `-- --channel=chrome`.
  - `npm run check:csp -- --url https://…` skips the build and opens a deployed build instead, failing too if its page isn't served under Discord's CSP, or lacks the preview's tags. It says which version and commit the served entry names, and with `--commit <hash>`, it fails unless that's the commit, naming the one it found: a short hash and the whole one match. That's how a deploy is checked against the commit it was made from. Without the build's manifest, it can't tell the 3D plaza's files, so it doesn't check their requests.
  - `npm run check:csp -- --browser webkit` runs the same three loads in Playwright's WebKit and judges them the same way, `--url` included: a stand-in for Safari, which doesn't replace the old iPhone, iOS 15's Safari, as a reference device. WebKit can't be told to draw on the CPU, so there the 3D plaza's tier and the notice on drawing without the graphics card aren't judged, and the load without WebGL2 refuses the page a WebGL2 context, since no flag turns it off. It needs Playwright's WebKit once per machine (`npx playwright-core install webkit`, and on Linux its system libraries too, `npx playwright-core install --with-deps webkit`), and takes no `--channel`.
- `npm run check:iphones` builds the client as production does, serves it under Discord's CSP, and opens ¡Cambio! in Playwright's WebKit, alone and as a round of the Zapping, with nine at the table, at the size Safari leaves the page on each of the iPhones most in use, held upright (`tools/iphones/sizes.ts`), in about 20 s. It fails where the square it's played on is off the middle of the page, where the players' faces aren't under it, where the page cuts either, or where the square is smaller than the side recorded for that iPhone: a change that makes it smaller on purpose records the new side there. Run it on a PR that changes ¡Cambio!'s screen, game-kit's stage, frame or header, the match's banner, or the plaza's strip. `-- --shots <folder>` saves a screenshot of each there. It stays out of `npm test` because it builds, it needs Playwright's WebKit, as `check:csp`'s does, and it doesn't replace a real iPhone.
- `npm run check:a11y` builds the client, offering Portuguese and the games only the dev environment's server plays as the test build does, serves it under Discord's CSP as the CSP check does, and plays every screen state in its list (`tools/a11y/screens/states.ts`) in headless Chromium, with the server faked in the page from `packages/protocol`'s shapes and the games' fixtures: at 1280×720 and at 390×844 with touch, in English and Spanish, at 390×844 in Portuguese, and at 1920×1080 in English, where the interface draws 1.333 times bigger, and there again with the settings' interface size at 200%, with the 3D plaza off. axe-core audits each one against WCAG 2.0, 2.1 and 2.2 at levels A and AA, and the check then walks it: by Tab and a simulated controller's d-pad, closing the layer the state opened with Escape and B, with less motion asked for, zoomed to 200%, and with what a foot sticks over, as a lobby's Start bar, scrolled to its end, which it must cover none of, its clear edges taking no press (`docs/architecture.md` § 8). It fails on a serious or critical finding and on anything a walk finds, and lists the rest, with what axe-core couldn't decide, for review; a state that doesn't play as its data says fails it too. It stays out of `npm test` because it builds, and it needs Playwright's Chromium, as the CSP check does.
  - `-- --state <name>` plays only that state and the ones under it, such as `impostor` for every one of the Impostor's, and may come more than once. `-- --report-only` lists every finding without failing on them, to see them all at once. `-- --shots <folder>` saves a screenshot of each state in each look there, and of each look zoomed in.
- `npm run check:perf` builds the client for production and as the test build, serves both under Discord's CSP, compressed as a host serves them, and measures them in headless Chromium, with the server faked in the page: cold loads on a phone with its processor 4 and 6 times slower on a slow mobile network, and on a desktop; the plaza's frames on a phone with 30 avatars, in the plaza and at a game; the long tasks as each chunk mounts; and the memory before and after a soak. It prints each against its budget (`tools/perf/budget.ts`), and fails only on a leak, since times depend on the machine (`docs/architecture.md` § 6). It stays out of `npm test` because it builds, and it needs Playwright's Chromium as the CSP check does.
  - It draws the 3D plaza on the CPU, as the CSP check does; `-- --gpu` draws it on the machine's graphics card. `-- --leak` makes the page leak on purpose during the soak, to see the check fail. `-- --date 2026-12-31T22:00` dresses the test build's plaza for that day and hour's season, as its address can (`?plazaDate=`), so the check measures the season's pieces too.
- `npm run build:android` builds the Android app (`apps/android`, a Trusted Web Activity that opens the site): the store's Android App Bundle for Google Play, `com.partydita.app`, which opens https://partydita.com, signed with the upload key, which it takes from the environment only, `PARTYDITA_UPLOAD_KEYSTORE` for its file and `PARTYDITA_UPLOAD_KEY_PASSWORD` for its password, and refuses to build without. Its version name is `package.json`'s, and its version code grows with it (`tools/android/version.ts`). It reads who signed the bundle, and fails unless production's site names that key (`tools/android/assetLinks.ts`). `-- --dev` builds the dev app's APK instead, `com.partydita.app.dev`, "Partydita Dev", which opens the test build's site and installs beside the store's, signed with the machine's debug key, and only warns where the test build's site names another. Both need the Android SDK, from `ANDROID_HOME` or `apps/android/local.properties`, and a JDK 17 or newer, and write what they built to `apps/android/build/`. The store's bundle goes to Play from an up-to-date `main`, once its release is merged and deployed, at the founder's go.
- `npm run deploy:test` builds the client in test mode (`apps/client/.env.test`), with an event's page, which production's build doesn't carry, and publishes it to the test build's Worker (`wrangler.jsonc`). It refuses, saying why, unless the checkout is on `dev`, has nothing uncommitted and equals `origin/dev`, which it fetches first, so that the test build is what `dev` holds. It refuses too when a local setting would replace the test build's: `apps/client/.env.test.local`, or a `VITE_` variable or a pinned build number (`PARTYDITA_BUILD_NUMBER`) in the environment. `-- --dry-run` checks and builds the same way, lists the files it would upload, and uploads and deploys nothing. The test build is opened at the dev origin, https://dev.partydita.com, in a browser, and inside Discord through the dev environment's Discord app. It has no other URL, and the online CSP check runs against it, with the commit deployed: `npm run check:csp -- --url https://dev.partydita.com --commit <hash>`. Wrangler takes the Cloudflare account from `CLOUDFLARE_ACCOUNT_ID` in the environment, and the login from `npx wrangler login` or `CLOUDFLARE_API_TOKEN`, never from the repo.
- `npm run deploy:prod` builds the client in production mode (`apps/client/.env.production`) and publishes it to production's Worker (`wrangler.jsonc`'s `prod` environment), which has no route and no `workers.dev` URL of its own. **It runs only at the founder's go,** once a release is merged (§ Workflow). It refuses, saying why, unless the checkout is on `main`, has nothing uncommitted and equals `origin/main`, which it fetches first. It refuses too when a local setting would replace the production build's: `apps/client/.env.production.local`, or a `VITE_` variable or a pinned build number in the environment. `-- --dry-run` checks and builds the same way, lists the files it would upload, and uploads and deploys nothing. Wrangler takes the account and the login as for `deploy:test`.
- Both deploys make the build's source maps, upload them to the error tracker for the release its reports carry, then delete them before publishing the build, so that they're never served (`tools/deploy/publish.ts`). The upload takes `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` and `SENTRY_PROJECT` from the environment, never from the repo or a `.env` file. Without all three, the deploy says the upload was skipped and goes on, and that build's reports keep minified stacks. A failed upload stops the deploy, and so does a built file that points at a source map.
- A package with Svelte components or runes modules (`.svelte`, `.svelte.ts`) is type-checked by `svelte-check` (a `check:svelte` script) instead of `tsc` (a `typecheck` script).
- The client reads its public settings, such as the Discord app's client id, from the environment or from `apps/client/.env.local`; `apps/client/.env.example` lists them. A build takes its mode's file over `.env.local`: production's (`npm run build`) from `apps/client/.env.production`, and the test build's from `apps/client/.env.test`. Without the client id, the page still opens in Discord, but the SDK can't start, and the page shows its error with "Close the activity".

## Design principles

SOLID where it pays, KISS everywhere else, and DRY for knowledge. In this repo they mean:

- **S, one responsibility per file.** If the one-line summary at the top of a file needs an "and", split it.
- **O, open to the new without new code.**
  - A new game is a module, and a new accessory or table is data.
  - Systems read data instead of asking for names.
- **L, a substitute keeps the original's promises.**
  - The web and Discord platforms meet the same `Platform`.
  - A test bot does everything a player promises.
- **I, small interfaces.**
  - A module exposes only what its users need.
  - A system never reaches into another's internals: it asks through its interface.
- **D, dependencies are injected, not looked up.**
  - A module receives what it needs (the platform, the connection, the translations) from whoever assembles it.
  - There are no global singletons, except the few that `apps/client` creates on purpose.
- **KISS: the simplest thing that can be played.**
  - A plain function before a pattern, and data before a class hierarchy.
  - Minimal patch: no drive-by refactors, and no abstractions or layers the change doesn't need.
- **DRY: one source of truth for each rule and each number.**
  - A size, a duration or a limit lives in one place, and everything else reads it from there.
  - DRY is about knowledge, not similar-looking code: extract at the third copy, not the second.
- **An abstraction needs two implementations today.** `Platform` has web and Discord from day one; a base for a single implementation is guesswork.
- **Composition over inheritance.**
- **Pure logic stays pure.** What needs neither DOM nor Three.js lives in pure functions with tests.

## Svelte

The UI is Svelte 5, and models often write Svelte 4 instead. So:

- **Runes only, never Svelte 4 syntax:**
  - `$props()`, not `export let`;
  - `$derived` or `$effect`, not `$:`;
  - `onclick`, not `on:click`;
  - callback props, not `createEventDispatcher`;
  - snippets and `{@render}`, not `<slot>`.

  `svelte.config.js` compiles every component in runes mode, and `npm test` fails on any of them.
- **Server snapshots go in `$state.raw`, never in deep `$state`.** A snapshot is only ever replaced whole by the next one, never edited, and deep `$state` would wrap every object inside it in a proxy for nothing.
- **Run the Svelte autofixer on every new or changed component before opening a PR,** when it's available, until it reports no issues:
  - with MCP, the `svelte-autofixer` tool of the Svelte MCP server (`.mcp.json`);
  - without it, `npx -y @sveltejs/mcp svelte-autofixer <file>`.

## Verifying

- **"It works" means only what was tested where it runs.** Anything that depends on Discord, a device or a store and wasn't tested there is reported as "not tested on X", even with green tests.
- **The checks on every PR** are defined with the repo skeleton (T0):
  - types and lint;
  - unit tests;
  - the layer check;
  - the size budget;
  - a headless browser under Discord's CSP;
  - an accessibility audit and walk of every screen state, which only reports until its first findings are fixed.
  - the performance check, which fails on a leak.
- **Reference devices:**
  - an old iPhone (iOS 15, Safari);
  - a low-end Android tablet (4 GB of RAM);
  - a PC without a dedicated GPU;
  - and Discord on desktop, Android and iPhone.

## Workflow

- **Thresholds.** The work is grouped into thresholds, each a GitHub milestone with its tickets and one threshold issue (`.github/ISSUE_TEMPLATE/threshold.md`).
  - The agent works through a threshold's tickets on its own, merging each PR when it's ready.
  - It then **stops** and fills in the threshold issue: where to test and the manual-test checklist.
  - The founder tests by hand. The next threshold starts only once that issue says it passed; each bug found gets its own issue and is fixed first.
- **Branches:**
  - **`dev`** is the default branch, where the work gathers. The test build is deployed from it (`npm run deploy:test`).
  - **`main`** is production: it moves only by a release (below), and production is deployed from it (`npm run deploy:prod`).
  - **A ticket** gets a branch of its own (`type/short-subject`) from `origin/dev`, in its own worktree, and its PR goes to `dev`.
  - **Nothing is pushed straight to `dev` or `main`:** only a PR's merge moves them. While the repo is private, discipline and CI hold that; branch protection turns on when it goes public.
- **One ticket per PR.** The PR follows `.github/pull_request_template.md`, which mirrors the task issue:
  - what changes and why;
  - the acceptance criteria, each one ticked or explained;
  - how it was tested, and what wasn't;
  - and `Closes #N`.
- **Commits:**
  - The PR title and the commits follow Conventional Commits (`type(scope): subject`).
  - One commit is one logical change.
  - Files are added by path, never with `git add -A`.
- **Merging:** the agent merges its own PR into `dev` once it's ready:
  - Codex's review is triaged and its fixes are pushed;
  - the checks are green: CI's, and `npm run check:a11y` and `npm run check:perf` run by hand on the merged head, which CI leaves out for their minutes, with their last lines in the PR. Where GitHub Actions can't run, CI's own checks run by hand the same way;
  - nothing waits on a decision of the founder's.

  Always with a merge commit, never squash. The founder can review any PR. A PR to `main` is a release, which waits for the founder's OK as well.
- **A release** takes what gathered in `dev` to production:
  1. **Its version and its changelog,** in a PR to `dev` like a ticket's: the version in `package.json` bumped by semver, a minor step when something is new for players and a patch step for fixes alone (`npm version <version> --no-git-tag-version`, which bumps the lockfile's too), and its section in `CHANGELOG.md`, headed by the version alone, saying in players' words what changed since the last release.
  2. **The release PR,** from `dev` to `main`, titled `chore(release): v<version>`, with the PR template's release checklist. Besides what any merge waits for, it waits for the founder's OK, and it's merged with a merge commit.
  3. **The tag:** on an up-to-date `main`, the release's merge commit is tagged and the tag pushed: `git tag -a v<version> -m v<version>`, then `git push origin v<version>`.
  4. **The deploy:** `npm run deploy:prod` from that `main`, at the founder's go. Once partydita.com serves this client, the deploy is checked as the test build's is: `npm run check:csp -- --url https://partydita.com --commit <hash>`.
- **A fix for production** that can't wait for `dev`'s next release: a branch from `origin/main`, with the fix, its patch version and its changelog section, goes to `main` as a release, through steps 2 to 4. Then `main` is merged back into `dev`, by a PR with a merge commit.
- **A bad release is undone by a revert and a fresh release.** The PR that broke it is reverted (`git revert -m 1 <its merge commit>`): on `dev`, and released from there, or as a fix for production when `dev` holds work that isn't ready for players. The fresh build has a higher build number, so open pages are told to reload. Deploying an earlier build again, as `npx wrangler rollback --env prod` does, only stops the damage until the fix is out: its build number is lower, so open pages aren't told.
- **What's outside the ticket isn't fixed in passing:** it goes into an issue, and the work goes on.
- **Issues** use the templates in `.github/ISSUE_TEMPLATE/`:
  - **task:** context, what, acceptance criteria, how to verify, out of scope;
  - **bug:** what happened, where, steps, and its acceptance criteria;
  - **threshold:** the manual-test stop.

  Acceptance criteria are checkable statements, each true or false when the work is done.
- **Reviews:** § Codex review.

## Codex review

- **Codex reviews every PR on its own when it opens,** so don't comment `@codex review` right away.
- **Never wait forever.** Run `bash tools/codex_wait.sh <PR>` in the background.
  - It looks every 2 minutes for up to 20, stops as soon as Codex answers, and prints where the review stands.
  - With nothing after 20 minutes, comment `@codex review` once and wait again.
  - With nothing after that, post the triage as "no Codex review after 40 minutes" and carry on. A review that lands later is triaged then.
- **One review per PR.** A risky PR may get one more `@codex review` after its fixes, never a third. Never loop review, fix, review.
- **Triage.** The `codex-triage` skill gathers the findings and the code they cite, on a cheaper model. The judgment is the main agent's, in this order:
  1. **Does it apply?** Check it against the code and the docs, not against what the comment says, and prove it before fixing anything: follow the code path, or reproduce it in a test. If it doesn't apply, dismiss it with a one-line reason.
  2. **Is it blocking?** § Code Review Rules decides. Breaking a hard rule always is.
  3. **One decision per finding:**
     - **Fix now:** blocking and in the PR's scope, as a point fix in the same branch.
     - **Issue:** valid but not blocking. One issue per PR collects them all.
     - **Dismiss:** it doesn't apply.
- **Post the triage as a PR comment:** a short table of finding (`file:line`) · applies? · blocking? · decision.

## Code Review Rules

For anyone reviewing a PR here, human or AI. The hard rules above are the checklist; these are the ways they usually break. Security checks are in `SECURITY.md`.

### Blocking (P0–P1)
- **The client deciding:** a score, timer, winner or rule computed here instead of read from the server (rule 1).
- **Backend knowledge:** a server limit copied as a number, or an internal name, host, architecture detail or secret of the server (rule 2).
- **Private data leaking:**
  - a player's private view rendered where others can see it, or a game-breaking secret drawn face up in streamer mode without the player turning it up;
  - player data in a log, error report, metric or URL (rule 3).
- **A layer import pointing up or sideways** (rules 4 and 6):
  - Three.js outside `packages/plaza`;
  - a platform SDK outside `platform/<id>`;
  - a game importing anything rule 6 doesn't allow;
  - anything importing `apps/client`, or a package or another game importing a game (`apps/client` is the one place that loads games).
- **A platform check outside `platform/`,** such as `if (isDiscord)` or a user-agent sniff (rule 5).
- **Discord compatibility** (rule 8): inline scripts, `eval` or `new Function`, a runtime CDN, a service worker, `SharedArrayBuffer`, or a loosened CSP.
- **Weight:** the plaza or a game imported eagerly into the entry, or a dependency with no justification line (rules 7 and 13).
- **No 3D fallback:** a game or screen that stops working without WebGL2 or with the plaza hidden (rule 9).
- **Internal information:** business, people, secrets, private links or conversations in code, docs, commits or the PR text (rule 10).
- **An action reachable only by hover** or by a gesture a controller lacks (rule 14).

### Flag, not blocking (P2)
- A player-facing string that isn't a translation key, or a key missing in a language the app carries.
- Non-English text in committed files, except the locale files.
- A number or rule duplicated instead of read from its single source.
- An abstraction with a single implementation, or a refactor outside the ticket.
- Pure logic without a test.
- A place that waits for what it shows with its loading words alone, rather than the shape of what's coming (`Wait`), or a shape that lays out otherwise than what takes its place.

### Don't flag
- Formatting and naming the linter already covers.
- Spanish or Portuguese text inside its own locale files.
- Server behavior: it isn't reviewed here.

## Code comments

They explain the why, not the what: they justify a non-obvious decision, write down an assumption, or warn about something that looks like a bug but isn't. They don't repeat the code, and they don't cite chats, issues, PRs or doc sections: docs cite the code, not the other way around.
