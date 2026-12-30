# Decisions

What was decided, why, and against which alternatives. The founder's decisions are marked **[D]**. Reverting a decision is a PR that waits for the founder.

## 2026-11-05 · One web client, one codebase [D]

- **Decision:** the client is rebuilt in TypeScript, from scratch, in this repo. The plaza is in Three.js and the games in HTML and CSS.
- **Why:**
  - Most matches are played inside Discord, which opens the game as a web page.
  - It was the only option that gave real 3D on every platform with a single codebase.
  - In the prototypes it was the smoothest on an old iPhone and the lightest (`architecture.md` § 7).
- **Alternatives:**
  - **Keep the previous Flutter client, with a pre-rendered 3D plaza:** smooth and cheap, but it weighs ~4 MB and its camera can't rotate.
  - **Unity, Godot or Cocos:** heavy for Discord, with an unreliable phone keyboard on the web, and no published Discord games made with Unity or Godot.
  - **Flutter's own 3D:** still in preview.
  - **A Flutter and Three.js hybrid:** two engines on one page, and it didn't start on iOS 15.

## 2026-11-05 · Three.js with WebGL2 [D]

- **Decision:** the plaza uses Three.js's WebGL2 renderer.
- **Why:** WebGL2 is on almost every device. WebGPU is missing on a large share of Android devices, and Three.js's WebGPU renderer is still experimental.

## 2026-11-05 · Only the app; the server lives elsewhere [D]

- **Decision:** this repo holds only the app. The server lives elsewhere.
- **Why:** the server already works, and what it keeps must stay private.
- **Alternative:** moving the app and the server together.

## 2026-11-05 · The games stay 2D [D]

- **Decision:** the games are 2D and launched from the 3D plaza.
- **Why:** taking the games to 3D would be very expensive, and their text panels gain nothing from being 3D.
- **How they look from the plaza:** decided on 2026-11-06 (below).

## 2026-11-05 · Private repo, written as public [D]

- **Decision:** the repo starts private and opens at a milestone, once the plaza is playable, after an audit.
- **From the first commit, "nothing internal goes to GitHub" applies** (`AGENTS.md`, rule 10).
- **License proposed for when it opens:** the code visible for non-commercial use, with the art, the name and the brand reserved.

## 2026-11-05 · No AI attribution [D]

Neither commits nor PRs carry attribution to an AI. `.claude/settings.json` turns it off.

## 2026-11-06 · Everything in English [D]

- **Decision:** everything committed or visible on GitHub is in English: code, comments, docs, commits, branches, PRs, issues and reviews. Nothing is kept translated.
  - **The one exception** is the player-facing UI, which ships in English and Spanish. Its Spanish text lives only in the Spanish locale files.
  - **Agents still reply to people in the person's language;** that is conversation, not committed text.
- **Why:** the repo will be public, and English makes it readable to anyone who joins or contributes, wherever they are.
- **Alternative:** code in English and docs in Spanish, as in the first draft of these rules.

## 2026-11-06 · The app knows the server only through its API [D]

- **Decision:** the app is deliberately ignorant of the backend. It knows the API it consumes (endpoints, messages and error codes, in `packages/protocol`) and nothing else. No secret, architecture, hosting, internal name, limit or anti-abuse threshold of the server goes into this repo (`AGENTS.md`, rule 2).
- **Why:**
  - The repo will be public, and what protects the server must not be readable here.
  - An app that knows only the contract can't break when the server changes inside.
- **Alternative:** documenting the server here so that the app's authors understand it, which would make it public.

## 2026-11-06 · How the games look from the plaza [D]

- **Decision:**
  - **During play,** a 3D strip of the table sits on top, at most 30% of the height, with the 2D game below. The layout is the same on PC and on phones; only the strip's height changes. (On a wide screen, replaced on 2026-11-08: the game is centered over the plaza. On a computer, replaced on 2026-11-12: the plaza is a column beside the game.)
  - **The strip informs instead of decorating:**
    - each avatar points at whoever they voted for;
    - it marks who is speaking on the call;
    - reactions show up.
  - **"Hide plaza"** is available on every platform. While the plaza is hidden, the 3D stops rendering and costs nothing during play.
  - **While the strip is visible,** it never looks frozen (see the decision of the same day, below).
  - **At the end of a round, a 3D moment:**
    1. the strip grows to full screen, with the same scene and the camera moving in;
    2. it shows the result (for example, who the impostor was);
    3. it shrinks back with the scoreboard.

    The moment fits inside the pause the server already sets between phases, and it can be skipped.
  - **Each player picks their portrait:** their Discord photo, their 3D character or a 2D preset. The 3D portrait is an image rendered once, not live 3D.
- **Why:**
  - The 3D shows on PC without taking space from the game.
  - One layout serves every screen.
  - Phones can play without paying for 3D.
  - The end-of-round moment brings the spectacle where it matters, and it loads nothing new.
- **Rejected alternatives** (mockups of eight options, then a second round with the favorites):
  - **Full-screen 2D:** the plaza disappears during play. It stays only as the fallback when 3D fails.
  - **A large 3D table with the game in a side panel,** or the same on PC only: the 3D takes most of the PC screen and is more decoration than information.
  - **The strip on the side on PC:** the table is seen from above and the avatars lose expression, and PC and phones would end up with different layouts. (Taken up on 2026-11-12 at a table on a computer, as a column at the left: "On a computer, the plaza is a column beside the game".)
  - **The game played on the 3D table:** every game would be built twice, in 3D and as the 2D fallback, and it plays worse with small text or the keyboard open.
  - **On the stage:** left for after the switch, with the plaza's own things to do, among them the night's awards on the stage (2026-11-10, "After the switch, the plaza has things of its own to do"). Stream mode and the audience came in Threshold 9 without it.

## 2026-11-06 · The plaza's look: cozy [D]

- **Decision:** the plaza and its characters keep the cozy look of the first mockup:
  - round, pastel characters with an ink outline and one accessory each;
  - a Latin American plaza with painted facades, papel picado and warm dusk light.
- **It must fit the budgets without changing the look:** half-resolution facade textures, a single shadow, shared materials and lighter geometry where the outline hides it. An optimized version is compared side by side with the original before building.
- **Why:**
  - It is the look most recognizable as Partydita.
  - Its costs come from assets that can be slimmed, not from the style itself.
- **Rejected styles** (each mocked up as a plaza, a character lineup and the in-game strip, with its rendering cost measured):
  - **Wild party** (saturated pop, a different silhouette per character): the most expensive to render, since unique bodies can't share one mesh.
  - **Minimalist** (pill characters, plain blocks): the cheapest, but it loses the warmth and the plaza's identity.
  - **Paper cut-out:** few triangles, but its cut-outs need transparency, which costs on phone GPUs.
  - **Low poly:** cheap and robust, but generic.

## 2026-11-06 · The strip never looks frozen, and software rendering gets a notice [D]

- **Decision:**
  - **A visible strip always keeps a gentle idle animation** (breathing, blinking, small sways), rendered at a capped rate: 30 fps on phones and 60 on PC. "Hide plaza" still stops all 3D.
  - **When the device draws without its graphics card,** the plaza drops to the low tier, and a one-time, dismissible notice explains how to turn hardware acceleration on wherever the player is.
- **Why:**
  - In the Discord test, a strip that redrew only when something changed looked frozen between changes.
  - The cap keeps it cheap. Every device with a GPU held the strip at its screen's rate, and even software rendering ran it at 61 fps (`architecture.md` § 7.1).
  - Software rendering was the one case under 30 fps (24 for the whole plaza), and it is often just a Discord setting.
- **Replaces:** rendering a visible strip only when something changes.

## 2026-11-06 · Svelte 5 for the UI [D]

- **Decision:** the UI is written in Svelte 5, with runes. The plaza stays vanilla Three.js behind its own interface, and the client's logic (the state model, timers, intents) is plain TypeScript, so the framework only draws.
- **Why** (a comparison of seven options against this repo's constraints):
  - **Light and fast:** about 9–15 KB brotli at the entry, and in the fast group of the standard benchmark.
  - **Official tooling for agents:** an MCP server with an autofixer that targets its main risk, models writing Svelte 4 syntax. Its compiler and `svelte-check` make mistakes loud, not silent.
  - **Fit for party games:** built-in enter and exit transitions, and `unmount` can wait for them, which fits the `mount`/`unmount` game contract. It reads close to HTML, so it is easier to review.
  - **Health:** the largest active contributor base of the small frameworks, with core developers paid by a company.
- **Conditions from day one:**
  - the build targets Safari 15;
  - server snapshots go in `$state.raw`, never in deep `$state`;
  - the agent rules forbid Svelte 4 syntax;
  - `svelte-check` runs on every PR.
- **Alternatives:**
  - **Preact with signals** (the runner-up): lighter (7–8 KB) and the oldest Safari support, with JSX that agents know from React. But one person makes most of its commits, and agents drift into React hooks, which run slower there.
  - **React 19:** the most known by agents and people, but about 57 KB at the entry (over a quarter of the budget left after Discord's SDK) and a slower first paint.
  - **Vue 3:** heavier, with a deep-reactivity trap for server snapshots, and its fast mode still a release candidate.
  - **Solid:** the smallest and fastest, but in the middle of a breaking 2.0, with silent reactivity mistakes and one main maintainer.
  - **Lit:** the shadow DOM complicates focus, controller navigation and accessibility, and its templates aren't type-checked.
  - **No framework:** every game would hand-roll lists, transitions and cleanup, and it has the highest risk of injection bugs.
- **What would change it:** many complex accessible widgets (favoring React with React Aria), Svelte announcing another syntax change on the scale of version 5, or a device test where Preact starts visibly faster on a low-end phone.

## 2026-11-06 · The rewrite goes by thresholds [D]

- **Decision:** the rewrite reaches the production client's features in eleven thresholds (`plan.md`), starting with one complete game and adding the rest a few at a time.
  - The agent works through each threshold's tickets on its own.
  - It stops at the end for the founder's manual test, in a browser and inside Discord.
  - The next threshold starts only when the test passes.
- **Why:** each step is small enough to test by hand on real devices, and the first game proves the whole path (entry, room, plaza, game) before the rest are built on it.
- **Production** keeps the current client until after Threshold 10, which makes this one ready for it (2026-11-11, "The switch is a plain deploy, after a game night on dev"). (Threshold 11, the new look, joined on 2026-11-12, before production moves: "One theme: Mango". Threshold 12, the computer's look, joined on 2026-11-15: "The computer's own look".)

## 2026-11-08 · The games play as they do in the production client [D]

- **Decision:** each game keeps the production client's experience: its screens' layout, its texts, its flow from phase to phase, its timers, its animations and its sounds. A game is ported, not redesigned. (Their look, not their play, changed on 2026-11-12: "One theme: Mango" and "The games: one game over, timers as numbers, gradients for the options".)
  - **What changes is only what the new client adds around the game:** the plaza, the strip with its cues, the end-of-round moment, the 3D character and portrait.
  - Where the two clash, the game's own screen follows the production client, and the new pieces fit around it.
- **Why:** the games' feel was tuned with players over many nights. The first port of the Impostor changed it too much, and every game built after it would copy those changes.
- **How:** each game's port starts from a side-by-side review of the production client's screens, and its PR lists what differs and why.

## 2026-11-08 · On a wide screen, the game is centered over the plaza [D]

_Replaced on 2026-11-12 by "On a computer, the plaza is a column beside the game"._

- **Decision:** during play, on a screen wider than tall with room to spare (a computer, and a phone turned sideways when it fits), the game sits centered, as in the production client, and the plaza fills the screen behind it: the space to the game's left frames the table, centered in it, and the space to its right shows the plaza. Nothing pushes the game aside. On a phone held upright, the strip stays on top.
  - **Replaces** part of "How the games look from the plaza" (2026-11-06): the same layout on PC and on phones, with the strip on top.
  - **Replaces** a first version of the same day, where the strip took the screen's right side and pushed the game to the left: in the founder's test, the game looked off-center, unlike the production client.
  - **Its width and its rim:** the game takes about 60% of the screen's width, rim included, and the plaza about 20% on each side. Where a side would be too narrow to frame the table, the game gives width up first, down to the production client's column; and it grows no wider than its column reads well with room around it (1200 px, from screens 2000 px wide). It sits inside the rim of the table they play at, drawn in the plaza's look, which is the client's around any game. Inside it, the game's column grows to a width that still reads well (800 px), and a card, a lone button and a field keep the production client's width, centered. With the plaza hidden, or without 3D, the game stays the centered table on a wide screen, over a plain backdrop.
  - **Replaces** the game at the production client's column's width (560 px) on a wide screen too: in the founder's test, it read tight and cramped on a computer, with the plaza cut right at its edges.
- **Why:** on a wide screen, a strip on top takes height the game needs, and the game had to scroll for no reason; the game centered keeps the production client's look, and the sides it leaves have room for the table and the plaza. Wider, the game has room on a computer, and its rim makes the 2D game the table everyone sits at in the plaza.
- **What stays:** the strip informs and is never frozen, it can be hidden, the end-of-round moment grows from it, and without 3D the game fills a narrow screen.

## 2026-11-08 · Who's speaking on the call waits [D]

- **Decision:** the strip doesn't show who's speaking on the call for now. It comes back with the parity pass (Threshold 10). (Changed on 2026-11-11, not a call of the founder's: it's out of Threshold 10, and comes after the switch. The production client never had it, so the switch takes nothing from players without it, and asking for it would have Discord ask every player's consent again just as the app changes under them.)
- **Why:** in Discord it needs a permission the app doesn't ask for today (`rpc.voice.read`), which would ask every player for consent again, and changes on the server to give the app the player's Discord token on every start and to tell which Discord account each member is. The strip already says whose turn it is, whom each one points at, and how they react.

## 2026-11-08 · A contract's documented values are the contract's [D]

- **Decision:** the values the server's API contract documents for what a client sends, such as a game's options and their ranges, are part of the contract, and the app may use them to offer its choices (`AGENTS.md`, rule 2). The server still refuses what it doesn't take. What stays out of the app is only what the server's inside knows: acceptance limits beyond the documented ones, rate limits and anti-abuse thresholds.
- **Why:** an options screen has to offer valid choices before the server answers anything, and every game's options came up as a copied limit in review.

## 2026-11-08 · A game brings its own lobby, and can be launched from anywhere [D]

- **Decision:** a game's module brings everything about it, its lobby too (its options and how it starts), so that adding, changing or locking a game never touches the core. Where a game is launched from (a table in the plaza today, a house or a menu later) is the client's, and which games can be played is data.
- **Why:** games may be locked later, or played outside the plaza, in a player's house. The first Impostor's lobby lived in the client, against `AGENTS.md` rule 6.

## 2026-11-08 · How the Impostor's port meets the production client [D]

- **Decision:** the port is identical wherever the contract lets it be, and where the production client shows one of the server's numbers, the port shows only what the contract or the views say.
  - **Identical:** the category icons rather than emoji; the players in the room's order in every phase; questions only where the production client asks one (ending the game), so skipping a turn and opening the vote go at a press; "Custom" once the options differ from the last pace this device set, kept on the device, with no change to the contract; the phases coming in, the game's line as it starts (as the room says it started) and the first-time tips (each once on the device); the background, the header, the card, the lists, the discussion, the vote, the verdict's suspense, the round's result, the podium; and the lobby's look and controls, with only the advanced options the production client offers.
  - **Kept from the new client:** the controls wait, dimmed, while the room opens again, under the production client's banner; and a clue's draft too long says so before it's sent.
  - **The server's numbers:** none of its internal limits shows, as a clue's letters; a game rule shows only as the contract says it (`IMPOSTOR_CLUE_WORDS`) or the views do; the verdict's moment counts from when the screen saw the result come, never from a copied length of the phase; and what only a server's number could say, as the automatic rounds' count, is left out. (The automatic rounds' count, changed on 2026-11-11, not a call of the founder's: the contract now documents their rule, 3 rounds, or 2 with exactly 3 seated (`IMPOSTOR_AUTO_ROUNDS`), so the advanced options read "3" for them, with "With 3 players, 2 are played" under it, as the production client's do, and the room still holds the automatic rounds. As in the production client, a step from them goes to 2 or 4, and only the normal pace brings them back.)
  - **The look:** Roboto where the device has it, the system's font elsewhere, nothing downloaded. (The type, replaced on 2026-11-10: the app ships its own Roboto, "Every screen draws in the app's own Roboto, as heavy as the production client's".) The games and game-kit's pieces take the production client's buttons and colors; the app's own screens stay as they are.
  - **The strip and the 2D:** the screen keeps the production client's 2D, as how many point at each player; the strip's pointing adds who.
  - **Recorded on 2026-11-11, not calls of the founder's:** what the port does where the production client differs, kept as the main agent's calls.
    - **Who has voted** counts the seated players alone, never the audience's seat, which the view may count among who voted, so that it never reads "4/3", as the production client's could.
    - **A round cut short for too few players** says "Round cancelled: too few players left" (`round.abortedFew`), by the reason its result gives (`not_enough_players`), where the production client said "Round cancelled: the impostor left" of every round cut short.
    - **Someone in the audience, in the discussion,** reads the audience's wait line in the card's place, "Waiting: the audience gives no clue, it only votes." (`audience.detective`), as in the role's reveal and the clues, with no line asking for a tap. The production client told them there that they were watching the round and would play from the next one, which the audience never does.
    - **A phase this version doesn't know,** or a view off the API's shape, says that part doesn't show in this version and that the game goes on (`unknown`), where the production client drew its game's end.
    - **The clue's draft** goes as the API's contract asks: a pause after the player stops typing, on every change in the turn's last stretch, and again after the room opens again on the same turn (`IMPOSTOR_CLUE_DRAFT`). The production client also sent it once more just before the turn ended, changed or not: the room already holds the latest draft, and one a reconnection lost goes again.
- **Why:** each game's port follows "The games play as they do in the production client", and `AGENTS.md` rule 2 keeps the server's numbers out of the app.

## 2026-11-08 · A table hosts a family of games [D]

_Replaced on 2026-11-09 by "One table in the middle of the plaza hosts every game"._

- **Decision:** each of the plaza's four tables hosts a family of games, and the host picks one of them at the table, through the room, as a game is picked in the lobby: Words (Tutti Frutti and Hidden Word), Trivia (Quiz, Rate and Dilemma), 21 (Twenty-one, and Doubt when it comes) and the Impostor. Which table hosts which games is data: each game's line in the registry names its table, and a table is named after its family. A table with one game goes straight to its lobby, as before.
  - **Everyone at the table** sees the host's pick, which the room holds, and its lobby. The host may go back from that lobby to the table's choice to change it.
  - **A locked game** shows in its family as locked, and can't be picked.
- **Why:** there are eight games to pick and four tables, and Hidden Word was the first game without one. Families keep the plaza as it is, with no more weight in it, and they follow the thresholds' groups of games.
- **Alternatives:**
  - **A new table for each game:** eight tables crowd the plaza, and each one is more to draw and to load on every device.
  - **A menu of every game, with the tables only decorative:** the plaza stops being where the games are played from.

## 2026-11-08 · On a phone, the strip shrinks to a band while a game needs the height [D]

- **Decision:** where the strip sits along the top, as on a phone held upright or turned sideways, while a game says it needs the screen's height, the strip shrinks to a slim band of the table's seated faces, and it grows back on its own as the game lets go. Hidden Word asks on the player's turn, and on every turn where its place is short without the band, and Tutti Frutti while the player writes. On a computer, where the game is centered over the plaza, nothing changes.
  - **The band** is 100 px tall, and the game's screen's buttons ("Back to the plaza", the sound and "Hide plaza") go round at its sides, rather than take a row of their own under it. It still shows who sits at the table and their cues, and the end-of-round moment grows from it and shrinks back to it.
  - **The game only asks.** It says it needs the height and lets go, and knows nothing of the layout or the platform (`AGENTS.md`, rule 5): what that changes is the client's.
- **Why:** on a phone, the strip took 30% of the height, and the buttons a row under it. Hidden Word's turn takes about 715 px at the production client's sizes: at 390×844 it had 531 px, and at 360×640, 336. With the band, it has 744 and 540. The band frames the faces bigger than the strip did on a phone in portrait, so its cues still read.
- **Rejected alternatives:**
  - **Hiding the strip while a game needs the height:** who's at the table and their cues would go just as it's the player's turn. The player can already hide it.
  - **Keeping the strip and compacting the game:** each game's screen would part from the production client's on phones, against "The games play as they do in the production client", and at 360×640 no compaction leaves the game enough.
  - **The band with the buttons in their own row under it:** that row takes 60 px, and 112 where its words wrap on a phone 360 px wide, which would leave the band 77 px at most at 390×844, and nothing at 360×640.

## 2026-11-09 · How Tutti Frutti's writing meets the production client [D]

- **Decision:** the writing plays as the production client's: its letter alone as the round opens, the sheet, each answer's mark, the count, STOP!'s bar, the drafts' pause and the lock. Where it differs:
  - **The answers and STOP! go without the step,** guarded by their round alone, so that the last save lands even as the phase moves to the close.
  - **The keyboard and a controller reach STOP!:** Tab goes from the fields to it, Ctrl or Cmd with Enter presses it, and the fields show a ring where the focus is. The production client's Tab went round the fields, only Ctrl with Enter called STOP!, and its fields showed no ring.
  - **With a field focused, B or Escape leaves the field first,** and only the next one the table, so that a player who only meant to stop typing stays at it.
  - **The last save says when it may not have gone through,** with "Try again", where the production client said it was sent whatever happened but too late.
  - **The marks follow the letter check as the API documents it,** an ñ written as an n and its tilde included, which the production client's own table of accents took for an n.
  - **What the server has comes back only into the fields the player left empty and never typed in,** so that a field they emptied stays empty.
  - **No Ñ key:** a player whose keyboard has none types it as the device lets them, as in the production client.
  - **Beyond the writing, recorded on 2026-11-11, not calls of the founder's:** what the port does where the production client differs, kept as the main agent's calls.
    - **A category of the host's own that can't go in** says which of four reasons stops it, under its field, before it's sent: no room for another (`option.customFull`), the most of the host's own already (`option.customMost`), a name the API doesn't take (`option.customBad`), or one already picked (`option.customTaken`). The production client said "Try another category" for any of them, which this one keeps for a name already picked.
    - **What each group of answers is worth in the review, the objections that count, how many void it and whether it's rejected** are the view's (`worth`, `against`, `need`, `voided`), which the server counts again as who's here changes, and are never worked out here (`AGENTS.md`, rule 1). The production client worked them out from the answers and who was there.
    - **A view of the game's earlier review,** which the API's contract says no new game uses, a phase this version doesn't know, or a view off the API's shape says that part doesn't show in this version and that the game goes on (`unknown`), where the production client still drew that review.
- **Why:** the production client's sheet is what players know, and every action has to be within reach of the keyboard and a controller (`AGENTS.md`, rule 14). Nothing a player writes may be lost, and the screen has to say when it couldn't send.
- **Rejected alternatives:**
  - **The step on every save,** as on every other action: the save that crosses into the close would be refused as late, and has to be sent again.
  - **Keeping the production client's Tab and Ctrl+Enter alone:** a controller would never reach STOP!.

## 2026-11-09 · Typing where the keyboard leaves little, the screen makes room [D]

- **Decision:** while the player types in a game where the visible part of the page is under 360 px, as on a phone turned sideways with its keyboard open, which leaves 150 to 250, the screen is cramped: the strip, or its band, the game's screen's buttons and the game's header step aside, and come back as the keyboard closes. In what the keyboard leaves, the field, what it answers and the button that sends it show: the Impostor's clue docks over the keyboard with "Your turn! Give a clue" beside it and "Send"; the players' categories dock theirs with "Done", what to write over them; and Tutti Frutti's sheet scrolls over STOP!'s bar, each field named by its category.
  - **It's decided from the visible part's height alone,** never from the window, the device or the platform (`AGENTS.md`, rule 5), so that it holds where the browser covers the page with the keyboard and where the page itself shrinks.
  - **Game-kit decides it, and the frame and the app each read it** from the focus and the visible part: a game wires nothing beyond its frame and its field's follow.
  - **The header's timer and points go with it** while the keyboard is open.
- **Why:** turned sideways, the keyboard takes about half the screen, and the strip, the buttons and the header took the rest: at 844×390, the band and Tutti Frutti's header reached 182 px, and a keyboard of 190 px starts at 200. The production client had the same flaw.
- **Rejected alternatives:**
  - **Keeping the band while typing,** as while a game needs the height (2026-11-08): with the header, it leaves Tutti Frutti's sheet nothing over STOP!'s bar. The band comes back as the keyboard closes.
  - **Keeping the header, for its timer:** at 740×360, it would leave Tutti Frutti's sheet about 30 px over STOP!'s bar.
  - **Taking Tutti Frutti's focused answer out of the sheet, onto STOP!'s bar over the keyboard:** with the header aside, the sheet scrolling in what's left already shows the field, its line and the bar.
  - **The game asking the app, as it asks for the height:** each field would wire it through its game, where the focus and the visible part tell the app without.

## 2026-11-09 · Every table seats twelve, in two rows [D]

_Replaced on 2026-11-09 by "One table in the middle of the plaza hosts every game"._

- **Decision:** each of the plaza's four tables seats twelve, as many as a game seats, in two rows on the side the strip shows: the six nearest the table where they sat before, and six behind them, staggered between them, on benches of their own a little higher, so that their faces show over the heads before them. The strip's shapes frame both rows from the seats as before, and the strip along the top is framed tall enough for them on a phone turned sideways or a narrow window.
  - **The close-up** of someone in the back row looks over the row before them, rising up to 40° rather than turning far round them, and while it's in close, only their name shows. It keeps what stands at the table off their face too, as the Words table's letter tiles and fruit bowl before those on its bench.
  - **The plaza** moves to make room. The benches are in the way of walking, as the tables are, so the Words table and Twenty-one's stand about a metre further from the fountain, and Trivia's turns a little away from it, so that their benches leave the walk around it open. The Words table's picnic is a little longer, Trivia's podium stands 1 m further from the stage, with its sign behind its back row, and the hourglass, the Impostor's lamp post, a street lamp, two park benches, a flower pot, a tree, a palm and a mast move aside.
- **Why:** parties of 7 to 12 are common in a night of games, and those past a table's seats stood by it in a crowd that hid who did what, on the strip of a phone most of all. Two rows keep the group as wide as six seats around a table, so the strip on a phone shows them as big as it did. Every face shows, and each row's names stand apart from the other's.
- **Alternatives:**
  - **One arc of twelve around each table:** past the table's sides, the seats face away from the strip, and an arc wide enough to keep them facing it puts them metres from the table.
  - **A strip that frames the crowd standing by the table:** those standing hide each other, and nobody sits as at a table.
  - **Stools under the back row:** empty, they scatter the plaza with small mushrooms; a row's benches read as one piece of furniture.
  - **The tables where they stood, their back rows cut short on the fountain's side:** lopsided rows, which the strip frames off its middle. Whole, where they stood, the benches closed the walk around the fountain, so that from in front of it a player went around the tables to reach anything behind it.
- **What it costs:** framed for every seat, taken or not, the band and the view beside a game show a party of six smaller than with six seats: 30 to 35 px a metre on the band, where six seats showed at 41 to 55, and 48 at 1440×900 beside the game, where they showed at 58.

## 2026-11-09 · One table in the middle of the plaza hosts every game [D]

- **Decision:** the plaza has one table, in its middle where the fountain stood, and every game is launched from it and played at it. It replaces the four tables, their families of games (2026-11-08) and their back rows (2026-11-09).
  - **The table** is a horseshoe, the founder's choice among four rounds of concepts rendered in the plaza: a counter curved round its far side, its two arms running on toward the plaza's front, where the plaza view and the strip look from, a cream stone top on a mid-wood edge over a peach body on a deep orange base, with a clay pot on each arm, about 6.3 × 3.7 m. It replaces the crescent this entry first decided, in the same place, which looked out of place in the plaza.
  - **Its twelve seats,** as many as a game seats, are poufs, each its own color, the plaza's six bright ones each between two of its deeper ones (the houses' trims, the stage's curtain and the lawns), so that they read as a set and no two side by side are alike. They stand in one row round its curve, each facing the strip's camera, the outer ones turned from it by 30° at most, so that the strip sees every face. They're listed from the middle outward, so a party of four sits in the middle. The two at the row's ends stand 20 cm further from the counter: there the row has come round toward the camera, and from nearer and higher, as beside a game, one sat there would cover an eye of the one beside them.
  - **On its top** stands a bit of each game, from the props the tables had: the Impostor's mask and envelopes, the word games' letter tiles, laid flat, Trivia's buzzer, and 21's cards and chips. (Changed on 2026-12-04: a little of each game round the Zapping's prize wheel, "The plain table wears the Zapping's look".)
  - **Its choice** lists every game this app has, and the host picks one through the room, as at a table of several before. The registry no longer names a table, and the screens call it the game table.
  - **A tap or a click opens it only on its top and what stands on it,** as the camera sees them, so that one on the ground behind or beside it walks there.
  - **What only the four tables had goes:** their benches, the Impostor's lamp and its light, the hourglass and the big leaning tile, Trivia's podium and its sign, and the picnic. The fountain moves beside the table, south of the stage, where nothing of it stands between the plaza view and the table or before the seats in any view of them; the freed ground gets two trees and four pots, and the park benches, the masts and the lawns' trees and palms move with the plaza's new edge.
  - **The plaza grows 2 m toward its front,** 15%: the walkable ground, the paving and the lawns. The plaza view rests 0.8 m further that way, and follows the player onto the rest.
  - **Twelve names over one row** stand closer on a phone than they're wide, so the names of those at the table are placed so that none covers another: each where it hangs if it fits, or moved across as far as keeps it over its seat, or raised onto the names under it. On the band, where the faces show small, they're set at 11 px rather than 13, and the band leaves them as many rows as its seats' spacing needs, three on a phone in portrait. Where a room's names are too long to fit even so, the longest are cut short, as little as lets them all fit.
  - **The table's id is `games`.** The room knows nothing of the plaza's map, so nothing changes on the server; a walk naming any other table, as an older app's, shows that member standing where it says.
- **Why:** the founder's test of Threshold 5 found the back rows' benches taking much of the plaza and catching walkers, the plaza a little small, taps near a table opening it, as its pick box stood 1.3 m tall over its footprint and covered the ground behind it from the plaza view, and changing games meant walking to another table. One table answers all four.
- **Rejected alternatives:**
  - **Four tables with a tighter pick target:** the accidental opens go, but the benches, the crowding and the walk between tables to change games stay.
  - **A confirmation before a table opens:** a step more on every table opened on purpose, to undo a tap the player didn't mean, where a target that hugs the table keeps the mistake from happening.
  - **Two rows of seats:** the back row's benches are what took the plaza's room and caught walkers, and on a phone the back row's names fell on the front row's.
  - **The crescent first built, and the other concepts:** a banquet, round and oval tables, a café of four tables, a hexagon, a rug, a canopy, and the horseshoe with other tops, bodies, seats and palettes. The crescent looked out of place, and the founder chose this horseshoe, with poufs of twelve colors where the concept's were all lawn green.
- **What it costs:** one row of twelve is about twice as wide as two rows of six, so the views that frame every seat show those seated smaller: 32 px a metre in the strip on a phone in portrait, where two rows showed 41; 34 on a phone turned sideways, where they showed 44; 20 on the band, where they showed 30 to 35; and 33 beside a game at 1440×900, where they showed 48. The horseshoe's row comes round toward the camera, its ends 2.6 m nearer than its middle, so the band, which must keep both whole, shows those seated smaller than the crescent did (twelve at 20 px a metre where it showed 23, six at 43 where it showed 47), and the strip's own shot looks from a little nearer, so that a party framed alone shows as big as at the crescent.

## 2026-11-09 · How Rate's port meets the production client [D]

- **Decision:** Rate plays as the production client's: its lobby, its texts, its phases, its timers, its sounds and its pieces, the yellow number, the 1–10 grid, the guess tiles and the round's highlights. Where it differs, or where the production client said nothing:
  - **"x of y have guessed" counts the view's own numbers,** how many of those who may guess the but on screen did, out of how many may (`guessed`, `guessers`), which the server counts as it does to reveal the but and sends again as people come and go. It's never counted here: the author is secret, so this screen can't tell who may guess. Who guessed (`raters`) only draws faces.
  - **Who's done, everywhere else,** as "x of y have written" and Ready, counts as game-kit counts who's ready: the people at the table who are here, bots included, and anyone who did it before stepping away, never the audience's seat, so that it never reads "3/2" nor waits on one who's away.
  - **The round's moment** moves in on the author of the round's clearest clue, at the round's result, once a round, in the production client's words: "The clearest clue", with the but and its author. A round with no clear but at the table has none.
  - **The strip's cues** never give the author away: nothing while everyone writes nor while a but is guessed, not even who has guessed it, since the one who never does would be its author. As each but is revealed, its author stands out, the table is glad for whoever guessed it exactly, and the author is glad when the table read them, or surprised when it missed them. The round's best and the game's winners are glad too.
  - **The height:** on a phone, the game asks for the screen's height through the writing, each but's rating and each reveal, so that the strip shrinks to its band, and lets go at the round's result, where the strip's cues and the round's moment play. Under the strip, even four players' guess tiles don't fit a phone's place in the reveal's few seconds, and one ask from the writing to the last reveal keeps the strip from growing and shrinking between a but's rating and its reveal.
  - **With the phone's keyboard open,** the field that docks over it carries the player's number beside it, which they need while they type, and where the screen is cramped, what they answer, the round's line, shows over it. What the room said of their but goes with the field, under it, as the Impostor's clue and the players' categories take theirs, so that a refusal sent from over the keyboard shows there. The production client docked nothing.
  - **A whole average** reads as the language writes a whole number, "3", rather than with its decimal, "3,0", as the production client's number format writes it; any other keeps its one decimal, "4.7" or "4,7".
  - **The paces** are the production client's, about 3, 5 and 12 minutes, whatever the table's size.
  - **"Another idea" waits, dimmed, while its ask is on its way,** so that one press asks for one idea. The production client spent two on a double tap.
  - **Send has nothing to send once the player's but is in and the field holds it,** as they wrote it or as the server cleaned it: the production client offered to send it again once the server had cleaned it. Where the writing's time ran out while the room opened again, what the field holds is written as the room comes back, which the server takes within its grace; the production client tried once, and lost it. For the moment before the player's own view of the round comes, the writing shows its card alone, never that they watch.
  - **The reveal's "hit" sound** copies no number: a guess hits where it's the but's number, and the author where their points reach what a guess one away scores, as the API documents it (`RATE_GUESS_POINTS`).
  - **The pick shows at once,** the guess yellow as it's tapped, then as the room holds it (game-kit's shown choice): a guess the room refused or never answered shows the one it holds.
  - **Points read "pts",** as the production client words them, and a game ended early says "Too few players left", with no number.
  - **The refusals every game says alike** are game-kit's; Rate keeps its own codes' words, a but's length with the lengths the API documents. One that came too late, or in a phase that's over, says nothing, as in the production client. Two refusals it never worded get words in its voice: "No ideas left this round." and "It's your but: you can't guess it.", which the production client said only as something gone wrong.
  - **Every action carries the step** the player acted on, as the Impostor's do: none has to cross a phase.
  - **Nothing a player types or picks is ever logged.**
- **Why:** the games play as they do in the production client (2026-11-08), the server decides and the app copies none of its numbers (`AGENTS.md`, rules 1 and 2), and the author of each but stays secret until its reveal, on the strip as on the screen.
- **Rejected alternatives:**
  - **Counting who may guess as the production client did,** those here less one: it assumed the author was here, so it read one too few as the author stepped away, and the audience's seat could take the count past its total.
  - **The round's moment on its top scorer,** "won the round", as Tutti Frutti's: it isn't Rate's story, the but that read best, and the production client has no such words for it.
  - **A whole average with its decimal, "3,0":** a whole number written with a decimal reads oddly, and the language's own format needs nothing new.
  - **Longer paces for a bigger table:** with twelve, a round lasts about five minutes, but the production client's lengths are what players know.

## 2026-11-09 · How Trivia's port meets the production client [D]

- **Decision:** Trivia plays as the production client's: its header with the question's category, the question read alone until its options open, the four options in their colors, the reveal, the podium, its texts and its sounds. Where it differs, or where the new client adds something:
  - **The options' order** is the production client's own shuffle, for each player and each question, exactly, so that a player sees the same order in both clients, and "it's B!" said aloud helps no one. The letter and the color belong to the place on screen, whatever option lands there; the answer sent is the option's index in the server's order.
  - **The player's pick** shows at once, then as the room holds it, as game-kit's shown choice does: one the room refused or didn't answer, or one another device answered first, shows the server's. "Answer sent" shows once the room has the answer, where the production client showed it at the tap.
  - **Who answered** counts as game-kit's who's done does: the people at the table who are here, the bots, and anyone who answered before stepping away, never the audience's seat. It never reads "3/2" and never waits on one who's away, where the production client counted every seat.
  - **The height on a phone:** the game asks for it from the first question to the game's end, through the questions and their reveals, and lets go at the podium.
  - **No end-of-round moment** at a question's reveal: the strip's joy for those who got it right carries it, and the reveal shows everything at once, as in the production client.
  - **Reporting a question** is a list of its reasons that opens in place under its flag, as game-kit's dropdown opens its own, and closes on a pick, a second press or the next question, which sends nothing. Only those with a seat see the flag. The report goes without the step, since its question's index guards it in any phase; every other action carries the step.
  - **Keys:** 1 to 4 and A to D, the numpad's too, pick the option at that place on screen, listened for on the page as game-kit's page keys are: never over a layer, in a field or with Ctrl, Cmd or Alt, and never taking the focus. No arrows, as in the production client.
  - **Ties on the podium** go by more right answers, as the production client orders them, and still share their place.
  - **Its words:** points are "pts", as the production client words them, and "Too few players left" is game-kit's, with no number. The refusals every game says alike are game-kit's, and Trivia says its own, two of them new in the production client's voice: "Wait for the options to open." for an answer before they open, as a clock a little behind the server's can send, and "You're watching this question." for one who watches. Any other says something went wrong, with its code, as the production client does.
  - **Nothing a player picks is ever logged.**
  - **One who left** is named "Someone who left" (`scoreboard.gone`), as game-kit names them in every game, where the production client named them "?" (recorded on 2026-11-11, not a call of the founder's).
- **Why:** the games play as they do in the production client (2026-11-08). On a phone, the question with its four options and who answered doesn't fit under the strip. A moment at every reveal would cover most of it and hold its ranking back, five to twenty times a game. The production client's report was a layer that outlived the reveal, covering the next question and taking its first tap, and it was offered to those without a seat, who were refused.
- **Rejected alternatives:**
  - **A moment at each reveal, on the question's fastest, or only at the last one's:** most of each reveal covered, or one reveal unlike the others.
  - **The height only while a question is open:** the strip would shrink and grow back every few seconds.
  - **The report as a layer over the screen,** as the production client's: it needs Back, and outlives the reveal.
  - **Who answered out of every seat,** as the production client counts it: it waits on those who are away, and on an audience's seat nobody voted for.
  - **The arrows among the keys,** as Dilemma's: the production client has none for Trivia, and four options in a column leave left and right nothing to do.

## 2026-11-09 · How Dilemma's port meets the production client [D]

- **Decision:** Dilemma plays as the production client's: its names, its question over the options, its two halves, its texts, its lobby and its flow from the pick to the reveal and the podium. Where it differs, or where the new client had to say how:
  - **The reveal's shares and its bigger side come from the view** (`result.shares`, `result.majority`, which the server adds), never computed here from the counts, and so does what each scored. The production client worked them out from the counts.
  - **The categories' icons** are the production client's, by the ids the API's contract documents, and a category the app doesn't know gets a neutral icon, a question mark, with its name from the view.
  - **No end-of-round moment.** The reveal lasts a few seconds and comes after every dilemma: a moment would cover most of it, over the percentages and faces that are the reveal itself, ten to twenty times a game. The strip reacts at the reveal instead.
  - **The height on a phone:** the game asks for the screen's height through the pick and the reveal, so that the strip shrinks to its band, and lets go on the podium. At 390×844 the two halves get about 300 px each, the production client's full form, where under the strip they'd get its compact one.
  - **The layout follows the game's own place,** which the game measures, never the window's. The options sit side by side from 600 px of that place, where the production client's were from 680, or where it's twice as wide as tall, as a phone turned sideways; so a computer at 1280×720, whose centered game is about 650 px wide, puts them side by side, as the production client did there. Its low form, under 480 px tall, and its tight one, under 360, apply as the production client's: on a tight place the header goes in one row, and the question goes. While the options show side by side, they grow as wide as the production client's 1080 px within the table, wider than game-kit's 800 px column, which the header keeps.
  - **The keys:** 1 and 2, A and B, and the arrows pick, as the production client's, with game-kit's page-key guards (no Ctrl, Cmd or Alt, no word being composed, no field focused, no layer over the game). A visible ring shows on the focused half, and on a new dilemma the half in the same place keeps the focus, so that a controller keeps its place.
  - **"Picked n/N" counts as game-kit's who's-done row does:** the people at the table who are here, the bots and anyone who picked before stepping away, never the audience's seat. It never reads "3/2" and never waits on someone away, where the production client counted every seat.
  - **The pick shows at once,** then as the room holds it (game-kit's shown choice); a refused or unanswered pick shows the server's.
  - **No sound as a dilemma opens,** as in the production client: the reveal's sound is the beat.
  - **Its own line for one who watches,** "You're watching this one.", where game-kit says "this round"; the refusals every game says alike are game-kit's, and "Too few players left" has no number.
  - **One who left** is named "Someone who left" (`scoreboard.gone`), as game-kit names them in every game, where the production client named them "?" (recorded on 2026-11-11, not a call of the founder's).
- **Why:** the production client's Dilemma is what players know, and its screen depends on the place it has more than any other game's. The server decides every number (`AGENTS.md`, rule 1), and every action has to be within reach of the keyboard and a controller (rule 14).
- **Rejected alternatives:**
  - **The production client's arithmetic for the shares and the bigger side:** two counts and no rule, but a number computed on the client.
  - **One neutral icon for every category,** until the ids were documented.
  - **A moment on every reveal, or only on the last one:** it would cover the reveal, or come right before the podium's own.
  - **The production client's 680 px:** a computer at 1280×720 would stack the options where the production client put them side by side.
  - **Keeping the duel within game-kit's 800 px column:** on a computer, the halves would be narrower than the production client's.
  - **"Picked" over every seat, as the production client counted:** it may never reach its total while the reveal comes anyway.

## 2026-11-09 · The table's views frame the seats taken [D]

- **Decision:** the strip, its band and the view beside a game frame the seats taken at the table and its two middle seats, with every seat between them, rather than all twelve. As people sit down and get up, the framing eases to the new seats on the camera's own spring, from where it is and at the pace it has.
  - **The two middle seats** are framed with nobody else there, and with whoever sits off to one side, so the camera never leaves the table's middle, and one or two show as big as two seats do.
  - **A party of four** shows at 78 px a metre in the strip on a phone in portrait, 48 turned sideways, 51 on the band and 79 beside a game at 1440×900; **a party of six** at 57, 48, 47 and 55. The tables of six showed them at 41, 44, 41 and 58. Twelve show as before.
- **Why:** what "One table in the middle of the plaza hosts every game" costs: a party of four to six, the usual one, showed at about half the size it did at the old tables.
- **Rejected alternatives:**
  - **A move of the camera for each change,** as between views: people sit one after another while it moves, and every move sets off from rest, so the camera would stop and start again with each one.
  - **At least the six middle seats,** the size of an old table: a party of four would show no bigger than six.
  - **Less room for the outer arms beside a game,** to show six at 58 there: the 300 px beside a game at 1440×900 show them at 58 only with the outer avatars' hands cut off by the screen's edge and the game's rim, even with their arms at rest.
- **What it costs:** beside a game at 1440×900, six show at 55 px a metre rather than 58: six in a row are a metre wider than six round a table were. And on a phone in portrait, the strip of a pair is about as near them as the round's close-up, so the move into it backs off a little, as it does from the band.

## 2026-11-09 · The table's choice is a grid of illustrated tiles [D]

- **Decision:** the host picks the game from a grid of tiles, the founder's choice among eight concepts: the "Arcade" one, in the games' cozy look.
  - **A tile** is square and filled by an illustrated scene of its game, flat, in game-kit's palette with the plaza's ink outline, with the game's name and a short line over a dark fade at its foot.
  - **A mode,** as the Zapping, is a wide banner over the rest, its scene at its end. The night's awards will be a locked tile at the end. Each comes with its own ticket, and until then the grid shows the six games.
  - **The grid:** two to a row on a phone held upright, four on a computer, centered over the plaza, and as many as fit on a phone turned sideways, six at 844 px, so that every game shows at once.
  - **The looks:** the keyboard's and a controller's place is a thick yellow ring, and the tile grows a little, except with less motion; the room's pick, as the host comes back to change it, has a pink border and "Picked"; a locked game is greyed, with "Locked" taped across its corner and why in place of its line.
  - **Each game brings its card** as data beside its name, in its own folder: its line in every language, its color and its scene. The registry reads the cards with the names, without loading any game, so a new game's tile is its own card and its registry line.
- **Why:** the list named the games and said nothing of them. A scene and a few words tell the games apart at a glance, by touch, and from across a room with a controller, in the plaza's look.
- **Rejected alternatives:**
  - **The other seven concepts:** soft cards with an icon over the words, a deck of tilted playing cards, ribbons, photos, app icons, a bento grid and bubbles.
  - **The cards loaded with the table's choice,** rather than with the entry: six more requests as the choice opens, and tiles that show without their scenes for a moment, for about 2 KB.
  - **Five to a row on a phone turned sideways,** as the concept: with six games, the sixth goes alone to a second row, mostly under the fold.
- **What it costs:** the entry grows by about 3.6 KB brotli, the cards about 2 KB of it. Turned sideways, a tile is about 127 px wide, so some lines take two lines over its scene.

## 2026-11-09 · How 21's port meets the production client [D]

- **Decision:** 21 plays as the production client's duel: hand after hand, everyone against a rival at their table, the closest to 21 without going over winning the hand; its lobby, its texts, its header, its table, its cards and their deal, the hands turning face up, its sounds and its podium. Where it differs, or where the new client had to say how:
  - **Only the duel is ported,** the rules the API's contract documents (`rules: "v2"`). The production client's earlier version, against a dealer, isn't: a view of other rules says that part doesn't show in this version, and the game waits for the lobby.
  - **What a hand is worth,** its total, both totals of a soft hand ("6 / 16"), what a first card shows ("1 / 11"), the winner's total in the verdict and a 21 of two cards, is a pure function in the protocol, of the card values the API documents, as Tutti Frutti's letter check is. It's only shown: every outcome, point, total and winner is the view's.
  - **Every hand turns face up** at the moment the API documents, the result's start (`revealAt`) and its pause of 600 ms, one constant in the protocol, on the server's clock: the same moment for everyone, after a reconnection too. Until then nothing tells how the hand went, the points included: the header's points and everyone's stand where they were before the hand, the hands won too, which order equal totals. A screen that saw the hands turn keeps them face up for the rest of the hand, even as a new estimate moves the server's clock back before the moment.
  - **Everyone's points rank equal totals by more hands won,** in the header's sheet and under each hand's result, as the game's end ranks them, so that the three never disagree.
  - **The verdict at the player's table** reads the table as its rows show it, the player and their rivals still dealt in, as the caption "Against …" does while the hand is played: it names whom the server gave the hand's points to there, in the room's order, with the first one's total. A rival who left as the hand settled, whose row goes, leaves the player alone, and the goal; where the view says neither a winner nor that everyone there went over, the table's top keeps the goal rather than guess.
  - **No end-of-round moment.** The result lasts a few seconds and comes after every hand: a moment would cover the turn and the verdict, five to fifteen times a game. The strip reacts only at the turn, never before it: the table is glad for those who won or tied at their table, surprised for those who went over, and glad for the game's winners. Nothing of a player's own cards reaches it.
  - **The height on a phone:** the game asks for the screen's height as one ask, from the first hand to the podium, through every hand and its result, and lets go at the podium, so that under the band Hit and Stand show on a phone 360×640 in portrait, and the strip doesn't shrink and grow back every few seconds.
  - **Points read "1 point" and "N points",** as the production client's duel words them, game-kit's own words, rather than "pts".
  - **The timer** is the production client's: the hand's own clock while it's played, then the phase's deadline, urgent in its last 5 seconds in every phase, the result's and the podium's included. Its seconds tick only while the player's hand is still open.
  - **No game keys,** as the production client has none: Hit and Stand are buttons, which a finger, the mouse, the keyboard and a controller reach. On the next hand, the one in the place of the one that had the focus takes it back (game-kit's focus that comes back to its place), so that a controller keeps its place.
  - **The refusals every game says alike** are game-kit's, and 21 keeps its own line for one who watches: "You're watching this hand.". A hit or a stand that came too late, for a hand already done, or a podium that's over say nothing, as in the production client.
  - **A 21 on the deal is celebrated only as news:** its words, its confetti and its sound play once a hand, within 3 seconds of the deal on the server's clock, as the production client's do; a screen that comes later in the hand, as a reconnection, shows the 21 without them.
  - **Its sounds follow the hand, not the phase:** a hand dealt straight to its result plays the deal's sound as its cards fly in, and the flip and the player's outcome as it turns, as any hand does, where the production client's played neither, since it heard them only as the phase changed. The turn's sounds and the strip's reactions come only with a turn this screen saw, the hand face down on it first.
  - **The hands the lobby offers,** 5, 10 and 15, are the presets' own, which the API documents, taken from them rather than typed again; the time to decide offers every value the API takes.
  - **Cards fly in only for a hand this screen saw dealt,** and the game's first hand where it started on this screen. A screen that comes in mid-hand, as a reconnection, shows them in place, as the production client's own rule for motion says: its cards flew in again on every mount.
  - **The playing card stays in the game,** not in game-kit: 21 is the only game with cards. Its hearts and diamonds are the plaza's red, rather than the production client's own, a shade darker, so that the game has one red, its tile's.
  - **Its tile at the table's choice** is the founder's concept's, an ace and a king with chips, on the plaza's red, as the concept draws it. Game-kit's palette gains that red for the tile and the cards: the production client's has none.
- **Why:** the games play as they do in the production client (2026-11-08). The server decides every outcome and number (`AGENTS.md`, rules 1 and 2), and the API documents the card values and the pause before the hands turn for its clients to follow. Every action has to be within reach of a controller (rule 14).
- **Rejected alternatives:**
  - **The server sending each hand's value and the moment the hands turn,** in its views: a change on the server for what the API already documents for clients to mirror.
  - **A moment on the last hand alone:** one result unlike the others, right before the podium's own.
  - **The height only while the player's hand is open:** the strip would shrink and grow back every few seconds.
  - **A timer never urgent outside the hand,** as Trivia's and Dilemma's: the production client's 21 turns it urgent in every phase.
  - **Cards flying in on every mount,** as the production client's: a reconnection dealt the hand again.
  - **The deal's and the turn's sounds only as the phase changes,** as the production client's: a hand dealt straight to its result would deal and turn in silence.
  - **The hands turning back face down** when a new estimate moves the server's clock back before the moment, as Trivia's options hide again: the cards would turn twice, and the verdict and the points slide again, while, unlike Trivia's answers, nothing the player does waits on the moment.
  - **Equal totals in the room's order** in the sheet and under the result, as the production client's: the sheet and the podium would rank the same totals two ways.
  - **The table as the server's tables name it,** a rival who left included, as the production client's: a verdict could name one whose row is gone, and whose total left with their cards.
  - **Keys, as H and S, or 1 and 2:** the production client has none, and its two buttons already answer every input.
  - **The tile on coral,** the palette's nearest to the concept's red without one: it was Hidden Word's color too, the two tiles one over the other on a phone held upright.
  - **The production client's own red for the hearts and diamonds:** two reds a shade apart, on the tile and on the cards.

## 2026-11-09 · How the awards' port meets the production client [D]

- **Decision:** the night's awards ("Tonight's Awards", "Premios de la noche", the production client's names) play as the production client's ceremony: its title card, one award at a time with its drumroll and its reveal, and the night's table, its texts, its looks and its sounds. Where it differs, or where the new client had to say how:
  - **A game at the plaza's one table,** played there as every game, with everyone seated and the strip watching, rather than a card in the lobby. It has its own tile in the table's choice, the last one, locked until the room's night reaches its mark: until the view's `session.played` reaches its `session.awardsFrom`, it says how many more games it waits for, "Opens in 2 more games", the concept's words, with the production client's word for a game in Spanish, as the line once it's open; from then on, the host's tile says how many the night played, "5 games played", and opens the ceremony at a press with the room's own action, never a pick, while everyone else reads that the host can open the awards, both in the production client's words. Every number is the view's, and a start the room finds early still says why, "No awards yet: play a little more.". How a game starts, picked or by an action of the room's own, and whether the room keeps it locked until the night's mark, are its registry line's data, so that the table's code names no game. A locked awards tile is a locked tile as any other: greyed, taped, and out of a controller's and the keyboard's way. Its tile is lilac, the palette's nearest to the deep violet of its concept.
  - **One end-of-round moment, at the MVP's reveal,** on its first winner at the table, in the game's words; none when no winner is at the table. (And one at the consolation prize's reveal, its winner left dizzy, since 2026-11-18: "The last of the night is left dizzy".)
  - **The strip's cues:** nothing through the drumrolls, since who takes an award is the server's until it's revealed. At each reveal, the winners at the table are glad for an award to be proud of, and surprised for one that teases; at the night's table, the MVP's winners are glad.
  - **The height on a phone:** the game asks for it from the title card through the last award, one ask, and lets go at the night's table.
  - **The table's award icons and "+N"** are one button on each row, which unfolds the names of the awards it took in place, and a second press folds them, where the production client named them only on hover (`AGENTS.md`, rule 14).
  - **The drum's beats** are the production client's, as fractions of the view's own drumroll, from when an award shows to when it's revealed, so that no server number is copied.
  - **The host's controls:** "Next" and "Back to the lobby" show only to a host who's seated, since the room refuses them from one who only watches; "End game" shows to any host, and stays through the ceremony.
  - **"Next" during the drumroll** is dimmed but still within reach, a press doing nothing until the reveal, and it's the same button from award to award, so that a controller keeps its place.
  - **Places on the night's table** are each row's position in the server's order, 1 to n.
  - **An award or a game this version doesn't know** reads generically: "A new award" / "Un premio nuevo", with the view's number as its line, and "Another game" / "Otro juego" over it, where the production client showed their raw ids.
  - **Widths:** an award's card keeps game-kit's card width, the production client's 560 px, and the night's table grows with the column.
  - **The audience's seat** reads "The audience" everywhere, never as the view names it.
  - **A phase this version doesn't know,** or a view off the API's shape, says that part doesn't show in this version and that the ceremony goes on (`unknown`), where the production client showed its title card (recorded on 2026-11-11, not a call of the founder's).
  - **The audience's and the stream's parts** came with Threshold 9: the audience watches, with nothing to vote on, and the ceremony has no secret for streamer mode to hide (`architecture.md` § 3.18).
- **Why:** the games play as they do in the production client (2026-11-08), and every game is launched from and played at the plaza's one table (2026-11-09), so the night ends there too, with everyone seated and the strip for its reactions. The server decides every award, number and order (`AGENTS.md`, rule 1), and every action has to be within reach of the keyboard and a controller (rule 14). Ten moments of about four seconds would cover most of each award's five-second reveal, and the MVP is the night's peak. On a phone, an award's card with a quote, a long title or several winners doesn't fit under the strip.
- **Rejected alternatives:**
  - **The production client's card above the choice,** for everyone at the table, as a lobby of the awards' own: the choice already shows every game as a tile, and a card over it would push the tiles down on a phone.
  - **The ceremony on the plaza's stage:** a new 3D view, left for after the switch (2026-11-10, "After the switch, the plaza has things of its own to do").
  - **A moment at every reveal:** it would cover each reveal, ten times a ceremony.
  - **The drum's beats in the production client's milliseconds:** a copy of the server's drumroll's length.
  - **"Next" and "Back to the lobby" for a host who only watches,** as the production client showed them: the room refuses them, and the refusal would say something went wrong.
  - **An unknown award's or game's raw id on screen,** as the production client showed it.

## 2026-11-09 · Every game plays as a round of the Zapping as in the production client [D]

- **Decision:** each of the seven games the Zapping's wheel can land on plays a round as the production client's: as on its own, under the match's banner. Where the new client had to say how:
  - **Its line on the wheel** is the production client's own, in English and Spanish, in the game's folder beside its name and its card (`wheelLine/`), which the registry carries without loading the game. 21's is its duel's line, the rules it plays. Some lines name a round's short hand, "One question", "Three tough calls", "One hand" and "One round, 4 categories", which the API's contract documents for a Zapping round, so a line changes when its short hand does.
  - **In a round, the header shows neither the game's count of rounds nor the player's points,** and so no sheet of everyone's: the match's banner holds them. Where the title is the count, as Trivia's question, Dilemma's dilemma and 21's hand, the header has no title at all, as the production client's, and the category's chip keeps to the row's end; Dilemma's tight header in one row loses its title too. game-kit's header takes a title of none for it, which drops the title's row when nothing else is in it.
  - **Everything else shows as on its own,** the timer, the rules' "?", the category, the letter, and the host's "End game", which ends the whole match.
  - **The line as the game starts** follows the round's snapshot, which never says it started, so a game reads nothing more for it.
  - **21's hand deals as its round starts,** as a game's first hand does where the game started on this screen, though the round's snapshot never says it started: in a round, 21 deals the hand on its first screen where it was dealt within the time a deal is news on the server's clock, the 3 s within which its 21 on the deal is cheered, since a round's game is mounted as its round starts. A screen that comes in later in the round shows the cards in place, as on joining a game that runs. Its first screen plays no sound for the deal, as a game started on this screen plays none.
  - **On its own,** every game's header is as it was: a game reads the round from its snapshot, false or left out on its own.
- **Why:** the games play as they do in the production client (2026-11-08). In a round, "Round 1/1" and the game's own points say nothing, and the wheel has already said the game's line.
- **Rejected alternatives:**
  - **The line in the name's folder:** a file that holds the name and the line has two jobs, and a folder named `wheel` would sit beside Tutti Frutti's own wheel, its category draw.
  - **A start line hidden by the round as well:** two sources for one rule, when the round's snapshot already says the game didn't start on its own.
  - **An empty title kept in a round:** an empty heading a screen reader may announce, and a row with nothing in it over 21's points.
  - **The lines' numbers as parameters** from the contract's short hands: one number a line, most of them written as words, and the production client writes them in.
  - **A round's snapshot saying it started where the match saw it start,** for 21's deal: every game would show its line again in a round, or hide it by a rule of its own.
  - **A second flag in game-kit's snapshot,** the round seen starting on this screen, set by the Zapping: a field of every game's contract for one game's motion, and the Zapping following the match from before each round to set it.
  - **Every round's first screen of 21 dealing,** whenever its hand was dealt: a screen that comes in late in the round, as on opening the app again, would deal a hand it never saw dealt.
- **What it costs:** the seven lines in two languages load with the entry, as the names do: it grew from 105.05 to 105.38 KB brotli.

## 2026-11-09 · How the Zapping's port meets the production client [D]

- **Decision:** the Zapping plays as the production client's: a match of short rounds of the other games, each picked by the wheel and played with that game's own screen under the match's banner, then the standings, and the match's podium; its lobby, its texts, its banner and its flow. Where it differs, or where the new client had to say how:
  - **It stays a game,** in `games/shuffle`, which imports no other (`AGENTS.md`, rule 6). The app gives it, through its context alone, the other games by name and a way to play a round of one inside its own screen (`RoundsContext`), as the production client handed its Zapping the list of games. Only the game the registry marks as playing rounds of the others gets it.
  - **Its names** are the production client's: "Shuffle" in English and "Zapping" in Spanish. Its tile at the table's choice is the founder's concept's wheel, on lilac, the wide banner over the rest, with "A bit of every game".
  - **The spin** keeps the production client's flips, timed from the server's spin, and draws its card's wheel over them, the founder's concept's, where the production client showed the names alone: a slice for each game that can come up, turning a slice a flip, so that the slice under the pointer is the name shown and the server's pick lands under it.
    - Its pops and its landing play only where this screen sees it turn. A screen that comes in after the landing shows the pick in place, without the beat the production client gave it there.
    - With less motion, the wheel and the names stand on the pick from the start and nothing pops; the landing and its reveal still come at its moment, as the production client's.
    - The names' panel keeps the height of the longest, where the production client's grew and shrank as they flipped, and the spin centers in its place, as the production client's.
  - **The height on a phone:** the Zapping asks for the screen's height from the first spin to its podium, as one ask, so that the strip stays its band through the whole match, rather than shrink in every round whose game asks and grow back for the few seconds between rounds, and twelve players' standings fit under it.
  - **"End game":** in a round, it stays in the round game's own header, where the host ends the whole match, as the room's end does; between rounds, it's in the banner. The production client had it in the room's bar, which the new client doesn't have.
  - **The strip:** joy for the round's first places at the standings, and for the match's winners at the podium; nothing at the spin, and no end-of-round moment of the Zapping's own, since the round's game may have just played its own and the standings show everything at once.
  - **The podium's ties** go by rounds won, as the production client orders them, still sharing their place.
  - **The lobby's games:** a chip for each game a match can play, by the name the app gives it. The last two on show dimmed and can't be turned off, where the production client's chips took a tap and silently did nothing. All of them is sent as none only while the app can play a round of every game the wheel lists, and as the list of those it can otherwise, a pace's too, so that the wheel never lands on a game this app can't play; a list of every game the app has reads as all of them, so that a pace still matches.
  - **"By place: 10 · 7 · 5 · 3 · 2 · 1"** is built from a protocol constant of the points the API's contract documents, never written into a text.
  - **A round of a game this version doesn't have** shows the app's card in the round's place, in the production client's words, with the platform's way to the new version where it has one; the version watch checks at once, and the match goes on.
  - **The skip goes without `at_step`,** since the round it names guards it: a round's game moving to its next phase while the host's question is open must not lose it. The production client sent the step and sent it again once on `stale_action`.
  - **A skip refused as too soon after the wheel's spin** goes once more by itself, as the production client's, as the server's clock passes the API's documented guard after the view's `spinAt`, plus the production client's 100 ms margin, which is the client's own. Meanwhile it's still on its way, so the host's next yes isn't sent; and a second "too soon" is said under the banner, where the production client kept quiet, so that the host's yes is never lost in silence.
  - **A game this version doesn't have is "a game"** wherever the match names one, in the banner, the wheel, the standings and the rounds played, where the production client showed its raw id. Doubt is never offered and never sent.
  - **The banner** keeps the production client's row. Where it's too narrow, the controls that don't fit go to a second line, never squeezing the points, and the round alone, between rounds, is never cut; in a round, its game's name and the round are cut short first, as the production client's. Between rounds, the rules' "?" shows for everyone but the host, whose skip takes its place, as the production client's; in a round, the round's game has its own.
- **Why:** the games play as they do in the production client (2026-11-08), and a game imports no other (`AGENTS.md`, rule 6), so the app, which knows the games, plays the round where the Zapping says. The server decides every place, point, double and winner (rule 1), and every action has to be within reach of a controller (rule 14).
- **Rejected alternatives:**
  - **The host unwrapping a round itself,** mounting the round's game and a separate banner over it: the host would have to know the Zapping's view and its layout, and two modules would share one screen without either owning it.
  - **The height only while a round's game asks for it:** the strip would grow back for the few seconds between rounds and shrink again in the next round, and twelve players' standings would scroll.
  - **"End game" only in the banner, always:** the round's games would hide theirs, and the banner would be too crowded on a phone in a round.
  - **A chip that does nothing,** as the production client's last ones: nothing says why.
  - **All the games always sent as none:** the wheel could land on a game this version doesn't have.
  - **The skip with the step, sent again once on `stale_action`:** the second try carries whatever step the screen has by then, which defeats the step's guard.
  - **The card's wheel of six slices turning on its own in the spin:** it would land on a color that says nothing of the pick, and turn out of step with the names.
  - **A second "too soon" kept quiet,** as the production client's: the host's yes would be lost with nothing said.

## 2026-11-09 · A field's claim on Back covers nothing

- **Decision:** a game's claim on Back says what makes it (`BackClaim`, game-kit's context): a layer of its own, as a question or a sheet, which covers its screen, or one of its fields while it has the focus (`leaveOnBack`), which covers nothing. A claim that says nothing is a layer's, so every layer stays as it was. Only a round's layers keep the Zapping's banner out of reach: while the player types in a round's field, one press on the banner acts.
  - **Back doesn't change:** in a field, it still leaves the field first, in a round and on its own, and a round's claims still take it before the match's.
  - **A game whose screen hands its `claimBack` down,** as Rate's and Tutti Frutti's do to their fields, hands on what claims it too. One that doesn't makes its field a layer, which keeps the banner out of reach as before, but never sends Back astray.
  - **Claims in place that aren't fields stay layers,** as Hidden Word's risked word and Trivia's report list: they hold Back until they close, so a question opened over them from the banner would find Back going to them first. A field's claim goes as the focus leaves it, which a press on the banner does.
- **Why:** while a round's field had the focus, its claim made the banner inert, so the host's first press on the skip only took the focus out of the field, and a second one asked. Escape and B in the field did the same as that first press.
- **Rejected alternatives:**
  - **The host telling a field from a layer by the focus** as the claim comes: it would read the game's page from outside, and a dialog that opens on a field would pass for one.
  - **A mark on the function a field claims Back with,** which the host would read: no game would change, but the contract wouldn't say it, and a game that wrapped the function would lose it without a word.
  - **Only game-kit's dialogs and sheets covering,** every other claim covering nothing: the claims in place above would leave the banner in reach.
  - **A second way to claim Back for fields** in the context: one more member in every game's context and its tests' fakes, for what one word on the claim says.

## 2026-11-09 · The lobby names the last game's winners

- **Decision:** back in the lobby, the room's panel names the last game's winners as the room's view gives them (`lastResult.winners`): the ones the game's podium named, in the server's order, never worked out from the points. In words:
  - **Who won:** "Caro won." / "Ganó Caro.", and several, "Pixel and Luna (you) won." / "Ganaron Pixel y Luna (tú).", joined as a game's podium joins them. The player is marked "(you)", as the panel's line already did; the audience's seat is "The audience", as on the podium; one who left goes by the name the room kept for them, or else "Someone who left".
  - **No winners,** told apart by what the view documents:
    - with no points kept, the host ended the game, from the podium too: the panel's text as it was, "The host ended it, so no points were kept.";
    - with points kept, nobody won: "Nobody won." / "Nadie ganó.";
    - after a game whose end names no winners, the night's awards: only "Last game: Tonight's Awards", with no second line. Their registry line says so (`namesWinners`), so that the panel names no game.
  - **A result without `winners`,** kept from before the API had them, still says who had the most points, as before.
- **Why:** who won is the server's to say (`AGENTS.md`, rule 1), and a game may break a tie on points or leave out one who left, so the top totals aren't the winners. The words echo the podium's headline ("¡Ganó Caro!"), quietly, after the fact. An empty list means one of three things, and the points kept and the registry tell them apart without the client guessing: no text says more than the view does.
- **Rejected alternatives:**
  - **One text for every empty list,** as "No winners this time.": after the awards, which crown an MVP, it reads wrong.
  - **A label, "Winner: Caro":** Spanish would need "Ganador" or "Ganadora", by a gender the app doesn't know.
  - **The awards told apart by their id** in the panel: a system asking for a game's name instead of reading its data.
  - **"You won!" for the player:** one more text for one case, where the line already marks the player.

## 2026-11-09 · As a round, the Impostor's host moves on to the results

- **Decision:** as a round of the Zapping, the host's button at the Impostor's round result reads "Results" / "Resultados". On its own, it still reads "Next round" / "Siguiente ronda". A round of the Zapping plays one round of the Impostor, so the press ends it, and the match goes on to its standings, or after its last round to its podium.
  - **The word** is the production client's for what follows the last question or dilemma in Trivia and Dilemma, which already read it as rounds.
  - **The other games' results** promise no more of the game as rounds: Tutti Frutti's, Rate's and Hidden Word's say "Ready", 21's has no button, and Trivia's and Dilemma's line reads "Results" after their last question or dilemma.
- **Why:** a button says what it leads to. The production client's Impostor offered "Next round" in a round too, which led to the match's standings, not to another round of the Impostor.
- **Rejected alternatives:**
  - **"Next round," as the production client's:** in a match, the next round is the match's, of another game.
  - **"Continue":** a word no game here uses, which says less than "Results".
  - **The standings named:** after the match's last round, the press leads to its podium.

## 2026-11-10 · Every screen draws in the app's own Roboto, as heavy as the production client's

- **Decision:** the app ships Roboto, and every screen, the app's own and every game's, draws its text in it, on every platform, never in a Roboto of the device's. (One exception since: Google's sign-in button draws in Google Sans Medium, as Google asks, "The providers' buttons follow the providers' own rules".)
  - **Two faces:** Regular for every weight up to 500, and Bold from 600 up. The production client ships Roboto's regular face alone, draws 500 as it is, and thickens it alike for 600 to 900, about as heavy as Roboto Bold (`architecture.md` § 7.22).
  - **What it ships:** Roboto 3.015, Google Fonts' Latin and Latin Extended subsets as woff2, in the app's own files with their license, the SIL Open Font License (`apps/client/src/fonts/`). Latin holds every letter and sign of English and Spanish; a browser fetches Latin Extended only for a character in it, as one in a player's name.
  - **Never in the way:** the text shows at once in the system's font and swaps to Roboto as it comes (`font-display: swap`).
- **Why:** in the founder's playtest, the text looked heavier than the production client's, which reads better. The app named Roboto but shipped none, so a PC drew its system font, Segoe UI on Windows, whose 800 and 900 are its Black, and a phone its own Roboto, or its maker's font, with real heavy faces: both much heavier than the production client's at the weights its games use most.
- **Rejected alternatives:**
  - **Roboto's regular face alone, the browser thickening it** for 600 and up, as the production client does: one file fewer, and Chromium thickens it much as the production client's renderer does, but each browser thickens a face its own way, so Safari, on an iPhone, would draw it differently.
  - **A face for each weight,** Medium for 500 and Black for 900: heavier than the production client's at those weights, and more to fetch.
  - **The device's own Roboto first** (`local()`): a phone's may be another version, with heavier faces, and a computer has none.
  - **The `@fontsource/roboto` package:** 532 files and 4.4 MB to install for four that rarely change, and its stylesheets give each weight a face of its own and an older format the app doesn't need.

## 2026-11-10 · After the switch, the table dresses for the game it plays [D]

- **Decision:** a direction for after Threshold 10, its concepts first. The plaza keeps its one table, and nobody moves to change games: the table and the plaza around it dress for the game the room plays.
  - **As the room takes the host's pick,** the table clears and comes back dressed for that game, with a short bounce and its sound. The Impostor dims the plaza to dusk, with a lamp over the table and an envelope at each seat; Trivia lights it as a quiz show, with a buzzer at each pouf; 21 lays green felt, with cards and chips; Tutti Frutti, papers and pencils; Dilemma, a paddle in each of its two colors at each seat; Rate, paddles with numbers. With no game picked, the table shows a bit of each, as now.
  - **A dressing shows only what the room's view says,** and decides nothing: the paddles go up as the votes are revealed, and a buzzer lights as the view says its player has answered.
  - **In the Zapping,** each spin of the wheel dresses the table for its round's game.
  - **The four tables' props,** which left with them (the Impostor's lamp, the hourglass, Trivia's podium and the picnic), can come back as dressings.
  - **A dressing is data,** as a table is, and loads only when its game is played. The seats don't move, so the strip, its band and the view beside a game frame them as now. Without WebGL2, nothing changes.
  - **Concepts first:** the Impostor, Trivia and 21 dressed in the plaza, for the founder to judge before anything is built.
- **Why:** one table took the walk out of changing games, but every game now looks the same from the plaza, and the plaza lost the sense of where the group plays. The four tables gave each family a place, and made the group walk to change. Dressing the one table gives each game its place without the walk.
- **Rejected alternatives:**
  - **Several tables again, the room seating everyone at the picked game's on its own:** the crowding and a framing for each place, which one table answered, come back; a room plays one game at a time, so most tables would stand empty; and the Zapping would move everyone every round.
  - **The four tables as they were:** changing games meant walking to another table (2026-11-09).

## 2026-11-10 · After the switch, the plaza has things of its own to do [D]

- **Decision:** a direction for after Threshold 10, in `plan.md`'s order. All the fun is at the table, and between games the plaza offers nothing: it gets fun of its own, the table's opposite, with no rules, no host and no wait, alone or with whoever is near.
  - **Toys with no rules,** which decide nothing: a ball everyone can kick, a piñata the plaza breaks together, the fountain, swings, an instrument to play.
  - **Fair stalls:** games of about half a minute, for one or two, each launched from its stall. A stall's score, as any game's, is the server's (`AGENTS.md`, rule 1).
  - **Things that change:** the plaza dressed for the season's festivities, and a kiosk for a daily game.
  - **The stage hosts the night's awards:** the group goes up for the ceremony, once a night.
  - **Houses:** each player's own, which they decorate and others can visit (2026-11-11, "After the switch, the plaza is made to be shared, and light on the server"). (On hold with the fair stalls, until the ball and the piñata keep players in the plaza, since 2026-11-12: "The plaza serves the table".)
  - **Tried cheaply first:** a ball and a piñata, to see whether players stay in the plaza between games, before any stall is built.
  - **All of it is extra:** nothing in it is needed to play, and without WebGL2 the games play as before (rule 9).
- **Why:** a plaza to spend time in needs things to do in it, the time between games included: waiting for the group, or watching a game one isn't in. Walking is a chore when the whole group must do it to change games, as with the four tables, and fine when it's an event, as the awards once a night, or one player's own choice, as a stall.
- **Rejected alternatives:**
  - **A plaza only to walk in:** spaces with nothing to do in them empty out.
  - **The stalls first:** if a ball and a piñata don't keep players in the plaza, stalls won't either.

## 2026-11-10 · How a new language joins [D]

- **Decision:** the app ships English and Spanish, as from day one (`AGENTS.md` § Languages). A third language joins after Threshold 10, one at a time. The first candidate is Brazilian Portuguese.
  - **The UI joins whole:** every key, in a locale file of its own, in the core's dictionaries and in each game's (its texts, its name, its card and its line on the wheel), drafted and then reviewed by native speakers, never shipped unreviewed. Once the repo is public, a translation platform free for open-source projects, as Weblate or Crowdin, can take the community's reviews.
  - **The games join by parts:** first those with little text of their own, as 21, the Zapping and the night's awards; then the word and vote games; Trivia last. Which game languages a room can pick, and which games each one plays, is the server's, read from its API: a game the room's game language doesn't play yet shows locked on its tile, saying why, as an unavailable game is today. That needs the API to say it.
  - **A player's UI language and the room's game language stay apart,** as now: the UI is each player's, and the game language the host's, for the whole room.
- **Why:** the UI's text translates well, and its review is small. A game's content is the server's, and can't be checked here. Joining by parts lets a language open early, with the games that play well in it, rather than wait for all of them. Brazilian Portuguese: Brazil is in Latin America, as the plaza is, and among Discord's largest countries in public estimates.
- **Rejected alternatives:**
  - **Every language at once, machine-translated and unreviewed:** a party game lives on its words and jokes, and wrong ones read at once.
  - **A game's content translated for each player:** it works only for closed content, never where players write or guess words, as in the Impostor and Tutti Frutti.

## 2026-11-11 · After the switch, the plaza is made to be shared, and light on the server [D]

- **Decision:** a direction for after Threshold 10, in `plan.md`'s order. The plaza spreads through what players show in it, moments with a day and an hour, and what leaves it with a way back in, and almost none of it asks the server to keep anything.
  - **Houses as a calling card:** decorated only from a catalog, with no text or picture of a player's own, so that there's nothing to moderate. Anyone visits one by a code or a link, even with its owner away, as a copy of how its owner last left it, as Animal Crossing's dream addresses do. It's saved once, as its owner finishes decorating, and shared as a picture. (On hold since 2026-11-12, and the weekly night comes first: "The plaza serves the table".)
  - **A weekly night:** a game night and the night's awards on the stage, at a fixed hour, open to everyone, with a free keepsake for those who came; and the plaza dressed for each season's festivities. Public by appointment, rather than plazas open all day.
  - **Everything shared carries a way back in:** the postcard of the night, grown from sharing a result as an image (2026-11-11, "Sharing a result as an image comes before the switch"), with the group's characters, the podium and the awards, and a house's picture, each naming Partydita's address, never a room's code. In Discord, the player's status can say they're in the plaza and how many are with them, so that friends join; it needs one more Discord permission, so a short check in real Discord comes first, as for Discord's own way to share a picture to the chat.
  - **Play that starts on its own:** the toys and the instrument (2026-11-10), gestures, and quick phrases from a list rather than open chat: lighter, fit for players from 13, and nothing to moderate. Later, a streamer's audience as small figures by the stage, cheering as it votes.
  - **Light on the server:** the app sends the room what passes, as a walk, a gesture, a kick, a hit on the piñata or a note, as it sends the walks, and asks for none of it to be kept. What's only for show, as the ball's bounce, each device works out from the same event it receives, since it decides nothing. What lasts, the app sends once, at the end, as a house once its owner is done decorating. A picture is drawn on the device and never sent. At a public night, the app joins the plaza the server gives it.
- **Why:** a place spreads through the people in it: what they make and show, an hour when something happens that only those there get, and what they take out of it. Moderation and cost grow with strangers and with what's stored, so the plaza keeps both small: a catalog rather than uploads, phrases rather than chat, and public only by appointment.
- **Rejected alternatives:**
  - **Public plazas open all day from the start:** strangers to moderate, among players as young as 13, at every hour. They come only if the weekly night fills. (Reversed on 2026-11-20: a player who arrives alone enters a public room, "A player who arrives alone enters a public room".)
  - **Open chat in the plaza:** the voice and the chat are Discord's, and in the plaza they would need moderating.

## 2026-11-10 · How profiles meet the production client

- **Decision:** profiles show as the production client's: each player's level and rank, their numbers by game, their achievements, who they play with and their last games on "Your profile", the player's own; a card of each other player; and what a game just gave the player (`architecture.md` § 3.20). Where it differs, or where the new client had to say how, the founder's calls are marked **[D]**:
  - **The profile's totals are the server's** **[D]**: `GET /api/profile` gives the player's games played and won and their favorite game, as a card does, and "12 games · 3 won" shows them as they came. The production client added up its games' list, which leaves out a retired game that still counts.
  - **What the API documents of how a player progresses is only shown** **[D]**: the ranks' levels, the founders' level, each achievement's goal and that a game with bots counts only with two people or more are protocol constants, as 21's hand value is. The XP rules and the levels' costs never come in: the server sends each level, the XP into it and the XP it needs.
  - **The guest's "60 days"** on "Your profile", as the production client words why a guest's play can be lost, is the API's documented time a session can go unused and still be renewed, one protocol constant, only shown, as above.
  - **Where "Your profile" opens** **[D]**: from the player in the screen's bar, which opened the account screen before, and from the player's own row in the room's panel. Its "Edit your account" opens the account screen over it, and closing that comes back to the profile, asked for again, since the nickname or the avatar may have changed. A sign-in that comes back to the account screen still opens the account screen alone.
  - **Cards only from the room's panel** **[D]**, in Threshold 8: at a table, levels and rings show, but a card needs standing up. From a game's lobby later, if it's missed.
  - **The card goes in the member's dialog** **[D]**, under their name, with the dialog's choices, reporting and the host's, at its foot, in view while the card scrolls.
  - **"Lv 7" shows in the room's panel and a game's lobby** **[D]**: not in the bar, where a phone has little room and the ring says the rank, nor in a game's rows and podiums, as the production client's.
  - **Every avatar wears its player's rank** **[D]**, a game's included, through a page-wide slot of levels, as the portraits are provided; never the avatar picker's choices.
  - **The session is renewed after a level up** **[D]**, once per piece of news that raised it, so that the bar's ring and the next room show the new level: one more exception to "nothing calls the server again by itself" (`architecture.md` § 3.1).
  - **What a game gave the player** **[D]** is the production client's card, for 5 s, or 7 s with a level up or an achievement, which a press closes; a game starting closes it too, it never takes the focus, and its close button is in reach of the keyboard and a controller.
  - **No sound, and no cheer in the plaza** **[D]**, for a level up, as the production client has none.
  - **A guest** **[D]** sees on "Your profile" the production client's notice, with the account screen's sign-in buttons; the card after a game says to keep it "by signing in from your profile", where the production client said "from the home screen", which this client doesn't have.
  - **The beta's notice** shows on "Your profile", under its head, to everyone while the server still makes founders (`foundersOpen`), in the production client's words, and never in the room, where the production client showed it under every lobby; a player who isn't a founder also reads "Founder: level 3 of 5" there. The beta's progress still resets at launch, and being a founder is what carries over, so the line still holds; the profile is where the progress shows. This one was the agent's call.
  - **No link to the community** **[D]** in Threshold 8: one parity ticket for every community link, in Threshold 10, which placed them (2026-11-11, "Where the community links go").
  - **The Daily Trivia** **[D]**: its two achievements, and the part of a game's XP it doubled, show as the server sends them, as the production client's. The Daily Trivia itself comes to this client before the switch, in Threshold 10 (`plan.md`).
  - **Achievements in the production client's groups** **[D]**: the whole pack's first, then each game's, the games in the registry's order, which is the production client's, then the Daily Trivia's.
  - **Achievements this version doesn't know** come last, in a group of their own, "More achievements" / "Más logros".
  - **Achievements' hints** **[D]** in the production client's words, their numbers written in, and a test ties each to the API's goal: a `{goal}` parameter doesn't fit every one, as "5 questions or more" and "7 days in a row" are conditions, not goals.
  - **What this version doesn't know** **[D]**: "A new achievement" / "Un logro nuevo", with a trophy and no hint, and "Another game" / "Otro juego", where the production client showed their raw ids.
  - **Numbers in the language's format** **[D]**, "best 2,710", where the production client wrote "2710". Spanish writes no separator under 10,000, as every game's points here.
  - **Nothing behind a hover** **[D]**: the founder's badge says what it means to screen readers right after its word, and a card's achievement shows its hint in place, under its group's tiles, at a press, a tap, a click, Enter, Space or a controller's A, one at a time, where the production client used tooltips.
  - **"Your profile"'s frame comes with the entry,** so that it opens at once and takes the focus, and what it shows is a chunk of its own, fetched as it first opens: meanwhile the frame says it's loading, and a chunk that doesn't come says the device couldn't connect, with "Try again".
  - **The keyboard and a controller reach every part:** each section, each group of achievements and each recent game takes the focus, since Tab and the d-pad move only between what does, so that each comes into view as the profile scrolls, where the production client scrolled under a finger or a wheel.
  - **The head shows the player as the bar does,** their avatar, name and guest's badge as their session has them, at once, while the profile loads, as the production client's; the rest is the profile's.
  - **"Played with"** shows each face as it is now, without a ring, since the profile doesn't say their level, and "Sol 12" as the production client writes it, which screen readers hear as "Sol, 12 games".
  - **"Founder: level 5 of 5"** for a player past the founders' level who isn't one, as a guest can be, as the production client caps it, rather than "level 7 of 5".
  - **A recent game's time** is on a 24-hour clock in both languages, and "today" and "yesterday" go by the device's calendar, as the production client's.
- **Why:** the games play as they do in the production client (2026-11-08), and so do the profiles. Every number is the server's (`AGENTS.md`, rules 1 and 2), the profile is the player's own (rule 3), and everything has to be within reach of the keyboard and a controller (rule 14). The founder's calls answered the questions the production client's profiles left open here: a plaza for a home screen, a room's panel for a lobby, and a page that loads what it shows as it needs it.
- **Rejected alternatives:**
  - **The player's own card for the profile's totals,** a second call each time it opens, which the server's totals made unneeded.
  - **The profile as the top of the account screen:** one longer screen, where the account's controls would sit under the numbers.
  - **"See profile" in the member's dialog,** opening the card in a dialog of its own: one more press, and one more layer for Back.
  - **The beta's line under every lobby,** as the production client's: the room is where the games are, and the line speaks of the player's own progress.
  - **The whole of "Your profile" in the entry:** about 10 KB brotli more for every player, for a screen opened now and then. **Its frame in the chunk too:** nothing would show while it comes, the focus would go nowhere, and a chunk that doesn't come would leave the screen covered with nothing to say why.
  - **Only the profile's buttons in a controller's reach:** the d-pad would stop at "Edit your account", and the sections under it would never come into view.

## 2026-11-10 · The providers' buttons follow the providers' own rules

- **Decision:** every button that signs in with Google or Discord, or links one, is drawn as that provider's published rules ask, on the entry, the account screen and a guest's "Your profile", from one component (`apps/client/src/ProviderButton.svelte`), and each linked account's row shows its provider's own mark.
  - **Google's** is the light theme of its branding guidelines (https://developers.google.com/identity/branding-guidelines), scaled from their 40 px to the app's 44: white, a 1 px #747775 ring inside its edge, #1F1F1F text in Google Sans Medium at 14/20 times 1.1, 12, 10 and 12 px of padding times 1.1, and a pill, one of the two shapes Google offers, as the app's buttons are. Its "G" is Google's own pixels, cropped from the guidelines' download, and its text is always one of the three they allow: "Continue with Google" on the entry and to link it, "Sign in with Google" for a guest, in the app's language, as they encourage. Its states are the ones Google's own HTML button has: a shadow and a layer of its ink at 8% under the pointer, 12% while pressed.
  - **Discord's** is the flexible button of Discord's sign-in buttons' guidelines (its Social SDK's branding guidelines, and https://discord.com/branding): its colors and type are the app's to choose, so Blurple (#5865F2) and white words in the app's own Roboto, and its mark is Discord's white symbol, unchanged, at its own 1.32:1, as tall to the eye as Google's G beside it, with room between it, the words and the edges.
  - **While the page leaves for a provider,** its button keeps its text, as Google's must, its mark and text dimmed to 38% as Google dims its own, the white staying white, and a line under it says the page is on its way, "Opening Google…". Discord's does the same, so that both behave alike.
  - **A linked account's row** shows Google's icon-only button as the guidelines' download draws it, a white circle in a 1 px #747775 ring inside its edge with the G centered at half its width (20 px of 40), or Discord's white symbol, at 24 px. Steam has no mark yet: it isn't offered on the web.
  - **The files come with the build** (`apps/client/src/marks/`, `apps/client/src/fonts/`), each with where it comes from and its terms beside it: no page fetches anything from a provider's servers.
  - **Google Sans Medium** is the subset Google Fonts itself makes for the letters of Google's button's texts in English and Spanish, 3.8 KB, fetched only where Google's button shows. A test fails when a text of that button needs a letter it lacks.
- **Why:** both providers publish rules for these buttons, Google's guidelines are required for its app verification, and the production client follows them. The app's plain outlined buttons, text alone, followed neither, as the founder's test of Threshold 8 found.
- **Rejected alternatives:**
  - **Roboto for Google's text,** which the app ships: the guidelines name Google Sans Medium alone, and the app ships no Roboto Medium, so it would have been another 22 KB face.
  - **Google Fonts' whole Latin subset of Google Sans Medium,** 23 KB, or every letter of English and Spanish, 11 KB: for a button with a handful of words.
  - **The guidelines' SVG of the G:** it draws its gradient with HTML and CSS inside a `<foreignObject>`, which asks every browser to lay out a page inside a picture; Google's PNG is the same G as pixels.
  - **The G as Google's PNG,** 5.0 KB: the same pixels, every one checked, take 3.8 KB as lossless WebP.
  - **The download's round icon button as a picture for the rows,** 4.5 KB more: a white circle, a 1 px ring and the same G draw it at the download's proportions, as Google's own HTML button draws its icon button.
  - **"Opening Google…" on Google's button,** as the buttons said before: not a text Google allows.
  - **Discord's logo, symbol and wordmark, after the words,** as the flexible button's own examples draw it: the symbol before the words, which name Discord, pairs it with Google's, which Google's guidelines ask to be about the same size and weight as any other sign-in button, and Discord's brand page allows the symbol where the brand is clearly visible.

## 2026-11-10 · Streaming from OBS

- **Decision:** streamer mode is one switch and a secret card, and the stream page that OBS showed is retired, with everything built only for it (`architecture.md`, § 3.22). The founder's calls are marked **[D]**:
  - **The camera becomes the "Streamer mode" switch** **[D]**, remembered on the device. The room learns it through the contract's `live=1` and `room.live`, and is live while anyone in it streams. (Moved into the settings on 2026-11-12, with a chip in the plaza while it's on: "The plaza comes first: a bar on a phone, a dock on a computer".)
  - **A secret card** **[D]**: in streamer mode, only the secrets that would break a game if a viewer saw them, the Impostor's role and word, Rate Them's number and 21's hand, go into one small card, face down on the player's own screen until they first turn it up. A streamer who puts their webcam over it can leave it open; where nothing covers it, as on a phone, it's a peek.
  - **Only a press turns the card** **[D]**: it stays the way the player left it, into the next round, hand or game, and the device remembers it. The founder changed it while testing the threshold: it turned back down at each new round, and in 21 as the hands turned, so a streamer had to turn it up again each hand. A card left up shows nothing that streamer mode off wouldn't.
  - **The card goes anywhere** **[D]**: dragged, it stays where it's dropped, and "Move" moves it in small steps by the arrows or the d-pad; the device remembers where, relative to the screen, for every game. It floats over the game, which keeps no room for it, so the player chooses what it covers. (Amended on 2026-11-12: the game leaves room to scroll its last controls out from under it, "The games: one game over, timers as numbers, gradients for the options".) It first sits at the bottom right, over the plaza beside the table on a computer (amended on 2026-11-12: at the bottom left on a computer, over the plaza beside the game, and still at the bottom right on a phone, in the same entry). The founder changed it from the four corners while testing the threshold: a streamer's webcam can sit anywhere in their layout.
  - **Everything else shows as always** **[D]**: Trivia's and Dilemma's picks and Tutti Frutti's answers, whose secret is the control itself and which a stream's delay leaves of little use, and the room's code.
  - **Where a secret was, nothing tells it:** the Impostor's line in the card's place is the same for either role, and so is the vote's verdict sound, the outcome's, right as the impostor is caught and wrong as an innocent is, where out of streamer mode each side hears its own (changed on 2026-11-11, not a call of the founder's: the impostor heard "right" as an innocent went, and everyone else "wrong", which told the stream the streamer's role before the round's result showed who the impostor was); Rate's say where the number is; and in 21, Hit and Stand stay while the table sees the hand played, through a 21 or a bust, with no cheer and its last seconds ticking on, so that their going never tells the stream. A press after one is refused quietly, as one too late is.
  - **The stream page goes** **[D]**, with what it alone used: its route, the link kept in the tab, its own reload into a newer build, `Platform.onAir` and OBS's on-air report, the watch-only stay, the stream screen's calls, the OBS link's reader, the `on_air` message, its checks, and every game's "Hidden on stream" with game-kit's flag for the page. An OBS link opens the app as any other address does. Git keeps the history.
  - **A live room sends every newcomer to the audience** **[D]**, and going live turns "Newcomers join the audience" on, which stays on until the host turns it off, so that a recording's code never seats anyone. (Reversed by the founder on 2026-11-18: the door going live turned on goes off as the stream ends, and the audience comes into the room, "Streamer mode off brings the audience into the room, warned first".)
  - **The room's code is public on purpose** **[D]**, on the streamer's own screen too, for "Play along".
  - **The door's notice stays** **[D]**: a newcomer to a live room is told who streams before coming in, as the terms promise.
  - **Rule 3 is reworded for the card** **[D]**: a private view is drawn only on its owner's screen, and in streamer mode the secrets that would break a game stay face down in the secret card until the player turns it up (`AGENTS.md`, rule 3, and its line under "Private data leaking"; `SECURITY.md`, "Player data").
  - **Not now** **[D]**: telling by itself that the app is streamed, a stream delay, hold to peek, Twitch integrations and longer timers.
- **Why:**
  - **The page was more than a streamer needs, and more than the app should carry:** a key, a link that follows its owner's room, a page of its own that draws the room again, a report of whether OBS is on air, a link kept in the tab and a reload of its own, all for OBS alone. A switch and a card work with OBS, Streamlabs, TikTok's studio, Discord's Go Live and a phone.
  - **Only three secrets break a game:** since a live room sends newcomers to the audience, its code seats nobody, but the audience's seat knows whatever the stream shows. A role, a number and a hand stay on screen for most of a round, longer than a stream's delay; a pick is the control itself, and is revealed within seconds.
  - **Face down until pressed:** the streamer sees their own screen, not the stream, and can't tell when their webcam is off or another scene shows.
- **Rejected alternatives:**
  - **The stream page in OBS,** built this threshold and then retired: OBS's browser source showing the room its owner is in, in a 16:9 layout of its own, and OBS as the switch, which only a page OBS shows can tell. It worked in OBS alone, and every part of it, the key, the link, the page, the on-air report and its reloads, was the app's to keep working.
  - **The stream page showing the audience's view, read-only:** nothing private would leak, but it keeps all of the above, and viewers lose the streamer's own game, their points, their turn and their face-down hand.
  - **A second window to capture,** with the room as the audience sees it: the same loss for viewers, a new way into a room, and a second device for a phone streamer.
  - **A peek with no card:** every peek shows the secret on stream, at every decision in 21.
  - **The four corners,** built first: dragged, the card snapped to the nearest, "Move" stepped it to the next, and on a phone the game kept a strip of the screen for it, so that it covered no control. A webcam not over a corner never covered it.
  - **No door, only a badge:** nobody's name would be on stream before they agreed, which the terms promise.

## 2026-11-10 · How the audience meets the production client

- **Decision:** the room's audience works as the production client's: whoever the room puts in it, or who moves there, watches and votes in every game as one more seat, and scores their own points, with the production client's card, texts, hands, invitations and seats (`architecture.md` § 3.6 and § 3.21). Where it differs, or where the new client had to say how, the founder's calls are marked **[D]**:
  - **The audience sees the game in 2D, with no seat at the 3D table** **[D]**: the plaza's table seats the room's members, and the audience's place is the game's screen.
  - **"Newcomers join the audience" goes in the host's room options** **[D]**, a switch with a one-line explanation, rather than a switch always in view in the lobby, as the production client's.
  - **"Watch from the audience" is in a member's "Leave" dialog** **[D]**, under "Leave this room?", with what it does: "You leave your seat for the audience. Your points in this game stay." The production client had "Move to the audience" in the lobby and, mid-game, in the game's bar for anyone but the host, which a phone's bar has little room for. The dialog is the ask: it sends at once, and the focus still starts on "Stay".
  - **The raised hands are in the room's panel** **[D]**, behind the audience's count, which opens the host's list, rather than a button that shows only where the host picks and a seat is free.
  - **Block asks first** **[D]**, as it does everywhere else, where the production client's list of hands blocked at a press.
  - **Who gives the seats is the view's to say** (`audience.hostPicks`): "Move to the players" takes a free seat where the audience takes them, and raises the player's hand where the host picks. A `host_picks` refusal, from a view a moment late, raises the hand rather than saying why. The production client worked the rule out from the door option, who streams and who is playing and connected; the server says it in each view and each `crowd` instead.
  - **An invitation's time, as the API documents it, only hides a stale one:** the card shows the host's invitation to the player while the server's clock is short of its end, and reads the clock again then; taking it is still the server's to decide, and says why when it doesn't.
  - **A vote can change while it's open,** as the room keeps each member's last, where the production client's Trivia locked the first tap.
  - **A player's own vote shows from what their screen sent,** since no private view tells someone in the audience what they voted.
  - **Their points show only as the server sends them,** in the `welcome` and each `audience_me`, never added up here from a vote's counts, as the production client's Dilemma did.
  - **The audience's top three shows under every game's end,** the night's table and the Zapping's podium included, wherever the room's audience has anyone in it, where the production client showed it under Trivia's and Dilemma's only: game-kit's end draws it, so that every game says the same of its audience, a new one with no change (recorded on 2026-11-11).
  - **"Move to the players" can't be pressed where the audience takes the seats and the room has none,** as the production client's; where the host picks, it still raises the hand, and "The room is full: when a seat frees up, you can move to the players." shows in both while the room has no seat to give and the player's hand is down.
  - **"Nobody is playing: move to the players to start."** shows on the card while no person is one of the room's members, bots aside, where the production client's lobby said it in its start bar.
  - **One button for "Move to the players" and "Cancel",** in the same place, so that the focus stays on it as the hand goes up and down; a focus left on nothing by a button that went, as an invitation turned down, goes to it too. Nothing else on the card takes the focus, and a new invitation is a status screen readers read as it shows.
  - **`kicked` says the production client's words for it,** "The host blocked you from this room.", rather than the words of a stay that ended, which say the player can't come back.
  - **"Invite" stays a member's:** the audience's panel keeps the room's code and "Leave", which leaves at once, and shows who's in the room with nothing to open.
- **Why:** the games play as they do in the production client (2026-11-08), and so does the audience. The server decides who plays and who gives the seats, and counts the points (`AGENTS.md`, rules 1 and 2); the API documents the invitation's time for its clients. Every action has to be within reach of a controller (rule 14). The founder's calls fit the audience to a client whose lobby is the room's panel over a 3D plaza.
- **Rejected alternatives:**
  - **Learning who gives the seats only from a `host_picks` refusal:** every press of a player who should raise a hand would be refused first, and the button would say it takes a seat where it can't. The server added `hostPicks` to the view.
  - **The production client's rule worked out here:** a copy of the server's rule, which differs from it where nobody plays and is connected.
  - **A dialog of its own for "Watch from the audience":** a second ask after "Leave" already asked.
  - **Hiding a stale invitation only with the next view:** an invitation lasts 2 minutes, and a lobby can go longer without a change.
  - **"The room is full" only where the audience takes the seats,** as the production client's: a player who can still raise a hand where the host picks wouldn't learn why the host may not invite them yet.

## 2026-11-11 · Secrets chosen per game

- **Decision:** in streamer mode, the player chooses which games put their secrets in the secret card (`architecture.md` § 3.22). The founder's call is marked **[D]**:
  - **A switch for each game with secrets** **[D]**: the Impostor, Rate Them and 21, each by its name. Off, that game shows its secrets where it always does, as with streamer mode off; everything else streamer mode does, as the live room, its door and "Played with", stays the same. The founder asked for it while testing the threshold: a streamer may want 21's hand on screen, for the viewers to follow, in a room of friends who don't watch the stream.
  - **In the camera's sheet, under the mode's switch,** while the mode is on (streamer mode's sheet, opened from the settings, since 2026-11-12): a "Secret card" heading, one line, and the games' switches, a little smaller than the mode's. Streamer modes elsewhere do it so, as Discord's, with one main switch and one for each thing it hides under it, and it keeps the one switch of "Streaming from OBS".
  - **Hidden by default:** the device keeps only the games the player chose to show, so every game starts hidden, one that gets secrets later included.
  - **The device keeps it,** as it keeps the mode: across reloads and rooms, and for as long as the page where it can't.
  - **The registry marks the games with secrets** (`secretCard`), and the sheet lists those: adding a game with secrets is one line, and no game is named anywhere else.
  - **Nothing changes in the games:** their snapshot's `streamerMode` is true only where the mode is on and the player keeps that game's secrets in the card, at once as either is switched. A round of the Zapping follows its own game's switch.
- **Why:** the card is for the secrets a viewer would break a game with, and what that is depends on who's playing: in a room of friends who don't watch the stream, 21's hand on screen only lets the viewers follow. A switch for each game, under the mode's own, keeps that one switch, and sits where a streamer already looks.
- **Rejected alternative:**
  - **A switch on the secret card itself:** it clutters a small card, and a tap that lands on it by mistake shows the secret on stream.

## 2026-11-11 · The switch is a plain deploy, after a game night on dev [D]

- **Decision:** production moves to this client by a plain deploy, at the founder's go, and not within Threshold 10. In order:
  1. Threshold 10 is built and tested: it makes the client ready for production (`plan.md`). (Then Threshold 11, the new look, since 2026-11-12: "One theme: Mango"; and Threshold 12, the computer's look, since 2026-11-15: "The computer's own look".)
  2. Dev is polished.
  3. A game night is played on dev.
  4. What it finds is fixed.
  5. Only then does production move: partydita.com and the production Discord app serve this client.
  - **No flag and no rollout by players:** everyone moves at once, with the deploy.
  - **The way back** is deploying the previous version again.
- **Why:** a game night on dev tries the whole client at once, every game in one night with friends, the way players will play it, and finds what's left before any player of production meets it. A plain deploy is the simplest way to move and to move back: nothing is built or kept for the switch alone.
- **Rejected alternatives:**
  - **A flag that picks which client production serves,** with both deployed and production flipped between them: a switch and a way back in seconds, but one more thing to build, test and keep for a step taken once.
  - **A rollout by players,** some on each client, or a way to try the new one first: a room's players would play on two clients, and nothing would choose for a player before they sign in.
  - **Moving production at the end of Threshold 10,** as planned first: right after the founder's test, with no game night on the new client before players meet it.

## 2026-11-11 · How the Daily Trivia meets the production client

- **Decision:** the Daily Trivia comes to this client before the switch (`plan.md`), as the production client has it: five questions, the same for everyone each day, one try per player per day, played over HTTP rather than in a room, with its card, its screen and its result (`architecture.md` § 3.23). The server decides everything: the day, the questions and each player's order of their options, when the options open, what counts, every point, the streak and what a play gives. Where it differs, or where the new client had to say how, these are the main agent's calls, which the founder may still change:
  - **Its look:** the production client's content, its words, answer tiles, grid and result, inside this client's screen frame, as "Your profile" was ported: "Close" at its top rather than "Back" at its foot. (In the new look since 2026-11-12, still full screen: "One theme: Mango", "On a phone, a sheet pushes the plaza into a framed box" and "The Daily Trivia in the new look, full screen".)
  - **Where it's launched from:** its card, in the panel over the plaza for a player in no room, under the ways into a room, over the 3D plaza and the 2D one alike; on the room's panel while the room waits for players (below); and the "Play" of the day's public page (below). No kiosk in the plaza, which belongs to its things to do (2026-11-10), and no button in the screen's bar, which has no room for one on a phone.
  - **Production doesn't wait for it:** where the server has none (`no_daily`), no card shows and nothing else changes, so that the server turning it on needs no release of the client.
  - **Small defaults:** no sounds, as the production client's; the time to answer yellow in its last seconds, as the room's Trivia, where the production client's turned pink; no timer while a question is read, as the production client's; and nothing special in streamer mode, which the streamer chooses to play it in.
  - **Today's status is asked on events, never on a timer:** once the player may play, so never before the terms are accepted, again as its screen opens, and as a game in the player's room ends, for one of its members, back in the lobby where the card may show. The production client also asked at most once a minute while its home screen showed. A finished play tells the card at once, with no call.
  - **The card is drawn in the panel's look,** its "Play" this client's button, as the ways into a room beside it are; its screen in the production client's, its "Play" pink. As in the production client, the card's "Play" opens the screen, and the screen's starts.
  - **The card offers today's play until it's finished,** and its "Continue" resumes one left halfway, as a start does on the server. Once it's finished, it opens its result (below).
  - **The focus comes back to its place:** as each question's options open, the focus goes to the option at the place it had, and the screen's "Play" counts as the first option's, so that a controller's A starts the play and answers five in a row, where the production client's controller had no way in.
  - **The time running out sends no pick,** `choice: null`, as the API's contract asks, once the time to answer has passed on the device since the options opened, never before: the server judges it as it comes.
  - **Its keys** are the room's Trivia's, the numpad's included, which the production client's Daily left out: one piece of game-kit's for both.
  - **What a play gave** says it in the words of the card after a game, a new rank included, which the production client's Daily didn't say, with no confetti and no pop, as its own; and a play that raised the player's level renews their session once, as a game's news does (2026-11-10, "How profiles meet the production client").
  - **Its points** are written in the language's number format, "3,870 pts" in English and "3870 pts" in Spanish, as every game's points here.
  - **Leaving mid-question asks first:** from "Play" until the result, a tap outside the screen does nothing, and "Close", Escape and B ask, "You can continue later; that question counts as wrong.", with "Leave" and "Stay", the focus on "Stay"; at any other step, they close at once. Leaving costs the question on screen, which counts as wrong on coming back, and the production client closed at once, so that a stray tap below the options on a phone, or a controller's B, cost it.
  - **The card shows today's play once started,** as the production client's: the grid, the hits, points and streak and "See my result" once it's finished, or how far it got and "Continue". Its button is this client's, as the card's "Play" is, where the production client's "See my result" was sky.
  - **The card learns where a play left halfway stands** from one ask for today's status as the screen closes on it, once whatever the screen sent is back, where the production client asked at most once a minute.
  - **A finished play never offers another start:** where the server says today's play is finished before today's status does, the screen says "You already played today's Daily Trivia.", a text the production client didn't have, and offers no start for that day. The production client asked for the status again, which could offer "Continue" once more.
  - **A session without the current terms gets "Before you play",** where the production client said that something went wrong.
  - **In a room, its card while the room waits for players,** by the one rule the community's card waits by (2026-11-11, "Where the community links go"), as the production client's lobby had it: to one of the room's members only, never in its audience, nor while a game runs, nor at a table, where the room's panel isn't. It's drawn as the panel's other cards are, the same card in the panel's look. (Amended on 2026-11-21: in a public room's lobby it shows with others in it too, "The Daily Trivia's card in a public room's lobby".)
  - **One card at a time with the community's,** where the production client's lobby showed both: while today's play isn't finished, the Daily Trivia's, in the place of the community's card for a room that waits, and instead of the night's too; once it's finished, the community's, and the finished play's only where none of the community's shows. A player waiting alone can play the Daily Trivia there and then, and the community's card waits for it: held back, it hasn't shown, so it still shows in that room once the play is done, or in the next one.
  - **On a short screen, one row:** up to 700 px tall, where the whole card would end the room's panel past three quarters of the screen, the card on the room's panel is its title and its button in one row, and the rest is on its screen; on taller screens, and in the panel for a player in no room, the whole card. Alone in a room, with the community's card due and today's play not started, the panel then ends at 73 to 74% of the screen at 320×568 and at 65% at 360×640, where both cards took it to 99% with its body scrolling; at 58% at 390×844 and 51 to 53% at 412×915, where they took it to 76 to 78% and 68 to 70%; and at 41% at 1440×900, the card whole, where they took it to 56 to 58%. "Sit at the game table" shows whole under it at each, where it lay over the panel's foot at 320×568 and 360×640, and every control stays whole and 44 px [M: headless Chromium on the production build under Discord's CSP, the room and the API faked, in English and Spanish].
  - **Over a room, a game starting closes it,** with no notice: the game takes the player to its table whatever covers the plaza, and the card's "Not finished" and "Continue" say where the play was left, once the status asked as the screen closes comes back. The production client said "You can continue later; that question counts as wrong." in a passing notice, which the table would hide here.
  - **From the day's page:** `?daily=1`, which the "Play" of the day's public page opens the app with, opens the screen once the player may play, a new guest after "Accept and play", once per page, and the address drops it as it's used, so a reload doesn't open it again. A room's link in the same address wins, and the screen doesn't open, where the production client opened it when the room couldn't be joined.
  - **When the next one comes** is counted as the result shows, without ticking, as the production client's; and the share of plays with every question right is worked out from the server's two counts, "20 %" in Spanish, as the production client wrote it.
  - **Sharing a result** is the production client's text, with the platform's share, which copies where the platform has none, and "Copy" on every platform. Where it differs:
    - the day's page is linked whole, `https://partydita.com/today/14`, where the production client wrote `partydita.com/today/14`, since Discord makes no link of an address without its scheme;
    - its buttons are this client's outlined ones, with the share and copy icons, as a game's "Share" is, where the production client filled its share, Discord's in Discord's blue with a chat icon: a button's look here doesn't depend on the platform it runs on;
    - a share that fails in a browser says "Couldn't share it: use Copy", the platform's line, where the production client said "Couldn't copy it";
    - the line under the buttons clears as either is pressed again, so that screen readers hear the next one, and a share on its way takes no second press, as its sheet may still be open.
- **Why:** the games play as they do in the production client (2026-11-08), and so does the Daily Trivia, with its look ported the way the profiles' was. The server decides (`AGENTS.md`, rule 1), and the client learns that there's none today from the server's answer, never from a flag of its own (rule 2). A card under the ways into a room is where a player in no room already looks, the room's panel is where a member waiting for players does, and the plaza's things to do come after the switch. On a phone, the plaza and "Sit at the game table" are what a player in a room came for, so its panel shows one card at a time, and a short one where the screen is short.
- **Rejected alternatives:**
  - **A design of its own:** the production client's players know this one, and the switch should change nothing they use every day.
  - **A game module:** a game mounts in a room, with its snapshots and the room's actions, and never calls the server's API; the Daily Trivia is three calls and no room.
  - **A package of its own:** one screen, for a layer kind the layer check doesn't have.
  - **The status asked once a minute,** as the production client's: a timer, which nothing in this client calls the server on (`architecture.md` § 3.1).
  - **Its whole screen in the entry:** about 3 KB brotli more for every player, for a screen opened once a day.
  - **Leaving at once mid-question,** as the production client: a stray tap or a controller's B cost the day's question.
  - **Keeping the screen open over a game that started:** it would hide the game the player was just taken to.
  - **Both cards in a room, as the production client's lobby:** at 360×640 they took the panel to 99% of the screen, its body scrolling, over the plaza and "Sit at the game table" [M].
  - **The community's card first:** alone, it takes the panel to 93 to 97% of a 320×568 screen [M], and it leads out of the app, where the Daily Trivia is played while the player waits.
  - **The row on every screen:** a taller screen has room for the whole card, the production client's.

## 2026-11-11 · The legal texts are the production client's, and the privacy policy lists the new device data [D]

- **Decision:** the founder's calls are marked **[D]**.
  - **The consent says the production client's words exactly** **[D]**, wherever a player accepts the terms: the entry, "Before you play", and a session's review (`architecture.md` § 3.1). "Partydita keeps the minimum for you to play: your nickname, your progress and what it takes to stop abuse. It's all in the terms and the privacy notice.", "By accepting, you confirm you're 14 or older and that you accept the Terms of use and the Privacy notice.", and the links "Terms of use" and "Privacy notice", in Spanish as the production client says them too. (Replaced on 2026-11-12 by "The entry is one friendly field, and the consent one short line": one short line with the age and both links.)
  - **The age is the contract's,** 14, one protocol constant beside the consent's version (`CONSENT_MINIMUM_AGE`), which the text reads.
  - **The consent's version doesn't change** **[D]**: it stays 2026-10-03, and no player is asked again. (Replaced on 2026-11-12, in the same entry: the short line's new words take a new version, and every player accepts again.)
  - **The privacy policy, which the server serves, lists the data this client keeps on the device that the production client didn't** **[D]**, such as the graphics setting, the tips seen, the secret card's place and side, and streamer mode's choice for each game, with its date updated and no new consent. The founder reviews its text before it's published.
  - **The account screen's foot links the terms and the privacy notice,** as the production client's does, in the language on screen, and outside the app where the platform opens them, as the consent's links do.
- **Why:** the server records which version of the consent each player accepted, and players accepted 2026-10-03 under the production client's words. This client said something else under the same version, so the same record would stand for different words depending on the client a player saw. The new device data never leaves the device, so naming it in the policy changes nothing a player gives the server.
- **Rejected alternatives:**
  - **This client's own words under the same version:** the record would no longer say what each player read.
  - **This client's words under a new version:** every player asked again, for a change of wording alone. (Taken on 2026-11-12 for the short line, which makes the entry lighter: "The entry is one friendly field, and the consent one short line".)
  - **A new consent for the privacy policy's update:** every player asked again for data that stays on their own device.

## 2026-11-11 · Accessibility and performance before the switch

- **Decision:** the accessibility and performance passes come before production moves to this client. The founder's call is marked **[D]**:
  - **Everything the passes find is fixed before production moves, not after** **[D]**.
  - **The target is WCAG 2.2 at level AA, on every screen,** except the 3D plaza's canvas, since the 2D plaza is the accessible path, and the games' timers, which the server runs in real time (`architecture.md` § 8). There's no public claim of conformance.
  - **axe-core audits every screen state** (`npm run check:a11y`), as a dev dependency only: the app never loads it.
  - **The check fails on a serious or critical finding** once the first findings are fixed, run by hand before each merge (2026-11-11, "The accessibility and performance checks run before a merge, not in CI"). The first ones were fixed the same day ("Where the production client's look comes short of AA").
  - **Page zoom is the way to enlarge text** in Threshold 10. Moving every size to `rem`, for the browser's own text size, comes later. (Amended on 2026-11-17: on a big screen, where the interface's own scale cancels page zoom, the settings' interface size, "The interface's size, a setting over its own scale".)
  - **No paid device farm:** the reference devices, testers and the founder's own.
  - **A screen-reader user tests the app after the switch,** once the passes' findings are fixed.
  - **The performance budgets** are the main agent's calls, set from the first baseline (`architecture.md` § 6, § 7.23):
    - **Load, on a low-end phone,** its processor 4 and 6 times slower and on a slow mobile network: the first screen within 2.5 s, and the 3D plaza's first frame within 5 s.
    - **No long task over 250 ms** on that phone, at load or as a chunk loads and mounts.
    - **No leaks:** over a soak, the JS heap grows by 5 MB at most, and the 3D plaza's WebGL programs, textures and geometries not at all.
    - **The check fails only on a leak** (`npm run check:perf`), run by hand before each merge. The load times and long tasks are reported against their budgets, and the reference devices are where they hold.
- **Why:** the app promises screen-reader names and reach by touch, mouse, keyboard and controller on every screen (`AGENTS.md`, rule 14), but only Svelte's compile-time warnings checked it, never a whole screen as it renders. Production moves once, and it should move to a client that's no harder to use than the one it replaces. Level AA is the usual target; a public claim would need an audit by people who use assistive technology, which comes after the switch. the size and frame-rate budgets said nothing of how long a cheap phone waits, how long the page freezes, or what a long night leaves behind. How much a soak leaks is about the same on any machine, while a time moves with the machine and how busy it is.
- **Rejected alternatives:**
  - **Fixing what the passes find after the switch:** the founder's call is the other way.
  - **CI failing over the times too:** a busy or slower runner would fail it for nothing, and headless Chromium's software rendering isn't a phone's graphics card.
  - **A heap margin of 10 MB:** the first baseline grew 1.4 to 2.4 MB over the soak, so 5 MB still passes it twice over, and catches a leak sooner.
  - **Lighthouse:** it audits a page's load only, with many dependencies, where the app's screens are reached by playing.
  - **axe-core's Playwright wrapper:** one more package for what two calls into the page do.
  - **Failing CI on every finding at once:** the first run would block every pull request until all of them are fixed.
  - **A paid device farm:** the reference devices and testers cover the platforms the app runs on.

## 2026-11-11 · When the app can't go on, it says what to do at once

- **Decision:** where the app can't go on, it says what to do right away, with one press that does it (`architecture.md` § 3.1, § 3.2, § 4.1):
  - **Discord's handshake:** the platform waits 20 s for it, then its error covers everything, with "Close the activity", as the production client did. The wait is the Discord platform's own, and the error's words and button come from the platform's lifecycle, so the app never asks which platform it runs on.
  - **The close message after a failed handshake** is new wording: "Partydita couldn't start. Open the activity again to play." / "Partydita no pudo iniciar. Vuelve a abrir la actividad para jugar.". The production client closed with its new version's message there.
  - **Every close of the Activity** uses a code other than the normal one, as the production client's, so that Discord shows the message, and goes even before the handshake.
  - **A game this version doesn't have,** the game running, the one picked or a Zapping round's, says so at once, mid-game too, in the production client's words and with the platform's button, under the room's panel and at the table, and the version watch checks at once. A Zapping round says the same as a whole game: its own line, "open the new version to play this round", named no platform's way, where the others do.
  - **The card and the error take the focus as they show,** where the notice that a new version is ready never does: they stand for something the player can't get past without the press.
- **Why:** a player stuck on "Connecting to Discord…", or in front of a game that never shows, has nothing to press and nobody to ask. The contract asks a client that meets a game it doesn't know to show the new-version notice at once, even mid-game, since it can't play that game anyway.
- **Rejected alternatives:**
  - **Trying the handshake again in the same Activity:** Discord answers it once per instance, so it can't work.
  - **The normal close code,** as before: Discord shows no message with it, and the player doesn't learn to open the Activity again.
  - **The card only between games,** as the new-version notice: the player would watch a game they can't play.
  - **Checking for a newer build only when one is due,** once a minute: the room already says this version is older, and the plaza's notice that a new version is ready would wait up to a minute for it.

## 2026-11-11 · Sharing a result as an image comes before the switch

- **Decision:** the founder's call is marked **[D]**; the rest are the main agent's calls, which the founder may still change (`architecture.md` § 3.24).
  - **"Share" under every game's podium and under the night's table, before the switch, as the production client has it, built so that the later "postcard of the night" can grow from it** **[D]**. Everyone who sees the game's end has it, the audience included. A game that ended for too few players, which stands no podium, has none, as the production client's. (Amended on 2026-11-12: such a game now stands the podium of whoever scored, and still has no "Share", "game-kit's one game over: the podium of who scored, everyone ranked, and its actions".)
  - **Through the game's context:** the app offers sharing in the game's context (`GameContext.share`), and game-kit's end draws "Share" wherever it's offered, so that no game draws its own and a new game has it with no change. The game hands its result over: the podium's best three by default, or its own, as the night's table with the award the server features (`highlight`). The match of the Zapping shares its podium; a round of it is never offered sharing.
  - **Drawn on the device,** with the browser's 2D canvas and no dependency: a phone's story, 1080 × 1920, as the production client's card lays it out, in the app's Roboto, loaded before it draws. It names players only, never anything one wrote, as the award's quote, and never the room's code, and it goes to no server. It's drawn from data, what to show and then how to lay it out, so that a card of the whole night is another layout of the same.
  - **The platform shares it** (`Platform.imageShare`): the share sheet where it takes images, a download where it doesn't, and inside Discord, whose frame does neither, the image shows with "Take a screenshot to share it.". (Amended on 2026-11-15: on a computer, Discord's own share dialog takes it, "Discord's own share for an image, on a computer".) The image is drawn as the dialog opens, so that a press only hands it over: a browser shares only right after one.
  - **The dialog** is the app's panel over the game, as the Daily Trivia's, with "Share" for a title and "Close" at its top, where the production client's centered dialog had "Close" at its foot. After a download it stays open and says so, where the production client closed it and said so in a passing note; after a share it closes.
  - **Avatars as the app draws them:** a photo, the API's on the page's own origin; a 3D character's portrait where the page has rendered it, which it waits a moment for; a preset's icon; the initial where a picture doesn't come in time; and the audience's crowd.
  - **The award's icon** is in the ceremony's colors, pink for one that teases, where the production client's card drew it in gold.
- **Why:** the production client lets players share a result from every podium, and players who switch shouldn't lose it. The game's context is where a game gets everything it uses from the app (`AGENTS.md`, rule 6), and the platform is where what differs by platform lives (rule 5). Drawing on the device needs nothing from the server and sends nothing anywhere, and the canvas costs a few KB where a library that turns HTML into an image costs far more and depends on what each browser lets it read.
- **Rejected alternatives:**
  - **A library that turns the game's end into an image:** it weighs more than the drawing, and browsers differ on what it may read.
  - **Each game drawing its own "Share":** a new game would need it too, and every game would say it its own way.
  - **The dialog and its drawing in the entry:** about 5 KB brotli for every player, for a press most never make.
  - **Discord's own "share a moment":** it needs more than the app has, and comes later, if at all.

## 2026-11-11 · Where the community links go

- **Decision:** the production client's ways to the community's Discord server, and to adding Partydita to the player's own server, come to this client (`architecture.md` § 3.6 and § 3.20). This client has no home screen, so these are the main agent's calls on where they go, which the founder may still move:
  - **"Your profile":** the production client's quiet link, right under the head: "Join the community", or, from the silver rank up and for a founder, "Show off your rank on Discord", with its line that their rank, and a founder's badge, show next to their name there.
  - **The room's panel, in the plaza:** Discord's mark on its first line, beside "Invite", named "Join the community" for screen readers, where the production client had it in the lobby's corner. Not at a table, where the panel isn't. It stayed one line down to 360px wide, the fold's people and 4 px of the buttons given up under 390px, and at 320px, the buttons went together to a second line, until the room's QR code joined it (below, "The room's QR code beside "Invite"").
  - **The production client's two cards, in the room's panel,** one at a time, the night's first: after the night's awards, under the last game, and while the room waits for players, under who's in it. Each shows in one room per page at most, and its close or its use hides it for good on the device; the previous client's closed cards stay closed. Never in the audience.
  - **One card at a time with the Daily Trivia's,** which waits by the same rule: while the room waits for players and today's Daily Trivia isn't finished, its card shows instead of either of these, and once it's finished, theirs do (2026-11-11, "How the Daily Trivia meets the production client"). A player waiting alone can play it there and then, where these lead out of the app, and on a small phone the panel has room for one card and the plaza. (Amended on 2026-11-21: in a public room's lobby, the Daily Trivia's card is due with others in it too, and these follow it as they do in a room that waits, "The Daily Trivia's card in a public room's lobby".)
  - **On a short screen, one row,** as the Daily Trivia's card there: up to 700 px tall, where the whole card would end the panel past three quarters of a small phone's screen, either card is Discord's symbol, "Join the community", which says where it leads, and the close, in one row. Its title and its line stay for screen readers. Taller screens show the whole card. Alone in a room once today's Daily Trivia is finished, or where there's none, the panel then ends at 71% of the screen at 320×568 and at 63% at 360×640, where the whole card took it to 78%, its body scrolling, and to 79%; at 44% at 1366×700, where it took it to 53 to 56%; and where it did at 390×844 and 1440×900 [M: headless Chromium on the production build under Discord's CSP, the room and the API faked, in English and Spanish].
  - **"Add Partydita to your server"** under the last game's line, on every platform, as the production client's lobby had it. Not on a home screen, which this client doesn't have.
  - **When a room waits for players** is one rule, which the Daily Trivia's card in a room uses too: the people in the room and connected, plus the bots that would sit at the picked game, are fewer than that game's minimum, the API's games table's, or than 2 with no game picked. It only says what the panel shows.
  - **The links:** the community's invite and Discord's install link, built from the build's Discord client id, are each in one place in the client, and open through the platform where a plain link can't, as inside Discord's Activity, and in a new tab otherwise.
- **Why:** the production client leads its players to the community from its home screen, the profile, the lobby's corner and two lobby cards (2026-11-10, "How profiles meet the production client", left them to one ticket). The profile and the room's panel are where this client's players already look for those moments, and the panel's first line is always in reach in the plaza without taking a phone's screen.
- **Rejected alternatives:**
  - **A link in the screen's bar,** always in view: a phone's bar has no room for it.
  - **The mark at a table too:** the table's screen is the game's, and the production client showed its mark in the lobby only.
  - **The waiting card while a game runs:** a game running has its players; the production client showed it in the lobby only.
  - **The card's title in its row on a short screen, its button under the title where they don't fit side by side,** as the Daily Trivia's row does: beside the title, the button never fits a phone in portrait, and under it, the panel still ended at 76% of a 320×568 screen [M].

## 2026-11-11 · The room's QR code beside "Invite"

- **Decision:** the production client's QR code of the room's link comes to this client, on every platform, as the main agent's call, which the founder may still change (`architecture.md` § 3.6):
  - **A round button beside "Invite",** wherever "Invite" shows, with a QR code's glyph, as wide as Discord's mark beside it, and named "QR code" for screen readers. It opens the room's link as a QR code in the frame the screen's panels open in, with the production client's words.
  - **The first line:** with one more button, a member's line no longer fits a phone in portrait: under 440px wide, Discord's mark, the QR code, "Invite" and "Leave" go together to a second line, at its end, as they already did at 320px, and the panel unfolded is 50 px taller there. The narrower fold and buttons under 390px, which only kept the line whole at 360px, are gone. The audience's line, with neither button, stays one line.
  - **The encoder:** `lean-qr`'s smallest build, `lean-qr/nano` (MIT, maintained, its last release in September 2026), in a chunk of its own with what draws the code, 2.02 KB brotli [M: `npm run check:size`], fetched as the dialog first opens. The frame comes with the entry, as "Your profile"'s and the Daily Trivia's do. The code is drawn as an SVG on the device, at medium error correction, with no image request.
  - **"Invite"'s words:** the production client's line, "Join my Partydita room: {code} · free, no download", goes with the link on the web, through the share sheet as its text, or copied with it, which then says "Invitation copied!". Inside Discord, its own invite dialog, as before.
- **Why:** in Discord, a phone in the same room or on the same couch has no other way to the room's link, since there's no web link to copy inside the Activity; on the web, a phone's camera is faster than typing a code. The production client offered it from its lobby.
- **Rejected alternatives:**
  - **"QR code" in words beside "Invite":** wider, and in Spanish at 320px, "Código QR" was squeezed and "Salir" went 14 px past the panel's edge [M: headless Chromium].
  - **The QR code under who's in the room,** to keep the first line whole: as tall as the second line, folded away with who's in the room, and apart from "Invite".
  - **The whole dialog in the chunk:** nothing would show while it comes, the focus would go nowhere, and a chunk that doesn't come would leave nothing to say why; the frame costs the entry little.
  - **Other encoders,** each bundled and minified alone: `uqr`, 3.8 KB brotli, `qr`, 6.4 KB, and `qrcode-generator`, 6.9 KB, against `lean-qr/nano`'s 2.2 KB [M].

## 2026-11-11 · A controller's A on a link the browser won't open shows its address

- **Decision:** where the browser doesn't count a controller's A as the player's own press, A on a link to a new tab opens nothing, and a dialog over the screen shows the link's address whole, with "Copy" where the platform copies, and "Close" (`architecture.md` § 3.1). Where the browser counts the press, as Chromium and Firefox do as they read the button, A opens the tab as touch does. A link that opens through the platform, as inside Discord's Activity, opens as before. The gamepad's navigation decides it for every link it presses, so every link to a new tab, today's and any new one, gets it with nothing of its own.
- **Why:** a browser opens a new tab only on the player's own press, which `AGENTS.md` rule 14 can't leave to the browser: Safari doesn't count a gamepad's, and there A on the terms would do nothing. In headless Chrome with its popup blocker, a simulated controller, which no browser counts, reproduced it. The press can't be made to count, so the player needs another way, and the address is the one way left that a controller alone can use.
- **Rejected alternatives:**
  - **The dialog on every A on a link:** Chrome's and Firefox's players would lose the tab they get.
  - **Opening the link in the same tab:** the player would leave the room.
  - **`window.open` and its answer,** opening the tab where it can and the dialog where it's refused: it replaces the link's own way of opening, and with `noopener` it answers nothing in either case.
  - **Each link handling A itself:** every new link to a new tab would need it again.
  - **The address in place under the link:** the room panel's Discord mark has no room under it.
  - **Copy alone, without the address:** copying needs the same press the tab does, so where the dialog shows, a controller's Copy fails too.

## 2026-11-11 · The plaza is built in slices, and the first screen measures nothing as it mounts

- **Decision:** the long tasks the first performance baseline found are cut, without changing what the page draws on the graphics card (`architecture.md` § 4, § 5, § 7.26). The main agent's calls:
  - **The 3D plaza is built in slices of 50 ms,** the page taking a turn between them: the world piece by piece, prop by prop and mesh by mesh as it's merged, then the avatars, the programs' compile, their first use and the first frame. Its canvas joins the page with its first frame.
  - **The turn is a message the page posts to itself,** which every browser the app runs on has.
  - **Every program's first use comes before the first frame,** rather than on the frame that first draws with it.
  - **Nothing measures the page as the first screen mounts:** the bar's, the notices' and the room panel's heights come from the browser's resize observer alone, the entry reads the visible screen and focuses its field in the frame it first shows in, and the game's screen, mounted hidden, measures its place only once it has one to move from.
  - **Where the plaza draws on the CPU, its drawing buffer follows the host once the host holds its size,** 200 ms, rather than on every frame of a strip's move; stretched meanwhile, a little blurry as it grows. On the graphics card, it follows on every frame, as before.
- **Why:** profiles of the throttled phone, from Chrome's trace with its sampler mapped to the sources, showed what each long task was. The plaza's one task of 0.5 to 2 s at load was its build in one go: the world two thirds of it, a third of it the merge into a few draw calls, then the avatars, the compile and the first frame. The entry's, as much as half of it was the browser laying the page out for the first time, its first text and its fonts, which a measure as it mounted forced into the task that mounts it. As a game started on the CPU, the longest were the plaza's frames during the strip's move, each making a new drawing buffer, and the first frame at the table, reading back how two programs had linked, which the plaza view never drew with. The work is the same; a phone now answers between its pieces, and the CPU makes one buffer per move.
- **Rejected alternatives:**
  - **Building the world in a worker:** three.js's scene and renderer live on the page's thread, and a worker would add a chunk and a copy of what it builds back.
  - **The world's geometry baked into a file as the client builds:** a second source for every prop, and more bytes in the plaza's budget, for work a slow phone does in under a second.
  - **`scheduler.yield()`:** Chromium only, so Safari would still need the message.
  - **A timer for the turn:** chained timers wait at least 4 ms each, and a page in the background waits a second for each.
  - **Slices by count, as a number of meshes:** too long on a slow phone and too many turns on a fast one; time measures both alike.
  - **Making the merge faster instead:** it's a third of the build; the rest would still hold the page.
  - **Turning off three.js's checks of each program's link** (`debug.checkShaderErrors`): it would leave one read-back per program, and a shader that fails on some device would fail silently.
  - **A fixed-size canvas, clipped by the host, for the strip:** no new buffer at all, but a clip over the canvas composites differently on each graphics card, which the plaza's host avoids (`architecture.md` § 3.2).
  - **Keeping the buffer during a move on the graphics card too:** a new one costs little there, and the strip would look blurrier for nothing.

## 2026-11-11 · How Hidden Word's port meets the production client

- **Decision:** Hidden Word plays as the production client's: its lobby, its texts, its header with whose turn it is, the turn order, the board, the balloon, the keys, risking the word, the word's result, its podium and its sounds (`architecture.md` § 3.12). Its port recorded no entry here, so where it differs is recorded now, as the main agent's calls, which the founder may still change:
  - **Who comes next is the view's** (`next`), marked under them in the turn order, and never worked out here, where the production client worked it out from the turn order.
  - **A short place leaves the turn order out:** under 644 px, the production client's short screen less its bar, the header's portrait and "Your turn!", and the strip's cue, already say whose turn it is, so that the word fits without scrolling. The production client kept the turn order on a short screen too.
  - **The keys go beside the rest where the place is under 480 px tall and at least half again as wide as it's tall,** as on a phone turned sideways, where the production client put them there once a place that low was wider than tall: under the strip, a phone held upright can leave the game a place about as wide as it's tall, whose halves would be too narrow for the keys and the board.
  - **A physical keyboard types an accented letter as its plain one,** as the server reads it, and ñ as ñ where the alphabet has it; and Enter sends only once every tile has its letter, leaving the key to another control where one has the focus. The production client ignored an accented key, and took Enter with tiles still empty.
  - **A view of the game's earlier version,** everyone at once, which the API's contract says no new game uses, a phase this version doesn't know, or a view off the API's shape says that part doesn't show in this version and that the game goes on (`unknown`), where the production client still drew that version.
  - **The audience's top three** shows under its end, as under every game's (2026-11-10, "How the audience meets the production client").
- **Why:** the games play as they do in the production client (2026-11-08), and the server decides whose turn comes (`AGENTS.md`, rule 1). On a phone, a turn takes about 715 px at the production client's sizes, and the band leaves it 540 to 744 (2026-11-08, "On a phone, the strip shrinks to a band while a game needs the height"), so every line the turn can spare keeps the word from scrolling. A player types the word as their keyboard writes it, accents included.
- **Rejected alternatives:**
  - **The turn order on a short place,** as the production client's: the word would scroll on a phone, for what the header and the strip already say.
  - **The keys beside the rest once the place is wider than tall,** the production client's rule: a phone held upright, under the strip, would split its place between the keys and a board too narrow for its word.
  - **Drawing the game's earlier version:** a screen of its own for what no new game starts.

## 2026-11-11 · How the shell meets the production client

- **Decision:** around the games, the app meets the production client's shell, its entry, its settings, the room's panel and its invites, as the entries above and `architecture.md` § 3.1, § 3.6 and § 3.11 say. Where it differs and no entry said so, these are the main agent's calls, which the founder may still change:
  - **The providers' buttons show on the entry at once,** "Continue with Discord" and "Continue with Google" under "Accept and play" and its "or", where the production client kept them behind a quiet "Have an account? Log in". A player with an account signs in at one press, and playing as a guest still comes first. (Under Play and "or sign in with your account" since 2026-11-12: "The entry is one friendly field, and the consent one short line".)
  - **The volume is one of five levels,** Off, Very low, Low, Medium and High, Low the default, as loud as the production client's own default, set from the speaker on the game's screen and from the settings' "Sound" group. The production client had a slider, with 0 for the mute, from a speaker in the bar on every screen and in the game's bar. Each level is a radio button that a finger, the mouse, the keyboard and a controller pick alike, and a phone's bar has no room for one more button. The production client's volume carries over to the nearest audible level, or to Off.
  - **Inside Discord, "Invite" opens Discord's own invite dialog,** which invites to the Activity, and so to its room, where the production client copied the room's web link: friends in Discord join from Discord, with no code or link to paste, and the room's code still shows for anyone else.
  - **No nickname for one room only:** the player's nickname is their account's, and a change saved on the account screen reaches the room they're in. The production client also let a player take another name in one room alone. One name everywhere is simpler, and renaming already reaches the room.
  - **Each first-time tip shows once on the device,** which remembers it (game-kit's `takeTip`): where and when a tip shows is the production client's, but not who sees it. The production client showed a game's tips to a profile that had played none of it, each once while the app stayed open, and kept nothing on the device. So a player who comes back from the production client sees each tip once on this client, as there was nothing to carry over. A game's screen knows nothing of the player's numbers, which only "Your profile" asks the server for.
  - **No splash before the script runs:** until the app's script runs, the page shows nothing, and then the first screen shows at once, with the plaza loading behind it ("Loading the plaza…"). The production client showed a page of plain HTML first, with its logo, a spinner and what it was loading, a room's code included. This client's first screen comes within its budget, in 1.5 to 2 s on the throttled phone (`architecture.md` § 7.23), and a splash in the player's language would need a script of its own before the app's, since Discord's CSP allows no inline one (`AGENTS.md`, rule 8). (Since 2026-11-14, a splash of plain HTML shows the brand's logo until the script runs: "The splash shows the brand's logo", and on until the plaza or the entry shows: "The splash stays until the plaza or the entry shows".)
  - **In the plaza, the note that the room is reconnecting waits a few seconds** (`RECONNECTING_GRACE_MS`), and a quick reconnect, as most drops heal, shows nothing; at a table, the game's yellow banner says it at once, as the production client's did everywhere (`architecture.md` § 3.6). A note at every quick drop would flash for nothing over the plaza.
- **Why:** the games play as they do in the production client (2026-11-08), and so does what's around them. Where this client's shell differs, it's for touch, the mouse, the keyboard and a controller alike (`AGENTS.md`, rule 14), for a phone's room, or for one thing fewer to keep.
- **Rejected alternatives:**
  - **The accounts behind a link,** as the production client's: a press more for every player who has one.
  - **The production client's slider:** a drag, which a controller and the keyboard reach only in small steps.
  - **A name for one room,** as the production client's: two names to keep apart, and the room showing one the account doesn't have.
  - **The tips by the player's numbers,** as the production client's: a call to the server for them in every room the player enters, for the tips alone.
  - **The production client's splash:** a screen and a script more for the second or two before the first screen.
  - **The reconnecting note at once in the plaza,** as the production client's: it would flash at every quick drop.

## 2026-11-11 · The accessibility and performance checks run before a merge, not in CI [D]

- **Decision:** the founder's calls are marked **[D]**.
  - **CI runs the quick checks** **[D]**: `npm test`, the size and the CSP check. The accessibility and performance checks leave it, and run by hand on the merged head before each merge, with their last lines in the PR (`AGENTS.md` § Workflow).
  - **Where GitHub Actions can't run, CI's checks run by hand** **[D]**, the same way, and the agent goes on merging.
- **Why:** the two checks build the client and play every screen in a browser, and took most of a CI run, about 15 minutes in all. GitHub Actions stopped starting jobs on this private repository, and the threshold's work shouldn't wait on it.
- **Rejected alternatives:**
  - **Waiting for CI to come back before merging anything:** the threshold's merges would stop for something the same checks can tell on the agent's machine.
  - **Keeping both checks in CI:** every run would cost their minutes, for checks that change rarely between two pushes to one PR.

## 2026-11-11 · Where the production client's look comes short of AA

- **Decision:** what the accessibility check found is fixed with the least change to the look, each color in the one place it's set (`architecture.md` § 8). These are the main agent's calls, which the founder may still change:
  - **The main action's words are dark on the pink,** in the palette's ink, as on the yellow: white came to 2.86:1, ink comes to 5.98:1.
  - **A lesser button's pink words take a lighter pink of their own** (`pinkWords`, #FF9AC6), as Dilemma's second letter on its podium: the palette's pink came to 4.49:1 on a lobby's panel and 3.3:1 in the player's own highlight with a bubble behind it, as 21's "Stand"; the lighter one keeps 4.8:1 there. The fills, the highlights and the icons keep the palette's pink.
  - **The level chip's muted words are lighter** (#E0DBF2), which came to 4.2:1 on a member's pill.
  - **A locked achievement fades its icon alone, and mutes its name,** where the production client fades the whole row or tile, which took its words to 2.7:1 and 3.95:1.
  - **The 2D plaza's horizon is a deep warm tone** (#B5543F) rather than the 3D sky's peach, which took "Play" to 2.45:1 and the note and "Show the 3D plaza" to about 3:1 wherever the room's panel pushes them down; white reads at 4.88:1 at least all the way down now.
  - **A playing card's red is a shade deeper** (#D9263E), so that its rank reads at 4.89:1 on the card's white, where it came to 3.82:1.
  - **The Impostor's "no clue" is 60% white,** which came to 4.05:1 at 50%.
  - **The bar's profile button is "Luna, your profile"** rather than "Your profile (Luna)", and an avatar draws its initial rather than writing it, so that a control is named first by the words it shows, for a voice saying them to press it. Tutti Frutti's answer card is named by what it shows, in its order, then whether the player objects.
  - **The room's panel ends 120 px above the screen's foot,** where it ran down to 8 px above it, so that the 2D plaza keeps room for its biggest control under it on a short screen or zoomed to 200%; and a part that scrolls with nothing to press in it takes the focus itself, for the keyboard and a controller to scroll it.
- **Why:** WCAG 2.2 AA is the target before production moves (above), and the production client's palette reads well for most, but its pink with white words, its muted words on the lighter pills and its faded rows don't reach it. Each fix keeps the color's role and its look as near as it goes. (On 2026-11-12, Mango's palette replaces the one most of these fixes were made in, held to the same target: "One theme: Mango".)
- **Rejected alternatives:**
  - **A darker pink for the fills, with white words:** the pink is the brand's main color everywhere, and pink words on the dark would read worse still.
  - **The palette's pink a little lighter for everything:** enough for a lobby's panel, not for the player's own highlight, where only a lighter pink for words reaches 4.5:1.
  - **Fading the bubbles or making the panels opaque, for the pink words:** the bubbles and the translucent panels are the production client's look throughout.
  - **A dark panel behind the 2D plaza's words:** a new piece over the plaza, where a darker horizon changes one color.
  - **Leaving the initial in the page and naming buttons by hidden words:** a second way to name the same buttons, where drawing the initial fixes them all.

## 2026-11-11 · The work gathers in dev, and main is production's

- **Decision:** from the end of Threshold 10, `main` holds what production runs, and the work gathers in `dev`, the default branch (`AGENTS.md` § Workflow).
  - **A ticket's PR goes to `dev`,** and the test build is deployed from it. `npm run deploy:test` refuses any other checkout, as `npm run deploy:prod` refuses anything but an up-to-date `main`, so that each build is what its branch holds.
  - **A release is a PR from `dev` to `main`,** at the founder's OK, tagged `v<version>` on `main` once merged. A fix for production goes to `main` the same way, and is merged back into `dev`.
  - **A release's version and its section in `CHANGELOG.md` are written as it's prepared,** in a PR to `dev` before the release's own, not as the work lands: parallel tickets don't all edit one file, and players read one section per release, in their words.
  - **A bad release is undone by a revert and a fresh release:** the fresh build has a higher build number, so open pages are told to reload. Deploying an earlier build again only stops the damage meanwhile, since its number is lower and open pages aren't told.
  - **Neither branch takes a direct push,** by discipline and CI while the repo is private. Branch protection turns on when it goes public.
- **Why:** until Threshold 10, `main` was where the work gathered, and nothing on it reached players. Once production runs this client, the fixes and the polish need a place to gather and be tried on the test build before players meet them, and production needs one branch that says what it runs.
- **Rejected alternatives:**
  - **Releases as tags on `main`, with no `dev`:** every merge would land on the branch production deploys from, and the test build would have no branch of its own.
  - **A release branch cut from `dev` for each release:** one more branch to merge back, for releases that take `dev` as it is.
  - **Deploying the previous release again to undo a bad one:** the pages already open keep the bad build, since nothing tells them a lower build number is newer.

## 2026-11-12 · How the Mango theme lives in code

- **Decision:** every value of the design system lives in `ui`'s theme alone, which the page reads as custom properties on its root and game-kit re-exports under its own names (`architecture.md` § 3.25). These are the main agent's calls within the founder's one theme, which the founder may still change:
  - **The bokeh at 8%,** not the design boards' 24%: where words pass over a circle on the sky's foot, 24% takes the muted ones to 3.44:1, and 8% keeps them at 4.53:1.
  - **A tone for danger as words,** `danger-words` (#FFC7C0): the boards' danger comes to 4.45:1 on a card and 3.98:1 on the sky's foot, so it stays a fill, with ink words.
  - **One ink for every bright fill** (#3A0F24), the boards' darker violet on mint folded into it, at 11.17:1 there.
  - **Spacing on a 4 px scale,** 4, 8, 12, 16, 20, 24 and 32: the boards' in-between values round to the nearest step, up on a tie.
  - **The layout from today's rule:** a computer's where a game goes centered over the plaza, a phone's anywhere else, until the computer's own layout sets its rule.
  - **Until game-kit's controls take the theme's look, the production client's tones are each the nearest role,** so that every game draws on the sky and the new surfaces at once, and a lesser button's pink words are the theme's `text`: no pink reaches 4.5:1 on the sky's foot.
  - **A card's scene keeps the plaza's ink** for its outline and its letters, as the 3D plaza outlines everything, where words on a bright fill take the theme's ink.
- **Why:** one source for each value keeps the shell, game-kit and the games alike as their screens move to the new look one ticket at a time, and the contrast test keeps every pair of words at 4.5:1 as they do.
- **Rejected alternatives:**
  - **A stylesheet for each layout, switched by the layout's attribute:** Discord's policy takes no `<style>` element, and the stylesheet would name every value a second time.
  - **game-kit keeping its own palette, mapped onto the theme's:** two places for each color.
  - **The boards' 24% bokeh, with no words over a circle:** a game's words go anywhere on its sky.

## 2026-11-12 · One theme: Mango [D]

- **Decision:** the founder closed a redesign of the whole app on 2026-11-12, after rounds of design boards for every screen on a phone and a computer, and a review of every board against today's app, whose fixes the founder took whole. The app has one theme, Mango, a festive dusk, with no light and dark modes and no setting to choose between them:
  - **The sky,** behind the games and every screen the plaza doesn't fill: a dusk gradient from violet to plum (#4B3A85 → #643F86 → #7E4782), with soft colored bokeh drifting over it.
  - **Violet surfaces,** each a step of the same violet, for cards, bars, sheets and fields.
  - **No white or pale surface,** but where a thing needs one to work or to be itself: the room's QR code, 21's card faces and Google's sign-in button.
  - **Play in mango yellow** (#FFD166), with dark words, and each screen's main action with it.
  - **One color for each role:** peach for links only, never a filled button; pink for tips; mint for what's online or won.
  - **Nothing today's screens have is lost** (the review): every piece of information and every action they have stays in the new look, where the boards left it out. And each thing has one look across the app: what's picked, what's disabled, a secondary button, an action that can't be undone, a notice.
  - **It comes before production moves,** as Threshold 11 (`plan.md`): the game night on dev plays the new look, and players meet it with the switch (2026-11-11, "The switch is a plain deploy, after a game night on dev").
- **Why:** the production client's dark violet reads gloomy for a party game, and today's screens read heavy. A dusk sky with bright colors over it has a party's joy, and echoes the plaza's warm dusk light (2026-11-06, "The plaza's look: cozy"). White and pale surfaces tire the eyes, on a night of games most of all. One theme is one look to draw, to keep and to check for contrast on every screen.
- **Rejected alternatives:**
  - **Separate light and dark modes,** with a setting to pick one or to follow the device: two looks for every screen, and the light one's pale surfaces tire the eyes.
  - **The production client's dark violet, polished:** it keeps the gloom.
  - **The other palettes drawn:** among them a soft plum, an indigo with confetti, the same dusk with pale cards and dark words, and the same dusk with a peach, pink, mint or coral Play.

## 2026-11-12 · The plaza comes first: a bar on a phone, a dock on a computer [D]

- **Decision:** the plaza fills the screen, and what a player does from it is a press away, with nothing else over it:
  - **On a phone:** the room's chip at the top left, the gear alone at the top right, and a bar at the screen's foot with Friends, Play and Profile, Play in its middle.
  - **On a computer:** the same in a computer's shape, less like a phone's: the chip and the gear at the top, a dock at the bottom left with Friends and Profile, Play at the bottom right, and smaller radii.
  - **Play sits the player at the table.** Friends holds the ways into a room, or the room's own panel in one, which no longer sits over the plaza; Profile opens "Your profile". (Amended on 2026-11-19: in a room, Friends is Invite, which invites at once, and the room's chip alone opens the room's panel, "One Invite: the bar's Friends becomes Invite, and the room's chip opens the room".)
  - **The language moves into the settings,** with a small switch on the entry only, for a first visit.
  - **Streamer mode moves into the settings,** and a chip in the plaza says it's on while it is.
  - **"Hide plaza" stays an eye on the game's strip.**
  - **Out of a room, the plaza is the player's own:** the boards' public plaza waits on its own decision (2026-11-11, "After the switch, the plaza is made to be shared, and light on the server").
  - **No queue is drawn:** whoever isn't seated watches, as today, in today's words.
  - **Out of a room, Play creates a room the player hosts** **[D]** and sits them at its table, at the game choice, where they can add bots or invite, so that one press starts the way to a game. The other way, Play opening Friends to create a room or join one, was set aside. Today, sitting at the table out of a room only says to get into one first. (Replaced on 2026-11-19: a player is always in a room, their own as the page opens, and Play sits them at its table, "Always in a room".)
- **Why:** the plaza is what sets Partydita apart, and reaching a game should take the fewest presses. Today a phone's screen holds a bar at the top with the player, the language, the streamer's camera and the gear, and the room's panel over the plaza, and sitting at the table takes walking to it or a button that shows only near it. A bar of three at the foot sits where a thumb reaches, with Play, the reason to be there, in its middle, and what a player changes rarely goes behind the gear, in a corner, as games put it. A computer's wide screen gets the same three without looking like a phone.
- **Rejected alternatives** (the founder picked among concepts for entering and playing with the fewest presses, then among bars):
  - **One "Play now" into a public room,** or **two doors, public and private:** both need public plazas, a decision of their own. (Reversed on 2026-11-20 for a player who arrives alone, who enters a public room with no press, "A player who arrives alone enters a public room".)
  - **Five in the bar,** the language and the settings with the three: crowded on a phone, for what a player changes rarely.
  - **The profile and the settings in one button:** the settings would hide behind the profile.
  - **The language beside the gear:** a player picks it once, and the entry's switch covers the first visit.
  - **"Hide plaza" in the settings,** beside the graphics' "Off": away from the game, where it's used.
  - **A queue for a seat,** as the boards drew it: the API's contract has none, and whoever isn't seated already watches.

## 2026-11-12 · On a phone, a sheet pushes the plaza into a framed box [D]

- **Decision:** on a phone, what opens over the plaza comes up from the screen's foot as a sheet, and no longer covers the 3D plaza: the plaza shrinks into a framed box above it, which shows the table, and grows back as the sheet closes.
  - **The box frames the table** with whoever sits at it, never a close-up (the review). (Amended on 2026-12-11: under Emotes, "Your profile" and the Shop, with the player standing in the plaza, it frames the player in close, "Emotes, the profile and the Shop frame the player".)
  - **A game keeps its strip:** at a table, a phone shows the strip along the top, never a box.
  - **On a computer, a sheet is a panel at the right,** as tall as what it holds, never over the gear, the dock or Play, with the plaza in view beside it, so it needs no box.
  - **A question is a dialog,** centered over a veil that covers the whole screen, on a phone and a computer alike.
  - **The Daily Trivia stays full screen,** on a phone and a computer.
- **Why:** the plaza comes first, and a sheet over it hides the room just as the player looks at its people or their own settings; in a box, the table and who's at it stay in view. A computer's screen has room for a panel beside the plaza, and a panel the screen's height, as the boards first drew it, was mostly empty and covered the gear, the dock and Play. A question asks before something happens, so it stops everything behind it. The Daily Trivia is played alone, with no table to show, and the boards' panel for it left a third of a computer's screen empty.
- **Rejected alternatives:**
  - **The sheet over the plaza,** as today's panels and the boards' first screens: the plaza hides behind it.
  - **On a computer, panels the screen's height:** mostly empty, and over the gear, the dock and Play.
  - **The Daily Trivia as a panel at the right on a computer,** as the boards drew it: a third of the screen left empty.

## 2026-11-12 · On a computer, the plaza is a column beside the game [D]

- **Decision:** at a table on a computer, the plaza is a column about 400 px wide at the left, the screen's height, framing the table, and the game fills the rest of the screen, its column centered in it. (Amended on 2026-11-15: the column is the plaza alone, and narrows on a narrow page, "The computer's own look".)
  - **It replaces** "On a wide screen, the game is centered over the plaza" (2026-11-08) and its table's rim: the game no longer sits in the middle with the plaza around it.
  - **From which width it applies,** and what a narrower screen gets, is recorded with the layout as it's built. (Replaced on 2026-11-15: a page in landscape from about 960×520 CSS pixels takes a computer's layout, so that a Discord window on a laptop does, "The computer's own look".)
  - **The computer's own layouts,** drawn by hand screen by screen, come after the game night on dev. Until then, a computer shows the phone's screens adapted to it: sheets as panels at the right, questions as dialogs, the dock, and the game beside the column. (Amended on 2026-11-15: drawn on the founder's design boards and decided, they're "The computer's own look", built as Threshold 12 before production moves.)
- **Why:** with the game centered, the space at its right showed the plaza with nothing of the table in it, and read as dead space. A column frames the table whole, and the game takes everything else, so it has more room than in the middle with its rim, and its column still sits centered in its own place, where the side strip first built on 2026-11-08 pushed the game off-center. The computer and the phone already part ways in the plaza, with the dock and the bar, so the layout no longer has to be the same on both (2026-11-06, "How the games look from the plaza").
- **Rejected alternatives:**
  - **The game centered with the plaza around it,** as since 2026-11-08: the space at the game's right says nothing.
  - **A larger plaza, with the game in a smaller panel:** the game, which is what's being played, gets less room.

## 2026-11-12 · The entry is one friendly field, and the consent one short line [D]

- **Decision:** a player's first screen asks one thing.
  - **The entry:** "What should we call you?", the nickname already written in its field, with a dice at its end for another, and "You can change it anytime" under it; Play, which enters; one line with the age and both links, the terms and the privacy notice; and the accounts, Discord's and Google's buttons, under "or sign in with your account". The language's small switch sits on it too ("The plaza comes first", above).
  - **The consent's words change,** to that one line, so its version changes, as the API's contract names it, and every player accepts again. The production client's summary of what Partydita keeps leaves the entry: the privacy notice, a press away, says it.
  - **"We updated the terms"** shows only where a player accepted an earlier version; anyone else who must accept sees "Before you play". Both carry the line.
  - **An invite names the room,** never who's in it.
  - **It replaces** the bullets of "The legal texts are the production client's, and the privacy policy lists the new device data" (2026-11-11) on the consent's words and its unchanged version. The age stays the contract's, and the rest of that entry stands.
- **Why:** today's entry reads heavy for a first visit, with a paragraph and a sentence of consent over the button that accepts them; a heading that asks one thing, a nickname already written and one button let a player in at once. The consent's version is what each player's record stands for (2026-11-11), so new words take a new version, and every player accepts the short line once. "We updated the terms" is only true for a player who accepted other ones. The app knows nobody in a room before it joins, and names on an invite would show to anyone with the link.
- **Rejected alternatives:**
  - **The other entries drawn:** a name card with the accounts behind a link, and the name on a tag over the player's character in the plaza, with no sheet.
  - **The production client's words, under the same version,** as decided on 2026-11-11: they're what made the entry heavy.
  - **The short line under the same version:** the record would no longer say what each player read.
  - **"We updated the terms" for everyone:** a new player has accepted nothing that changed.
  - **An invite naming who's waiting,** as the boards drew it: the app doesn't know, and the names would leak.

## 2026-11-12 · The games: one game over, timers as numbers, gradients for the options [D]

- **Decision:** the games take the new look and keep their play: each one's flow, texts, timers and sounds stay as ported (2026-11-08, "The games play as they do in the production client"). In the new look:
  - **One game over for every game,** game-kit's: the podium with the top three, the rest of the ranking, "Share", and "Back to the room". Each game hands it its standings and its words, and no game chooses any more whether its end stands a podium, a trophy alone or neither.
  - **A phase's timer is its number only,** restyled, with no bar: the API sends when a phase ends, not how long it lasts, so a bar would guess.
  - **The answer options take four distinct gradients,** none in the main action's yellow, with dark words: pink to coral, sky to blue, mint to teal and lilac to violet. Tough Call's two cards take them too.
  - **21's "Hit" and "Stand" weigh the same.**
  - **21's cards keep today's look:** white faces, red and dark suits, the pink back.
  - **The table's tiles keep their illustrations and their states:** locked, coming soon and picked.
  - **An award's card is centered.**
  - **The brand's logo replaces the name written as a wordmark.**
  - **The secret card still goes anywhere** (2026-11-10, "Streaming from OBS"), and no longer leaves the game's last controls out of reach under it, as the review found on a phone and a computer. How it's met is the main agent's call, not the founder's, as the least change that does it: the game leaves room at its foot to scroll its last controls out from under the card. On a computer, the card first sits at the bottom left, over the plaza beside the game, which a column at the left keeps clear of the game, and still at the bottom right on a phone, over the room the game leaves under it; the same call. It amends "The card goes anywhere", whose "keeps no room for it" and first place get a note.
- **Why:** one end says the same in every game, brings back the podium players share, which the boards drew for none, and leaves a new game no end to build. A timer's bar needs the phase's length, which the API doesn't send. The gradients give the options life on the dusk sky, and the yellow is the main action's alone, so an option in it would read as one. Hit and Stand are the game's own choice, which the screen mustn't lean. Players know today's cards, and the tiles' scenes tell the games apart at a glance (2026-11-09, "The table's choice is a grid of illustrated tiles"). The brand has a logo.
- **Rejected alternatives:**
  - **Each game's own end,** as today: a podium, a trophy alone or nothing, and every new game choosing again.
  - **A bar from a phase's length the API would add:** a change on the server for a look, where the number already says how long is left.
  - **The options' flat colors, as today,** the yellow among them, or **the yellow among the gradients:** an option in it would read as the main action.
  - **Hit and Stand of different weights,** as the boards drew them: the screen would lean the choice.
  - **The boards' own cards and tiles:** today's cards are what players know, and the tiles' scenes say what each game is.
  - **The name as a gradient wordmark:** it isn't the brand's logo.

## 2026-11-12 · The plaza serves the table [D]

- **Decision:** Partydita is a pack of party games with a plaza around them, not a social world with games in it. The table is the product, and the plaza its frame: where the group gathers, waits, reacts and shows its characters. What comes after the switch follows from that, in `plan.md`'s order, and the designs of 2026-11-10 and 2026-11-11 stand ("After the switch, the plaza has things of its own to do"; "After the switch, the plaza is made to be shared, and light on the server"). (Since 2026-11-15, most of these steps come before the switch, on `dev`, as Threshold 13: "After Threshold 12, the plaza's next steps come on dev before the switch".)
  - **Playing stays one press away,** as "The plaza comes first: a bar on a phone, a dock on a computer" set it, above all inside Discord: no walk to the table, and no wait on the 3D, since the games play without it (rule 9). The plaza fills the time that's already there: waiting for the group, between rounds, someone joining late, or watching a game one isn't in.
  - **First, what brings a group back to the table:** the weekly night with the night's awards on the stage, the postcard of the night with everything shared carrying a way back in, the table dressed for each game, the plaza dressed for each season's festivities, and new games and content at a steady pace.
  - **Kept small and cheap:** the two short checks in real Discord, gestures and quick phrases, and a ball and a piñata, the test of whether players stay in the plaza between games.
  - **On hold until play shows they're wanted:** the houses and the fair stalls, until the ball and the piñata keep players in the plaza; public plazas open all day, until the weekly night fills, as 2026-11-11 set.
  - **The characters and their accessories stay where the group sees them:** at the table, in the strip and in what's shared.
- **Why:**
  - Most matches are played inside Discord, where the group is already together on a call (2026-11-05, "One web client, one codebase"). The call is where they hang out, and the games are what they open Partydita for. Discord's own guidance for Activities asks for a fast join and an early first interaction.
  - A group comes back for the games it plays together. Social spaces that last tend to grow on top of a game people already play, as a pre-game lobby where players walk, chat and change outfits while the host sets up.
  - A world to spend time in needs people in it at every hour, a steady stream of things to do and moderation once strangers meet, while a room of friends feels alive with three people in it.
  - Party games are played on game nights and holidays more than every day, so a night at a fixed hour, the Daily Trivia and a postcard that brings friends in are what bring a group back.
- **Rejected alternatives:**
  - **The social world first,** as the order of 2026-11-10 and 2026-11-11 had it, with the houses before the weekly night and the stalls after it: it builds the place before the games keep groups coming back, and an empty public space pushes players away.
  - **No plaza at all,** a room code and a list of games: it would throw away the table's reactions, the end of a round and the characters, which make a game night feel like a place.

## 2026-11-12 · One of each control, in `ui`

- **Decision:** the shell draws from one button, round button, chip, card, group of rows, field, switch and segmented choice, in `ui`, with one disabled look, one focus ring and one picked look (`architecture.md` § 3.25). These are the main agent's calls within the founder's design, which the founder may still change:
  - **One secondary button, the raised fill:** the boards' outlined and surface-filled lesser buttons, and their peach fills, go. Peach is a link's words only, and a link never sits on a chip or a secondary button, where it comes short of 4.5:1.
  - **A switch that's on, and a picked segment, in the primary's yellow,** where the boards drew the switch in peach.
  - **Today's plain button is the primary** until each screen moves to the looks' names, as it was the filled one: a screen with several shows several yellow buttons until its own ticket.
  - **The level and live chips stay within the name's line,** no taller than it, so that today's rows don't grow by them; a row of the new look, 54 px tall, can take the full 30 px chip.
  - **The live chip's word as it's written,** as the boards draw it, rather than in capitals.
  - **The chrome's icons are Lucide's, in `ui`,** in the boards' round strokes; the content icons, as categories, achievements and awards, stay game-kit's.
  - **A text field shows its focus ring whenever it takes typing,** a tap included, as browsers show a field's focus, where every other control shows it for the keyboard and a controller only.
- **Why:** the design review found the same thing drawn several ways across the boards; one control of each, with every value from the theme, keeps the screens alike as each moves to it, and every pair of words at 4.5:1.
- **Rejected alternatives:**
  - **Each screen styling its own buttons and rows:** what the review found, several looks for one thing.
  - **The settings' radio groups as buttons that say they're pressed:** a radio group is what the keyboard's arrows and screen readers expect of a choice among a few.

## 2026-11-12 · One sheet, one dialog and one notice, in `ui`

- **Decision:** whatever opens over a screen is one of three pieces in `ui`: a sheet for a screen, a dialog for a question, and a notice for what the player should know (`architecture.md` § 3.25). The shell's frame for its screens, its confirmations and its notices are each moved onto them. These are the main agent's calls within the founder's design, which the founder may still change:
  - **A sheet on a computer keeps a step from the gear's row and Play's,** each the screen's inset from its edges, a new size of the theme (12 px on a phone, 24 on a computer), which the chip, the gear, the bar, the dock and Play take too as they come. A veil covers the rest of the screen there too, as the boards draw it, since the sheet holds the focus until it closes.
  - **A sheet on a phone stops under the row of the chip and the gear,** or a tenth of a short screen's height from its top, until the plaza's box takes the place over it; all of it scrolls, its head too, so that what it holds has the room it had.
  - **A question's focus starts on its safe choice,** "Stay" or "Cancel", where today's did, so that a press meant for something else never confirms; one with none takes the focus on itself.
  - **Each question has a title, the question, over what it means,** as the boards draw it: logging out everywhere, deleting the account and unlinking split their words in two, and leaving the Daily Trivia gains "Leave the Daily Trivia?" (new wording). Leaving the room is its question alone.
  - **Leaving the room or the Daily Trivia is the primary,** since it can be undone; deleting the account and blocking someone are danger.
  - **A member's menu is a dialog,** its removal and block asking in it, until the room's own screens are drawn in the new look.
  - **One notice:** its icon in a disc of the raised tone, rather than the boards' peach or pink, which are for links and tips; its action a small secondary button; and today's words.
  - **A notice is heard from the status it shows in,** there before it, as the shell's notices' place is, since a status that comes with its words is read unreliably; one shown elsewhere says what it is itself.
  - **What reads on the old frame's ink and no longer on a sheet** takes the theme's word tones: the founder's progress in "Your profile" in the tip's pink, and the Daily Trivia's answers in success and danger as words.
- **Why:** the design review found dialogs on a phone without a veil over the whole screen, computer panels the screen's height that covered the gear, and the same notice drawn several ways. One piece of each, with every value from the theme, keeps every layer alike, as every screen and game that opens one later does.
- **Rejected alternatives:**
  - **The boards' sheet for leaving the room on a phone:** a question stops everything behind it, and a dialog says so on a phone and a computer alike.
  - **The focus on the dialog itself for every question:** today's questions start on their safe choice, where a press meant for something else only stays or cancels, and that holds; the dialog takes the focus on itself where it has none.
  - **A sheet's head held while what it holds scrolls:** on a short screen, or zoomed in, the room left under it was too small for a group of tiles to show whole. (Amended on 2026-11-15: a computer's panel holds its head, where a computer's layout leaves it room, "A computer's panel shows there's more below, and Friends copies the room's link"; a phone's sheet, and a page zoomed in, still scroll it whole.)

## 2026-11-12 · game-kit's controls in the new look

- **Decision:** game-kit's buttons, answer options, fields, choices and layers take the design system's look (`architecture.md` § 3.2), so that every game takes it at once. Within the founder's calls ("One theme: Mango" and "The games: one game over, timers as numbers, gradients for the options", both above), these are the main agent's, which the founder may still change:
  - **A button's look by name** (`look`): the primary, the secondary, a link or danger. The production client's pink fill, pink words and pink outline go: a lesser action is the secondary, and the header's "End game", which only asks, a small secondary, where the question's own "End game", which can't be undone, is danger's.
  - **Both of a pair of equal weight are the secondary,** whatever look a game gives them, so that 21's Hit and Stand weigh the same with no change of 21's own.
  - **An option's state is a ring out of its edge, over the screen,** with its mark, and the gradient of its place stays: the player's pick in selected, the right answer in success and the wrong one in danger. Each tile keeps the room its ring takes, so that the right answer's ring and the wrong one's never meet.
  - **Under a mouse, an option's gradient brightens,** as ui's fills do, rather than take a shade of ink: 8% of ink over option D's violet takes its words to 4.14:1.
  - **One look for what's picked among choices,** a ring (`Ring.svelte`): an answer, a vote, a player, a list's item. A control's own state, a picked segment or a chip turned on, is filled in the primary with ink words, as the design system draws a picked segment: a lobby's chips sit 6 px apart, where two rings 6 px out of their edges would meet.
  - **A field's label sits over it,** as the design boards draw it, in the theme's words, and a player's own category is told by the person before its words rather than by its label in sky blue, which comes to 2.77:1 on the sky.
  - **A lobby's marks are ui's chips,** "Host" with ui's crown, as the shell's rows draw them.
  - **The panel is a card,** and its highlight a ring inside its edge, tip pink or the primary's yellow, with no tint behind its words.
- **Why:** the games share game-kit's pieces, so one look there reaches all nine, and every state reads by more than its color: the founder's gradients stay under the rings.
- **Rejected alternatives:**
  - **The boards' outlined secondary button:** a second look for the same thing, where the design system keeps one.
  - **The right and wrong answers in their own fills, mint and coral, as today:** color alone would tell them, and the place's gradient would go.
  - **A ring inside an option's edge:** success's mint vanishes on option C's mint, and danger on option A's pink; out of the edge, each ring is on the sky.
  - **A ring on a chip turned on:** with 6 px between chips, two rings meet.
  - **The label inside the field, rising as it takes the focus,** as Material draws it and today's field does: the boards draw it over the field, and a field 44 px tall on a computer has no room for both.

## 2026-11-12 · The entry and "Before you play" in the new look

- **Decision:** the entry and "Before you play" open in `ui`'s sheet, as the founder's friendly field draws them ("The entry is one friendly field, and the consent one short line", above; `architecture.md` § 3.1, § 3.25). These are the main agent's calls within the founder's design, which the founder may still change:
  - **A sheet that stays, with no veil:** neither has a "Close", and the screen's bar stays within reach over them, its gear among it, as today's entry leaves it. The boards' veil behind "We updated the terms" on a computer goes with it.
  - **The invite in the title,** as the boards draw it: "You're invited to room KMRT" in place of "What should we call you?", which the field's "Your nickname" asks as well.
  - **Enter in the field enters,** as "Play" does, where it moved the focus to the button before.
  - **The limit, said where it's reached:** "You can change it anytime." under the field, until the nickname is as long as it may be, and then the limit, which screen readers hear as it comes; the field keeps it as before.
  - **The dice writes another suggestion over whatever the field holds,** never the one already there, and screen readers hear it.
  - **The language switch's short names, "ES" and "EN",** each in its own language, heard in full, "Español" and "English", which start with them; each a finger's 44 px wide.
  - **The consent under "Play",** where the boards draw its line, in small, muted words with its links in the link's peach, and in its words and version until the short line replaces them. (The short line since 2026-11-12: "The consent's one line: where it sits, and who reads that the terms changed".)
  - **"Before you play" with the terms' icon in a disc of the raised tone,** as a notice's, rather than the boards' tip pink; "Accept and continue" the primary and "Not now" the secondary, each as wide as the sheet.
  - **The terms' notice says "Review",** heard with its words; the bar's own status keeps "Review the terms", which stands alone.
  - **The providers' buttons keep their own looks and words,** side by side where both fit and one under the other where they don't, which on a phone and in a computer's 440 px panel is one under the other; their focus ring is the app's.
  - **Every sheet stands on a phone's keyboard,** following the visible part of the screen, so that the entry's field and "Play" stay in view while the player types; in the sheet rather than in the entry alone, since every sheet with a field needs it.
- **Why:** one sheet for every screen over the plaza is the one the plaza's box pushes on a phone, and the bar's gear, the graphics and the sound among it, is as much a first visit's as anyone's. The entry asks one thing, so its title can say which room the player was invited to, and a field that names one action enters on Enter. A limit said before the player reaches it is a line nobody needs; said as it's reached, it explains why the field stops.
- **Rejected alternatives:**
  - **A veil behind them, as behind every other sheet:** it would cover the bar and its gear, which the entry leaves within reach today.
  - **The entry's own frame, outside `ui`'s sheet:** a second sheet to keep, which the plaza's box couldn't push.
  - **Enter moving the focus to "Play", as before:** two presses for the one thing the screen asks.
  - **The boards' "Discord" and "Google" side by side:** Google's rules allow only its own words on its button, which don't fit side by side on a phone.
  - **The languages' full names on the entry:** the founder asked for a small switch in the sheet's corner.

## 2026-11-12 · game-kit's one game over: the podium of who scored, everyone ranked, and its actions

- **Decision:** every game ends on game-kit's one end (`architecture.md` § 3.2), the founder's call ("The games: one game over, timers as numbers, gradients for the options"). Each game hands it its standings, its words, whether it ended early, each row's line and what it shows besides, and nothing chooses a podium, a trophy or neither any more. Where the founder's call leaves a case open, these are the main agent's calls, which the founder may still change:
  - **The podium stands the best three who scored,** one rule for every end, whether the game played to its end or ended early: a game that ended for too few players stands the podium of whoever scored, one alone on one step, and where nobody scored, none stands, as before, so that no podium of zeros shows, and the headline opens the end. No trophy stands in its place.
  - **A game that ended for too few players** says so in game-kit's words, "Too few players left", with no number, in place of who won and how a tie was settled, as before, and has no "Share", as the production client's and as "Sharing a result as an image comes before the switch" (2026-11-11) has it.
  - **The ranking keeps everyone,** the podium's three included, on a card, as today and as the design boards draw Trivia's and 21's ends: a row's line, as the right answers, the hands or rounds won and the night's games and wins, and the awards each took on the night's table, stay for the best three too ("One theme: Mango": nothing today's screens have is lost). The rows come in one after another, 60 ms apart, in every game, as the night's table's did.
  - **The actions at the foot,** under the ranking and what the game shows besides, as the boards draw "Share": the host's "Back to the lobby" is the screen's primary action, with "Share" beside it as the secondary; for everyone else, "Share" is the primary. Then the line saying when the room goes back by itself. The way back keeps today's words, "Back to the lobby", as the line under it says where it goes.
  - **The image to share holds who stands on the podium,** so that the screen and the image name the same three: today's three wherever the third scored.
  - **The night's table is the night's game over:** its podium is the table's best three by their position in the server's order, "Tonight's table" is its headline, its rows are game-kit's, with each row's awards as what the night adds to it, before the points, and it shares its own result, with the award the server features.
  - **The podium in the new look:** steps in the theme's surface, each with its place, the first place's crown in the primary's yellow, and each one's face, name and points over it. Screen readers skip it, since the ranking under it says everyone's place and points.
- **Why:** one rule from the standings alone needs nothing of a game but its standings, so a new game has its end with no choice to make, and an early end still shows who was ahead, as the founder's call asks of one game over. The ranking whole keeps what each game says of its players, where the podium has room for a name and points only. The host's way back moves the room on for everyone, so it's their main action, and everyone else's is "Share".
- **Rejected alternatives:**
  - **The ranking from fourth, under the podium:** the best three's lines and the night's awards would go.
  - **The podium only where the game played to its end, a trophy otherwise,** as before: an early end would show nothing of who was ahead, and each game would still choose.
  - **"Share" for a game that ended early:** the production client offers none there.
  - **"Share" under the podium,** as before: away from the screen's other action, and above who won.

## 2026-11-12 · The Daily Trivia in the new look, full screen

- **Decision:** the Daily Trivia's screen covers the whole screen on a phone and a computer alike, on the sky, its column a game's, centered, and its card and screen take the design system's pieces (`architecture.md` § 3.23). Within the founder's calls ("One theme: Mango"; "On a phone, a sheet pushes the plaza into a framed box", whose "The Daily Trivia stays full screen" this builds), these are the main agent's, which the founder may still change:
  - **Its own frame, in the Daily Trivia's folder,** rather than a fourth layer in `ui`: it's the one screen that covers everything, so a piece for it would have a single user. It takes the focus and gives it back as `ui`'s sheet and dialog do, through the same function.
  - **Nothing outside it to tap:** "Close", Escape and B close it, and ask first during a question, as before; the tap outside that closed the sheet at any other step has no outside left.
  - **On a phone, the main action at the foot,** "Play", "Continue" and a question's options, where a thumb is, as the boards draw them; **on a computer, everything in the screen's middle,** together, where the foot of a tall window would leave "Play" far from what it starts. A long result starts at the top and scrolls.
  - **The start gains "How many can you get?",** the card's own question, as its heading, over the day's calendar, and the questions still to play as an empty grid, as the boards draw it; a play left halfway shows the stats before "Continue", with "The question you left counts as wrong." over it.
  - **A question's category on its card,** over its text, as the boards draw it, rather than after "Question 2 of 5". The boards' bar of the time left goes: a timer is its number (2026-11-12, "The games: one game over, timers as numbers, gradients for the options").
  - **Nothing moves as a question opens or its answer goes:** "Get ready…" keeps the options' room, and the line that says "Answer sent" is there, empty, before it does, which screen readers then hear more surely.
  - **The Daily Trivia's accent is the tip's pink,** as the theme names it, where the boards drew the calendar and today's bar in peach, which is for links alone: the calendar on the card and the screen, and today's bar in the stats, whose words turn to the theme's own rather than quieter, so that it doesn't stand out by its color alone.
  - **The streak on a chip keeps its words,** "🔥 Streak: 3 days", where the boards drew a flame: the card and the shared text say it the same way.
  - **"Share" is the result's main action,** and "Copy" the lesser, side by side, as the boards draw them, where both were outlined.
  - **The questions under the result on the sky,** as the boards draw them, each mark a disc of success or danger with the ink's check or cross, where they were on a card: every word there reads at 4.5:1 on the sky's foot.
  - **What a play gave says "+14 XP" in success,** as any points won, and becoming a founder in the theme's words: the tip's pink as words comes short of 4.5:1 on a card. On the card after a game, "×2 for the Daily Trivia" turns to success too.
  - **The card's button is the secondary,** a lesser action beside the plaza's own, and one button whatever it says, so that the focus comes back to it as the screen closes on a play it started, which by then it opens the result of.
  - **The card stays where it is today for a player in no room,** under the ways into a room: where it sits in the new plaza, over its bar or beside its dock, is the new plaza's to say as it's built, and nothing decided moves it before then.
- **Why:** full screen is the founder's call, and a game's column, centered, leaves no empty third on a computer, where the boards' panel at the right did. The design system has one look for each piece, and the Daily Trivia takes them as the games do, keeping everything today's screen shows and does.
- **Rejected alternatives:**
  - **A full-screen form of `ui`'s sheet:** one user, and a sheet's own rules, its handle, its veil and its width, would each need an exception.
  - **Everything at the top on a computer:** "Play" and the options would move as the rest came, and a tall window would leave its foot empty.
  - **The boards' peach for the calendar and today's bar:** peach is for links alone (2026-11-12, "One of each control, in `ui`").

## 2026-11-12 · The settings in a sheet, with streamer mode in them and a chip while it's on

- **Decision:** the settings are a sheet of rows, each saying what it's set to, whose choices open in the sheet's place, and streamer mode lives in them, with a chip in the screen's bar while it's on (`architecture.md` § 3.11, § 3.22), as "The plaza comes first: a bar on a phone, a dock on a computer" decided. These are the main agent's calls within the founder's design, which the founder may still change:
  - **One group for the language, the sound, the graphics and streamer mode:** the boards set the language apart only around "Appearance", which one theme leaves out.
  - **A setting's choices take the sheet's place,** headed by Back where Close was, as the boards draw them; Escape and B go back a step there too, and a tap outside closes the whole sheet. The settings open with the focus on themselves, as every sheet does, where today's menu opened on the graphics' choice.
  - **The choices are a radio group drawn as rows** (`ui`'s `ChoiceRows`), the picked one in bold with a check in the primary's yellow, where the boards drew it in the links' peach.
  - **The graphics' choices each say what they do,** in the boards' words.
  - **Streamer mode's row turns it by its switch and opens its settings by its words,** as the boards draw it: two controls in one row.
  - **Streamer mode stays a signed-in player's,** as the camera was: the room learns it only from one.
  - **The chip goes at the bar's start, before the player's nickname,** until the redrawn bar sets it beside the room's chip, and opens streamer mode's own sheet, with Close, rather than the settings' step.
  - **Its pictures are for the eyes alone,** the card's back and where it goes, their icons in the muted tone rather than the boards' peach; each game's switch has a dot of its tile's color.
  - **The terms' links take a link's look wherever they show,** the consent and the account screen too, so that the one component keeps one look.
- **Why:** a row that says its value lets the settings fit a phone with the sheet's box over them, and each choice gets room for a line that says what it does; the radio group keeps what the keyboard's arrows and screen readers expect of a choice (2026-11-12, "One of each control, in `ui`"). The chip says the mode is on where the camera used to, with the camera gone from the bar.
- **Rejected alternatives:**
  - **Every choice on the settings' face,** as today's menu: too tall for a phone's sheet beside the plaza's box.
  - **The chip opening the settings' step:** Back would lead to settings the player didn't open.
  - **A row named by its title alone, its value as a description:** voice control and the accessibility check need the words that show in the name.

## 2026-11-12 · Tutti Frutti in the new look

- **Decision:** Tutti Frutti's screens draw from the theme's roles and game-kit's pieces alone (`architecture.md` § 3.13), as the design boards draw them, with everything today's screens show. Within the founder's calls ("One theme: Mango" and "The games: one game over, timers as numbers, gradients for the options", both above), these are the main agent's, which the founder may still change:
  - **The round's letter stands at the start of the row of points,** as the boards draw it, in the game's yellow: the boards' peach is the design system's for links alone. Screen readers hear it as "The letter is M".
  - **A player's or the host's own category is told by a person before its name,** over its field, in the review and in the player's round, rather than in sky blue, which comes to 2.77:1 on the sky. **A category's hint sits after its name,** quieter, as the boards draw it, so that no line under a field reads as the next one's.
  - **The draw lists the categories one under another,** on the surface, as the boards draw it, its highlight the one ring of what's picked, with the check where it lands; what's played comes on a card that scrolls into sight under a long list.
  - **Ready stands at the frame's foot** in the review and the round's result, as the boards draw it, so that it stays in reach however many answers there are, where the game's place is 480 px tall or more. Where it's shorter, as at 200% zoom, it goes under the phase, as today: at the foot, the header and Ready leave too little room for an answer's card to scroll whole into sight.
  - **An answer a player may object to says what a tap does,** "Tap to object", and once objected to, that they did, with a check and the ring of what's picked, words screen readers heard alone until now. The boards draw the first.
  - **The answers nobody else gave sit on the tip's pink,** in ink, as the boards draw them, and the ranking on a card, where the points won read in success, in the boards' 48 px rows rather than the production client's 34.
  - **Who's done writing their category shows their faces,** game-kit's who's-done row, as the boards draw it, counted as every game counts who's ready, so that one who left is no longer waited for.
  - **No progress bar under the header:** the boards draw one, but a timer is its number alone.
  - **The game over's "who wrote each category" and the audience's line at the foot of its sheet are in the theme's words,** not its quieter ones: on the sky's foot, where two bubbles overlap, `muted` touches 4.48:1 and 4.28:1.
  - **game-kit's own chip's ✕ takes the pointer,** acting only on the ✕ or a press with none, as the keyboard's and a controller's: under a button that let the pointer through, a hit at its middle found the chip's name, so that its focus read as covered.
- **Why:** the boards are the look, and the theme's roles are what reads at 4.5:1 on the new sky; where a board's color or place comes short of that, or of a check at 200% zoom, the theme's role or today's place wins.
- **Rejected alternatives:**
  - **The boards' peach letter:** peach is for links only.
  - **The draw's categories as a wrap of pills,** as today: the boards draw rows, and a long list is followed by what's played coming into sight.
  - **Ready always at the foot:** at 200% zoom, an answer's card can't scroll whole into sight over it.
  - **Ready always under the phase,** as today: with many answers, it scrolls out of reach, and the boards stand it at the foot.

## 2026-11-12 · How the Impostor takes the new look

- **Decision:** the Impostor's phases take the new look on game-kit's pieces and the theme's tokens (`architecture.md` § 3.9), keeping every piece of information and every action of today's screens. Where the design boards and the design system part, these are the main agent's calls, which the founder may still change:
  - **The secret word stays in the palette's yellow,** on the role's card and at the round's result, and **the impostor's masks sit in a disc of its pink,** where the boards drew both in peach: peach is a link's alone ("One theme: Mango").
  - **The clues list every player as a row of one group,** their clues at its end, as the boards draw it, whose turn it is ringed inside in the tip's pink, as game-kit's highlight, where the boards ringed it in peach. The discussion's players keep a card each, game-kit's player row, with their clues under the name and their suspicions as a chip.
  - **The discussion keeps its countdown in numbers,** game-kit's big countdown, where the boards drew a bar ("The games: one game over, timers as numbers, gradients for the options"), under the player's card, as today.
  - **The caught impostor's options are a tile each, two to a row,** a tried one struck out, ringed as a wrong answer and dimmed, and the audience's pick ringed as anything picked, with its check. Everyone who can't guess still sees them dimmed, as today, where the boards drew them whole, so that nothing invites a press that does nothing.
  - **The round's ranking sits on a card,** each row apart from the next by a line, as the boards draw it, and its "+N" stays the one look of points won, words in success, where the boards drew a mint chip.
  - **A tie shows the tied players' faces** over the votes, as the boards draw it, and the votes are rows of one card.
  - **A draft too long for a clue says so in the notice's look,** as the refusal it foretells does, rather than in yellow words.
  - **The lobby keeps its cards and every option,** game-kit's pieces in the new look, its own labels in the type scale: the stage around it is the table's.
  - **game-kit's frame brings a focused control into sight above the room it leaves under the secret card,** and exports its ring for a game's own choices: with the card over the clues' foot, the focus put "Send" under the card, where a finger could scroll it clear.
- **Why:** the founder's one role for each color holds through every game, game-kit's pieces keep the games alike, and what today's screens say and do stays, as the founder asked of the new look.
- **Rejected alternatives:**
  - **The boards' peach word, masks and turn:** peach would read as a link.
  - **The boards' bar for the discussion's countdown:** the founder's call keeps timers as numbers, and the review found the number lost.
  - **A card for each player in the clues, as today:** the boards' group is shorter, which a phone needs under the strip.
  - **The guess's options whole for everyone:** onlookers would press options that can't be picked.

## 2026-11-12 · Rate Them and Tough Call in the new look

- **Decision:** both games take the design system's look on game-kit's pieces (`architecture.md` § 3.14, § 3.16), within the founder's calls ("One theme: Mango"; "The games: one game over, timers as numbers, gradients for the options"). Their play, texts, timers and sounds stay as ported. Where the boards leave room or draw against the design system, these are the main agent's calls, which the founder may still change:
  - **Rate's number sits at the end of the round's card,** as the boards draw it, and the first-time tip comes before what to write, which sits right over the field it names.
  - **"Another idea" is a small secondary button** beside "Out of ideas? Tap one:", where the boards drew a link: it does something rather than go somewhere, and peach words come short of 4.5:1 low on the sky.
  - **A guess picked is filled in the primary's yellow, as today and as the boards draw it, and ringed** as anything picked among choices is, so that it shows by more than its color.
  - **The reveal's guesses are cards of the theme's surface,** one that hit the number ringed in success, as the boards draw it, and the player's own edged in the border's tone rather than lighter: on the raised tone, points won in success come to 3.97:1. The number stays in the primary's yellow and the author's points sit on a chip in success, where the boards drew peach, which is a link's alone.
  - **The round's ranking is on a card,** in the boards' 48 px rows with a line between them, so that points won in success read whatever the sky behind.
  - **Tough Call's header asks the question,** "Which one?", with the dilemma's number on a chip at the end of its row, as the boards draw it, and the line that asked it over the options goes, which gives the options its height. A round of a match keeps the question and loses the number, which the match's banner says. Where the place is tight, the one row keeps the number in the question's place, as before.
  - **Each option shows its letter in a white disc while it's picked,** as an answer's does, and none at the reveal, where its share leads.
  - **The side the player didn't pick stays as it is,** where it faded: it's still a button that changes the pick, and a faded control's words come short of 4.5:1. The pick shows by its ring out of its edge and its badge, "Your pick" with a check.
  - **At the reveal, the side more picked keeps its gradient and pops, and the other is washed out to the theme's surface,** where the boards draw both on dark cards: A and B stay told apart by their colors, and the bigger side stands out by more than its color.
  - **The player's line where they scored is on a chip in success,** where it was yellow words: at the low and tight places' 18 and 16 px, words in the primary or in success come short of 4.5:1 at the sky's foot under a bubble.
  - **The disc between the options is the options' sky with an ink word,** ringed in the sheet's tone, as the boards draw it.
  - **Words low on the sky are the theme's, not its quieter ones,** as the lines under the field and under the numbers, and "Next dilemma": where two bubbles cross at the sky's foot, the quieter words come to 4.0:1.
  - **The lobbies keep the layout every game's lobby shares,** in the theme's type and spacing, with every option, the advanced ones included, which the boards left out.
- **Why:** the boards are the founder's design; where they draw peach as a fill or as words, faded controls, or color alone for a state, the design system's rules win (2026-11-12, "One of each control, in `ui`", "game-kit's controls in the new look"), and every text reads at 4.5:1 at its worst pixel.
- **Rejected alternatives:**
  - **The boards' dark cards at Tough Call's reveal:** which side is which would rest on its place alone.
  - **The boards' progress bar under the header:** timers are their number only (2026-11-12, the founder's call).
  - **The player's own guess on the raised tone,** as today's lighter tile: points won in success come short of 4.5:1 there.

## 2026-11-12 · 21, the Zapping and the night's awards in the new look

- **Decision:** the three games take the new look on game-kit's pieces (`architecture.md` § 3.17–3.19), within the founder's calls ("The games: one game over, timers as numbers, gradients for the options", above): 21's cards as today, Hit and Stand of equal weight, and an award's card centered. These are the main agent's calls, which the founder may still change:
  - **21 keeps its header and its table's top,** "Hand 3/10" and "Table" with whom the player plays against and the deck, where the boards drew "Your hand" as the title and dropped the deck: every card flies from the deck, and the table's top says the hand's reveal and its verdict, which the boards didn't draw. Its rows go on cards, the rivals' and the other tables', and the hand's points on another, where the points won read.
  - **The card's peach is the theme's,** a card's back (`cardBack`) beside its face, so that 21's cards keep their look with no color of their own.
  - **A hand's outcome in success or in danger as words,** bold, where the boards drew a win in mint and a loss in the danger tone, which comes short of 4.5:1 on a card; the hand's card keeps its pink ring while it waits on the player, and none at the result.
  - **An award's place among them in the header's chip,** as a game's round, and the host's "End game" under the title, where a game's header keeps it, so that the title never wraps beside both.
  - **An award's own icon in a disc of its color,** gold or pink, in ink, where the boards drew one star for every award; the title card's trophy in the awards' lilac, as their card.
  - **The host's "Next" is the primary,** at the foot, the host's one action through the ceremony, where it was a lesser button under the card.
  - **The Zapping keeps its banner,** one row over the spin, the standings and each round, as the production client's: in a round, the round's game draws its own header under it, which the boards merged with the banner. Between rounds, its round is the screen's title.
  - **The Zapping's skip is danger,** as ending the game is: a skipped round doesn't come back.
  - **The rounds played, as chips,** under the match's ranking, where the boards drew each in its game's color, which the theme doesn't hold.
- **Why:** each keeps what today's screens have, a piece of information or a way to act, while every color comes from the theme and every text reads at 4.5:1.
- **Rejected alternatives:**
  - **The boards' 21 header, "Your hand" over the hand's number:** the hand's own card says it, and the table's top, with the deck the cards fly from, would go.
  - **One star for every award,** as the boards drew it: each award's icon tells it apart.
  - **The Zapping's banner and a round's header as one,** as the boards drew them: a round's game draws its own frame, which the match never reaches into.

## 2026-11-12 · The game table in the new look

- **Decision:** the table's choice, a game's lobby around it, its sound, sharing a result and the notices at a table take the design system's look (`architecture.md` § 3.8, § 3.11, § 3.24). The tiles keep their scenes and their states, the founder's call ("The games: one game over, timers as numbers, gradients for the options"). Within it, these are the main agent's calls, which the founder may still change:
  - **The table's panel is drawn on the sky,** as a game's screen is, which stays put while the panel scrolls over it, so that a lobby's foot sits on the sky's foot as it does under a game.
  - **Each step heads the panel,** as the boards draw it: "Pick a game", or the pick's name. The table's name, "Game table", names the panel for screen readers alone, as the boards show none.
  - **The host reads "Pick a game" with the chip that says they host,** and everyone else, on a card with the host's face, that the host picks, as the boards draw it.
  - **The room's pick wears the one picked look:** a ring in `selected` out of its edge and "Picked" with its check, where today's pink border was. The focus is every control's ring, and a tile no longer grows with it.
  - **"Locked" is taped in the primary's yellow,** in the type scale's least size, but on a phone turned sideways, where the tape keeps today's smaller letters so that it doesn't cover the tile.
  - **The rules' "?" stays in each game's lobby,** beside its line, where the boards draw it by the game's name: the table knows no game's rules, and moving it would take a new extension point of every game's lobby.
  - **The way back to the plaza and "Hide plaza" stay at the panel's foot, both secondary,** so that a lobby's "Start" is its one primary. Where the strip draws its own buttons is the computer's and the phone's layout's call. (Amended on 2026-11-14: they go with the game's screen's buttons, over the plaza or at the panel's head, and the foot is Start's alone, "On a phone, a lobby's Start at the screen's foot".)
  - **The sound is a sheet,** `ui`'s, with its round "Close" alone, where the board drew a second "Close" at its foot; its levels are the settings' radio group of rows (`ui`'s `ChoiceRows`).
  - **Sharing's button is the sheet's primary, as wide as the sheet, with no icon:** its words say what the platform does, and no icon tells sharing from saving without asking which platform it is. While the image is drawn, "Getting the image ready…" sits in its place.
- **Why:** one look for the table's pieces, from the theme, with every piece of information and every action the table had, and every pair of words at 4.5:1.
- **Rejected alternatives:**
  - **The boards' flat tiles with a glyph:** the founder kept the scenes.
  - **The table's panel on the plaza's ink, as today:** a lobby's foot is drawn on the sky's foot, and would show as a band across it.
  - **"Game table" over every step:** a heading the boards don't draw, over the one that says what to do.
  - **A ring inside a tile's edge for the pick:** a scene's own colors would hide it, where out of the edge it's on the sky.

## 2026-11-12 · Hidden Word and Trivia in the new look

- **Decision:** both games take the new look on game-kit's pieces (`architecture.md` § 3.12, § 3.15), as the design boards draw them, with everything today's screens show. Where the boards leave a choice open, or draw something the design system keeps for another role, these are the main agent's calls, which the founder may still change:
  - **Whose turn it is, in the tip's pink:** "Your turn!" a pink chip with ink words, and the turn order's ring pink, as game-kit marks whose turn it is, where the boards drew them in the links' peach, and today in the primary's yellow, which is for a screen's main action.
  - **Hidden Word's category on the header's own line,** as the boards draw it and as Trivia's, rather than over the board: the turn keeps more room for its keys on a phone. (Replaced on 2026-11-19 by "Hidden Word's clue over the board, and a call as the turn becomes the player's": the category big over the board, out of the header.)
  - **A found letter in success:** a key asked and in the word filled in the mint, as the ticket asks, and an uncovered tile lined in it too, where the boards lined it in peach; one asked and not in it struck out in danger's words, only its edge drawn. A letter typed while the word is risked is drawn as a field. (Replaced on 2026-11-15 at the founder's test: a found letter in the primary's yellow and a missed one in danger, "Hidden Word in the games' colors, and its turn order sized for how many play".)
  - **On anyone else's turn, the keys at the one look of what can't be used** (40%), where the boards faded them to 55%.
  - **The balloon stays,** the production client's, smaller, in a row with how many mistakes and the last move, and the boards' dots, one for each mistake it takes. Its full color is the palette's coral, rather than a red of its own.
  - **"Risk the word" keeps its lightbulb,** the secondary, where the boards drew a pencil on a peach fill.
  - **A round's ranking on a card,** the game over's group of rows, with a line between places, in rows of 40 px: Hidden Word's word result and Trivia's reveal. On the sky's foot under a bubble, the points won in success came short of 4.5:1.
  - **Trivia's question on the sky,** in the title's type, with no card, as the boards draw it; at the reveal, smaller, in the subheading's. How the player did stays a line under the options, large, where the boards moved it into the title, and "Question 4/10" stays the header's title, as game-kit's header lays it out.
  - **Words low on the sky in the theme's words, not its quieter ones:** the help over the keys, "You can change until the time runs out", "Next question" and the report's thanks. At the sky's foot under a bubble, the quieter words this small come short of 4.5:1.
- **Why:** the design system keeps each color for one role, and the games' ranked lists, keys and lines must read at 4.5:1 wherever the sky puts them. The rest keeps what players know, as the balloon and the lightbulb, where the boards didn't say otherwise.
- **Rejected alternatives:**
  - **The boards' peach for "Your turn!" and the uncovered tiles:** peach is a link's alone.
  - **The ranking on the sky, its points won in another tone:** no tone of success reads on the sky's foot and still says "won".
  - **The boards' dots alone, without the balloon:** the balloon is the game's own picture.

## 2026-11-12 · The consent's one line: where it sits, and who reads that the terms changed

- **Decision:** the consent is the one line the founder decided on ("The entry is one friendly field, and the consent one short line", above), under the API's contract's new version, wherever a player accepts the terms (`architecture.md` § 3.1). These are the main agent's calls within the founder's, which the founder may still change:
  - **The line names the button it goes with, in that button's own words:** "Play" on the entry, and "Accept and continue" on "Before you play" and "We updated the terms". It reads the same everywhere but for them.
  - **On the entry, centered under "Play",** as the boards draw it. **On "Before you play" and "We updated the terms", over both buttons,** where the boards put the links, aligned as the words over it, so that "Accept and continue" and "Not now" stay together.
  - **The terms of use and the privacy notice are links within the line,** in its size, in the link's peach, bold and underlined, each whole on one of its lines. Within a sentence, WCAG asks no finger-sized target of them. The account screen's and the settings' feet keep their finger-sized links.
  - **That a link opens a new tab is its description for screen readers,** wherever the links show, rather than part of its name, so that the line, which describes the button that accepts, reads as its words alone.
  - **"We updated the terms" is for a session that carries an earlier version,** as one that renewed and still does, or a provider's or the Activity's sign-in that the server let in with one. A sign-in waiting for the terms gets "Before you play", since nothing says what its account accepted before.
  - **A version later than this app's counts as accepted:** a newer client asked for it, and nothing asks again.
- **Why:** a line that names its button says which press accepts, on any screen it shows on, and keeping the two answers together keeps "Not now" as easy to find as "Accept and continue". Within the line, the links name what's accepted where it's said. A link's name that ended in "(opens in a new tab)" would say so twice in the button's description.
- **Rejected alternatives:**
  - **The line between "Accept and continue" and "Not now",** under the button it names, as on the entry: it would part the sheet's two answers.
  - **The links on a line of their own, as the boards draw them on "We updated the terms":** two places would name the same pages.
  - **"We updated the terms" for a sign-in waiting for them:** the API's contract doesn't say whether its account accepted earlier terms.

## 2026-11-12 · The phone's plaza: the room's chip, the gear, and the bar with Friends, Play and Profile

- **Decision:** the plaza is drawn as the founder decided ("The plaza comes first: a bar on a phone, a dock on a computer", above): the room's chip and streamer mode's at the top left, the gear alone at the top right, and the bar at the foot with Friends, Play and Profile (`architecture.md` § 3.6, § 3.8). These are the main agent's calls within it, which the founder may still change:
  - **Friends holds today's ways into a room and the room's panel as they are,** in a sheet, until the room's own screens are drawn in the new look; the panel no longer folds, since nothing of it sits over the plaza.
  - **Friends opens by itself** where what it holds says what the player has to see: why a way in failed, Play's own included, why the last stay ended without the player leaving, a stay that stopped, and a live room's door, which asks first. Over the plaza, they showed as they came.
  - **A room naming a game this app doesn't have, how the platform gets ready and how its own sign-in goes are notices,** under the chip and the gear, where they showed in the room's panel and the old bar.
  - **Enter and a controller's A press Play from anywhere in the plaza,** as Play does, with no table nearby, so the plaza no longer follows which table the player stands next to.
  - **Out of a room, Play's room on its way makes it busy,** and further presses wait for it; a room that fails opens Friends, which says why.
  - **The bar is for a player who's in,** and Friends and Play wait, faded, until they may play. Under a sheet or a dialog, it hides but stays, so that the focus goes back to what opened them, and the plaza's camera holds still under them.
  - **The Daily Trivia's card floats over the bar for a player in no room,** where it showed under the ways in; in a room, it stays on the room's panel, in Friends, while the room waits for players. On a screen under 500 px tall, as a phone turned sideways, it waits in Friends under the ways in, as before, and the first-time tip waits for a taller screen: with the bar, they would leave the plaza no room.
  - **The card's button says "Answer" / "Responder" before today's play,** the boards' word, where it said "Play": floating over the bar beside Play, the two would share a name, which a voice or a screen reader can't tell apart. The screen's own start keeps "Play", and the card's other words stay.
  - **The first-time tip sits between the card and Play,** pointing at Play, where the boards' first visit moved the card under the chip: one place for the card, and the tip anchored to what it's about. It goes for good once the player first sits, however they sit. (Or as the player closes it, since 2026-11-14: "The tip over Play is two words, and it closes".)
  - **Play rises 26 px over the bar,** centered on it with 36 px taken off its top, as the boards' styles draw it.
  - **Friends' and Profile's icons are muted at rest,** as every icon of the chrome, where the boards drew Friends' in peach, which is for links.
  - **The room's chip counts who's in the room as its panel does,** bots included, and shows the online dot while the room has the player.
  - **What covers the top and the foot together counts as 60% at most,** each giving up as much as it takes of both, as the top alone did.
- **Why:** the room's panel is redrawn on its own, so moving it whole into a sheet keeps everything it shows while the plaza comes first; what it said over the plaza that the player has to act on, as a door that times out or a host who took them out, can't wait behind a press. A tip that moves the card would move it again as the tip goes, and the bar that stays under a sheet keeps the focus where the player left it.
- **Rejected alternatives:**
  - **Notices for every stay that ends or fails:** two places that say the same, and a door asks with two answers, where a notice holds one.
  - **The card under the chip while the tip shows,** as the boards' first visit draws it: the card would jump as the player first sits.
  - **The bar taken out under a sheet:** the focus that opened it would have nowhere to go back to.

## 2026-11-12 · The computer's plaza: the dock, Play at the corner, and panels that fit what they hold

- **Decision:** on a computer, the plaza is drawn as the founder decided ("The plaza comes first: a bar on a phone, a dock on a computer", above): the room's chip and the gear at the top, the dock at the bottom left with Friends and Profile, and Play at the bottom right, and what opens over the plaza is a panel at the right as tall as what it holds, or a dialog for a question (`architecture.md` § 3.6, § 3.25). These are the main agent's calls within it, which the founder may still change:
  - **No letter key opens Friends or Profile,** where the boards drew "A" and "P" on them: A walks the plaza, and a single key's shortcut troubles speech input (WCAG 2.1.4) unless it can be turned off. Enter and a controller's A press Play with nothing focused, as on a phone; Tab and the d-pad reach the rest.
  - **Play's hint says the key of the input in use:** "Enter" while the keyboard is, and the controller's "A" while one is, the controller's first where both were used; none after a tap or a click, as with the focus ring.
  - **Play keeps one width whichever hint shows,** what shows centered in what it takes with Enter's: a pointer going down takes the hint away, and Play shrinking from its left under the press would lose the click.
  - **The dock, Play and the card stay in view under a panel or a question,** under its veil and out of reach, where a phone's bar hides: the review found the boards' panels hiding them, and a panel at the right leaves room for them. (Amended on 2026-11-15: the card goes, and the Daily Trivia's chip at the top left takes its place, as on a phone, "The computer's own look".)
  - **The tab whose panel is open shows raised,** as the boards' raised Friends, and so does a tab under a mouse. Their icons are muted, as every icon of the chrome, where the boards drew Friends' in peach.
  - **The Daily Trivia's card sits under the row and its notices,** in line with the chip, a step of spacing under them as a panel is, and the top's cover counts it, so that the 3D plaza's camera keeps the player below it and the 2D plaza starts under it. At the boards' fixed place, a notice, up to 600 px wide in the middle, would run into it on a 1280 px screen. (Amended on 2026-11-15: the card goes, and the Daily Trivia's chip at the top left takes its place, as on a phone, "The computer's own look".)
  - **The first-time tip sits over Play, its right edge on Play's,** its arrow pointing at Play: anchored to what it's about, and within the screen's inset, where centered on Play it came 10 px from the edge. The foot's cover is the row of the dock and Play alone, the tip left out: it's narrow, in a corner, and gone once the player first sits.
  - **The chip and the gear 20 px from the screen's edges, and the dock, Play and the panels 24,** as the ticket and the boards' styles have them, with a token of its own for the top's row (`--ui-size-inset-top`).
  - **Up and down, the d-pad goes to what lies between before what's in line,** where it's nearer, edge to edge, as Android TV's focus does: the chip over the dock and the gear over Play are in line, and going only by what's in line, a notice's button under the gear, and the 2D plaza's in the middle, were out of the d-pad's reach. Along a row, what's in line still wins. In Tutti Frutti's wrap of categories, from a row's end over a shorter row, the d-pad now goes to that row, where the production client's went on to the next one in line.
  - **The phone's three buttons are the computer's too,** moved rather than drawn again as the page turns from one layout to the other, as zoomed in, so that the focus goes back to the one that opened a panel.
- **Why:** the boards adapted the phone's screens to a computer, and the review found what that broke: panels over the gear, the dock and Play, and the screen's height with little in it. A computer is driven by a mouse, the keyboard or a controller, and the hint that says which key plays is only worth its room while that input is the one in use.
- **Rejected alternatives:**
  - **Letter shortcuts for Friends and Profile,** as the boards drew them.
  - **Play growing and shrinking with its hint:** a click on its icon right after the keyboard would miss it.
  - **The dock and Play hidden under a panel,** as a phone's bar is: the panel would seem to cover them, as the boards' did.
  - **The card under the chip at a fixed place,** whatever notice shows.
  - **Notices in the top's row between the chip and the gear,** as the boards drew one, which would put a notice's button in line with them: a second notice, and a narrow screen with streamer mode's chip, have no room there, and the 2D plaza's buttons would stay out of reach.
  - **The d-pad going wherever lies nearest, in line or not,** for every direction: a header's back button would go to what's under it rather than along the header.

## 2026-11-12 · Friends and the room in the new look

- **Decision:** Friends, the room's panel, a member's card and leaving are drawn as the founder's boards draw them (`architecture.md` § 3.6), keeping everything they showed and offered before. These are the main agent's calls within the boards, which the founder may still change:
  - **The room heads Friends:** "Room" over its code, big and set apart, with "Leave", small and secondary, and "Close" at the head's end, as the boards draw them; out of a room, "Play with friends". One sheet in or out of a room, so that it stays open while a way in gets the player into one. `ui`'s sheet lets its holder draw its head where it's more than words, the title still naming it.
  - **Each member's row says how they are,** under their name: what they are ("You", "Host", "Bot") and then "Watching", "Away", or where the plaza has them, "At the game table" or "In the plaza", in the 2D plaza's words, which the boards had left out (the review). Where the plaza has nobody, as in the audience, which gets no walks, it says only what they are.
  - **The host's crown after the name,** as the boards draw it, rather than on the avatar, whose corner the rank's ring now takes; the level on a full chip at the row's end, with the chevron where the row opens something.
  - **The community's ways in are links, at the panel's foot,** with a conversation's icon and a plus, as the boards draw them: Discord's round mark beside "Invite" goes, and "Add Partydita to your server" moves under "Join the community", once a game was played. "Your profile" keeps Discord's symbol before its link until its own ticket draws it.
  - **A member's card is a sheet,** and each question it asks is a dialog over it, the question as its title over what it means, as the boards draw removing someone mid-game: today's sentences, split at the question, in both languages. Removing and blocking take the danger's look, which can't be undone, and handing on the host's role the primary. Closing a question comes back to the card, where it used to close everything.
  - **The host's choices go over the card,** right under who they are, a row each: the card runs long with every achievement, and at its foot, where the boards draw them over a shorter card, they'd be out of view as it opens, where the old dialog kept them in view. Anyone else's "Report" stays at the foot, as the boards draw it.
  - **Leaving keeps its dialog,** in the boards' order, "Stay" then "Leave", the primary, and watching from the audience as a row with the audience's eye, after "or".
- **Why:** the design review found the boards had lost how each person in the room is and the rank's ring, drew peach buttons where peach is a link's, and a gendered "Host" in Spanish; the room's own screens now carry all of it in the new look. A question stops everything behind it, so it's a dialog, as for leaving.
- **Rejected alternatives:**
  - **The boards' sheets for removing someone and for leaving:** a question is a dialog over the veil, on a phone and a computer alike (2026-11-12, "One sheet, one dialog and one notice, in `ui`").
  - **The host's choices at the card's foot:** under 24 achievements on a phone, the host would scroll past them all to remove someone.
  - **Discord's round mark kept beside "Invite":** the boards give that line to "Invite" and the QR code alone, and a link at the foot says in words where it leads.

## 2026-11-12 · The plaza's box over a phone's sheet

- **Decision:** the box is drawn as the founder decided ("On a phone, a sheet pushes the plaza into a framed box", above): on a screen in portrait, every sheet over the plaza shrinks it into a box above the sheet, which frames the table, and it grows back as the sheet closes (`architecture.md` § 3.4, § 3.6). (Amended on 2026-12-11: under Emotes, "Your profile" and the Shop, the box frames the player in close, "Emotes, the profile and the Shop frame the player".) These are the main agent's calls within it, which the founder may still change:
  - **The 2D plaza takes the same box** as the 3D one, where there's no WebGL2, the plaza is off or it was too slow, so that a sheet lays the screen out one way whatever draws the plaza; the box was first to be the 3D plaza's alone.
  - **The box frames the seats taken as the strip does,** the table's wide shot of whoever sits there and its middle, refit to the box: with nobody seated, the table's middle with the plaza behind it, and with the room seated, the whole table and everyone's name.
  - **It keeps 120 px at least under the row of the room's chip and the gear** (`--ui-size-box`), which stands over its top, 164 px in all, and a sheet scrolls within what's left; the camera frames the table under that row and the notices under it, with room for the names over the seats, so the names of a full table show whole and none under the chip or the gear. It first kept 120 px in all, which left a full table 76 px under the row: the names stacked over the table's far side slid under the chip and the gear, and no framing could show the whole table with every name clear of them, since the chip alone takes about two fifths of the box's width.
  - **While a phone's keyboard covers part of the page, the box steps out of sight,** whenever it does, rather than only where the box and the sheet no longer fit: a phone's keyboard leaves about half the screen, too little for the box and a sheet with a field in it, and the sheet gets all of it, as it did before the box.
  - **Around the box, the sky's top in one color,** the backdrop a table already shows, rather than the boards' sky gradient: the box's rounded corners are pieces drawn over the canvas's corners, and one color under them matches them to the pixel.
  - **The sheet's veil stays, clear,** so that a tap on the box, or anywhere outside the sheet, still closes it, as a tap on the veil did. But a sheet over another shades it, and the box: the one under it is often taller, as "Your profile" under a guest's account screen, and showed its top over the one on it. A shade between them is one rule for every pair, where the sheet on top growing to the one under it would leave it empty at its foot, and grow again whenever the one under it does.
  - **Its shadow is the bar's elevation,** the nearest of the theme's to the boards' shadow under the box.
- **Why:** the founder's decision draws a box with rounded corners over a canvas that nothing may cut or mask (`architecture.md` § 3.2, "the layers"), so the host takes the box's size and draws at it, and its corners are drawn over it. One layout for the 3D and the 2D plaza keeps a sheet where it is whatever the device draws. The strip's framing is the one every table view shares, tested for every party, so the box frames the table with no camera of its own.
- **Rejected alternatives:**
  - **Rounded corners cut into the canvas or its host,** with `overflow` and `border-radius`, or a mask: composited differently by each graphics card and driver, as a hole cut in the host once flickered.
  - **No box with the 2D plaza,** the sheet coming over its veil there: two layouts for one screen, by what the device draws.
  - **A higher view of the table in a tall box,** as beside a game on a computer: with few seated, it comes in close on them, which the review asked the box not to do.
  - **The box measured from the sheet in the next frame only,** as the resize observer tells it: with less motion, the plaza would draw one frame at the whole screen's size squeezed into the box.

## 2026-11-12 · Your profile, your character and your account in the new look

- **Decision:** "Your profile", the account screen and the player's character take the design system's look (`architecture.md` § 3.1, § 3.20), as the design boards draw them, with everything today's screens show: every achievement, the rank's ring, every body and accessory color, the providers' own marks, who the player played with and their recent games. These are the main agent's calls within the founder's design, which the founder may still change:
  - **"Your character" is a step of the account screen,** which a row opens, headed by Back, as the boards draw it, with the avatar's choices under its preview. A pick of the avatar is still saved at once, and the character's wait for "Save". (Amended on 2026-11-15: a step of "Your profile", which its own row opens, and "Save" goes back to it, "Your character opens from your profile".)
  - **The account screen over "Your profile" is headed by Back alone,** "Back to your profile", in Close's place, where the boards draw both: a Close there would close two screens in one press, which Escape and B never do, and a tap outside closes it as Back does. Opened alone, as after a sign-in that comes back to it, it has Close.
  - **The character's row says what it is under its title,** "Orange · Beanie", where the boards put it at the row's end: on a phone, in Spanish, it pushed the title onto two lines.
  - **The level line in the primary's yellow,** as the XP bar's fill, and an achievement done in a disc of it, where the boards drew both in the links' peach.
  - **A locked achievement fades its icon alone,** its words whole, where the production client faded the whole row.
  - **The founder's badge on the tip's pink, as the guest's,** with ink words: the boards drew the guest's alone, and the production client draws the founder's in pink.
  - **The guest's sign-in buttons stay the providers' own,** Discord's and Google's (2026-11-10, "The providers' buttons follow the providers' own rules"), where the boards drew the primary and an outlined button.
  - **Who the player played with and their recent games are rows,** as the boards draw the other lists: each person's games together spelled out, "9 games", where today's wrap showed the number alone.
  - **Every choice wraps, the avatar's presets too,** where the boards cut the presets, the colors and the accessories off at the side.
  - **The preview stands on the dusk its portrait does,** the plaza's own, where today's had a sky and a paving of its own.
- **Why:** one look for the profile's and the account's pieces, from the theme, with every piece of information and every action they had, and every pair of words at 4.5:1. A step keeps the account short enough for a phone's sheet beside the plaza's box, as the settings' steps do.
- **Rejected alternatives:**
  - **The character's choices on the account screen's face, as today:** taller than a phone's sheet beside the plaza's box, where the boards give them a screen of their own.
  - **Back and Close both at the account screen's head:** two ways out that look alike and do differently.
  - **The boards' peach for the level and the achievements:** peach is a link's alone.

## 2026-11-12 · The logo, the 2D plaza and the screens that stop everything in the new look

- **Decision:** the brand's logo takes the gradient wordmark's place, as the founder decided ("The games: one game over, timers as numbers, gradients for the options", above), and the 2D plaza, the maintenance screen and the app that can't open take the boards' look (`architecture.md` § 3.1, § 3.25, § 5). No queue for a seat is drawn, as "The plaza comes first" set. These are the main agent's calls within the founder's design, which the founder may still change:
  - **One copy of the logo, at three times its 30 px,** lossy WebP at 3.7 KB: sharp on a phone of three pixels to the CSS pixel, and on one of two, which shrinks it. Over the invited entry's title, as the boards draw it, and at the top of the 2D plaza, the maintenance screen and the app that can't open, where the boards draw none, as the ticket asks. (The splash shows a larger copy of its own since 2026-11-14: "The splash shows the brand's logo".)
  - **The table's card holds "Sit at the game table",** secondary, under who sits there, rather than the whole card pressing: a button the card's size names none of the words it shows, and on a page zoomed to 200% it never fits whole between the row at the top and the bar. Play stays the screen's one main action.
  - **The table in the 3D plaza's wood and cream,** outlined in its ink, where the boards drew it in peach, which is a link's alone. Only the seats taken are drawn, evenly round it, the player at its foot, ringed in yellow, as the boards mark them.
  - **The drawing shrinks so that the table's card fits between the top and the foot,** the note under it too where it can, down to 120 px, rather than going under the Daily Trivia's card, as the review found on a computer.
  - **The game running is on the table's card,** where it was over the list of who's in the room; the list keeps everyone, where they are, who watches and who's away, now in rows, each with their face.
  - **Maintenance is a dialog over a veil,** as the boards draw it, where it was a screen of the plaza's ink; the app that can't open stays on the sky, with what couldn't connect on a chip's pill, as the boards draw it. Each icon is in a disc of the surface's tone, in the words' color, where the boards drew it in peach, and each button is as wide as its words.
  - **The papel picado over the 2D plaza goes,** with the wordmark: the boards draw the sky alone, as behind every other screen.
- **Why:** the brand has a logo, and the boards draw it; a logo that shows soft on most phones would be the first thing to look off. A card the player sits from with a button says what the press does, as Play does, and every control has to reach the screen whole for the keyboard and the zoom. The table is the 3D plaza's, so it wears its colors. What the boards drew across a computer's whole width held a drawing a fifth as wide.
- **Rejected alternatives:**
  - **The logo at twice its size,** soft on a phone of three pixels to the CSS pixel, or **a copy for each,** which the size check counts both of, where the browser fetches one.
  - **The whole card as one button:** it fails WCAG's label in name, and doesn't fit whole at 200%.
  - **The boards' peach table and icons:** peach is a link's alone.
  - **The boards' cards across a computer's screen:** a column 560 px wide, as a game's, holds the same.

## 2026-11-12 · The room's QR code, its audience and the community in the new look

- **Decision:** the room's QR code, the host's list of its audience, the audience's card, the door of a room where someone streams, the community's cards and the dialog with a link's address are drawn as the founder's boards draw them (`architecture.md` § 3.1, § 3.6, § 3.21), keeping everything they showed and offered before. These are the main agent's calls within the boards, which the founder may still change:
  - **The QR code dark on its light square,** the theme's `qr-dark` on `qr-light`, with its quiet zone, where the boards drew it light on the sheet's dark (the review): many cameras read a code only dark on light.
  - **The audience's list is a sheet with a round Back,** as the boards draw it, and blocking someone from it asks in a dialog over it, the question over what it means, as a member's card does; the list's one-sentence question goes. "Block" is a small secondary and "Invite", what the list is for, the small primary.
  - **The audience's card goes over who's in the room,** as the boards draw it, and "Move to the players" gives the primary's look to the invitation's "Play" while it lasts, so that the card has one primary.
  - **An icon sits in a disc of the raised tone,** as a notice's does, where the boards drew peach discs: peach is a link's. The door's camera keeps the boards' disc of the surface's tone, in the live chip's color.
  - **"Join the community" on a card is a link in a secondary button's look:** it leads out of the app, so it stays a link, which a controller's A on a link reaches as every other (`architecture.md` § 3.1); and it's neither a peach fill (the review) nor Discord's Blurple, a brand's color the theme doesn't hold. A conversation's icon replaces Discord's symbol, as on the panel's own link to the community. On a short screen, the card stays one row, as the Daily Trivia's does.
  - **At the door, the panel holds the door alone,** as the boards draw it: the player isn't in the room yet, so it offers no "Invite", lists nobody and has no link to the community.
  - **"Go back" before "Join", and "Close" before "Copy",** as every question's safe choice comes before its action, the primary last; the focus stays where it was, on the door itself and on "Copy".
- **Why:** the design review found the boards' QR code inverted, a filled peach button on the community's card, and the dialog for a link's address without a veil over the whole screen on a phone, which `ui`'s dialog now has. The audience's and the community's pieces now share the shell's one look of each control.
- **Rejected alternatives:**
  - **The boards' QR code, light on dark:** it reads well on a screen, and badly through many phones' cameras.
  - **A "Close" for the audience's list, as a member's card has:** the boards give the list a Back, and closing it goes back to the room's panel under it.
  - **The community card's link in Discord's Blurple:** a brand's color outside the theme, for a link whose card already says it leads to Discord.

## 2026-11-12 · The plaza's column beside a computer's game, and the game screen's buttons

- **Decision:** at a table on a computer, the plaza is a column at the left and the game's panel takes the rest, as the founder decided ("On a computer, the plaza is a column beside the game", above), and the game screen's buttons go over the plaza (`architecture.md` § 3.2, § 3.4). These are the main agent's calls within it, which the founder may still change:
  - **A computer's layout from 1032 px wide, in landscape,** worked out from the constants rather than written as a number: the column, 400 px, the gap beside it and at the screen's edge, 24 px, and a game's column, 560 px, with half a gap of room on each side within its panel. Narrower windows, tablets turned sideways at 1024×768 and phones get the phone's, with the strip on top. The one rule decides the page's layout everywhere, so the dock and the panels at the right start there too, where they started at 1160 px with the centered game. (Replaced on 2026-11-15, with the founder's design, "The computer's own look": a computer's layout from 960×520, written as the design's breakpoint, which no sum of the sizes gives, and the column 30% of the page's width, from 300 to 360 px; `architecture.md` § 3.2.)
  - **The table goes over the plaza** wherever the 3D plaza shows beside it, clear but for its panel, which is drawn on top of the canvas: on a phone, the panel's top a radius over the strip's foot, so that its rounded corners show the strip behind them, and the buttons over the strip, in the panel's layer, take their presses over the plaza.
  - **The round's moment pushes the panel out of the plaza's way** as the plaza grows to the whole screen, down under a phone's strip and to the right beside a computer's column, its edge along the plaza's, rather than the plaza growing over it: the panel's rounded top would jump by its radius as the plaza went over it and back under it. It moves by its margin, never a transform, and the buttons over the plaza fade out of its way meanwhile.
  - **With the plaza hidden, without the 3D plaza or from the audience, the panel takes the whole screen,** flush to its edges on a computer too, rather than keeping its gaps on the sky: the game gets all of it, and the secret card goes within it at the bottom right, as on a phone.
  - **The buttons over a computer's column:** "Back to the plaza" in words, the sound and the eye at the column's other edge, and the room's LIVE mark and the audience's counter under them, since the column's 360 px don't hold all five in a row in Spanish. On a phone, the buttons are round at any width, over the strip, beside the band and over the game, where from 600 px wide they took their words.
  - **The audience's counter is the one counter,** the chip with the eye and the number, as in the room's panel, beside the eye that hides the plaza; and the sound's button crosses the speaker out while the sound is off.
  - **The strip shrinks to the band whenever the player types in the game on a phone,** from the moment a field the keyboard writes in takes the focus, before the keyboard opens, in portrait and turned sideways alike; where the keyboard leaves under 360 px, it still steps aside.
  - **The moment's words go on a card,** in a sheet's fill, with "Skip" on a chip under them, rather than over a shade on the 3D picture, where no word sits; as a card in the screen's middle, the same card over the veil.
- **Why:** a canvas nothing may cut or mask can only look rounded where something is drawn over it, and the buttons over the strip, which the boards draw, need a layer over the plaza that the panel then shares. A layout that moves as a whole keeps every edge where the player's eye left it. The column takes less width than the space the centered game left the table, so a computer's layout fits narrower windows than before.
- **Rejected alternatives:**
  - **The panel under the plaza, with its rounded top drawn as a piece over the strip's foot:** the buttons over the strip would have no layer over the plaza to sit in.
  - **The plaza raised over the panel for the moment:** the panel's rounded top would show and hide its radius in one frame, at the moment's start and end.
  - **The panel keeping its gaps with no plaza beside it:** room taken from the game for a frame around nothing.
  - **The computer's way back as a round arrow,** as the boards drew it: the review found its words lost.
  - **The computer's layout from 1160 px,** the centered game's rule: it left windows from 1032 to 1159 px wide with a phone's strip, though the column and the game fit.

## 2026-11-14 · On a phone, the Daily Trivia is a chip at the top

- **Decision:** on a phone, for a player in no room, the Daily Trivia's card over the bar gives way to one chip at the top left, where the room's chip sits in a room, its size and look: the calendar and "Daily Trivia" / "Trivia del día", and a check once today's play is finished (`architecture.md` § 3.6, § 3.23). It opens the Daily Trivia's screen as the card's button did, which shows the start, a play left halfway or the result. The founder found the card covering too much of the plaza on a phone and asked for something very small there; the chip is the main agent's reading of that, which the founder may still change:
  - **The top left,** which is empty out of a room, rather than a smaller card over the bar: the row at the top already covers that much of the plaza, so the plaza's camera and the 2D plaza keep only the bar's room at the foot, and nothing floats over the bar. The first-time tip stays over Play.
  - **Its title in words,** rather than a round button with the calendar alone: the chip and the gear fit the row at 375 px wide in Spanish, and where streamer mode's chip doesn't fit beside it, it goes under it, as beside the room's chip.
  - **Only whether today's is played:** the day's number, the streak, the grid and the hits stay on the screen it opens. Screen readers hear the check as "Daily Trivia: played today" / "Trivia del día: jugada hoy", the title first, so that a voice saying what the chip shows presses it. A play left halfway shows no mark, and its screen says so.
  - **At any height:** a phone turned sideways, or a page zoomed to 200%, keeps the chip, where the card waited in Friends; a computer's card still does on a screen under 500 px tall. (Amended on 2026-11-15: a computer keeps the chip at any height too, and Friends holds no card for a player in no room.)
  - **The chip and the computer's card are both on the page,** the one the layout doesn't use unseen, rather than one swapped for the other: a page zoomed in from a computer's layout to a phone's and back, with the screen open, would otherwise lose the button the focus goes back to. (Amended on 2026-11-15: the one chip serves both layouts.)
  - **The computer's card at the top left and the card on the room's panel stay as they were.** (Amended on 2026-11-15: on a computer too, the chip takes the card's place at the top left, "The computer's own look".)
- **Why:** the card over the bar raised what covers the plaza's foot from the bar's 114 px to 258 px on a phone (`architecture.md` § 3.4's measures), and the chip takes none of it: it sits in a row that's there anyway. It's the room's chip's twin, so the top of the plaza reads the same in a room and out of one.
- **Rejected alternatives:**
  - **A smaller card over the bar,** its title and button alone: still a band over the plaza's foot, beside Play's tip.
  - **A round button with the calendar alone:** the row has room for the words, and a calendar alone doesn't say what it opens.
  - **The Daily Trivia in Friends alone:** the founder asked for it small, not gone.
  - **The chip on a computer too:** the computer's card has room at the top left, and the playtest found the phone's alone. (Taken on 2026-11-15: the founder found the card too big on a computer too, "The computer's own look".)

## 2026-11-14 · A swipe down closes a sheet on a phone

- **Decision:** on a phone's layout, a finger's swipe down closes every sheet, as its handle suggests, and takes the table's panel back to the plaza, as "Back to the plaza" does (`architecture.md` § 3.25, § 3.8). The founder found in the playtest that it felt like it should and didn't; how it swipes is the main agent's call, which the founder may still change:
  - **Where it starts:** on a sheet's handle or head, or anywhere in it, or in the table's panel, while what the finger is on shows its top; elsewhere a finger moving down scrolls back up, as it did.
  - **When it closes:** past a third of the height, or on a flick down of half a CSS pixel a millisecond, however short, but never under 16 px, so that a tap's wobble never closes anything, nor on a flick back up as the finger lets go. Short of that, it springs back.
  - **The table moves whole,** its panel and the sky around it, and its own move takes it on down to the plaza or back up, rather than the panel's content sliding within a frame that stays.
  - **Never during a game,** nor while the panel says one would appear there: a swipe there must not take the player out of it.
  - **With less motion,** it closes, or not, as the finger lets go, with nothing following the finger.
  - **Not on a computer's layout,** where the sheet is a panel at the right, nor with a mouse or a pen.
- **Why:** the handle says a sheet comes down as it came up, and a phone's own sheets do. "Close", a tap outside, Escape and B stay, so the swipe is only quicker, never the one way (`AGENTS.md`, rule 14).
- **Rejected alternatives:**
  - **`touch-action` alone, panning only up at a sheet's top:** it's read as the finger lands, before it moves, and Safari has no direction in it, so an iPhone could swipe from the head alone. The touch's first move is cancelled instead, where it swipes.
  - **Closing as the finger crosses the threshold with less motion:** the rest of the touch would fall to what's under it once the sheet had gone, as the page, which could refresh.
  - **Closing on any downward drag at a sheet's top, however short:** a tap with a wobble would close it.

## 2026-11-14 · Play sits the player at once, and the table says the room is on its way

- **Decision:** out of a room, Play sits the player at the table in the same press, as it sends the room's creation, rather than once the room has them (`architecture.md` § 3.8). The table's panel says "Getting the room ready…" (`table.roomComing`) in the game choice's place, in the muted line a game's lobby says it's loading in, until the room has the player, and the game choice then takes its place. The founder found a long wait between Play and the table in the playtest on a phone's browser; how the wait shows is the main agent's call, which the founder may still change:
  - **One line for the whole wait,** the room's creation and its first opening alike, rather than "Creating the room…" then "Getting in…": two lines in a second and a half read as a flicker.
  - **A line, not a skeleton of the tiles:** the grid's shape changes with the screen and the games, and a skeleton that doesn't match it jumps as the tiles come.
  - **A creation that fails takes the player back to the plaza,** where Friends opens and says why, as before; a player who went back meanwhile stays in the plaza when the room comes, and Play sits them again while it's still on its way.
- **Why:** measured on a phone 4 times slower, with the server faked at a phone network's 150 ms each way, the room's creation, its ticket and its socket took about 1.3 s, and the table showed only after them, at about 1.5 s, fully up at 2.2 s. Sitting at once shows the table in about 0.1 s, fully up at 0.8 s, with the plaza's move done as the room comes; the game choice shows when it did, as soon as the room has the player.
- **Rejected alternatives:**
  - **Faster round trips:** the creation, the ticket and the socket follow each other by the API's contract, which the app doesn't change.
  - **A room made ahead, before Play:** it would create rooms nobody plays in, and the server decides when one is made.

## 2026-11-14 · On a phone, a lobby's Start at the screen's foot

- **Decision:** on a phone, a game's lobby at the table takes the rest of the panel's height, so its Start bar sits flush at the screen's foot, within its safe area, however short the lobby is, and a longer one scrolls under it (`architecture.md` § 3.8). Nothing shows under it: the panel has no padding at its foot, and its buttons, the way back to the plaza and the eye that hides the plaza, go where the game's screen's go, the same buttons at the choice and in a lobby: round over a phone's strip, over a computer's column's top with the way back in its words, and in a row at the panel's head where no plaza shows beside it. The founder found Start sitting high on a phone, with the way back floating under it, and asked for Start at the foot; where the buttons go is the main agent's reading of that, which the founder may still change:
  - **The game's screen's places for them,** rather than a place of the panel's own: the strip's round buttons are where the player finds the way back once the game starts, and the boards draw them there at the table's choice and its lobby too.
  - **On a computer, the bar follows the lobby,** as the boards draw it, rather than at the panel's foot under an empty middle; it sticks flush at the panel's foot as a long lobby scrolls, with nothing showing under it there either.
  - **The sound stays in the settings and on the game's screen,** where the boards also draw it over the strip at the table's choice and lobby: this moves the panel's own buttons, and adds none.
- **Why:** a phone's Start sat wherever the lobby ended, and under it the panel's padding showed the lobby scrolling past, with the way back and "Hide plaza" floating under that. Start is the lobby's one primary, and its place is where a thumb rests.
- **Rejected alternatives:**
  - **The way back at the panel's foot, under Start:** it's what the playtest found floating there.
  - **The bar fixed to the screen,** out of the lobby: it would leave the lobby's column, as wide as a game's, and the focus's clearance (`focusClear.ts`), which counts what scrolls, for one of its own.
  - **Start at the panel's foot on a computer too:** a short lobby would leave Start far under it, where the boards draw it right after.

## 2026-11-14 · The splash shows the brand's logo

- **Decision:** from the page's first paint, before the app's script runs, the page shows the brand's logo as a banner in the middle of the sky, and the first screen, while the plaza loads, shows it in the name's place (`architecture.md` § 3.25, § 4). The founder, in the playtest on a phone's browser, asked for the loading screen to show the brand's real logo rather than what it showed: a dark page until the script ran, then the name in large letters over "Loading the plaza…". How is the main agent's call, which the founder may still change:
  - **Plain HTML and a stylesheet the page links,** which Discord's CSP lets draw before any script: the logo, named "Partydita" for screen readers, on the theme's sky, whose values the build writes into the splash's stylesheet from the theme, since only the script writes them on the page's root. The script mounts the first screen in its place in the same task.
  - **A banner,** 60% of a phone's width and at most 320 px on a wider screen, from a copy of its own, 540 px wide, over twice the 234 px it shows at on a phone, as lossy WebP like the screens' copy: 6.2 KB, which the entry counts, taking it to 243.92 of its 250 KB. The screens' 30 px logo read as a small word in the middle of an empty screen.
  - **The first screen's heading is the screens' logo, at their 30 px,** where it wrote the name in large letters, so that the whole load reads as one screen under the logo. It stays the page's heading, which screen readers hear as "Partydita", unseen over the plaza as before. (Since "The splash stays until the plaza or the entry shows", the same day, the heading is unseen there too, the name in words, and the splash is the first screen's look.)
  - **Nothing else on the splash,** no spinner and no words: it shows for the second or so the script takes to come, and the first screen then says what it's loading. (Since "The splash stays until the plaza or the entry shows", the same day, it stays until then, with three dots that say it loads.)
- **Why:** the logo is the first thing a player sees of the app, where a dark page said nothing. A splash of plain HTML needs no script of its own, which is what "How the shell meets the production client" (2026-11-11) weighed against one, and it costs the first screen no time: the CSP check's first screens came as fast as on `dev`.
- **Rejected alternatives:**
  - **The screens' 30 px logo on the splash,** its file shared: too small for the first thing a player sees.
  - **The screens' file stretched to a banner:** soft, at more than twice its size.
  - **A larger banner file,** 600 px at quality 75: 9.9 KB, which took the entry to 247.6 KB, for no difference a phone's screen shows; at 480 px, its letters' edges went soft.
  - **The banner as the first screen's heading too:** the screens that name the app show the logo at 30 px, and the first screen keeps to them.
  - **The sky's colors written into the splash's stylesheet by hand:** a second source for the sky.
  - **The logo in the page as a data: URL:** the page is fetched anew on every visit, where the logo's file stays cached, and the screens after the splash would fetch it again.

## 2026-11-14 · The splash stays until the plaza or the entry shows

- **Decision:** the splash is the loading look from the page's first paint until the plaza, 3D or 2D, or the entry shows, and nothing that can't be pressed yet shows over it: no gear, no bar, no chips and no player (`architecture.md` § 4). It's prettier too: the banner in a soft glow of the tip's pink that breathes slowly, the theme's bokeh drifting around it, and three dots under it lighting up in turn. The founder, in the playtest on a phone's browser, found the loading plain, with icons on it that went before they could be tapped; how is the main agent's call, which the founder may still change:
  - **The splash stays under the first screen, as its look,** rather than the first screen drawing a copy of it: the page's own markup and stylesheet draw from the first paint, so nothing jumps as the script mounts, and the bokeh and the dots go on where they were. The first screen hides it in the frame the plaza or the entry shows in, and shows it again while the 3D plaza loads once it's turned back on from the 2D one.
  - **The first screen shows nothing of its own** but the platform's sign-in where it stopped, at its top, with its press, as over the plaza: a press that works. Screen readers hear the app's name and how it loads, as before, and the splash is hidden from them once the script runs, so that they don't hear the name twice.
  - **The gear waits for the plaza,** as Profile does in the bar: the founder asked for no icons on the loading screen, and a 3D plaza that can't draw falls back to the 2D one by itself.
  - **The theme's values alone:** the bokeh's colors at its strength, 8%, as behind a game, the glow in the tip's pink, and the dots in the words' color. With less motion, nothing moves, and the dots hold still as an ellipsis fading out. Only transforms and opacity move, which the graphics card does, so it keeps moving while the page's script is busy.
  - **CSS alone, no image:** the entry is at 243.9 of its 250 KB.
- **Why:** the load showed the logo, then a second screen with the small logo, the player's pill, "Loading the plaza…" and the gear, which went about two seconds later on a phone four times slower, as the plaza came with its controls elsewhere. One look until the plaza can be used reads as one wait, and the plaza comes when it did.
- **Rejected alternatives:**
  - **The first screen drawing the splash's look itself, the page's splash removed as it mounts:** the bokeh and the dots would start over as the script mounts, a jump on every load.
  - **The gear on the splash, so that the 3D plaza can be turned off while it loads:** it's what the founder found on it.
  - **Words on the splash, as "Loading the plaza…":** the dots say it in every language, and screen readers hear the words.
  - **The bokeh stronger, as the boards' 24%:** no words pass over the splash's circles, but the strength is one of the theme's values, the games' backgrounds' too.

## 2026-11-14 · The tip over Play is two words, and it closes

- **Decision:** the first-time tip over Play says "Start here" / "Empieza aquí", on one line, and a round X at its end hides it for good on the device, as sitting at a table already did (`architecture.md` § 3.6, § 3.25). The founder, in the playtest on a phone's browser, found the tip taking too much of the screen, with no way to close it. The words and the X's look are the main agent's calls, which the founder may still change:
  - **Two words,** since Play right under them says what it does: one line on a 375 px phone in both languages, where the sentence took two.
  - **The X a small disc,** 30 px in the ink's tint, with a finger's 44 px target around it reaching past the bubble's edge, so that the bubble stays one short line and still takes a thumb.
  - **Closing it marks what sitting marks,** the one mark on the device: either way, the player knows where to start.
  - **A focus on the X goes to Play as it closes,** so that Tab and the d-pad go on from what the tip was about, rather than from the page's start.
- **Why:** the tip is there to point at Play once. A bubble of two lines over the plaza's foot covered more than it said, and a tip that can't be closed stays in the way of a player who already knows.
- **Rejected alternatives:**
  - **A shorter sentence,** as "Tap Play to play": still more words than the arrow and Play need.
  - **A tap anywhere on the bubble closing it:** a tap meant for Play that lands on the bubble would close it unasked, and the bubble lets taps through to the plaza.
  - **A 44 px round button inside the bubble:** a bubble nearly as tall as the two lines it replaces.
  - **The tip going by itself after a while:** a player who looked away would miss it.

## 2026-11-14 · "Join the community" carries Discord's symbol

- **Decision:** every "Join the community" shows Discord's symbol before its words, where a conversation's icon stood: at the foot of the room's panel, on the community's cards, in the settings, and on "Your profile", which had it already (`architecture.md` § 3.1, § 3.6). The founder, in the playtest on a phone's browser, asked for Discord's logo there, since it leads to Discord's server. How it's drawn is the main agent's call, which the founder may still change:
  - **Discord's white symbol, its own file,** the one its sign-in button shows, never recolored, as Discord's brand guidelines ask of its marks (in color, black or white): on a card's secondary look and in the settings' and the profile's rows, it's the words' own white; at the panel's foot, beside the link's peach words, it stays white.
  - **In the look each one had,** a link at the panel's foot, a secondary on a card, a row in the settings and the profile, its words saying where it leads; never Discord's Blurple, a brand's color the theme doesn't hold.
  - **As wide as a chrome icon** before a card's and a row's words, and as a small one before the panel's link, as the plus under it.
  - **A card's own icon, beside its title, stays a conversation's,** since the card is about the community, and its link now says it's on Discord.
- **Why:** the logo says at a glance where the link leads, which a conversation's icon didn't.
- **Rejected alternatives:**
  - **The symbol in the link's peach at the panel's foot,** as the icons beside it: Discord's guidelines ask that its marks never be recolored.
  - **The symbol in a card's disc as well:** two of it on one card.

## 2026-11-14 · The achievements open from a row, on a step of their own

- **Decision:** "Your profile" shows one row for the achievements, the trophy, "Achievements" and how many are unlocked, "12 of 24", with a chevron, where it listed every one; the row shows them in the profile's place, as a step of its sheet with a round Back, as "Your character" is in the account (`architecture.md` § 3.20). A member's card, which showed every achievement as a tile, does the same. The founder, in the playtest on a phone's browser, found the profile crowded with the achievements in full, and asked for a button and a screen of their own. How the step reads is the main agent's call, which the founder may still change:
  - **The step is headed by their count,** "Achievements · 12 of 24", the list's own heading until now, so that everything the list showed still shows, and the groups' headings follow it as the sheet's next level.
  - **On a member's card, who they are stays at the head,** with Back in Close's place, and the count heads the tiles, as before: the step says whose achievements they are. The host's choices and anyone's "Report" wait while it shows, as the account's do while "Your character" shows.
  - **The row stands where the list stood,** after the games' numbers, on the profile and the card alike. (Amended on 2026-11-15: on the profile, under the head, beside "Your character"'s, "Your character opens from your profile"; the card's stays.)
  - **The step takes the focus on its first group or tile, the sheet back at its top,** so that its head and Back show; Back, Escape and B go back, the focus on the row, which scrolls into view.
- **Why:** the list ran the profile and the card several screens long on a phone, and pushed who the player played with and their recent games, and a host's way to "Report", far down; a row keeps what each holds within a screen, and the achievements a press away.
- **Rejected alternatives:**
  - **A sheet of their own over the profile:** a second sheet over the first, where a step keeps one, as the settings and the account do.
  - **"Achievements" alone at the step's head, the count under it:** the same word twice, one over the other.
  - **The member's card left as it was:** the card ran as long as the profile did.

## 2026-11-14 · Every way to the table out of a room creates one

- **Decision:** (Amended on 2026-11-19: with the player always in a room, every way to the table sits them at their room's, while it comes too, "Always in a room".) A tap on the 3D plaza's table and the 2D plaza's "Sit at the game table" take Play's way (`play.ts`), so that out of a room each creates a room the player hosts and sits them at once, the table saying "Getting the room ready…" from its first frame, and a failed creation takes them back to the plaza with Friends saying why (`architecture.md` § 3.8). The table's "To play, get into a room first: create one or join one from the plaza." is gone: where the table has no room, it says the room is on its way. The founder, in the playtest on a phone's browser, found that notice at the table out of a room, of little use, and asked for it gone, with the room created by itself or buttons instead. The details are the main agent's call, which the founder may still change:
  - **A room created by itself,** rather than buttons to create or join one: Play already does it in one press, and a code to type is Friends'.
  - **One function for every way,** Play's: the views hand it the tables tapped, and the 2D plaza's button calls it, so that no way to the table can skip the room.
  - **A tap on the table does what Play does then, and nothing more:** before the player may play, or while another way in, as a room's link, is on its way, it opens nothing, as Play does.
- **Why:** Play created the room before it sat the player, but a tap on the table, or the 2D plaza's button, sat them with no room on its way, and the table said to get into one, until they went back.
- **Rejected alternatives:**
  - **"Create a room" and "Join" buttons in the notice:** a second step, at the table, for what Play does from the plaza in one.
  - **A tap that opens nothing out of a room:** the table looks like the way to play, and Play would still need a tip to explain why a tap did nothing.

## 2026-11-14 · A drag on the plaza steers, as a floating stick [D]

- **Decision:** pressing anywhere on the plaza and dragging steers the player that way, measured from where the press went down, until it's let go, with a small ring under the thumb meanwhile; a tap still walks to where it lands, and one on the table still opens it (`architecture.md` § 3.4). It's one path for every pointer, so a mouse drags as a finger does, and the keys and a controller keep their ways. (Amended on 2026-11-15: a mouse's drag raises no stick, and a mouse clicks to walk, "A mouse clicks to walk; the stick is for touch".) The plaza view's camera stays automatic, at its one angle, with no turning and no zoom of its own. The founder's call, after the playtest on a phone's browser found tapping the only way to walk. How it steers is the main agent's reading of it, which the founder may still change:
  - **A tap's 9 px stray is the stick's dead zone,** and it steers all the way 50 px out: a press that stays within it is still a tap, and the player stops when the finger comes back to it, the drag going on.
  - **The ring sits where the press went down, as wide as that reach, with a knob under the finger** that stops at its rim, so the thumb sees how far it steers. It fades in and out, at once with less motion, and shows either way: it answers the player's own finger.
  - **One finger's touch moves are cancelled from the first,** so the page neither scrolls nor pulls to refresh, while the canvas keeps `touch-action: manipulation`; a second finger ends the drag and zooms the page, as before.
  - **The protocol doesn't change:** a drag sends the steered walk the keys and the stick send.
- **Why:** on a phone, a player expects to steer with the thumb, as many games there let them, where a tap only walks to one spot at a time. A stick that floats where the thumb lands is always under it and shows only while it's used, where a fixed one misses when the thumb lands off its centre. Tap-to-walk stays the one-finger way without a drag, which WCAG 2.5.1 and 2.5.7 ask for. The plaza is built for its one angle, its houses fronts along the back and one side, so a camera that turned would show what isn't built.
- **Rejected alternatives:**
  - **A fixed joystick** in a corner of the screen: it covers the plaza all the time, and a thumb that lands off its centre misses it or sets off at once.
  - **Turning the camera with two fingers:** it would show the plaza's unbuilt sides, and it needs `touch-action: none` on the plaza, which takes the browser's pinch zoom from the page.
  - **Zooming the camera with a pinch:** the pinch is the page's zoom, which a player who needs it keeps.

## 2026-11-15 · The computer's own look [D]

- **Decision:** a computer gets screens of its own, as "On a computer, the plaza is a column beside the game" (2026-11-12) planned. The founder tested Threshold 11's look on a phone and approved it, then designed the computer's screens on the founder's design boards, at a computer's sizes, a Discord window's and a big screen's among them, and approved them on 2026-11-15, after one round of changes. They come before production moves, as Threshold 12 (`plan.md`):
  - **One app that adapts, not two** **[D]**: the computer's look is built responsive and adaptive: the same components, markup, flows and texts on every platform and size. A computer's shape comes from CSS that adapts by itself, as grids that fit what they hold, rows that wrap and sizes that clamp, and where a real switch is needed, from the one layout signal the page already has (`data-layout`, `architecture.md` § 3.25), never from separate components or a separate tree per layout or per platform. JavaScript reads the layout only where behavior truly differs, as the plaza's camera does. Container queries come only as a progressive enhancement, since iOS 15's Safari, a reference device (`AGENTS.md` § Verifying), lacks them. The logic never mixes with the screens: what to show, and every rule, lives in pure modules with tests, and a component only draws what it's given and adapts (`AGENTS.md` § Design principles, "Pure logic stays pure"). It's a principle, not a dogma: where following it would risk a bug, the simple, safe way wins, and the exception is named in its PR and told to the founder.
  - **The same screens and flows as a phone, in a computer's shape:** side by side where a phone stacks, grids where a phone lists, one row where a phone wraps. Nothing a phone has is lost, and no flow changes.
  - **A computer's layout from a Discord window's size:** a page in landscape from about 960×520 CSS pixels takes it, so Discord's Activity in its window on a laptop gets a computer's screens, not a phone's. The plaza's column narrows on a narrow page.
  - **At a table, the column is the plaza alone,** framing the table with whoever sits at it, with nothing over it but its buttons. The founder set aside a list of who's at the table under it: it took room from the plaza.
  - **Who has done what the step asks, and the points, go in a row under the game's header,** a chip for each player at the table, in the games that don't already show everyone: Trivia, Tough Call, Rate Them, Tutti Frutti and a game's lobby. The Impostor, 21 and the game over already show everyone, with their points.
  - **A game's header is one row on a computer:** the title and its line at its start; the round, the timer, the points, the rules and "End game" at its end. (Amended on 2026-11-15: with the plaza hidden, the way back, the sound and the eye keep their own row above the game, where the boards draw them in the header's row, "With the plaza hidden on a computer, its buttons keep their row".)
  - **Games use the width:** Trivia's answers two by two; the Impostor's clues and votes as a grid of cards; Tutti Frutti's letter big beside its categories in two columns; Tough Call's two choices side by side; Rate Them's ten numbers in one row; 21's hand at the center with the other tables in a row.
  - **A game's lobby in two columns:** the game's picture and how it's played at the left, its options at the right, and Start at the bottom right; who's at the table in the row above them.
  - **The game over in two columns:** the podium at the left, everyone ranked at the right, its actions at the bottom right.
  - **The Daily Trivia, still full screen, in two columns:** the question and its answers at the left, the steps and the streak at the right.
  - **The Daily Trivia's chip is the computer's too,** in place of its card: the founder found the card too big on a computer as on a phone.
  - **The entry is a title screen:** the card at the left with the logo, the plaza alive at its right.
  - **The room's chip shows its faces, with Invite beside it,** on a computer. (Amended on 2026-11-19: Invite beside it goes, for the bar's Invite on every layout, "One Invite: the bar's Friends becomes Invite, and the room's chip opens the room".)
  - **A panel's content scrolls within it, and shows that it does.**
  - **Editing your character on a computer, the plaza's camera comes close to you.**
  - **From 1600 px wide, the interface grows by a quarter,** so a big screen shows a game, not a small page in a violet sea. (Amended on 2026-11-15, once the founder tried it at 1080p and 1440p: it scales with the screen, "On a big screen, the interface scales with it, by the page's zoom"; and on 2026-11-18, a ninth smaller, "On a big screen, the interface draws a ninth smaller".)
  - **The exact sizes each rule switches at,** as the column's widths, and how each screen is built, are recorded with each as it's built, as the main agent's calls within the founder's design.
- **Why:**
  - Keeping two programs in step, a phone's and a computer's, is double the work, and they drift apart. One that adapts also works on the sizes nobody drew: a Discord window, a tablet, a TV.
  - A computer showed the phone's screens adapted to it, as planned until its own were drawn, and they left half its screen empty: a phone's single column in a wide panel, a header in three rows where a computer has room for one, a game over whose ranking ran under the screen's edge, the Daily Trivia as a phone's column in the middle of a full screen, and the entry as a phone's card over the plaza.
  - A computer's layout started at 1032 px wide, so Discord's Activity in its window on a laptop got a phone's screens: the bar in the middle of the foot, and at a table, a phone's strip over a phone's column. Most matches are played inside Discord (2026-11-12, "The plaza serves the table").
  - Beside a game, the column showed more sky and floor than table, and the names over the table's far side piled up at its edge. Framing the table with whoever sits at it, it shows the group, and the row under the header says how each of them stands, where some games said only who had done the step, at their foot.
  - On a computer, the Daily Trivia's card covered the plaza's top left, inviting took opening Friends, a panel taller than the screen was cut at its foot with nothing saying there was more, and editing your character, the camera stayed where it was, so the player didn't see their character change in 3D.
  - On a big screen, the interface kept a 1280 px screen's sizes, and read as a small page in a big sky.
- **Rejected alternatives:**
  - **A computer's own components beside the phone's:** two programs to keep in step, which drift apart.
  - **The computer's screens as the phone's adapted,** as since 2026-11-12: they leave half the screen empty, and a Discord window gets a phone's.
  - **A list of who's at the table under the column:** the founder's call, it takes room from the plaza.
  - **The Daily Trivia's card kept on a computer,** as "On a phone, the Daily Trivia is a chip at the top" (2026-11-14) kept it: too big there, as on a phone.

## 2026-11-15 · The entry as a title screen on a computer

- **Decision:** on a computer, the entry, and "Before you play" and "We updated the terms" with it, is a title screen, as the founder's design boards draw it (2026-11-15, "The computer's own look"): the same sheet as a phone's, with the same pieces, which CSS places as a card at the screen's left, the brand's logo atop it, over a shade from that side, with the plaza alive at its right; and the plaza's camera keeps the player clear of the card (`architecture.md` § 3.1, § 3.4, § 3.25). On a phone, nothing changes. The details are the main agent's calls within the founder's design, which the founder may still change:
  - **The boards' sizes,** as the theme's: the card 400 px wide, 72 px from the screen's left and 32 px inside, its title in the title's type; the logo 48 px tall, a little under the boards' 53, where its file stays sharp on a screen of two pixels to the CSS pixel; and the shade at the boards' 78%, 45% and none, at 0, 38% and 60% of the width, in the veil's color, as the theme doesn't hold the boards' own.
  - **The gear stays, with the language switch beside it** at the top right, where the boards draw the switch alone: the gear's settings, the sound and the graphics among them, are there on the entry today.
  - **In the middle of the height under the row of the gear and its notices,** never over them: a notice, as the one that says the 3D plaza draws without the graphics card, shows in the middle of the screen's top, where the card's top would reach.
  - **"Before you play" and "We updated the terms" with the logo atop them too,** the entry's title card: the boards draw the entry alone, and one title screen in the same place and look serves every way in.
  - **What the card covers of the plaza, for the camera, is worked out from the theme's sizes that place it,** in one pure function, rather than measured from the card on every resize.
  - **A card taller than its place scrolls within it,** as every sheet does, as on a computer's shortest pages: the providers' buttons stay one under the other, as their words don't fit side by side in the card in either language.
- **Why:** the boards draw one screen, the entry at 1280×720; these say what goes around it, at the other sizes, while keeping everything the entry has today.
- **Rejected alternatives:**
  - **The language switch in the gear's place, the gear gone from the entry:** the settings would be out of reach until the player is in.
  - **The card in the middle of the whole height, over the row of the gear:** a notice under the row would cover its top.
  - **The camera's cover measured from the card's box:** a measure on every resize, of a place the theme's sizes already fix.

## 2026-11-15 · The game over on a computer: what scrolls, its width, and its podium on a short screen

- **Decision:** on a computer, game-kit's end lays its pieces out in two columns, as "The computer's own look" decides (`architecture.md` § 3.2). How it fits a computer's screens is the main agent's call, which the founder may still change:
  - **The ranking's column scrolls, not the card alone:** the ranking, the audience's top and what the game adds under them, as Trivia's questions or Hidden Word's words, stay one under the other at the right, as on a phone, and scroll together within the column, where they don't fit, while the headline, the podium and the actions stay put. The card scrolls within the column with what follows it.
  - **The end keeps the game's column's width,** up to 800 px (`WIDE_COLUMN_WIDTH`), so that it lines up with the header over it; the ranking takes a card's width, 380 px, up to 45% of it, and the podium the rest.
  - **On a screen shorter than 720 px, the podium's steps give up height,** each in proportion to its own, down to a phone's heights, so that the actions stay in view in a Discord window; where even that isn't enough, the frame scrolls the end whole, so nothing is cut.
  - **The steps in the theme's colors:** the first in the primary's yellow, the second in lilac, the third in orange, the accents nearest to the design boards' colors.
  - **When the room goes back to the lobby** goes at the foot's start, across from the actions.
- **Why:** what the game adds under the ranking may be long, as a game's questions, each with its report, unfolded; a card that scrolled within a column that scrolls too would nest one scroll in another. A wider end would leave its two columns out of line with the header over them. The steps are the podium's only part that can shrink without cutting a word.
- **Rejected alternatives:**
  - **The card alone scrolling, what the game adds under it in a place of its own:** a second scroll, or a place taken from the podium.
  - **The end as wide as the panel, past 800 px:** out of line with the header, and a row's name and its points too far apart.
  - **The steps as tall on every screen:** at 1000×600 the actions went under the screen's foot.

## 2026-11-15 · The Daily Trivia's two columns show what it knows

- **Decision:** on a computer, the Daily Trivia's two columns (2026-11-15, "The computer's own look") show what its screen shows today, and only what the API gives. These are the main agent's calls, which the founder may still change:
  - **The time to answer stays with "Question 2 of 5",** on the card beside the question, rather than at the end of the screen's head.
  - **The marks of the day's questions** beside a question say closed, on screen and still to play, never right or wrong.
  - **The streak beside a question** is the one its start showed; the best streak is the stats', beside the result, as today.
  - **The week's row of days and its tally,** which the founder's boards draw, aren't drawn: the API gives no day's history.
  - **The result's questions stay on the screen,** under its two columns, as many side by side as the width takes, rather than behind a button.
  - **The start and a play left halfway,** which the boards don't draw, go in the same two columns: what they say and their main action at the start, and beside it the day's questions and the streak, or the player's stats.
- **Why:** no flow changes, and nothing a phone shows is lost; the Daily Trivia says right or wrong only in its result (`architecture.md` § 3.23); and the app never works out a number the server owns, as the streak today's play will make (`AGENTS.md`, rule 1).
- **Alternatives:**
  - **The timer at the end of the screen's head, as the boards draw it:** the head is the frame's, which comes with the entry, and the question is the screen's own chunk; the round "Close" is there too.
  - **A "See the answers" button, as the boards draw it:** a step a phone doesn't have.
  - **A streak worked out for today's play:** the server's to say, once the play is done.

## 2026-11-15 · The room's chip on a computer: whose faces, and how Invite says it went

- **Decision:** on a computer, the room's chip shows its faces and Invite stands beside it, as "The computer's own look" decides (`architecture.md` § 3.6). These are the main agent's calls within it, which the founder may still change:
  - **The faces are the first five in the room's order,** the order its panel lists them in, bots included, and the count is everyone, as the chip counted before. Each wears its rank's ring, as every avatar of a player does.
  - **How Invite went shows as a notice under the chips for 6 seconds,** the room's panel's words: "Invitation copied!", or that it couldn't open, with the room's code to tell. Discord's dialog and the share sheet say nothing more, as in the panel. The founder's boards draw no answer to the press, and a copy that says nothing looks like a press that did nothing. (Amended on 2026-11-19: Invite beside the chip goes, and the bar's Invite, which takes its place on every layout, says how it went the same way, "One Invite: the bar's Friends becomes Invite, and the room's chip opens the room".)
  - **Who may invite is one rule** for the panel's Invite and the chip's: one of the room's members, never from its audience nor at a live room's door.
  - **A phone mounts no faces,** though the chip's markup is the same in both layouts: the page's layout, as the plaza's camera reads it, decides which faces the chip gets, since a face that mounts renders its 3D portrait or loads its photo, and a cheap phone inside Discord shouldn't pay for faces it never shows. It's the one exception here to the layout read in CSS alone ("The computer's own look").
  - **The chip says the same to screen readers in either layout,** "Room KMRT · 6": on a computer, the faces stand where a phone writes the dot, which stays for screen readers alone.
- **Why:** the room's order is the one the player sees in the panel, so the faces match its first rows; a notice is where the plaza already says what the player should know, and it goes by itself, as the host's does, since the chip itself shows the code.
- **Rejected alternatives:**
  - **The faces of who's online first, or of people before bots:** a second order beside the panel's, which moves as people come and go.
  - **Invite's words in the chip itself, for a moment:** a long failure, with the code, doesn't fit a chip, and a button whose name changes under the focus confuses a screen reader.
  - **A notice that stays until it's closed:** one more button over the plaza for a line that's done once read.

## 2026-11-15 · The Impostor on a computer

- **Decision:** on a computer, the Impostor's phases lie in the width as the founder's design boards draw the clues and the vote (2026-11-15, "The computer's own look"), with the same parts, texts and presses as a phone's, each part laying itself out by the page's layout (`architecture.md` § 3.9). These are the main agent's calls, which the founder may still change:
  - **One press votes, as on a phone,** and no "Vote for …" button shows at the bottom right, as the boards draw one: a button that casts the vote picked would be a step a phone doesn't have. The pick is ringed; each card's check says who voted, never for whom.
  - **The player has no card of their own in the vote,** where the boards draw it dimmed: it's no choice, and a phone's vote doesn't show it.
  - **The clues' cards say "Writing…" on their turn and "Waiting for their turn" before it,** as the boards draw them, where a card would otherwise be empty: two new texts. A phone's rows don't show them, nor the points, as before.
  - **The points show on the clues' cards,** as the boards draw them, and not as a round of a match, whose banner holds them. The header keeps the player's points, which open everyone's, where the boards draw none: nothing a phone has is lost.
  - **The lap stays over the cards,** where the boards write it in the header's line: the header is game-kit's, the same for every game.
  - **The phases the boards don't draw use the same cards:** the discussion's players three to a row, the votes of its result two to a row, the guess's options four to a row, and the round's result in two columns, the word at the left and the ranking at the right. The role's reveal stays one big card, centered.
- **Why:** one app that adapts (2026-11-15, "The computer's own look"): no flow changes, and nothing a phone shows is lost.
- **Alternatives:**
  - **The vote's button, as the boards draw it:** a second step to vote, on a computer alone.
  - **The points' chip out of the header, as the boards draw it:** everyone's points would be a press away only in the clues.

## 2026-11-15 · Tutti Frutti on a computer: the letter beside every phase of the round, and the table's row in each

- **Decision:** on a computer, Tutti Frutti's letter stands big beside its categories, as "The computer's own look" decides (`architecture.md` § 3.13). Where the founder's boards, which draw the writing alone, leave room, these are the main agent's calls, which the founder may still change:
  - **The letter beside every phase of the round,** the writing, its close, the review and the round's result, and never in the header's row on a computer, where it would sit after the timer.
  - **"Everything with M" under it,** as the boards draw it, in the game's texts.
  - **The table's row in every phase but the game's end,** with everyone's points, and a check for who wrote their category, as the who's-done row counts them, or who said they're ready in the review and the round's result. While the round's moment plays, the points from before the round, as the ranking holds them; as a round of a match, no points.
  - **As typing opens, the letter falls in alone,** as on a phone, and the row comes with the sheet.
  - **STOP!'s bar keeps its count in a chip,** at its start, the button at its end, half a card wide, rather than the boards' sentence.
  - **The draw's categories two by two, and the players' categories' field and "Done" side by side.**
- **Why:** one place for the round's letter through the whole round, beside what it's checked against; the row stays put under the header as the phases change; who's ready shows on a computer as who answered does in the other games; and no flow changes, nor any text a phone shows.
- **Rejected alternatives:**
  - **The letter in the header's row on a computer,** after the timer, where game-kit's one row puts the points: small, and apart from the categories.
  - **The letter beside the writing alone:** in the review and the result it would go back to the header, two places in one round.
  - **The boards' sentence at STOP!'s bar ("3 of 6. Once they're all filled, you can call STOP!"):** a text a phone doesn't have, where the chip already says the count.
  - **The review's answers two by two:** beside the letter, the room left is narrower than two cards.

## 2026-11-15 · Trivia, Tough Call and Rate Them on a computer: what the table's row holds

- **Decision:** on a computer, the three games put the table's row under their header and use the width, as "The computer's own look" decides (`architecture.md` § 3.14–3.16). Where the founder's design boards leave a choice, these are the main agent's calls, which the founder may still change:
  - **Trivia's reveal:** the table's row holds the ranking, everyone at the table by their points, most first, with what the question gave each, in place of the ranking's card, as the boards draw it. The audience's seat, which the row never shows, keeps its total in everyone's points, behind the header's chip.
  - **Trivia's options, larger:** twice an option's least height, their words in the heading's type, rather than a size of their own.
  - **Tough Call's header grows with its two halves,** as the phase grows past the column, so that the header, the table's row and the halves line up, as the boards draw them.
  - **Rate Them's row shows on a computer alone,** while everyone writes, a but is guessed and it's revealed; a phone keeps each phase's own count line, which has no faces. The round's result and the game's end have none: they show everyone already.
  - **No note on who wrote the but being guessed,** which the boards draw on its author's chip: the view keeps the author secret until the reveal.
  - **Rate Them's writing keeps its card's width,** the field and Send in one row, rather than spreading its pieces over the column, where the tip's arrow points at the field under it.
- **Why:** no flow changes and no phone changes; the row says what the view says and no more (`AGENTS.md`, rules 1 and 3); every size comes from a token.
- **Alternatives:**
  - **The ranking's card under the reveal too:** each one's points and gains twice on one screen.
  - **The table's row on a phone in Rate Them,** in the count lines' place: a phone would gain faces it doesn't show today.
  - **The author's note while a but is guessed, as the boards draw it:** the game's secret, which the view doesn't hold.

## 2026-11-15 · A game's lobby on a computer keeps what a phone's says

- **Decision:** on a computer, a game's lobby in two columns (2026-11-15, "The computer's own look") shows what a phone's lobby shows, laid out for the width (`architecture.md` § 3.2). These are the main agent's calls, which the founder may still change:
  - **Every game's lobby is laid out by one piece of game-kit's** (`LobbyLayout`), into which each game puts its options, rather than each game laying out its own: one place for both layouts, and every lobby alike.
  - **Everyone else reads what the host picked as today:** the pace and the words' language, on the options' card, rather than each option the boards list, which would take a reader of every option in every game.
  - **The game's line stays,** under its picture at the left, with "How to play", which opens the rules the game already has; the boards' list of its rules under the line isn't drawn, since the rules are behind "How to play".
  - **The row's far end counts who's in the room,** "Players (4)", for the host too, as the players' card's title did; the boards' line under the host's lobby, how many are at the table and the words' language, isn't drawn, since the row and the options say both.
  - **Enter and a controller's A press the host's Start with nothing focused,** as the boards' hint on it says, as Play's do in the plaza, on a phone too, where no hint shows; not while its rules show over the lobby, nor while a layer over the table covers it.
  - **The host takes a bot out by a small round "×" at its chip's end,** as the players' card's row does, since the boards draw no bot in the row.
  - **The game's picture is as wide as a column beside the main one,** and never more than about a third of the lobby, 280 px at 1280×720 as the boards draw it, and shortens where the height runs short, as on a Discord window.
- **Why:** no flow changes, and nothing a phone's lobby has is lost: who's in the room, their levels, the host's crown, adding and taking out bots, every option, and why the room refused an ask.
- **Alternatives:**
  - **The players' card restyled into the row on a computer, as one piece:** the row is the same piece a game shows under its header, and the card's looks would be drawn a second time in it.
  - **Each option written out for everyone else, as the boards draw it:** a new reader per game, which this ticket doesn't change.

## 2026-11-15 · Your character on a computer: the camera in close

- **Decision:** on a computer, while "Your character" shows, the 3D plaza's camera comes in close on the player at the left of the panel, as "The computer's own look" decides (`architecture.md` § 3.1, § 3.4, § 3.25). How is the main agent's call, which the founder may still change:
  - **Straight in from the plaza view's angle,** the founder's boards' look, a zoomed plaza: the camera turns no way round, so it never swings toward a building or a tree the plaza view has behind it.
  - **The player turns to face it,** so that what they wear shows from the front.
  - **Whoever stands a step before them steps aside,** shrinking away where they stand, and comes back as they walk out of the way or the camera moves out. Who stands beside or behind them stays, so the plaza around them stays alive.
  - **Each pick shows on their avatar as they make it,** before "Save", in their own plaza only: nothing goes to the server until they save, and the plaza draws them as saved again as the step goes.
  - **The panel's veil lets the plaza show unshaded** meanwhile, as the boards draw it; it still closes the panel at a tap.
  - **The panel keeps its preview,** which the boards leave out: the same panel on every layout, and the character still shows there where the 3D plaza can't draw it.
- **Why:** the close-up is for the player to see their character change; in a room, its members start where the player does, and in the room the checks fake, one of them stood a step before the player, half over them, and a bot walking by showed as big as the picture; and under the two veils of "Your profile" and the account screen, the plaza showed at about a third of its light.
- **Rejected alternatives:**
  - **The camera turning round the player to a side nobody stands on,** as the end-of-round close-up does at a table: the plaza has no outline of its buildings, trees and stalls for it to keep off.
  - **A higher camera, over whoever stands before them:** at 35°, someone a step before them still covered half of them.
  - **The veil kept:** the close-up under it was too dark to see a color change.
  - **The preview left out on a computer:** a different panel for one layout, and nothing showing the character with the 3D plaza off.

## 2026-11-15 · With the plaza hidden on a computer, its buttons keep their row [D]

- **Decision:** with the plaza hidden on a computer, without the 3D plaza, or from the audience, the way back, the sound, the eye, the LIVE mark and the audience's counter keep their own row above the game, as they did before Threshold 12, rather than going into the game's header row as the founder's design boards draw them. It's an exception to "The computer's own look" (above), which the founder took on the main agent's recommendation: its rule that the simple, safe way wins where following the design would risk a bug. (Amended on 2026-11-15: in that row, they keep the places they have over the column, as wide as it at the screen's left, so that the eye stays under the pointer that pressed it.)
- **Why:**
  - **The header is the game's own,** drawn by game-kit inside the game's tree, which the page's styles can't reach: a game knows nothing of the app (`AGENTS.md`, rule 6), and the app's buttons belong to the app. Putting them in that row takes either a second copy of each, drawn by the header, or the app's own elements moved into the game's tree and back.
  - **A second copy** lost the focus when the page turned from one layout to the other with the sound's menu open: Escape left it on nothing.
  - **Moving the app's elements into the game's tree** worked and passed every check, but elements that move between two components' trees, and must be given back before either goes, are where rare bugs come from, as a game ending or changing while they're lent.
  - **The header had to grow past the phase** to hold them beside the game's own controls, so the table's row under it and the game over no longer lined up with it.
  - **What it saves is small:** one row, about 60 px, and only with the plaza hidden.
- **Rejected alternatives:**
  - **The app's buttons moved into the game's header while the plaza is hidden,** built and set aside: fragile, and out of line with what's under it.
  - **The header drawing its own copy of the app's buttons:** two copies of each, and the focus lost as the layout flips.

## 2026-11-15 · 21, Hidden Word, the Zapping and the night's awards on a computer

- **Decision:** on a computer, the four games use the width, as "The computer's own look" decides (`architecture.md` § 3.12, § 3.17–3.19), by each phase's styles alone. Where the founder's design boards leave a choice, these are the main agent's calls, which the founder may still change:
  - **No table's row in any of the four:** 21 and the awards show everyone already, Hidden Word's turn order shows who plays when and its result ranks everyone, and the Zapping's standings rank everyone after each round, its spin a few seconds where nobody does anything; in a round, the round's game brings its own.
  - **21's table top stays over the player's hand,** with whom they play against and the deck, where the boards put whom in the header's line: every card flies from the deck, and the header's line would change a phone's header.
  - **21's rivals stand at the left, set apart from the other tables beside them under "Other tables",** each other table starting a row of its own, where the boards draw one row of three with no words: the tables and the words a phone shows stay. (Replaced on 2026-11-19 by "21 draws your table as one block": the rivals in a well of the player's table, and every other table a line in a narrow column at its right.)
  - **The points on 21's cards** have a line of their own under what the hand reads, as everyone's points stand on screen, before the hand until every hand turns; a phone keeps them in everyone's points. (Replaced on 2026-11-19 by "21 draws your table as one block": no row shows points, and everyone's points show once every hand turned.)
  - **The player's cards grow by half, to 90 px,** where the boards draw 84: a card in whole pixels, where the boards' 84 makes it 117.6 px tall. Hit and Stand, and the awards' "Next", take an answer's height and a subheading's words, the theme's, rather than sizes of their own.
  - **The awards' "Next" goes at the foot's right, as wide as its words,** as the game over's actions do. (Amended on 2026-11-15: right under the award, at its right, "On a computer, a game's phase sits in the middle of the height".) The boards' "Previous" and its Enter key aren't drawn: the API has no step back, and "Next" has no key on a phone either. The winner's face stays 64 px, where the boards draw 96: game-kit's face takes one size for both layouts.
  - **Hidden Word's word result side by side,** the ranking at the right as the game over's, so that "Ready" stays in view however many play; its turn stays as it is, the keys at its foot across the width, and on a page under 644 px tall, as a Discord window at 1000×600, it's the production client's short turn, without the turn order.
  - **The Zapping's spin side by side,** the names' panel beside the wheel; its standings stay a list, whose rows slide.
- **Why:** no flow changes and nothing a phone shows is lost; every size comes from a token or the game's own pieces; and nothing new is decided here (`AGENTS.md`, rule 1).
- **Alternatives:**
  - **The table's row in Hidden Word and the Zapping:** everyone twice on one screen, or a row over a spin where nobody acts.
  - **21's words in the header's line and no deck, as the boards draw it:** a phone's header changes, and the cards fly from nowhere.
  - **21's other hands in one row with no words, as the boards draw it:** whom the player plays against and who sits at which table are lost.
  - **"Previous" for the host, as the boards draw it:** a step the API doesn't have.

## 2026-11-15 · A computer's panel shows there's more below, and Friends copies the room's link

- **Decision:** on a computer, a panel at the right that holds more than it shows scrolls within itself and shows it, and Friends in a room offers "Copy link" beside "Invite", as "The computer's own look" decides (`architecture.md` § 3.1, § 3.6, § 3.25). These are the main agent's calls within it, which the founder may still change:
  - **The panel's head stays put while what it holds scrolls under it,** where "One sheet, one dialog and one notice, in `ui`" (2026-11-12) scrolled it too: a computer's layout starts at 960×520, where the head still leaves 260 px under it, and a page zoomed in takes a phone's layout, whose sheet still scrolls whole. A title screen's card keeps its head with what it holds.
  - **The panel itself scrolls, its head held to its top,** rather than what it holds in a part of its own: the keyboard's arrows, Page Down and End scroll the panel from the focus it takes as it opens, as they did, and the code that brings a step to its top keeps working.
  - **The fade is 32 px, the panel's foot's own spacing,** from nothing to the panel's tone, held to its foot as it scrolls: once all of it shows, it rests after what the panel holds, over nothing, so that it shows only while there's more, with no script reading the scroll. A panel that fits ends 8 px lower than before.
  - **The scroll bar is the browser's, thin, in the theme's outline color:** where the system hides scroll bars until the player scrolls, as macOS does by default, it hides there too, and the fade says there's more.
  - **"Copy link" copies the link alone,** the one the QR code carries, not the invite's line, and says "Link copied!" under "Invite", where the invite says how it went, or where it can't, the room's code to tell friends, as the invite does: two new texts, besides the button's.
  - **On a computer alone, by the layout, in CSS:** on a phone, Invite's share sheet, or its copy where there's none, carries the link already, and its line stays as it was.
  - **Only where the platform invites by the room's link,** as a capability within the invite (`linkCopy`), never a check of which platform it is: on the web and the apps; in Discord, Invite is Discord's own dialog into the Activity, and the room's link would open the room in a browser, out of it.
- **Why:** the founder's design boards draw a panel taller than its place with its head held, a visible scroll bar and a fade at its foot, and "Copy link" beside "Invite" in Friends; these fill in what the boards leave, keeping what each panel and the phone do today.
- **Rejected alternatives:**
  - **What the panel holds scrolling in a part of its own, under the head:** the scroll bar would start under the head, as the boards draw it, but the keyboard's arrows wouldn't scroll it from the panel as it opens, and each step that goes back to the panel's top would need to find that part.
  - **The boards' 56 px fade over what the panel holds, shown by a script that reads the scroll:** more code in the entry for every panel, and a fade that could lag behind the scroll.
  - **"Copy link" in Discord, copying the site's link:** it would take friends out of the Activity, which Discord's invite brings them into.
  - **"Copy link" on a phone too:** the share sheet already copies, and a phone's line would change.

## 2026-11-15 · On a big screen, the interface scales with it, by the page's zoom

- **Decision:** on a computer's screen bigger than the one its screens are designed at, the interface draws as that design scaled to the page, as "The computer's own look" decides and the founder amended (`architecture.md` § 3.25):
  - **The scale follows the screen** **[D]**: `min(width / 1280, height / 720)` CSS pixels, never under 1 and never over 3: 1366×768 about ×1.07, 1600×900 ×1.25, 1920×1080 ×1.5, 2560×1440 ×2, 3840×2160 ×3; under 1280×720 either way, nothing changes. The founder tried the first rule, a quarter from 1600 px wide, at 1080p and 1440p, and found the games very small, smaller still on bigger screens. (Amended on 2026-11-17: the player can make it bigger still, "The interface's size, a setting over its own scale". Amended on 2026-11-18: a ninth smaller wherever it grows, `min(width / 1440, height / 810)`, "On a big screen, the interface draws a ninth smaller".)
  - **By CSS `zoom` on the page's root,** which lays the page out as the 1280×720 design, or a little wider or taller on a screen of another shape: every piece grows in proportion from the same tokens, and the browser keeps every box, scroll and press in step with what it draws. The rest are the main agent's calls, which the founder may still change:
  - **The scale rounded down to a thousandth,** so that the page never lays out a fraction under 1280×720, and the root says it in a few digits.
  - **The 3D plaza keeps the screen's own pixels:** its host undoes the zoom, so that its canvas draws at the screen's resolution and every tap, drag and camera framing works as before; its column grows as the interface does, and the client tells it what the interface covers in its pixels. Its names over the avatars keep their size, as the plaza draws them. (Amended on 2026-11-15: they grow with the interface, "The names over the avatars grow with the interface".)
  - **Only where the browser draws zoom as the standard says,** which the page asks once as it first gets that big; elsewhere it keeps the screen's own size, as before.
  - **Three rules, each with its places listed in `architecture.md`:** a box or a pointer read off the screen is divided by the zoom before anything is placed from it; a canvas draws at the screen's pixels it covers; and a viewport unit is divided by the scale. A test keeps the last, and the media queries, from coming back, and the accessibility check plays every state at 1920×1080 too, where the rest would show.
- **Why:** the boards draw a 1536×864 layout scaled up, which a zoom on the page draws exactly, with no size written twice. On the screens measured, the plaza, its panels, a lobby, a game, its end and the Daily Trivia showed scaled to the screen, the 3D plaza's canvas at the screen's own resolution, and taps, drags and the table's press landed where they pointed; with the zoom alone, the secret card stood off the screen and the d-pad counted a panel's last fifth out of sight, which the rules fixed.
- **Where script reads it:** the page's layout decides the scale, as it decides the layout, and the client multiplies what covers the 3D plaza by it, where the interface's pixels meet the plaza's; nothing else reads it but the CSS that divides a viewport unit by it. (Amended on 2026-11-15: the client tells the plaza the scale too, for its names, "The names over the avatars grow with the interface".)
- **Rejected alternatives:**
  - **A quarter bigger from 1600×900 and no more,** the first rule: the founder found the games small at 1080p and smaller still at 1440p.
  - **Every size times a scale in the theme's tokens:** some 470 sizes written in the components and the games, and the ones a game computes with in its script, would each need it, and one missed would draw out of proportion.
  - **A transform scaling the page:** what's fixed to the screen would be fixed to the scaled page instead, and boxes and pointers would need the same rules.
  - **The 3D plaza zoomed with the page, drawing at a higher pixel ratio:** its quality's ladder, its drag's ring and its pointer's slop would each need the scale, where the plaza undoing the zoom needs none.
  - **The zoom on any browser:** Safari before the standard's zoom read a zoomed element's box unzoomed, and a browser without zoom would divide its viewport units for nothing.

## 2026-11-15 · Hidden Word in the games' colors, and its turn order sized for how many play

- **Decision:** the founder, testing, found Hidden Word's mint out of place, and its turn order's faces too small. A letter found, on the board and on its key, is in the primary's yellow with ink words, and the line of a move that found one in it; a key asked that isn't in the word, and the line of a mistake, are in danger. The turn order's avatars are twice a full table's with up to four at the word, an eighth less for each one more, and a full table's from twelve, on a phone and a computer alike (`architecture.md` § 3.12). Within that, these are the main agent's calls, which the founder may still change:
  - **A missed key filled in danger with ink words, struck out,** as a found one is filled in yellow: both read as asked, and the line says it where colors don't. The theme's danger is its red, a coral pink, which ink reads on at 9.7:1, and the primary at 11.4:1.
  - **A mistake's line in the words danger reads in,** as a hand lost in 21 and a wrong answer in Trivia, where it was in the theme's quieter words.
  - **The size steps down by the count alone,** an eighth for each one past four, with no breakpoint of its own; where that doesn't fit the row, the seats narrow with no arrows and their avatars and names follow the seat down to a full table's, before the row scrolls. On a phone, four are half as big again rather than twice, so that they fit with no scroll; three are twice.
  - **The names grow a third as much as the avatars,** from 13 px to 17: twice the size would cut most names short in their seat.
  - **The points won in the word's ranking stay in success,** game-kit's one look of points won in every game.
- **Why:** the founder asked for the games' yellow and red, and for faces sized for how many play; the rest keeps the turn order's rules and every text at 4.5:1.
- **Rejected alternatives:**
  - **A missed key with only its edge in danger, as before but red:** a found key is filled, so the two asked looks would differ in more than their color, and a thin edge reads faintly as red.
  - **The size from the row's width alone:** three would stay as small as twelve wherever twelve fit.
  - **The points won in yellow in Hidden Word:** one game's points would read unlike every other's.

## 2026-11-15 · A mouse clicks to walk; the stick is for touch [D]

- **Decision:** a mouse's drag on the plaza raises no stick: with a mouse, a click walks to where it points, and the keys and a controller steer, as they did; a finger and a pen keep the floating stick, on a phone, a tablet and a touch laptop alike (`architecture.md` § 3.4). It amends "A drag on the plaza steers, as a floating stick" (2026-11-14), which took a mouse's drag for a finger's. The founder's call, testing Threshold 12 on a computer: the stick worked, but with a mouse it felt like a phone; the stick is for touch, and a mouse clicks to walk. How the pointers are told apart is the main agent's reading, which the founder may still change:
  - **By the pointer event's own type** (`pointerType`), never by the platform, the layout or whether the device has a touch screen: a touch laptop's finger keeps the stick and its mouse clicks, and a pointer the browser can't name keeps the stick, as every pointer did.
  - **A mouse's press that strays past a tap is nothing,** as it was before the stick: neither a drag nor a tap, so it neither steers nor sets off a walk to where it's let go, and, captured as any press is, it presses nothing it strays over.
  - **A mouse's click is unchanged:** within a tap's 9 px and 700 ms, it walks there, or opens the table.
- **Why:** on a computer, a player expects to click where to walk, and to steer with the keys or a controller's stick; a stick dragged with a mouse is a phone's way. The pointer, not the device, says which way the player is using, so a computer with a touch screen gets both.
- **Rejected alternatives:**
  - **The mouse's button held down walks toward the pointer,** as some computer games steer: a new way to walk the founder didn't ask for.
  - **A mouse's drag walking to where it's let go:** a walk the player didn't aim, from a press that wobbled.
  - **The stick off by the layout or the platform,** on a computer or outside a phone: a touch laptop, or a tablet in a computer's layout, would lose it, and platform checks stay in `platform/` (`AGENTS.md`, rule 5).

## 2026-11-15 · On a computer, a game's phase sits in the middle of the height

- **Decision:** on a computer, a phase shorter than its place sits in the middle of the height under the game's header, as much room over it as under it, with what closes it right under it, as the founder asked after testing on a computer: content held to the top and actions to the foot left a dead band in the middle of the screen. A taller phase scrolls as before, its actions in reach. A phone keeps the phase at the top and its actions at the foot, where a thumb is. The rule lives in game-kit's frame, in its styles alone, by the page's layout (`architecture.md` § 3.2), so that each game has it with no code of its own. Where the founder's ask leaves a choice, these are the main agent's calls, which the founder may still change:
  - **The table's row comes with the phase,** right over what it shows, in the middle of the height with it, rather than held under the header: every game that has one draws it as a piece of its phases, and holding it apart would split each of them in two.
  - **Hidden Word's keys stay at the foot,** as a keyboard does, the turn in the middle of what they leave (`Frame`'s `pinned`). Tutti Frutti's STOP! and Ready, the frame's foot too, come right under the phase.
  - **A phase that holds the height keeps it:** Tough Call's two halves and the Zapping's spin fill it, as before. The night's awards' title card and awards, which filled it only to sit in its middle, sit there as any phase on a computer, the host's "Next" right under them (`fill` `'middle'`).
  - **The Impostor's field, and the awards' "Next", right under what they close,** where the founder's design boards drew them at the foot: the boards' pieces filled the height, ours leave room.
  - **The game over and a game's lobby are as tall as what they hold,** up to the height, in its middle: the ranking and a lobby's options scroll within their column and card only past it, and the actions and Start stay right under them, in view.
  - **The Daily Trivia's result sits in the middle too,** as its start, a play left halfway and each question already did; a long one starts at the top.
  - **The table's choice of games stays at the top:** nothing closes it from under it.
  - **A phase that grows moves up by half of what it grows,** as when a line comes under it: centered, it can't hold its top still, and no script holds it. (Superseded on 2026-11-17 where it let what shows move: a line that comes into a phase has its place kept from the start, so that the phase doesn't grow, "A line that comes into a phase keeps its place from the start".)
  - **While streamer mode's secret card shows, the phase fills the height,** as on a phone, rather than sitting in the middle: there, a short phase's last controls could sit under the card with nothing to scroll them out from under it, and the room the card asks would grow the phase and move it under the card again. Codex found it on the review; reading the room against the place the phase would fill, first built, left those controls covered.
- **Why:** on a computer, the pointer and the eyes go from what a phase shows to what closes it; at the screen's foot, that's a trip across an empty band on every screen. The browser's auto margins put a phase in the middle and come to nothing where it's taller, so its top never goes out of reach and nothing measures it.
- **Rejected alternatives:**
  - **The table's row held under the header,** the phase in the middle under it: each game's row taken out of its phases into a place of the frame's, in every game that has one, for a row that reads as well over what it counts.
  - **Centering by `justify-content: center`:** a phase taller than its place would lose its top out of the scroll's reach.
  - **A script that pads the phase into the middle:** a measure on every change, for what the styles do alone.
  - **The foot moved into what scrolls on a computer, held to its foot:** another place for it on one layout, and the phone's keyboard follow and side foot built around where it is.
  - **Every phase that fills put in the middle:** Tough Call's halves would shrink to their words.

## 2026-11-15 · Your character opens from your profile

- **Decision:** "Your character" opens from "Your profile" itself, a row of its own beside the achievements', where it was a step of "Edit your account", and "Save" goes back to the profile once the server says it's saved (`architecture.md` § 3.1, § 3.20). The founder, testing, found it odd inside the account, and that saving left the player on the step. How is the main agent's call, which the founder may still change:
  - **A step of the profile, as the achievements are,** in the profile's place, headed by its title and a round Back in Close's place, "Back to your profile", with the same camera close-up on a computer: one sheet, as the founder's design boards draw it, with Back.
  - **The avatar's choices stay in it,** under its preview, as they were in the account's step and the phone's boards draw them: the account keeps the nickname, the linked accounts and the ways out. The step asks for them (`GET /api/me`) as it shows, and says it's loading meanwhile; a pick of the avatar is still saved at once, and stays on the step.
  - **The two rows stand under the head,** the achievements' and the character's, side by side on a computer as the founder's design boards draw them, and one under the other on a phone, by the layout, in CSS: the achievements' row moves up from after the games' numbers. Each has its line under its title, the achievements' count included, and no chevron, as the boards draw them: with one, half a computer's panel cut "Your character" onto two lines.
  - **The character's row keeps the character drawn flat,** at an icon's size, and what it is in words, "Orange · Beanie", where the boards draw a person and "Colors and accessory": what the account's row showed still shows.
  - **"Save" with nothing changed goes back too,** sending nothing, since the profile has it; a pick made while a save was on its way stays, with the step, for its own "Save"; a refusal or a failure says why, and the step stays. The "Saved." line goes: the profile's row says the new character, and the plaza wears it.
  - **Back, and saving, show the profile from its top,** the focus on the row, rather than where the step was scrolled.
- **Why:** what's the player's character sits with the player's profile, a press away, and the account holds only what's the account's; a step keeps one sheet, as the achievements and the settings do; and going back once it's saved ends the task where it started, the change in view on the row and, on a computer, on the avatar as the camera eases back.
- **Rejected alternatives:**
  - **The account screen opened straight on the step from the profile:** a second sheet over the profile, and the step still the account's in the code.
  - **A sheet of its own over the profile:** a second sheet over the first, as for the achievements (2026-11-14).
  - **The avatar's choices left on the account screen:** a change the founder didn't ask for, and the portrait of the character away from the character.
  - **The rows with their chevrons, side by side:** both titles cut onto two lines on a computer.
  - **The board's words, "Colors and accessory":** the character in words says more, as the account's row did.

## 2026-11-15 · The names over the avatars grow with the interface

- **Decision:** on a big screen, the names over the avatars in the 3D plaza grow by the interface's scale, as the rest of the interface does, and the camera's room for them over a table grows with them (`architecture.md` § 3.4). It amends "On a big screen, the interface scales with it, by the page's zoom", which kept them at the screen's 13 px, small beside the grown interface at ×2 and ×3. How is the main agent's call, which the founder may still change:
  - **The whole name grows, not only its text:** its padding, its corners, the gaps between the names at a table and how fast one glides to a new place, so that a name at 2560×1440 looks as one at 1280×720, twice as big.
  - **Those at a table are placed in the interface's own pixels,** as at its own size, and drawn that many times bigger: at ×2 they stack, and are cut short, exactly as they would at 1280×720, and they keep their places as the window grows or shrinks.
  - **The client tells the plaza the scale as a number** (`setInterfaceScale`), as it tells it what the interface covers, rather than the plaza reading the page's CSS: the plaza knows nothing of the interface's properties.
  - **Set as the page's text, bigger,** rather than the names' layer zoomed: no box or pointer read off the screen needs dividing, and a browser that draws zoom otherwise is no matter, since there the scale stays 1.
  - **The drag's ring and a tap's slop keep the screen's pixels:** they answer a finger or a pen on the plaza, which a computer's mouse doesn't raise, rather than something to read.
- **Why:** at ×2 and ×3, the names read at a third to a half of the interface's words around them; grown, they read at its size, and the column at a table with twelve frames them as it does at 1280×720. Under 1280×720, and on every phone, the scale is 1 and nothing changes.
- **Rejected alternatives:**
  - **The text alone grown, its padding and gaps kept:** names would crowd each other at ×3, at 2 px apart, where the design keeps them in proportion.
  - **The names' layer zoomed by the scale:** every place it's put at and every width it's measured at would need dividing by it, as the three rules say of the page.

## 2026-11-15 · After Threshold 12, the plaza's next steps come on dev before the switch [D]

- **Decision:** the plaza's next steps, which "The plaza serves the table" (2026-11-12) set for after the switch, are built before it, on `dev`, as Threshold 13 (`plan.md`), at the founder's ask once Threshold 12 was built. It doesn't change when production moves: still at the founder's go, after a game night on dev (2026-11-11, "The switch is a plain deploy, after a game night on dev").
  - **What comes,** each as its decision drew it (2026-11-10 and 2026-11-11): the table dressed for each game, the postcard of the night, the plaza dressed for the season, gestures and quick phrases, a ball and a piñata, and in Discord the player's status and sharing to the chat, with their checks in real Discord.
  - **What waits:** the weekly night, for its hour, which the founder sets; the houses and the fair stalls, for what the ball and the piñata show; and public plazas open all day, for the weekly night filling, as 2026-11-12 set.
  - **Each piece stays extra,** as 2026-11-10 set: nothing in it is needed to play, and without the 3D plaza the games play as before (`AGENTS.md`, rule 9).
- **Why:** these steps were already drawn and decided, and the founder asked to go on past Threshold 12 rather than wait for the switch. On `dev`, the founder tries them before any player meets them, and production still moves only by a release at the founder's OK (2026-11-11, "The work gathers in dev, and main is production's"). The weekly night's hour is what makes it a meeting, and only the founder can set it; the houses and the stalls wait for what players do with the ball and the piñata, which they're built to show.
- **Rejected alternatives:**
  - **Waiting for the switch to start them,** as 2026-11-12 had it: the work would stand still for a switch that waits on the founder's go, not on the work.
  - **Holding the switch for Threshold 13:** the switch waits for the polish and a game night, and pieces that are all extra shouldn't move it.

## 2026-11-15 · Seats a metre apart, arms at their sides, and the close-up square on and closer

- **Decision:** at the table, neighbours' arms never touch, and the end-of-round close-up shows the player bigger, whole, with those beside them apart at its sides rather than over them, as the founder asked after testing (`architecture.md` § 3.4). These are the main agent's calls:
  - **The seats stand 1 m apart, where they stood 0.86 m,** and seated there, an avatar rests its arms closer to its sides than standing (`ARM.seated`, 0.15 rad where it stands at 0.45). The two middle ones face the same way, so their arms meet head on: with the arms as they stand, they'd need about 1.1 m, and twelve that far apart would come round past the horseshoe's ends.
  - **Round its sides, the row eases out from the table,** by 20 cm at its last seats, so that the table's views, which frame the row from high or near, still show every face: a metre apart, those seats came further round toward the camera and covered the face of the next one in, in a tall column.
  - **The close-up looks square on to the row they sit in,** across the line through the seats beside them, where it looked from the strip's side: round the table's sides, those beside them stood behind or before them in the picture, half of them or more showing.
  - **It frames at least 2.05 m tall, where it framed 2.6 m:** the least that keeps the player whole on a computer, from the foot of their mouth over the words' lower third to a top hat's crown and the name over them, so they show a quarter bigger. On a phone in portrait, as wide as them with their arms out still frames them, from further back.
  - **Whoever passes before them, toward the camera, steps aside** while it's in close, as before the close-up on the player.
- **What it costs:** a party of six shows about a tenth smaller in the table's views, on the band at 39 px a metre on a phone in portrait, where a table of six showed them at 41; and on a computer, the close-up still shows those beside the player whole, apart from them at its sides.
- **Rejected alternatives:**
  - **The seats 1.1 m apart, the arms as they stand:** the row of twelve would reach past the horseshoe's ends, and its ends would cover faces in the strip, the band and the column.
  - **The middle seats further apart than the rest:** a gap in the middle of the row, and the seats round its sides pushed round further, where the column showed them covering each other.
  - **A bigger table:** the plaza's layout, its paths and every view of the table change.
  - **The close-up 1.6 m wide on every screen, those beside them a sliver:** on a computer it shows the player's face, their hat and the top of their head cut, too close. With them whole, their hat and name over the words' lower third, a 16:9 screen can't frame narrower than about 3.6 m, and those beside them, a metre away, show whole; keeping them to half would cut the player's hat.
  - **Neighbours stepping aside for the close-up:** the table empties for the moment, and they pop back.

## 2026-11-15 · The table dressed for each game

- **Decision:** the plaza's table dresses for the game the room picks or plays, and stands plain at the choice, as 2026-11-10 set ("After the switch, the table dresses for the game it plays" [D]; `architecture.md` § 3.4). How is the main agent's call, which the founder may still change:
  - **A cloth for most games,** under their props: the Impostor the purple velvet of its old table, Tutti Frutti the picnic's gingham, Tough Call its A's pink on the left and its B's yellow on the right, Rate Them its yellow, Hidden Word a teal board under its tiles, and the Zapping the wheel's six colors round the curve, as 21 its green felt. Props of a few centimetres read only up close, and not at all on a phone's band, where a cloth's edge still shows which game it is. Trivia keeps the stone, its bulbs and beams doing that, and so do the night's awards, the stage's lights.
  - **The Impostor's lamp stands behind the row,** between the two middle seats, its arm over their heads: on the table's far edge, its post stood before a middle player on a phone's strip. It isn't an obstacle on the walking grid, so someone walking there passes through its post.
  - **What's tall stands toward the open side,** the signpost, the big 10, the fruit bowl and the wheel, which lies tilted up rather than stand: anything on the top before the seats covers a face on the strip's low view, since a face sits just over the top.
  - **The Zapping wears one look for its whole match,** as the ticket asks ("a little of each"), rather than one for each spin of its wheel, as 2026-11-10 said: the table would change every round, and the wheel already says which game plays. (Changed on 2026-12-04: the plain table wears that look, and the Zapping none of its own, "The plain table wears the Zapping's look".)
  - **No bounce and no sound** as the table changes: the mood eases there, and the props appear once built. Each dressing's props are merged, as the plaza's, so a bounce would mean drawing them apart.
  - **A dressing shows nothing of the room's view yet:** no paddle up as a vote is revealed, nor a buzzer lit as its player answers, which 2026-11-10 left for later.
  - **The plaza names no game:** its looks have names of their own (`dusk`, `quizShow`, `felt`, `papers`, `paddles`, `numbers`, `tiles`, `mix`, `stage`), and the client's registry says which game wears which. A new game adds its line there, and a new look a file in the plaza's `dressings/` and its line in their list, the dresser untouched.
  - **The game running wins over the pick,** and the table stays dressed in the lobby after a game until the host goes back to the choice.
  - **No light is added:** a lamp, beams and the mood are glows, cones that add their color, and the existing lights' intensities, since a new light compiles every lit program again as it comes and goes.
  - **The lowest tier keeps a few,** each look's cloth and its main prop, without the beams, the seats' props or the extras.
- **Why:** the group sees at once which game the table is set for, from the plaza, a computer's column and a phone's strip, and the look costs no weight before a game is picked: each look is a piece of its own, a few draws while it's on, and nothing once it's off.
- **Rejected alternatives:**
  - **Each game's look in its own folder, as data through game-kit:** a game can't import the plaza (`AGENTS.md`, rule 6), so the props' vocabulary would be a contract kept in two packages, and places in the plaza's metres would sit in a game's folder.
  - **The props alone, as the plain table's bit of each:** in a computer's column the looks were told apart only up close, and on a phone's band not at all.
  - **A real light for the lamp and the stage:** see above.

## 2026-11-15 · Gestures and quick phrases: Emotes opens a sheet

- **Decision:** the gestures and quick phrases the founder set (2026-11-11, "After the switch, the plaza is made to be shared, and light on the server") are made from one button, Emotes, which opens them in a sheet (`architecture.md` § 3.26). These are the main agent's calls within the ticket, which the founder may still change:
  - **A sheet, as everything that opens over the plaza:** on a phone it pushes the plaza into its box while it shows, as any sheet does, and a pick closes it so that the player sees their gesture or phrase play. (Amended on 2026-12-11: a pick leaves it open, on every platform, the plaza showing the player in close meanwhile, "Emotes, the profile and the Shop frame the player".) It brings no new kind of layer, and its focus, Escape, B and the controller's walk are the sheet's. A quicker menu over the button, as a game's emote wheel, was the other way: a new kind of layer to make reachable by every input, for a few presses saved.
  - **On a phone, round over the bar's right end,** rather than a fourth tab, which would take Play from the bar's middle; on a computer, a third tab in the dock. The same button, laid out by the page's shape.
  - **At a table too,** among the game's and the table panel's round buttons, since "Good game!" and "One more?" are said there; but not beside the slim band, which has room for two buttons a side, while the game needs the screen's height or the player types.
  - **Words, not pictures,** for the gestures in the sheet: an emoji draws differently on every device, and not at all on some.
  - **Five gestures** the plaza draws on the avatar itself, eased in and out over its own pose; with less motion, held still. A phrase shows over its speaker for 4 seconds, and by their name in the 2D plaza.
  - **The room's limit is the room's:** a refused moment is dropped quietly, the sender having seen their own already.
- **Why:** one press to open and one to pick keeps the moments light, and the sheet keeps them reachable by every input on every screen with nothing new to learn or to break.
- **Rejected alternatives:**
  - **A fourth tab in the phone's bar:** Play would leave its middle.
  - **Free text:** nothing to moderate is the point (2026-11-11).

## 2026-11-15 · The postcard of the night

- **Decision:** after the night's awards, "Share the night" makes the night's postcard, grown from sharing a result as an image, as the founder set it (2026-11-11, "After the switch, the plaza is made to be shared, and light on the server"): the group's characters, the podium and the awards, the date and Partydita's address, drawn on the device and shared the platform's way (`architecture.md` § 3.24). How is the main agent's call, which the founder may still change:
  - **One shape, a 4:5 portrait, 1080 × 1350,** for a phone's story and a chat alike: the tallest shape social apps show whole in a feed, which a story shows whole on a band of color, and which a chat, scaling a tall picture down to the height it gives pictures, shows wider than a 9:16 story. It holds a full table of twelve and the ceremony's ten awards whole, at nine tenths of their size.
  - **"Share the night" where "Share" stood under the night's table,** the one button there, in the game's words: the postcard holds all the night's card held, its best three and the award it features, and more. A game's own podium still shares as before. Only after the awards: their table is where the app holds the whole night, everyone at it and every award.
  - **What it shows:** at its head, the logo, and at its right "Game night" over the day the night began (the view's `since`), on the device's calendar, as the language on screen writes it whole; the podium as the game's end stands it, its best three who scored, second, first and third, each one's face over their name and points on a step in the podium's colors with their place; everyone else at the night's table, in its order, each one's face over their name, the audience's seat as its crowd; every award, two to a row, its icon in its look's color beside its title and who took it; and at the foot, "Play free at partydita.com". Each face as the app draws the avatar, a 3D character's portrait as the plaza renders it.
  - **What it leaves out:** an award's game and its line, which the ceremony said and the room for twelve doesn't keep; and, as the night's card, the room's code, any id, and anything a player wrote but their name, as an award's quote.
  - **It fits the night it's given:** everyone else in one row, or two where one would leave each too little room; a big night shrinks as a whole, a full table and ten awards to nine tenths; a small one grows, up to 1.3 times, laid out narrower to keep the same width.
  - **Drawn and shared as a game's image is,** on the device, the same dialog, the same press and the same platform share (`imageShare`), so that Discord's own share, once it comes, is that one capability. The layout picks the postcard from what the game hands over (`SharedResult`'s `night`), so that no other game changes.
- **Why:** a night with friends is what's worth showing, and the night's table is where it ends; a postcard that names Partydita's address, never a room's code, brings people to the app rather than into a room. One shape that reads in a story and a chat is one image to make and test. The canvas and the game-kit pieces the story already draws with weigh a few KB in the share's own chunk.
- **Rejected alternatives:**
  - **A 9:16 story, as a game's image:** narrow and small in a chat.
  - **A square:** small in a story, and short for a full table and ten awards.
  - **Two buttons under the night's table,** the night's card and its postcard: two images to choose between, where one holds the other.
  - **The postcard from every game's end:** the app holds the night only at the awards' table; keeping it for later games would be a store of its own.
  - **Each award's game and line on it:** a full night's ten wouldn't fit at a size that reads.

## 2026-11-15 · The piñata: by the stage, as the room counts it, swung by "Hit it!", a tap or Enter

- **Decision:** the piñata the founder set (2026-11-10, "After the switch, the plaza has things of its own to do"; 2026-11-12, "The plaza serves the table") hangs by the stage, and every page draws it as the room counts it, the room saying when it breaks (`architecture.md` § 3.4, § 3.27). These are the main agent's calls within the ticket, which the founder may still change:
  - **From an arm on a post on the stage's front edge,** over the paving before it, between the microphone and the right speaker: the post stands on the deck, which nobody walks on, so the walkable ground and the plaza's first frame stay as they were, and the whole of it comes in a chunk of its own once a room has one.
  - **Nothing of the player's own shows before the room's count:** a swing sends one hit, and the piñata sways as the room passes it back, the player's own as everyone's, so that every page sways it at the same hit, in the room's order, and breaks it at the same one. A sway at the press, before the count, would show a swing the room refused as a hit.
  - **Its wear shows the count without a number:** a point drops for every share of the hits that break it, the last staying on until it breaks, so a player who comes late sees how far the room has got. The hits and how many break it are the room's, drawn as they come.
  - **"Hit it!" while the player stands within its reach** ("¡Dale!", the chant's own word, in Spanish): on a phone, over the bar's left end, as Emotes is over its right; on a computer, in the middle of the line along the foot. A tap or a click on the piñata swings too, and from further away walks the player under it.
  - **Enter and a controller's A swing at it** within its reach, with no control focused, rather than press Play, whose button still plays: as the plaza's action does what the player stands next to, and as games put the thing at hand on the main button. On a computer, "Hit it!" carries their hint while the keyboard or a controller is in use, and Play's gives way to it.
  - **A refused swing is dropped quietly,** `no_pinata` too: it comes only from a swing just as the next one was due, on a clock a little ahead of the server's, and the next swing goes. Putting the piñata away would hide it until the next `welcome`.
  - **The hitter's avatar makes no swing of its own:** the piñata swings away from them and turns from their side, which says who hit it. A swing of the arms would be a gesture of a length of its own, for a later ticket if the founder misses it. Nor is who broke it named: the issue doesn't ask, and the moment is the room's.
  - **The break's candy and confetti** are pools made once and sent out again at every break, few on the low tier, and none flying with less motion: the candy lies on the ground at once.
- **Why:** the piñata is a toy the room shares, and only the room's count can show the same thing on every page; drawn as it comes, nothing on a page can disagree with another. A press within reach, by any input, keeps it one press away, as the plaza's other actions are.
- **Rejected alternatives:**
  - **A post on the paving:** it would need the walkable ground to change in the plaza's first frame, for a toy that's there only in a room.
  - **A key of its own, as Space or a controller's X:** one more control to learn and to hint, where Enter and A already act on what the player stands next to.
  - **A count in numbers over it:** words in the plaza, and the wear says it.

## 2026-11-15 · Discord's own share for an image, on a computer

- **Decision:** in Discord on a computer, a result's image, a game's story or the night's postcard, goes to Discord's own share dialog, where the player picks a channel or a conversation, as the founder set it (2026-11-11, "After the switch, the plaza is made to be shared, and light on the server"), with its check in real Discord before players meet it (`architecture.md` § 3.1, § 3.24). How is the main agent's call, which the founder may still change:
  - **"Share on Discord"** in the share's dialog, where "Take a screenshot to share it." stood: the image uploads as the player's attachment to Discord's API, and Discord's dialog (`openShareMomentDialog`) opens with it. Discord says itself how it went from there, and the app's dialog closes. Any failure says "Couldn't share it: take a screenshot.", as a failed share does elsewhere.
  - **Only on a computer:** Discord's SDK offers the dialog in its app on a computer and in a browser, not in its apps on a phone, where the image still shows for a screenshot, as it does where Discord names no device.
  - **No new scope:** the upload and the dialog need the SDK authenticated with the player's Discord token, for any scope, so the sign-in's `identify` is enough, and what Discord's authorization asks players doesn't change.
  - **The token is the one the sign-in answers** for the SDK's `authenticate`, as the API's contract offers it: handed to the platform, kept only in memory. Where the player got in without it, by the renewal at start or by accepting the terms, one more sign-in by code fetches it, once, quietly, behind the first screen, and only on a computer. (Amended on 2026-12-12: on a phone too, for Discord's list of who has the Activity open, "In Discord, the player's account opens on every device".)
  - **The player's status comes apart:** it needs one more scope in the sign-in's authorization (`rpc.activities.write`), which every player would be asked for once, and it comes once the API's contract takes that scope.
- **Why:** Discord's dialog is the share players know there, and puts the picture in the chat where the group already is, without leaving the Activity; a screenshot, the only way before, is clumsy and loses the picture's quality. The upload goes from the device straight to Discord's API, which Discord's CSP lets the Activity call, with a token the API's contract already answers, so the server does nothing new. The quiet sign-in is one more call per start on a computer, behind the first screen, and none on a phone.
- **Rejected alternatives:**
  - **The server uploading the image:** a picture is drawn on the device and sent nowhere else (2026-11-11), and the server would need a call of its own for it.
  - **Keeping Discord's token on the device between starts:** the API's contract asks never to store it.
  - **Fetching the token only at the press:** the platform can't sign in by itself, so the press would have to wait on the app's sign-in, and the status, which comes next, needs it from the start anyway.
  - **Signing in by code at every start instead of renewing:** a failure at Discord's exchange would keep a player with a live session out.

## 2026-11-15 · The plaza dressed for the season

- **Decision:** the plaza dresses for each season's festivities, as 2026-11-10 and 2026-11-12 set, by the day and the hour in the player's time zone, each season and its pieces as data, the first being Christmas and the New Year, from December 1 through January 6 (`architecture.md` § 3.4). These are the main agent's calls, which the founder may still change:
  - **"After dark" on New Year's Eve is from 20:00 until 2:00,** dark by then in most of the players' time zones, the far south of the continent apart, where December's sun sets near 21:00, and on past midnight, when fireworks matter most. A night sky, darker than the plaza's dusk, comes with them, so that they show.
  - **The fireworks burst behind the stage and the houses beside it, low over their roofs,** rather than high over the stage's sign: the plaza view looks down from high over the plaza's front, and its top edge stays where the overview's is, so bursts over the sign would be above the screen. Low over the roofs, a phone's narrower view, which sees the sky over the houses before the stage, shows them too.
  - **The tree stands between the fountain and the table, and the gifts behind the table, on the houses' side,** where a phone's view from the player's start shows them over the counter, each on ground nobody walks into while the season stands, as with the plaza's own obstacles: an avatar walking through a tree would show. Every seat stays within reach, and the paths round them stay open.
  - **The lowest tier keeps the tree, the gifts, the night sky and the fireworks,** a draw or two each, and leaves out the strings of lights, the most bulbs and the only twinkle.
  - **No banner on the stage** for this season: its words would have to be drawn in each player's language, and the sign keeps the logo.
  - **The test build's day comes from its address,** `?plazaDate=2026-12-20`, or with an hour, `2026-12-31T22:00`, its clock running on from there, behind a build setting that production's leaves empty, so that production carries none of it. Inside Discord, the address can't say it, and a season shows there on its own days. `npm run check:perf -- --date` dresses the check's sessions the same way. The accessibility check plays every state with the 3D plaza off, which a season never dresses, so it takes no date.
- **Why:** a season's dressing brings a group back only if it shows where the group looks, on every device that draws the plaza, and never costs what the games need: a draw or two a piece, the plaza's own programs, a chunk that loads after the plaza has drawn, and nothing at all without the 3D plaza.
- **Rejected alternatives:**
  - **The pieces only where nobody walks already, the walkable ground untouched:** near the fountain, that's the lawn past the plaza's edge, out of a phone's view.
  - **The date in a build setting of its own:** the whole test build, inside Discord too, would dress for that day for every tester until the setting changed again.
  - **Every piece on the lowest tier:** the strings of lights are the most of it to draw, and the tier that keeps few is the last before no 3D at all.

## 2026-11-15 · A ball to kick

- **Decision:** the ball the founder set (2026-11-10, "After the switch, the plaza has things of its own to do"; 2026-11-11, "After the switch, the plaza is made to be shared, and light on the server") rolls the same way on every screen from each kick the room passes on, and decides nothing (`architecture.md` § 3.4, § 3.28). These are the main agent's calls within the ticket, which the founder may still change:
  - **What it bounces off:** the plaza's edges, where avatars may stand, and everything walking keeps clear of, the fountain's basin, the table, the stage and every prop: the one list of what stands where, so that the ball never rests where nobody can reach it, nor rolls through what a player walks round. It rolls through the avatars, whose places differ a little on each screen, and over the poufs, which walking crosses too. While a season dresses the plaza, it bounces off the season's tree and gifts too, as walking keeps off them: a season comes by each player's own day and time zone, so on the hours one starts or ends, two screens may roll the same kick differently past those pieces, until the next kick: a rare mismatch, against a ball rolling through a tree all season.
  - **The same everywhere, by a fixed step:** the roll is worked out step by step from the kick, at 1/120 s, never by a device's frames, so that the same kick lands in the same place on every screen; the player's own rolls from the very values that go to the room, rounded as the room rounds them.
  - **The player's own kick rolls at once,** and rolls on as the room passes it back, rather than wait for the room: the contract allows it, and a ball that waits a round trip feels stuck and gets kicked again. The others' screens start it as it reaches them, a moment later, on the same path.
  - **Two kicks:** walking into it nudges it about 3 m, so that walking after it dribbles it, about one kick a second; a tap or a click on it, or Space or a controller's X with it near, kicks it about 8 m. A tap on it from further walks the player to it and kicks it as they get there.
  - **Space and X, with nothing on screen:** walking into it kicks it with every input (`AGENTS.md`, rule 14), and a press is the harder kick for whoever finds it. A and Enter stay Play's, or the piñata's beside it. A hint over the plaza would be one more thing on the screen for a toy.
  - **A refused kick is dropped, and the player's ball rolls on:** putting it back where the room has it would jump it under their feet, and the next kick that goes through starts every screen's ball from it again.
  - **Its spot,** before the table, a couple of steps from where the player comes in, inside a phone's narrower view; and a hop as it's kicked, only for show, none with less motion.
  - **Weight:** its code and its look are a chunk of their own, 2.66 KB brotli, fetched after the plaza's first frame. What tells the plaza and the room its kicks adds 0.56 KB to the plaza's code and 0.38 KB to the entry, which follows the room as the gestures' does. The ball's chunk takes what it shares with the plaza's from the scene's kit where it can, such as the ink line's thickness: imported from the plaza's own module, it had the bundler split three.js's renderer out of the plaza's code, 1.2 KB more to load.
- **Why:** a toy that keeps a group in the plaza between games has to answer at once and look the same to everyone, without asking the server to keep or decide anything (2026-11-11, "light on the server").
- **Rejected alternatives:**
  - **The room rolling the ball:** it decides nothing in the plaza but the piñata's count, and would have to keep the ball's place and send it on.
  - **Each screen rolling it by its own frames:** a phone at 30 fps and a computer at 144 would land the same kick in different places.
  - **Waiting for the room before the player's own kick rolls:** a round trip on every touch, the player walking on into a ball that hasn't moved yet.
  - **A hint on screen for Space and X,** above.

## 2026-11-16 · A mouse walks as it's pressed, and after the cursor while held [D]

- **Decision:** with a mouse, a press on the plaza walks to the ground under it as it goes down, however the mouse moves or however long it's held after, and while it's held, the walk goes after the cursor; the right button walks too, and the page's menu doesn't open over the plaza for it (`architecture.md` § 3.4). A finger, a pen, the keys and a controller keep their ways. It amends "A mouse clicks to walk; the stick is for touch" (2026-11-15), whose click counted only within a tap's 9 px and 700 ms and walked once let go, and takes up what it rejected, the button held down walking toward the pointer. The founder's call, testing Threshold 13 on a computer: clicking around felt rough, and many clicks weren't counted; it should feel like a click-to-move game. How it's done is the main agent's reading, which the founder may still change:
  - **A press on the ball, a table or the piñata acts as it goes down,** as a tap does once let go, and holding it walks nowhere.
  - **The walk goes after the cursor on the plaza's frames,** sought anew only once the ground under it is a walking grid's cell from where the walk last went: never more than one path a frame, however fast the mouse reports its moves. As the camera follows the player, a press held still ahead of them keeps them walking that way.
  - **The right button walks, and the middle one stays the browser's.** The page's menu is kept from opening only on the plaza's canvas, and only for a mouse: a finger's long press keeps whatever the browser does with it.
- **Why:** a click made while the mouse moves strays past 9 px, and one held a little long lasts past 700 ms: both were dropped, and nothing moved until the button came up.
- **Rejected alternatives:**
  - **A wider tap for the mouse,** more pixels and milliseconds: the walk would still wait for the release, and a slower or longer click would still be dropped.
  - **A new path on every move of the mouse:** a mouse reports moves faster than the plaza draws, and each could search the walking grid.

## 2026-11-16 · What's coming shows its shape, and fades in

- **Decision:** a wait no longer shows a line of words and then everything at once. Where it lasts, it shows the shape of what's coming, and what comes fades in where that shape stood (`architecture.md` § 3.25, § 4). The founder asked for it after testing Threshold 13; how is the main agent's call, which the founder may still change:
  - **Nothing for a short wait, then the shape, kept a moment:** a wait under 180 ms shows nothing of its own; past it, the shape shows, and stays at least 300 ms. A shape that flashes for a frame or two reads as a glitch, worse than none, and one that goes the moment it came flickers.
  - **The shape of what's coming, not a spinner:** soft blocks in the theme's tones and radii where the words, the avatars, the rows and the buttons will be, laid out as the screen is, on a phone and a computer, so that what comes lands where its shape stood. A spinner says only that something waits, and the page then jumps as it comes.
  - **A slow breath, not a sweep:** the blocks' opacity alone, between 1 and 0.45 over 1.6 s, in step. A light sweeping across them repaints every block every frame on the processor, where opacity is the graphics card's alone, as the splash's own movement is; on a cheap phone inside Discord, that's the difference.
  - **What comes fades in, rising 6 px, in 180 ms,** a CSS animation as game-kit's `Enter`: long enough to read as a soft arrival, short enough never to hold the player up.
  - **With less motion,** the shape holds still and what comes shows at once.
  - **The loading words stay** for screen readers, as a status they hear as before, unseen; the shape is theirs to skip.
  - **The splash cross-fades** into the first screen: it fades out under the plaza or the entry as the 3D plaza, or the 2D one, fades in over it, rather than popping.
  - **One place that waits, `Wait`,** in `ui`, with its timing pure in `core`, used by every wait; each screen draws its own shape from `Skeleton`'s pieces. Where a shape showed while the code came, the data's wait goes on showing it at once, so that the two waits read as one.
  - **No shape** where the splash already is one (the platform getting ready, the 3D plaza's load), nor where the image of a shared result already holds its place as it draws.
- **Why:** the founder's test: the loading screens looked bad, with everything appearing at once. Waiting shown as what's coming feels shorter and lets the eye land where the content will be, and a page that doesn't jump reads as one smooth screen.
- **Rejected alternatives:**
  - **A spinner or a progress bar:** nothing to say how far a request has gone, and the jump as the content comes stays.
  - **A shimmer sweeping across the blocks:** the common look, but a repaint of every block on every frame on the processor.
  - **No delay and no least time:** a quick load flashes a shape for a frame, and a load just past the delay flickers.
  - **A component of its own for each screen's wait:** the timing and the fade would be copied into each.

## 2026-11-16 · The table's move: one motion, and the canvas made once

- **Decision:** on a computer, the table's panel comes in from the right and goes back there, its edge pushing the plaza into the column, rather than rising from below while the plaza shrinks to the left; and in every layout, the plaza's host takes its new shape at once while the plaza moves its picture there on the views' move, in a canvas made once a move, rather than the host and its canvas resizing on every frame of it (`architecture.md` § 3.2, § 3.4, § 7.32). On a phone, the strip and its panel look and move as before. The main agent's calls within the ticket:
  - **The canvas keeps the larger shape for the move,** and the picture is drawn in its part of it, the rest cleared in the host's own color, which is what showed round the host before; so the strip's, the band's, the box's and the moment's moves look as they did, with the box's corners and shadow where the picture is (`--plaza-frame`).
  - **The page's clock:** the picture's move is timed by an animation of its own on the page, which moves nothing, so that the browser starts it with the panel's move and eases it the same way, rather than a clock of the plaza's own, which ran a frame or more ahead of the panel.
  - **A computer's panel moves by its edges,** `left` and `right`, on the page's own thread, as the plaza's picture is drawn there: moved by a transform, apart from the page, it kept a frame ahead of the picture, and as it went back, a gap opened between them. On a layer of its own, so moving it paints nothing.
  - **On the CPU, a growing picture stretches the canvas it has,** a little blurry, as it did before, and the canvas is made 200 ms after the move, once the CPU is done drawing it: drawn sharp at the larger size from the move's start, every frame cost as much as the whole screen's, where the CPU draws a few frames a second. A shrinking one is drawn sharp, as on the graphics card, in its part of the larger canvas.
  - **At once as the window resizes,** which a drag does on every frame: the picture follows the window, rather than easing after it.
  - **A swipe down on the table's panel is a phone's only,** as the docs said: on a computer's layout, as a tablet's turned sideways, the panel goes back to the right.
- **Why:** the founder found the move into a table on a computer sometimes stutters, and two rectangles moved at once at right angles, "as if two screens were mixed". A trace showed the canvas made again on every frame of the move, about 40 a move, each one making the page wait for the graphics card to finish what it had queued. One motion, along the screen's width where the column and the panel lie, and one canvas a move, answer both.
- **Rejected alternatives:**
  - **The host keeping its CSS move, and the canvas following it:** the canvas made on every frame, as before.
  - **The canvas held at its size and stretched over the picture as it grows, everywhere,** as on the CPU: on the graphics card, where drawing the larger picture costs little, a column's canvas stretched to the whole screen, five times as wide, is a blur for the length of the move.
  - **The canvas the whole screen at all times:** three times the drawing buffer a phone's strip needs, every frame it shows.
  - **Cutting the canvas with the host's box** (`overflow: hidden`): the plaza is never cut or masked (§ 3.2, the layers).

## 2026-11-16 · The games load ahead in a room

- **Decision:** once the player is in a room and the plaza has come, drawn or in 2D, every game's module loads ahead, one at a time in the page's idle moments, in the table's order, so that a game, its lobby included, opens at once the first time too (`architecture.md` § 3.2). The founder asked for it after testing Threshold 13, where every game the session hadn't opened showed its loading shape first. How is the main agent's call:
  - **After the plaza, never with it:** the games are about 185 KB brotli, which on a slow network would hold the plaza's first frame back.
  - **Only in a room,** where games are played: out of one, nothing loads. (Amended on 2026-12-21: from the entry on, out of a room too, the Zapping first, "The games load ahead from the entry on, the Zapping first".)
  - **One at a time, in idle moments,** so that none holds up a frame or crowds what the player does meanwhile.
  - **Not where the player asks the browser to save data:** there each game loads as it opens, as before.
  - **A module that fails is let be:** opening its game loads it again, and says so if that fails too.
- **Why:** each game is a chunk of its own so that the app opens fast (`architecture.md` § 6), and loading it as it opened put a round trip before every first game: through Discord's proxy on a phone, often longer than the wait's delay, so its shape showed every time.
- **Rejected alternatives:**
  - **The games in the entry:** past the entry's budget, and a slower first screen for everyone.
  - **Loading a game as its tile is focused or the list opens:** only the host opens the list, the others see the lobby first, and a touch screen has no focus to go by.
  - **The games named for the browser to fetch with the page:** they'd come with the first screen and the plaza, slowing both.

## 2026-11-16 · A move between two shapes: painted first, and the camera framed for where it ends

- **Decision:** two rules for every move in which the plaza's host changes shape as the camera moves, as sitting down at the table from the plaza and getting up (`architecture.md` § 3.2, § 3.4):
  - **The camera goes from where it was to its view as framed for the host's new shape** (`Director.shot(aspect, toward)`): the start held as the host set off, the end fixed, rather than both views refit to each shape on the way.
    - A view's framing has corners: a field of view that opens up to a cap and then steps back (`fit`), or the seats' width taking over from a least height.
    - Refit to a narrowing picture, the table's column view came in toward the near shot a wide picture gets, then turned round and backed away. The plaza view opened up below 1.6 wide over tall too.
    - The turn, halfway through, read as a jolt. A phone's strip, which stays wide, never crossed a corner.
  - **What the move shows is painted before the move starts.** The table's panel painted its game tiles for the first time in the move's first frames. The graphics card's process spent about a tenth of a second on it, holding frames back, and everything on the clock jumped ahead. The panel now opens once unseen beforehand (`App.svelte`'s `warm`).
- **Why:** the founder saw both as "a little jump" of the camera opening the table on a computer. Both were found by measuring, not by looking:
  - three.js's own render calls, recording each frame's camera, viewport and canvas box, with a point of the table projected onto the page: a jolt is a turn or a step in that path;
  - the graphics card's process, in a trace.

  The numbers are in `architecture.md` § 7.33 and § 7.34.
- **How to apply it to a new move:**
  - A view whose framing depends on the picture's shape is framed for the end shape while the picture moves.
  - Anything the move reveals for the first time is painted before it starts, unseen, or the move waits for it.
- **Rejected alternatives:**
  - **Smoothing the corners of each view's fit:** the camera still turns, only more gently, wherever two views refit in opposite directions.
  - **Holding both ends at the starting shape:** the table's view, framed for the screen's shape, cuts the outer seats off on the narrow column.
  - **Painting the panel off the screen, or at opacity 0, before moving:** the browser rasterizes neither.
  - **The tiles' pictures as images:** they cost the same to rasterize.

## 2026-11-16 · A game's lobby is the game's world [D]

- **Decision:** at the table, a game's lobby is the game's world, the founder's pick among concepts on their boards where the game predominates over its options: the panel takes the game's color, and the lobby heads itself with the game's name in large letters, its line and its whole picture, then its description, its options and a foot with who's in the room and Start (`architecture.md` § 3.2, § 3.8). It replaces "A game's lobby on a computer keeps what a phone's says" (2026-11-15) where they differ. How is the main agent's call, which the founder may still change:
  - **The color under a veil of black,** as deep as the words need wherever they go, on every game's color (the theme's world shades, measured in `world.test.ts`), lighter only where no word goes, toward the picture on a computer: the boards' bright gradients put white words on yellow.
  - **The panel paints the world,** from the room's view, rather than the lobby: the panel's paddings and its rounded top on a phone are the world's edges, and a lobby stays a piece that draws on whatever it shows over.
  - **The picture whole,** its card's scene on its card's color as a tile draws it, without the tile's words: the name is in large letters beside it.
  - **Who's in the room as their faces in the foot,** five and "+N", with how many they are, which open the list of them in the foot over the rest, where the host takes a bot out; the players' card and the table's row are gone. The list opens in place, so it needs no Back and is never off the screen.
  - **"Picked by" for everyone but the host,** over the name: the host knows.
  - **One layout on a phone and a computer,** the lobby taking the rest of the panel's height on both, its foot at the screen's foot: a computer's lobby no longer sits in the middle of the height with its options scrolling inside their card.
- **Why:** the lobby was mostly options, the game a small picture and a line; the world shows what is about to be played, and the options come after it.
- **Rejected alternatives:**
  - **The boards' bright gradients behind the words:** white and yellow words on a yellow or orange game fall under 4.5:1.
  - **The list of who's in the room as a dialog or a sheet:** opened from the foot of a lobby taller than the screen, either one could open out of sight.
  - **Each game painting its own world:** every game would carry the same layout, and the panel's edges are the app's.

## 2026-11-16 · A lobby's options as chips: the four that matter most in sight [D]

- **Decision:** a game's lobby shows its four options that matter most as small chips in line, the founder's pick among four ways to set a game up on their boards: the pace and the games' language in every game, and two of its own; the rest is closed under "More settings" (`architecture.md` § 3.2). The founder asked for the four always outside, the rest inside, and chips slightly smaller than a field: at most 46 px on a computer and 44 px on a phone. Which two of each game's are the main agent's call, which the founder may still change:
  - **Impostor:** the category and where the words are from. **Tutti Frutti:** the rounds and the letters. **Rate Them:** the rounds and the time to write. **Trivia:** the categories and the questions. **Dilemma:** the dilemmas and the time to pick. **Hidden Word:** the words and the time per turn. **21:** the hands and the time to decide. **Zapping:** the rounds and the games that can come up.
  - **A count or a list of games first,** then a time: what changes a game most, after its pace. An option on or off, whose words are a sentence, stays under "More settings", where a switch says it whole.
  - **Dilemma and Hidden Word have no "More settings":** their four chips are everything they offer.
  - **The choices open in place,** across the row of chips under the one pressed, rather than in a popover beside it, as the boards drew it: nothing to place on a screen of any size, and no Back to claim, as the drop-down before them.
  - **Everyone else reads the same four chips,** with nothing to press, rather than the pace and the language alone: the chips are the same piece either way.
  - **The drop-down, the pace's segments and the summary lines go,** since nothing draws them any more.
- **Why:** the options took more of the lobby than the game; four chips say how the game will play at a glance, and the host changes one with two presses.
- **Rejected alternatives:**
  - **A sheet or a dialog with every option:** the founder found the dialog odd, and a sheet hides the game it sets up.
  - **The game's card turning over to its settings,** and **a tab in the world:** the founder's other boards; the chips keep the game and its options in sight together.
  - **Every option as a chip:** Tutti Frutti alone would draw a dozen.

## 2026-11-16 · The host changes the game from a strip over its lobby [D]

- **Decision:** at the table, the host changes the game from a strip of every game's small tile over the pick's lobby, the founder's pick on their boards, so that the host flips between games without leaving the world they're in (`architecture.md` § 3.2, § 3.8). A press on a game in the strip asks the room what its tile in the grid does. It replaces the host's way back from the lobby to the grid, "Change game", where the room's pick was ringed ("The table's choice is a grid of illustrated tiles", 2026-11-09). Before the first pick, the grid stays as it was, for the host and for everyone waiting, and everyone but the host sees no strip. How is the main agent's call, which the founder may still change:
  - **Each game's picture alone,** its card's scene whole on its color, as the lobby's own picture, with no words: screen readers hear each game's name, the pick's "Picked" and why a locked one is locked, and the strip as "Change game".
  - **The pick larger and in the one picked look,** a ring in `selected` out of its edge, as any choice among tiles, so that it never reads as the keyboard's yellow focus ring.
  - **A locked game greyed, with a padlock at its corner,** since the grid's "Locked" tape doesn't fit a square that small; it can't be pressed, as in the grid.
  - **A phone's strip scrolls sideways,** with the pick brought to its middle as it shows and as the room holds another, scrolling the strip alone, never what's around it; **a computer's takes as many rows as it needs,** since a mouse has no easy way to scroll sideways, and every game fits one row at 1280 px wide.
  - **No Back of its own:** with no choice to go back from, Back at the table goes back to the plaza, as everywhere, and nothing about a change in the making is kept as the player stands up.
- **Why:** going back to the grid to change the game took the host out of the game's world and back again, a screen and two steps for what is one press, while everyone else stayed in the lobby.
- **Rejected alternatives:**
  - **"Change game" and the grid, as before:** the host leaves the lobby to change the game.
  - **Each game's name under its picture:** nine names don't fit a phone's row, and the strip would push the lobby down.
  - **The games in a sheet over the lobby:** one more layer, with Back of its own, for what a row does in place.

## 2026-11-16 · Every game starts at the quick pace

- **Decision:** the host's press on a game's tile picks it at its quick pace, its preset in the API's contract, rather than at the room's defaults, which are the normal pace (`architecture.md` § 3.2). The founder asked for the quick pace by default. How is the main agent's call:
  - **The app sends the preset with the pick,** from each game's registry line: the contract documents the presets for the app to offer, and the room still decides what it takes.
  - **The host still picks the pace** in the game's lobby: the quick pace is only where it starts.
- **Why:** a table that just sat down plays a short game first, and the host lengthens the next one if it went well.
- **Rejected alternatives:**
  - **The room's defaults changed to the quick pace:** they're the server's, and every client that picks a game at its defaults would change with them.
  - **The lobby sending the quick pace as it opens:** a second ask after every pick, and everyone else would see the normal pace first.

## 2026-11-16 · The Zapping, the recommended game [D]

- **Decision:** the table recommends the Zapping to start with, as the founder asked: its tile in the game choice says "Recommended" on a small chip with a star, and its square in the host's strip carries a small star (`architecture.md` § 3.8). How is the main agent's call, which the founder may still change:
  - **A mark on the game's registry line** (`recommended`), as a mode's or the secret card's, so that no component names a game, and another game is recommended by moving one line.
  - **A chip at the tile's top corner,** the star and the word in ink on the primary's yellow, the "Locked" tape's colors, which read over any scene; on a banner, over its dark fade, above the name, never over the scene.
  - **The star alone in the strip,** on the primary's yellow at the square's top corner, as the padlock at its foot: no word fits a square that small. Screen readers hear "Recommended" with the game's name in both.
  - **A locked game shows no recommendation,** since it can't be picked.
  - **game-kit's filled star,** since the chrome's own icons have none, rather than a path drawn for it: a module of its own, as the audience's crowd, so that the entry takes the star alone, never game-kit's other icons.
- **Why:** a table that doesn't know what to play sees where to start, and the Zapping plays a bit of every game, so one match shows them all.
- **Rejected alternatives:**
  - **The choice's code naming the game it recommends:** the choice draws whatever the registry lists, and names none.
  - **A tape across the corner, as "Locked":** a recommendation would read like the lock, which says the opposite.
  - **A star alone on the tile:** without its word, a star may read as a rating or a favorite.
  - **A recommendation that follows what the room played:** more than a table needs to start, and left for later.

## 2026-11-16 · Every wait shows its shape, never words alone

- **Decision:** a place that waits for what it shows draws the shape of what's coming, never its loading words alone, and the shape lays out as what comes, so that nothing jumps (`architecture.md` § 3.25). The founder asked for it as a rule, after the table said "Getting the room ready…" with nothing under it. The three places that still showed words alone draw their shape now: the table before its room is there (the game choice's), the room's panel getting in with nothing of the room yet (the panel's own), and the shared image while it's drawn and while its code comes (the image's place). How is the main agent's call:
  - **The shape shares its layout's piece** where it can, the choice's grid and the image's place, rather than copying its rules, so that the two can't drift apart.
  - **The table's shape is the host's** where the player creates the room, as every way to the table out of one does, and the card that says the host picks otherwise: the choice is what a new room shows, and a lobby there is the room's to pick.
  - **A note over what shows already,** as reconnecting or the platform getting ready over the plaza, stays words: nothing there waits to take its place.
  - **The rule is a reviewer's flag** in `AGENTS.md`, so that a new wait gets its shape from the start.
- **Why:** words alone leave a place empty, and what comes then pushes everything around it; a shape holds the place and says what's coming at a glance.
- **Rejected alternatives:**
  - **A spinner in the place:** it holds no place, and what comes still pushes the rest.
  - **A test that finds loading words in the markup:** the words are the same keys in a wait's label, where they belong; a reviewer tells the two apart.

## 2026-11-16 · The table opens on the recommended game [D]

- **Decision:** the table has no grid of games any more: it opens on a game's lobby, and where the room holds no game, as a new room, the host's app picks the one the table recommends, the Zapping, at the quick pace (`architecture.md` § 3.2, § 3.8). The host changes it from the strip over the lobby, and "Recommended" shows over the recommended game's name. The founder asked for it: with the strip, the grid added a step and little else. It replaces the grid of "The table's choice is a grid of illustrated tiles" (2026-11-09) and where "The Zapping, the recommended game" put its chip. How is the main agent's call:
  - **The host's app picks it, rather than the server's new room:** the contract leaves a new room with no game for the host to pick, and the app sends the pick a press would, the room still deciding; the server's rooms, and every client of them, stay as they are.
  - **Once a stay, and only where the room holds none:** a pick the host made, or one the room holds that this app can't show, stays; a refusal isn't asked again, and the strip still picks.
  - **Everyone else, until the room holds a pick, reads that the host picks,** by the host's face, rather than a shape: they wait for a person, not for something loading.
  - **The table's shape while its room comes is the lobby's,** with the host's strip over it where the player creates the room, laid out by the same pieces as the lobby (`TableStage.svelte`, `GameStrip.svelte`).
- **Why:** the table opens where the game is, one step closer to playing, and the strip keeps every game one press away.
- **Rejected alternatives:**
  - **The server's new room holding the Zapping:** a change to the contract and to every client's new rooms, production's included, for what the host's app can ask.
  - **The grid kept for the first pick only:** the step the founder asked to remove.

## 2026-11-16 · Coins earned by playing [D]

- **Decision:** players earn coins by playing, as the founder asked; what they buy comes later. The server counts them, as it counts the level, and the app shows them (`architecture.md` § 3.2's profile and the card after a game): how many the player has, at the end of their level's line in "Your profile", and how many a game gave, beside its XP on the card after it and on the Daily Trivia's result, each by a coin. How is the main agent's call, which the founder may still change:
  - **The server's rule,** as the API's contract documents it: the coins follow the XP the games give, so they count the time played and nothing for practice, and each achievement adds some. They're earned only: never bought, and never staked in any game.
  - **Only the player's own:** another player's card shows none of them.
  - **A coin drawn as a disc in the primary's yellow,** with a ring inside, the app's own drawing, rather than an icon set's.
  - **Read where the server sends them,** so that a server without them still reads, and the app shows nothing then.
- **Why:** a currency to spend on what the founder decides next, earned from what players already do, with nothing new to keep.
- **Rejected alternatives:**
  - **Coins in the plaza's bar, always in sight:** nothing spends them yet, and the bar is the plaza's way to its places.
  - **Coins on the public card:** what a player earned is theirs to show, once they can buy something others see.

## 2026-11-16 · Coins buy what a character wears [D]

- **Decision:** the coins buy what a player's 3D character wears, without locking everything, as the founder decided: the basics stay free, most accessories cost coins, and a few are earned by a rank and never sold. The server says what each player may wear, sells it, and refuses a character or a room's change that wears what the player can't (the API's contract: the account's `cosmetics`, buying on `POST /api/profile`, `locked_cosmetic`). The app shows it, in "Your character" (`architecture.md` § 3.20):
  - **What the player can't wear yet carries its lock by its name:** its price by a coin, or a padlock and the rank that earns it, and screen readers hear it after the name.
  - **It can still be picked, to try it on,** in the preview and on the player in the plaza, as any pick, with nothing sent.
  - **While the character wears it, "Save" gives way to how to get it:** "Buy for N coins" on the same button where the player's coins pay for it, with their coins over it, else how many more it takes or the rank that earns it. Once bought, it's theirs, "Save" is back on that same button, the focus still on it, and a line says to save to wear it.
  - **One press buys, with no confirmation:** the price is on the button, and the coins are earned, never paid for.
  - **The look an id gives a player who chose no character takes only a free accessory** (`CHARACTER_FREE_ACCESSORIES`, as the contract lists them), so that nobody seems to wear one they didn't get.
  - **Prices and ranks are the server's:** the app shows them and never decides them, and a server without the shop leaves everything wearable.
  - (Since 2026-11-17, the coins show from the start, a lock is a price or a padlock alone, and "Buy and wear" buys the look and saves it in one press: "Buying is simpler: buy and wear in one press, and gestures bought where they're made".)
- **Why:** a goal for the coins that the group sees, with every player able to make a character of their own from the first minute.
- **Rejected alternatives:**
  - **Everything locked:** a new player couldn't make anything of their own, and the coins would have little to buy for long.
  - **A shop of its own, a screen apart:** what's bought is worn, so it's bought where it's tried on.
  - **Locked items hidden until bought:** nobody would know what the coins are for.

## 2026-11-16 · Characters wear a head, a face, a neck and a pattern [D]

- **Decision:** the founder picked every piece of the cosmetics board: a character wears one piece on the head, one on the face, one on the neck and a pattern on the body, with one color for all of them, as the API's contract documents the key and its lists. Glasses and the scarf move to the face and the neck. New pieces come in every slot, some for coins, some for a rank, an achievement or an event, and two gestures, bow and cumbia, are sold too.
  - **No feet or legs:** the table's strip shows the characters from under their mouths up, and the portraits cut the feet off.
  - **One color for everything worn,** as the one accessory had, so a character still reads as a few colors at the strip's size.
  - **An achievement's piece names the achievement, and an event's the event,** in its lock, as a rank's names the rank.
  - **A newer server's key reads part by part,** so a piece this app doesn't draw yet never takes the whole character away.
- **Why:** a character of one's own reads at every size the table shows it, and the coins have pieces to buy for months.
- **Rejected alternatives:**
  - **Fall Guys' upper and lower halves:** our framings never show the lower half.
  - **A color per slot:** more choices than a phone's sheet holds well, and a busier character at the strip's size.

## 2026-11-16 · Gestures for coins: the sheet says where to get one

- **Decision:** the main agent's call, within the founder's decision above. The gestures' sheet shows the two sold ones after the five free ones, and one the player doesn't own carries a padlock and its price; its press sends nothing, and the sheet stays and says where to get it, in "Your character". They're bought there, under the character's choices, one press each, as a piece is. A refusal from the room for a gesture the player doesn't own, from a shop the app had out of date, opens the sheet again with that same line, and the shop is asked for again. Both gestures are poses of the avatar the plaza already draws, with no new mesh or effect, so the cumbia has no music notes.
- **Why:** the sheet is for making a gesture, so a locked one says where to get it rather than take the player away from the room; "Your character" opens only from the profile's own row, so naming the way is all the sheet can do without a new way in. A refusal comes just after the press, and the sheet is where the player was looking.
- **Rejected alternatives:**
  - **Hiding the sold gestures until bought:** nobody would know they're there, as the decision on pieces says.
  - **A notice among the plaza's for the refusal:** at a table the notices hide, and the sheet already says it.
  - **Music notes over the cumbia:** the plaza has no cheap way to draw something over an avatar but its bubbles, which hold its phrases; a new effect isn't worth two gestures.
  - **Trying a gesture on before buying it:** the preview draws one still frame per pick, and the plaza behind the profile's sheet is covered on a phone.
- (Since 2026-11-17, gestures are bought in the sheet itself, and "Your character" sells none: "Buying is simpler: buy and wear in one press, and gestures bought where they're made".)

## 2026-11-16 · The head's pieces: the accent where the board colors with it

- **Decision:** the eleven new head pieces draw as the cosmetics board draws them, in 3D and flat (`architecture.md` § 3.4). Where the board left it open, these are the main agent's calls, which the founder may still change:
  - **The accent colors what the board colors with one of the accents,** and the rest keeps its own colors: the party hat's cone, the cat's ears, the chullo, a third of the crown's flowers, the piñata's ball, the wizard's band, the graduation cap and the laurels. The vueltiao, the detective's cap and the holiday hat keep theirs whole, cane, tweed and red, since those colors are what makes them what they are; on them, the accent shows only on what else the character wears.
  - **The tallest are a little shorter than the board's,** the party hat, the piñata and the wizard's hat, so that none stands over a top hat's crown, which the portraits and the camera's framings keep in.
  - **In the plaza's own chunk, built only when worn,** rather than a chunk of their own: their code is a few KB, and what the plaza's start would have carried is building them, which now waits for someone to wear one.
- **Why:** the player's one color reads on most pieces, and the few that are a costume look like it.
- **Rejected alternatives:**
  - **An accent band on every piece:** a vueltiao or a holiday hat banded in pink stops looking like one.
  - **The pieces in a chunk of their own:** the parts are all made when the plaza starts, so a later chunk would have meant parts added after it, for a few KB.

## 2026-11-17 · The face's, the neck's and the pattern's pieces: the body draws its pattern

- **Decision:** the face's, the neck's and the pattern's pieces draw as the cosmetics board draws them, in 3D and flat, each with any head piece (`architecture.md` § 3.4). Where the board left it open, these are the main agent's calls, which the founder may still change:
  - **The accent colors** the glasses, the heart glasses, the mask's dots, the scarf, the bandana, the poncho's cloth and fringe, the stripes and the dots. The clown's nose, the mustache, the gold medal and the belly keep colors of their own whole, and so does the mask's dark, and the poncho's two stripes, yellow and red, as the board draws them. Which pieces keep only their own is one list of the plaza's (`OWN_COLORED`), which "Your character" reads to know whether the accent shows.
  - **A pattern is drawn by the body's own shader,** not as a part: the body's instances carry which pattern and its color, and the shader colors each point of the body by where it is on it, in the body's own units, as the flat drawing clips the pattern to the body's outline. It costs no geometry and no draw; the body draws with a program of its own, one more to compile as the plaza starts.
  - **The mask and the bandana are cloths laid on the body,** thin enough that the eyes stand out of the mask, showing through it smaller as the board draws them, and thick enough that their edges draw the ink line. The bandana is tied behind, and the medal's ribbon goes round the neck, so that both read from the back.
  - **The poncho's fringe is the near set's only:** the far set's avatar is some 40 px across, where a fringe is noise.
- **Why:** the board's pieces, the player's one color where they take one, and patterns that cost the plaza nothing, as the board promised.
- **Rejected alternatives:**
  - **A pattern as a part of its own,** stripes laid on the body or dots as discs: one more draw and its ink line per pattern, and geometry that fights the body's surface at a distance.
  - **The pattern in every avatar's toon:** no program more, but every part would then carry a pattern it never shows, and every pixel of theirs would look for one.
  - **A poncho of its own colors:** the chullo, its Andean sibling, takes the accent, and the board's orange is one of the accents.

## 2026-11-17 · Buying is simpler: buy and wear in one press, and gestures bought where they're made

- **Decision:** the founder tried buying on the test build and found it hard to follow, so buying changes within "Coins buy what a character wears" and replaces "Gestures for coins: the sheet says where to get one". Where everything is always for sale, as here, games sell where the player tries things on, and buying wears what's bought. So (`architecture.md` § 3.20 and § 3.26):
  - **The coins are always in sight** in "Your character", under the player's name, from the moment it opens.
  - **Two lock looks, not four:** a piece for sale shows a coin and its price, and one earned elsewhere, a rank's, an achievement's or an event's, a padlock alone, in the pills and the color swatches alike. Screen readers keep the full words of how each is had.
  - **One action at the foot, from every piece of the look the player doesn't own:** "Save" when it's all theirs; with only pieces for sale and enough coins, each by its name and price, and "Buy and wear for N coins", whose one press buys each piece in turn, then saves the character and goes back, as "Save" does; else no button, and each piece in the way by its name, with its price or how it's earned, and how many more coins the look takes. A purchase refused partway keeps what was bought, says why, and the button counts what's left.
  - **Gestures are bought in the plaza's gestures:** a sold one shows its coin and price, and pressing it shows the player's coins and "Buy for N coins" under the gestures, the focus staying on the gesture, so that a second press buys nothing; buying makes the gesture and closes the sheet, and with too few coins, it says how many more it takes. "Your character" has no gestures section.
  - **No confirmation:** coins are earned by playing, never bought, and the total and the coins are in sight.
  - **Only what the API already has:** each piece's purchase, then the profile change that saves the character.
  - **Where the issue left it open, the main agent's calls,** which the founder may still change:
    - **In the way, with too few coins,** are every piece for sale, each with its price, and the look's shortfall said once, since together they cost more than the coins even where each alone doesn't; with a piece earned elsewhere and coins enough for the rest, only the earned pieces are in the way.
    - **A gesture earned elsewhere,** pressed, and one the room refused, say the account's own line that it isn't the player's yet: no gesture is earned elsewhere today, and naming an achievement there would bring the achievements' names into the entry.
    - **"Buy" for a gesture comes in the room's parts' chunk,** which every room fetches, and the sheet opens only in a room; the coins and the lines stay with the sheet, in the entry, so that no module the entry and that chunk share moves to a chunk of its own.
- **Why:** today's flow made the player buy, then save, or lose what they paid for on Back; the same button offered the next locked piece, naming neither; a rank's piece hid the button without saying which piece; four lock looks shared one row; the coins showed only once a locked piece was picked; and gestures were bought three screens from where they're made.
- **Rejected alternatives:**
  - **A shop of its own, with a wardrobe of what the player owns:** two places to learn and a second preview, a split made for stock that rotates and sells for money.
  - **Today's flow, saving after "Buy", with a confirmation:** it fixes only the first confusion, adds a dialog, and keeps the four looks and the gestures apart.
  - **A line per piece of how many more coins it takes:** where each alone fits the coins and both together don't, no piece takes more on its own.

## 2026-11-17 · Trivia's question keeps its options' place while it's read

- **Decision:** while a question is read alone, its options' place is kept, with "Get ready…" in its middle, so that the question stays where it first shows as its options open under it, as the founder asked after it jumped up on a computer, where the phase sits in the middle of the height (`architecture.md` § 3.15). How is the main agent's call:
  - **The options themselves hold the place,** laid out as they'll open, in the player's own order, but unseen (`visibility: hidden`) and inert: the place is theirs to the pixel, a long option's second line, Spanish and a computer's two by two included, and nothing of them is seen, tapped, focused or read, on a browser without inert too. Their texts are in the question's view from its reading on, so the page holds nothing the device didn't have already. A key still answers nothing until they open, as before.
  - **They come in again as they open,** from the side, one after another, as before: the place holds still, only the tiles move in it.
  - **One who watches has their line's place kept too,** unseen with the options, and it shows as they open, as before.
- **Why:** the question is what the player reads while it's alone; it shouldn't run away from them as the options come.
- **Rejected alternatives:**
  - **The options' shape, an option's least height each, as the Daily Trivia first kept its room:** a long option's second line would still push the question up, as it pushed the Daily Trivia's, which now keeps its options' place this same way: one way for both. And the reading isn't a load: the options are there, held back by the server's clock, and breathing blocks would make it look like one.
  - **The question at the top on a computer too:** the phase in the middle of the height is the computer's look (2026-11-15, "On a computer, a game's phase sits in the middle of the height"), and what doesn't grow doesn't move in it.

## 2026-11-17 · A line that comes into a phase keeps its place from the start

- **Decision:** a line a phase says once the player acts, as Trivia's "Answer sent" and the audience's "You can change until the time runs out" under its options, and Tutti Frutti's line that says the player's category under its field, has its place kept from the phase's first showing, empty to the eye until it's said, so that nothing that shows moves as it comes (`architecture.md` § 3.13, § 3.15). It supersedes "On a computer, a game's phase sits in the middle of the height" (2026-11-15) where that let a phase that grows move up by half of what it grows: the phase still sits in the middle, and a line coming into it no longer grows it. The rule is the founder's: what shows doesn't move when something comes in, after "Answer sent" moved Trivia's question up on a computer. How is the main agent's call:
  - **The line itself holds its place,** drawn with its words but unseen (`visibility: hidden`), as the options hold theirs while the question is read (2026-11-17, "Trivia's question keeps its options' place while it's read"): the place is the line's own to the pixel, in either language and any font, and where its words wrap, as at 200%.
  - **"Answer sent" is a status that's there before it says anything,** its words coming into view in it, so that screen readers hear it as it shows, as the Daily Trivia's line is there before it says it.
  - **Only where it can come:** for one who answers, and the audience's line in the audience; one who watches never answers, and keeps no place for it, nor for a category they don't write. Tutti Frutti's line keeps the words it says before there's a category, a line of them: a category's longest name still fits that line beside them on a computer.
  - **What changes a phase's height in another way as the player acts,** as a field that gives way to a line, a button row that goes, a card that takes a longer word, or a line that quotes what the player wrote at more length than a line holds, isn't a line said in a place kept for it: each game's is its own fix, under the same rule.
- **Why:** the player's eyes are on what they act on; the screen answering them shouldn't move what they're reading. On a phone, nothing moved, since the phase sits at the top; there, the line's place keeps what's under it, the table's row, still too.
- **Rejected alternatives:**
  - **The phase held to the top on a computer:** the computer's look sits it in the middle of the height (2026-11-15), and what doesn't grow doesn't move in it.
  - **An empty line a line tall, its words written in as it's said,** as the Daily Trivia keeps its own: a line of the label's type has no line height of its own to keep without measuring the font, and the audience's line wraps at 200%, where a line's height would no longer be its place.
  - **The line drawn over the foot of the phase, out of its flow:** it would cover what's under it, the table's row on a phone, or need room kept for it all the same.

## 2026-11-17 · An answer tile keeps its mark's room in every look

- **Decision:** game-kit's answer tile keeps the room of the mark at its end in every look, marked or not, so that a pick, a vote that changes, or the reveal's marks change how a tile looks and never its size: the mark took its room from the words as it came, a long option's words went onto one more line, and on a computer, where the phase sits in the middle of the height, the question moved (`architecture.md` § 3.2). The rule is the founder's: what shows doesn't move when something comes in. How is the main agent's call:
  - **The room is kept, empty, where there's no mark,** as wide as a mark and its gap, in Trivia's question and reveal and in the Daily Trivia alike, which share the tile.
  - **Every option's words wrap a little sooner,** by a mark's width, the same in every look, so that a tile's height is set by its words from the start.
- **Why:** the player's eyes are on the option they pick; picking it shouldn't move it, or the question over it.
- **Rejected alternatives:**
  - **The mark drawn over the tile's padding, out of the words' flow:** the padding at the tile's end is narrower than a mark, so the mark would cover the words' last letters, or the padding would grow to a mark's width in every tile, which is the same room kept, less plainly.
  - **The mark under the words, or beside the letter:** under them, it would grow the tile it marks; beside the letter, it would take the same room from the words, only at the start.

## 2026-11-17 · What a phase swaps as the player acts keeps the larger's place

- **Decision:** Rate's writing, 21's hand, the Impostor's clues and Hidden Word's turn hold still as the player acts, under the founder's rule that nothing jumps (2026-11-17, "A line that comes into a phase keeps its place from the start"): what comes in has its place kept from the start, what goes leaves its place behind, and what swaps keeps the larger of the two, each kept unseen (`visibility: hidden`) and, where it holds a control, out of reach (`inert`), so that the place is its own to the pixel in either language (`architecture.md` § 3.9, § 3.12, § 3.14, § 3.17). How is the main agent's call:
  - **Rate, writing:** "Your but: “…”" keeps two lines' place from the start, unseen until the but is in: the most a but's longest length (`RATE_BUT`) takes in a phone's column, where a computer's takes one, but for a run of letters with no space. Its words are what the room keeps, so its place can't follow the field as the player types without moving what's under it while they type.
  - **21, a hand:** Hit and Stand keep their place while the hand is played, kept unseen once it's done, with how it stands over them, and with no place for the focus to come back to. A 21's cheer, on the deal or by a hit, shows over how the hand stands, in that place, rather than over the cards: on a hit to 21 it moved the cards down by its height.
  - **The Impostor, the clues:** for one who gives clues this round, the field and whose turn it is share one place, the field itself kept, with its words, with no draft and no focus, and whose turn it is kept on the player's own, the host's skip with it. The first-time tip over the field keeps its room from the player's first turn to the round's end, rather than to their turn's. On a computer, a card's line under the name is as tall as a clue's, and "Writing…" shows only where a card has no clue yet, as "The Impostor on a computer" (2026-11-15) decided, "where a card would otherwise be empty": the cards had drawn it under the clues from the second lap, a line that came and went with every turn. A card with clues says whose turn it is by its ring, and by its words to screen readers.
  - **Hidden Word, a turn:** what the player's turn says, or in the audience what their vote says, the words already risked, and, while the audience's seat plays the word, the audience's line, each keep their place from the word's start. "Risk the word", the words already risked and the audience's line keep theirs on a computer alone: there, the turn sits in the middle of what the keys leave; a phone's turn sits at the top, where they move nothing over them, and it's short of room under the strip, its own turn scrolling already with a word of two lines.
- **Why:** the founder's rule, after Rate's line, 21's Hit and Stand, the Impostor's field and Hidden Word's help moved their phases up to 56 px on a computer as the player acted. Keeping the place in the markup holds it in any font and language, with no script, as the lines of 2026-11-17 do.
- **Rejected alternatives:**
  - **A script that keeps the tallest the phase has been:** it holds what goes, never what comes, and measures on every change.
  - **Rate's line cut to one line with an ellipsis:** it's the one place the whole but shows at once, since the field scrolls it.
  - **21's cheer's place kept over the cards:** 40 px more over every hand, which would push Hit and Stand toward a phone's fold, for a cheer few hands have.
  - **"Writing…" kept under the clues from the second lap, its line's place kept on every card:** an empty line under every card for what the ring says.
  - **Hidden Word's "Risk the word", words tried and audience's line kept on a phone too:** nothing over them moves there as they come and go, and the turn would lose up to a row and two lines of room, which on the player's own turn would scroll its help out of sight. There, as the first word tried or the audience's line comes, only what shows under it moves down by its line: one who watches's line, and the words tried as the audience's line comes over them.

## 2026-11-17 · The entry carries one language's texts, and the screens the first one doesn't show come later

- **Decision:** the entry carries no language's texts. Each language's is a chunk of its own: the page asks for the player's as it starts, and the first screen waits for it under the splash; another language's comes as the player picks it. The table's games and the account screen's parts come as chunks of their own too, so that the entry has its margin back: 239.97 KB brotli of its 250, the larger language's texts counted (`architecture.md` § 4, § 7.35). The founder asked for the margin; how is the main agent's call, which the founder may still change:
  - **The first screen waits under the splash** for its language's texts, rather than showing English first, or keys: the splash is the look until the first screen anyway, so nothing blank, and no text of another language, ever shows. The texts are asked for as soon as the entry's module runs, before it sets the rest of the page up, so that their fetch overlaps that work.
  - **Asked again until they come:** a second after the first failure, twice as long after each, at most 8 s. Nothing of the first screen can show without them, and the splash says the page is loading meanwhile, as it does while any of the entry's files come.
  - **A switch keeps the language on screen until the new one's texts come,** then switches every text at once, as before, and only then remembers it on the device. If they can't come, a line under the switch says so in the language on screen, with "Try again", which asks for them again, as picking the language again does. The switch's radios keep the language on screen checked meanwhile, and the sheet it's in says it's busy to screen readers.
  - **Each language's own name is apart from its texts,** a locale file each (`packages/core/src/i18n/names/`), as a game's name is apart from its texts, so that a switch names both languages with one's texts there.
  - **The tests and the build's tools read both languages' texts at once** (`dictionaries.ts`), which the app never imports: `npm run check:size` fails if any language's texts load with the entry, and counts the larger language's as part of it.
  - **The screens moved are the biggest the first screen doesn't show,** by the measurement: the table's games before one starts, its choice and a game's lobby, fetched once the player is in a room or at the table, the table's shape standing for them, which their own wait carries on, before the panel's first paint; and the account screen's parts but who the player is, fetched as it opens, while the account loads, under the account's shape. Each says it couldn't connect where its code can't come, with "Try again".
- **What it costs:** on a slowed phone on a slow network, the first screen comes about 0.25 s later, still within its budget: the texts take one more round trip once the entry's files are in (`architecture.md` § 7.35). Only the page naming them for the browser to fetch with the entry's files would take it back, and the page can't know the player's language before any of the entry's script runs: a module script of its own in the page doesn't, since the build bundles every module script of the page into the one entry, and anything else is a build step of our own. **[D]** The founder took the 0.25 s for the margin (2026-11-17): it's the first cold load's alone, since the texts are cached after it.
- **Why:** the entry had 0.64 KB to spare, and the next threshold adds screens and texts in both languages. A player reads one language, so the entry carried 16 KB of texts of which one language's went unread, and screens that only open later.
- **Rejected alternatives:**
  - **English in the entry, and Spanish as a chunk:** a Spanish player would wait for what an English one doesn't, and the entry would still carry texts they never read.
  - **The first screen in English while the player's texts come:** it shows another language's texts, which a player of the other language reads as the wrong app.
  - **Each language's texts split by screen:** each screen would wait for its texts as well as its code, a bigger change than the margin needs now; it's what could go next (`architecture.md` § 6). (Amended on 2026-12-13: each language's texts are now split in two, the first screen's and the rest, which come with the first screen fetched after it that shows them, "The texts the first screen doesn't show come after it".)
  - **The first screen's texts in the page's HTML:** the page is the same for every language, and Discord's CSP refuses an inline script to pick them.

## 2026-11-17 · Rate's idea keeps a place that holds whatever idea comes

- **Decision:** in Rate's writing, the idea under "Another idea" has a place of its own from the phase's first showing: a card's padding around three lines of its words on a phone, and two on a computer, whose wider column holds in two what a phone's holds in three. The card sits at the place's top, as tall as its words, and grows into it as a longer idea comes; an idea longer than the place shows its first lines with an ellipsis, its whole words read by a screen reader and put into the field as the player takes it (`architecture.md` § 3.14). "Another idea" brings an idea the app can't know the length of ahead, and the phase moved as it came, 9 px on a computer and 29 px on a phone, against the founder's rule that nothing jumps (2026-11-17, "What a phase swaps as the player acts keeps the larger's place"). How is the main agent's call:
  - **No longest idea is counted on:** the API's contract documents none, so the place holds whatever comes rather than whatever length is guessed for it. Its lines hold an idea as long as a but's longest length (`RATE_BUT`), what the field sends as it is: three in a phone's column, a 360 px phone's too, and two in a computer's, a run of letters with no space included.
  - **The room is lines of the card's own type,** unseen, under each other, so that the place is the card's to the pixel in either language and any font, as "Your but" keeps its two lines.
- **Why:** the idea is what the player reads as it changes; the screen answering "Another idea" shouldn't move "Another idea", or what's around it.
- **Rejected alternatives:**
  - **A place as tall as the longest idea:** the contract documents no longest one, and a length guessed from what ideas look like is a number of the server's the app can't know.
  - **The idea's words drawn smaller to fit the place:** a script that measures on every idea, and words under the type scale's smallest for a long one, or cut all the same past it.
  - **What's under the idea held at the phase's foot:** on a computer the phase sits in the middle of the height, so anything that grows in it moves it, whatever stays under it.
  - **The place growing past its lines with a longer idea:** the phase would move again with an idea the place doesn't hold, and the contract doesn't say there's none.

## 2026-11-17 · The plaza opens the gaps a body fits through

- **Decision:** where the plaza's drawing leaves room for a character, a character passes, as the founder found between the fountain and the bench beside it, and between the orange tree and the mast by the left lawn, which the walkable grid had closed (`architecture.md` § 3.4). How is the main agent's call:
  - **Each prop's footprint is what it draws at a character's height, and no more:** the least, to the centimetre, that keeps out of its meshes both a body keeping the clearance from it, as its outline is from its feet to the top of its head, and the ball rolling against it. A test builds each prop and checks its footprint against what it draws. The fountain's comes in to its rim's lip, the bench's to its seat, legs and back, and a post's to its foot; a pot's grows to the bush that spills over its rim.
  - **A tree keeps more than its trunk:** its lowest leaves hang down to a character's head, so a footprint of its trunk alone would walk heads into them. It keeps 0.6 m round it, what the plaza's smallest tree needs; a bigger tree's leaves hang higher, and need less.
  - **Finer cells, 0.2 m rather than 0.35:** a grid of cells loses up to a cell's diagonal across a gap, depending on which way it runs and where it falls on the cells, and the gap by the fountain has 0.3 m to spare beyond the body. The longest search across the plaza takes 2.9 ms on a phone six times slower, from 1.3, within the two a frame the crowd allows; the grid is built quicker than before, each obstacle looking only at the cells in the box round it.
  - **A box's clearance is rounded at its corners,** as a circle's is: it kept a square corner, reaching about 1.4 times the clearance out diagonally, which by itself closed the gap at the bench's corner.
- **Why:** the founder saw room for a character and the plaza refused it. Footprints matched to the drawing keep anyone from walking into a prop, and cells fine enough keep every gap with room to spare open, wherever it is.
- **Rejected alternatives:**
  - **Footprints alone, on the 0.35 m cells:** the two gaps open, by where they happen to fall on the cells; a gap like them a few centimetres over would not.
  - **A tree's trunk as its footprint:** a character standing by it would have its head in its lowest leaves.
  - **Hats counted in a character's height:** a top hat or a straw hat's brim brushes a tree's lowest leaves near its trunk; counting them would close the gap by the orange tree again.

## 2026-11-17 · The soak counts what the plaza holds, not what it has shown

- **Decision:** `npm run check:perf` counts the 3D plaza's WebGL textures and geometries once it has drawn its whole scene, nothing culled for being out of the camera's sight (`tools/perf/probe.ts`, `readWebGL`). three.js puts a geometry or a texture on the graphics card only when it first draws it, and the fountain comes into sight only from some framings, which a busy machine may pass through without drawing a frame: when the soak first saw it after its first count, it read the fountain's water, its ripple and its jet as a leak (`architecture.md` § 7.36). The ticket left the way open; it's the main agent's call.
- **Why:** the check fails on a leak, before every merge, and a count that hung on the frames a busy machine drew failed merges that had leaked nothing. Drawn whole, the count is of what the plaza's scene holds, and of anything put on the graphics card outside it, which is where a leak shows: the leak made on purpose still fails it.
- **Rejected alternatives:**
  - **One more round of the soak before the first count:** every view the soak passes through already comes before it; whether a frame is drawn while the fountain is in sight is still up to the machine.
  - **Counting only what three.js holds that the scene no longer reaches,** with a hook on where three.js registers each one from the page's start: it finds what leaked out of the scene, but not a scene that grows, and reaches into three.js's own bookkeeping.
  - **Hidden objects drawn too:** hiding is the plaza's own choice, and showing a hidden group can bring in a light, which changes every material's program; nothing hidden came or went between the counts in the runs.

## 2026-11-17 · The Zapping's card beats within its place

- **Decision:** the spin's card, which beats to 1.25 times its size as the wheel lands, leaves a tenth of its place's width free on each side, what the beat grows, so that at the beat's peak it fills its place and never goes past it (`architecture.md` § 3.19). It leaves that room whether it beats or not, so that the card is one width in every case. The rule is the founder's: the beat shows whole, and nothing around it moves. How is the main agent's call.
- **Why:** the card was as wide as its place, a phone's column or, on a computer, the column's part beside the wheel, and its beat grew it an eighth of its width past each side, where the phase's own scroll cut it, and on a phone the screen's edges.
- **What it costs:** the card is a fifth narrower at rest. On a phone, the longest names, as Rate's in Spanish, take two lines, and the card is that much taller through the whole spin, since it's as tall as its longest name.
- **Rejected alternatives:**
  - **A smaller beat:** a phone leaves the card 16 px on each side, room for a beat to 1.09 times its size, which hardly reads; the production client's is 1.25.
  - **Nothing that clips it:** the spin scrolls on its own where it's taller than its place, and a scroll one way clips the other; on a phone, the screen's edges would still cut it.
  - **The room only while it beats:** the card would narrow as it lands, which moves it and what it holds.

## 2026-11-17 · The interface's size, a setting over its own scale

- **Decision:** the settings have an "Interface size" of their own, which grows the whole interface over the size it draws at by itself: 100%, 125%, 150%, 175% or 200%, which the device keeps (`architecture.md` § 3.11, § 3.25). On a computer's screen bigger than 1280×720, the interface's own scale is worked out from the page's size in CSS pixels, which the browser's zoom shrinks: zoomed in, the page laid out smaller and the scale shrank by as much, so that at 1920×1080 the zoom changed nothing until 150%, and at 200% drew the text a third bigger, not twice. `architecture.md` names page zoom as the way to enlarge text (WCAG 1.4.4). How is the main agent's call, which the founder may still change:
  - **A share of the interface's own size, times the scale it draws at by itself:** 200% at 1920×1080 draws it three times bigger, twice its own 1.5. (Amended on 2026-11-18: 2.666 times, twice its own 1.333, "On a big screen, the interface draws a ninth smaller".)
  - **The layout the page lays out at:** the screen's size divided by the scale, and a phone's where that's under a computer's least, 960×520, as the browser's zoom does: at 1920×1080, from 150%, and at 200% the page lays out at 640×360, as a browser at 200% lays out a 1280×720 screen. (Amended on 2026-11-18: from 175%, and at 200% at 720×405, as a browser at 200% lays out a 1440×810 screen, "On a big screen, the interface draws a ninth smaller".)
  - **Never laid out under 320×360 CSS pixels,** as wide as WCAG's reflow asks and as tall as a computer's screen at 200% zoom, both of which the accessibility check plays: on a phone, or in a small window, it grows only as far as that, which a line under the choices says, and a page already smaller keeps its size.
  - **Offered only where the browser draws the page's zoom as the standard says,** as the scale itself is: elsewhere it couldn't change anything.
  - **A short page said on the page's root, not asked by media queries:** the page lays out at a height its screen doesn't have, which a media query, answered for the screen, can't see. The three that asked how short the screen is, the room's panel's cards at 700 px and the plaza's tip at 500, ask the root instead (`data-short`), which the page's layout writes from the heights it lists, and a test fails on any media query on a width or a height.
  - **The choices as shares in the language's own way of writing them,** "125%" or "125 %", which need no texts of their own.
  - **The accessibility check plays every state at 1920×1080 at 200%** too, and reads it as its zoomed walks read a page at 200%: no rule broken, the page no wider than the screen, and every control whole. The keyboard's and a controller's walks there, in a phone's layout turned sideways, wait for what they find to be fixed in a ticket of its own: they find the same on a page that size at the browser's 200%, which the check never walked by them.
- **Why:** no value the browser's zoom leaves alone gives the page's own size on every browser the app runs in. Chromium's pixel ratio grows with the zoom, but holds the system's display scale too, which nothing tells apart; Firefox's screen size shrinks with the zoom; Safari's pixel ratio doesn't follow it; and the screen isn't the page, which a window or Discord's frame makes smaller. A setting does the same everywhere, in Discord too, whose own zoom is the browser's.
- **Rejected alternatives:**
  - **The scale from the screen's size,** which Chromium and Safari keep as the zoom changes: Firefox's follows the zoom, and a window smaller than the screen, as Discord's on a laptop, would lay out as a phone's.
  - **The zoom read from the pixel ratio:** it holds the system's display scale too, and Safari's doesn't follow the zoom.
  - **The setting stopping where a computer's layout still fits:** at 1920×1080, about 1.38 times, short of twice the text (1.5 times since 2026-11-18).
  - **Container queries for the short page:** the old iPhone's Safari, a reference device, has none, and would lose the short page's layout.

## 2026-11-17 · Hidden Word's turn order takes the focus while it scrolls

- **Decision:** where Hidden Word's turn order is wider than its row, as twelve on a phone, it keeps scrolling sideways to keep the turn's seat in its middle, and while it scrolls it takes the focus itself, as a part that scrolls with nothing to press in it does (`reachWhileScrolling`, `architecture.md` § 3.12, § 8): Tab and the d-pad reach it after the header, and the arrows and the d-pad scroll it. Axe-core marked it serious (`scrollable-region-focusable`): the keyboard and the d-pad couldn't reach who sat at its ends. The issue left the way open, a row they reach or a layout that never scrolls; this is the main agent's call, which the founder may still change.
- **Why:** it costs no height, and the turn's place on a phone has none to spare. A row that fits still takes no focus, so a computer, and a phone with fewer at the word, walk as before.
- **Rejected alternatives:**
  - **The seats in as few rows as hold them, never scrolling:** twelve on a phone fit in two rows of six, each seat 56 px, but the turn order grew from 76 px to 151, and nine to 169. With the 3D plaza's band at 390×844, the phase then scrolled 33 px on the player's own turn with twelve and 51 with nine, its help line cut, where nothing scrolled before: one scroll swapped for another, which the phase would then have taken the focus for.
  - **The next few seats and a count of the rest:** a single row that never scrolls, but who already played this lap would no longer show, and the row would move on by a seat every turn.

## 2026-11-17 · A card that beats as wide as its place beats within it

- **Decision:** a card as wide as its place that beats as it shows, Trivia's "Double points!", Rate's highlights at a round's result and Tutti Frutti's, leaves free on each side what its beat grows, so that at the beat's peak it fills its place and never goes past it (game-kit's `Pop`, `within`; `architecture.md` § 3.2). It leaves that room whether it beats or not, so that the card is one width with less motion too. The rule is the founder's: the beat shows whole, and nothing around it moves. How is the main agent's call: the Zapping's card's way (2026-11-17, "The Zapping's card beats within its place"), in game-kit, so that a card that beats so takes it with one word, and the room's share is one function (`roomToPop`), which the Zapping's card reads too.
- **Why:** each card was as wide as its place, and its beat grew it past the place's sides, where the phase's own scroll cut it: Trivia's by up to 18 px a side, Rate's by up to 7 and Tutti Frutti's by up to 12, and each grew the phase something to scroll sideways while it beat.
- **What it costs:** each card is narrower at rest by what its beat grows: Trivia's by 11%, Rate's by 9% and Tutti Frutti's by 13%. A long quote or answer may take one more line, and its card is that much taller.
- **Rejected alternatives:**
  - **Smaller beats:** a phone leaves each card 16 px on each side, and a computer 32 px beside a card twice as wide, room for a beat to about 1.09 times its size at most; the beats are the production client's.
  - **Room for only what the place's sides leave short,** the phase's padding counted: the card would depend on the padding of whatever holds it, a phone's, a computer's or a round's of the Zapping, and break as one changes.
  - **Every beat leaving that room:** the others are narrower than their place, or sit in a line of text, and show whole as they are; the room would only narrow them.

## 2026-11-17 · A card that beats within its place keeps room over and under it too

- **Decision:** a card that beats within its place (game-kit's `Pop`, `within`; 2026-11-17, "A card that beats as wide as its place beats within it") keeps over and under it what its beat grows its height, as it leaves at its sides what the beat grows its width, so that at the beat's peak it fills its place top to foot and nothing cuts it or draws over it (`architecture.md` § 3.2). The room follows the card's height as the browser lays it out (`popGrowth`, a twentieth of it each way for Rate's beat to 1.1, rounded up to a whole pixel), read with `ui`'s one way to read a height (`borderHeight`): as the page is laid out, before the frame that first shows the card is drawn, and again only as its height changes, never as it beats. It's there whether it beats or not, with less motion too. It covers Rate's highlights at a round's result, where it was found, and Trivia's "Double points!" and Tutti Frutti's highlights, which beat within their place too. The rule is the founder's: nothing jumps, and nothing is cut. How is the main agent's call.
- **Why:** Rate's highlights beat at once, each to 1.1 times its size, which grows its height a twentieth over its top and as much under its foot: the card under drew over the foot of the one above, and the first went past the phase's top, where the phase's own scroll cut it. The taller the card, the more, and its height has no bound a CSS length could keep room for: a long but, a long name, Spanish, a narrow phone or a zoom each take more lines. With the API's longest buts and names, the card under drew 7 px over the one above on a phone, and at 200% zoom, where a card is 400 px tall, 33 px, the first cut 15 px at its top. CSS has no length that follows an element's own height (a margin's or a padding's percentages are of its place's width), so the room is read.
- **What it costs:** each card stands further from what's over and under it, at rest too, by what its beat grows: Rate's highlights 18 px apart rather than 8 at 1280×720 and on a phone, the first 5 px lower, 24 px apart with the longest buts and names on a phone, and 48 px at 200% zoom; Trivia's "Double points!" and Tutti Frutti's highlight 3 or 4 px further from what's over and under them. One resize observer on each such card while it shows.
- **Rejected alternatives:**
  - **The beats one after another,** so that two never peak together: alone, the first still goes past the phase's top, and each card still grows over the one at rest beside it once its twentieth is more than the 8 px between them, at 160 px tall, which a zoom passes.
  - **A fixed room for the tallest card the API's longest but makes:** it holds at the heights measured, not at every height a card can take, as a zoom or a narrower screen's; and short cards would stand as far apart as the longest.
  - **The card drawn smaller at rest, at its place's size at the peak:** CSS alone, but every word on it would be drawn smaller than the theme's type.
  - **A measure once as the card shows:** a phone turned, or the browser's text size changed, would keep the room of a height the card no longer has; the observer reads again only as the height changes, never every frame, and doesn't hold the first frame's task to lay the page out, as a read as it mounts would.

## 2026-11-17 · A layer gives the focus back to what shows

- **Decision:** a layer that closes onto a control that no longer shows, as one a page turning from a computer's layout to a phone's leaves out, gives the focus to the control that shows nearest it, so that the keyboard and a controller go on from there rather than from nowhere (`architecture.md` § 3.25). Every sheet and dialog of `ui`'s does, and the Daily Trivia's screen, from the one place that gives the focus back (`holdFocus`). How is the main agent's call:
  - **Nearest in the page, not on the screen:** the closest part of the page around it that holds a control that shows, and in it the control after it in the page's order, as Tab would go on from it, or else the last one before it.
  - **Only while nothing else took the focus meanwhile,** as another layer opening, and never a control of the layer that closes.
- **Why:** a control that doesn't show takes no focus, and the focus fell to the page itself, from which Tab starts at the page's top and the d-pad at the screen's edge. The founder's rule is one app that adapts, the same controls in either layout, so such a control is the exception, and the net under it is shared rather than wired per screen. The Daily Trivia's chip, where it was found, is already one control in both layouts.
- **Rejected alternatives:**
  - **A twin named for each control a layout leaves out:** wiring for each screen, for a case the one-app rule keeps rare.
  - **The nearest control on the screen, by distance:** a control that doesn't show has no place on the screen to measure from.
  - **The page's first control:** as far from where the player was as the page itself.

## 2026-11-17 · The host's strip names its games, on a tray, with arrows where it scrolls

- **Decision:** the host's strip of games over the lobby reads as something to press: its squares on a tray in the world's light glass, as the lobby's other controls are, each drawn as a key, and each game's name under its square, at most two lines in the theme's smallest type. Where it scrolls sideways, as on a phone, an arrow at each end with more that way moves it by a page (`architecture.md` § 3.8). It replaces the call of each game's picture alone, with no words ("The host changes the game from a strip over its lobby", 2026-11-16). The founder asked for it, worried that a player wouldn't know the strip changes the game; which names, and how, is the main agent's call:
  - **Every game's name, under its square, in two lines,** of the options tried on a phone and a computer in Spanish, the longer language: no names; the pick's name alone; every name under its square in one line; in two; over the square; and no names with "Change game" over the strip.
  - **Every square in the pick's height,** so that the names sit on one line and the strip keeps its height whichever game is picked: nothing moves as the pick changes.
  - **The arrows are a pointer's:** Tab and the d-pad go along the squares, each scrolling into sight clear of the arrows, so the arrows stay out of the Tab order and away from screen readers.
- **Why:** a row of pictures reads as decoration to a player who doesn't know the games yet; with its name under each, it's a list of games to pick from, and the tray and the keys make each one something to press. The arrows say that it goes on past its ends, where a swipe was the only sign.
- **What it costs:** the strip is about 47 px taller on a phone and a computer, which moves the lobby down: on a short phone, as at 360×640, its last option goes under its foot sooner, where the lobby scrolls. In Spanish, the night's awards' name is cut short at its second line on a phone.
- **Rejected alternatives:**
  - **No names:** the pictures alone are new to a new player, which is the worry.
  - **The pick's name alone:** the lobby's heading says it right under the strip, in its largest words.
  - **The names in one line:** most Spanish names would be cut short.
  - **The names over the squares:** on a 52 px square, they'd be smaller than the theme's smallest type, and they'd cover the scene.
  - **"Change game" over the strip, with no names:** it says what the strip does, but not which games it has, for a line as tall.
  - **The arrows in the Tab order:** they'd do what Tab and the d-pad already do along the squares, two more stops on every pass.

## 2026-11-17 · The plaza's table is lower, so it hides less of who sits behind it

- **Decision:** the table's top stands 0.44 m high rather than 0.56, as the founder asked after it covered those seated behind it almost whole, so that they looked small (`architecture.md` § 3.4). Everything on it and round it reads its height from its one value (`TABLE.top`), so its props, its cloths, every dressing, the lamp's pool and the boxes a tap and the close-up go by came down with it. How low is the main agent's call:
  - **0.44 m, of the three tried, 0.48, 0.44 and 0.40:** from the strip's camera, the lowest that looks at the whole row, as the band does, those seated show whole from below their mouths up, the line to the foot of their mouth 9 cm over the top, where 0.56 covered their mouths and 0.48 cleared them by 5. From the plaza's camera, higher, they show from about their middle up. The close-up still frames them over the top's edge, their feet just under it on a phone.
  - **A test holds it:** the line from the strip's camera to every point of a seated face, the foot of the mouth included, keeps 5 cm over the top and what stands on it, as the close-up keeps it for their breath and lean.
  - **Trivia's buzzer on the plain table is boxed as its dome draws it,** 0.36 m across and 0.23 m high rather than 0.44 and 0.25: on the lower top, its box was what hid the ground just behind the table's middle from a phone's camera by its right arm, and a tap there opened the table rather than walking. Its base, 4 cm wider, stands 6 cm high, within a tap's margin.
- **Why:** the table is where the players are; the plaza is about seeing them.
- **Rejected alternatives:**
  - **0.48 m:** the smallest step, but the mouths of those in the middle of the row clear the top by just the 5 cm a breath and a lean take.
  - **0.40 m:** more of them shows, but the top comes down to a quarter of their height, and on a phone's close-up their poufs show over it: it reads as a low counter they stand behind more than a table they sit at.
  - **The seats raised instead:** they'd sit over their poufs, and the strip's and the close-up's framings, set for where they sit, would all move.

## 2026-11-17 · `ui` says its modules have no side effects, but its components'

- **Decision:** `ui` tells the bundler that none of its modules does anything as it's imported but its components and styles (`"sideEffects": ["**/*.css", "**/*.svelte"]` in its `package.json`), as `protocol` and `core` say it of all theirs. A chunk that imports one thing from its barrel then brings only what it uses: the entry is 7.43 KB lighter, 241.19 to 233.76 KB brotli, and no game's first load moves by more than 0.04 KB (`architecture.md` § 6, § 7.37). Which packages say it is the main agent's call:
  - **`ui`, whose barrel the entry and every screen import,** and none of whose modules does anything at import but a component, which brings its style and registers the events it listens for.
  - **Not `game-kit` yet,** though the same holds of its modules: its flag, measured with `ui`'s, would leave each game only what it uses, eight games' first loads 6.4 to 27.8 KB lighter, but as the pieces each set of games shares, each file compressed on its own. The Impostor, which uses almost all of it, would fetch 47 files rather than 26 and 4.30 KB more, 70.01 to 74.31 KB, and a night of several games more than before, the Impostor, Trivia and Rate together 100.22 to 110.88 KB. Through Discord's proxy, a cheap phone pays for each request, so `game-kit` says it once its pieces are grouped as well, so that each game's first load shrinks without more requests.
  - **Not the games, the plaza or the platforms:** none of their modules does anything at import either, but saying so moved no load by more than a build's noise.
- **Why:** the entry is the budget every player waits on, and it had 8.81 KB to spare as the next threshold adds what characters wear.
- **Rejected alternatives:**
  - **`ui` and `game-kit` together now:** eight games' first loads much lighter, but the Impostor's and a night's heavier, in more requests.
  - **Every workspace package:** the same loads, and one more promise that only holds while nobody adds a module that does something as it's imported.
  - **`false` outright:** it builds the same, since the bundler keeps a style a component imports anyway, but it says what isn't true of a component.
  - **Marking each top-level call pure (`/* @__PURE__ */`):** what a barrel brought were whole components, which a mark on a call doesn't drop, and `protocol`'s readers already drop where unused.

## 2026-11-17 · What sat the player at a table takes the focus back as they come back

- **Decision:** what had the focus as the player sat at a table, Play or the 2D plaza's "Sit at the game table", takes it back as they come back to the plaza, once the plaza is within reach again and while nothing else has it, as a layer gives it back to what opened it; Play in its new self, since the bar is drawn anew (`architecture.md` § 3.6). It's the main agent's call, made fixing Friends closing onto nothing after the server refused Play's room.
- **Why:** the plaza's controls give the focus up as the table opens, so at the table nothing has it, and Friends, opening there to say why Play's room was refused, had nothing to give it back to. The table took it from Play, so the table gives it back. It holds for every way back from a table, which all left the focus on nothing.
- **What it costs:** after "Back to the plaza", Escape or B, the focus is on Play, ringed for the keyboard and a controller, where it was on nothing. Enter and A press Play either way.
- **Rejected alternatives:**
  - **Friends told what to give the focus back to,** as it opens by itself for Play's refusal: it would need to know which way in failed, and what pressed it, for one of the ways back from a table.
  - **The shared return (`holdFocus`) falling back on something:** what it holds is the page itself, and Play is gone from the page by then, so it has nothing to go on.
  - **Friends opening only once the player is back in the plaza:** the focus would still be on nothing as it opens.

## 2026-11-18 · On a big screen, the interface draws a ninth smaller [D]

- **Decision:** on a big computer's screen, the interface draws about a tenth smaller than it did, and never more than a fifth smaller **[D]**: the founder found it a little too big there, where some screens needed a scroll, as a lobby on a 1640×1080 page. It amends "On a big screen, the interface scales with it, by the page's zoom" (2026-11-15, `architecture.md` § 3.25). How much is the main agent's call, which the founder may still change:
  - **A big screen lays out at no less than 1440×810 CSS pixels,** rather than the 1280×720 the screens are designed at: the scale is `min(width / 1440, height / 810)`, a ninth smaller wherever it grows: 1600×900 about 1.11 times, 1640×1080 1.138, 1920×1080 1.333, 2560×1440 1.777 and 3840×2160 2.666. A page up to 1440×810 either way lays out at its own size, as one up to 1280×720 did, and a computer's layout still starts at 960×520, where the screens still work.
  - **It grows no more than on a 3840×2160 screen,** as before: 2.666 times there, so that a bigger screen draws it a ninth smaller too.
  - **The interface's size in the settings multiplies the new scale as it did the old:** at 200%, the text is still twice its own size, 2.666 times at 1920×1080, laid out as a phone's at 720×405; and at 1920×1080 the page keeps a computer's layout up to 150%, at 960×540, where it took a phone's from 150% before.
  - **The screens are still designed at 1280×720, and the theme's sizes stay as they are:** laid out at 1440×810, the screens have more room around them, as on a 1440×900 screen, which lays out at its own size.
- **Why:** 1440×810 keeps the design's 16:9 shape, an eighth bigger than 1280×720 either way, which draws everything a ninth smaller, about 11%: the tenth the founder asked for, well inside the fifth at most. One number moves, the size the page grows past, and every scale follows it.
- **Rejected alternatives:**
  - **A tenth exactly, 1422.2×800:** a width that's no whole number of pixels, for no difference anyone would see beside a ninth.
  - **A fifth, 1600×900:** the most the founder allowed, which would draw a 1920×1080 screen at 1.2 times, close to the small page in a big sky the scale was made to avoid.
  - **The theme's sizes a tenth smaller:** every size in the components and the games would change at 1280×720 and on a phone too, which nobody asked for.
  - **The most it grows kept at 3:** a screen past 3840×2160, as 5120×2880, would draw it as big as before.

## 2026-11-18 · The card after a game stands at the foot of a computer's column

- **Decision:** at a table beside a computer's column of the plaza, the card after a game shows over the column, at its foot, as wide as the column within the closer inset its buttons keep, rather than at the top of the screen, centered, where it covered the table's strip of games and a game's end's head. Everywhere else it stays at the top of the screen, which on a phone is over the plaza's strip. It moves between the two on the views' move (`architecture.md` § 3.20). It's the main agent's call, made fixing the card covering the strip on a computer.
- **Why:**
  - **On a computer's table,** the panel beside the column holds controls from its top to its foot: the strip of games and the lobby's Start, or a game's head and its end's actions. The column's top holds the table's buttons, and during a game the room's mark and the audience's counter under them. Its foot holds nothing but the plaza, and the column is the screen's height, so the card always fits there.
  - **On a phone,** the strip is a third of the screen's height, the table's buttons along its top and the table's players under them, whom the plaza cheers at a game's end. At its top, the card covers the buttons as before and stays over the strip; lower, it covers the players, or reaches the panel.
  - **One rule, read from the layout as the plaza's place is:** over the plaza where it shows beside the table, and the screen's top otherwise; a phone's strip is at the top already, and a computer's column has its foot free.
- **What it costs:**
  - On a computer's table, the card shows at the screen's bottom left, where the production client's never did.
  - With no plaza beside the table (hidden, from the room's audience, or without the 3D plaza), the table takes the whole screen and nothing on it is free at every size: the card stays at the top, over the top of the table's strip or a game's head, as before.
  - On a phone turned sideways, the strip is shorter than a card with more than its XP and its bar, which reaches the panel's strip of games wherever it goes, as before.
- **Rejected alternatives:**
  - **Within the table's panel, under its strip:** it covers the lobby's own controls, and at a game's end there's no strip, so it covers the end's head; and the panel scrolls, so the card would need a place in it, moving what's under it.
  - **At the foot of the plaza beside the table on a phone too:** on a phone that's the strip's foot, over the table's players, and turned sideways the strip is too short for the card.
  - **At the column's top, under its buttons:** during a game it covers the room's mark and the audience's counter under them, and it would copy the buttons' height.
  - **At the column's top, over its buttons, as on a phone:** it covers the way back, the gestures and the eye, which a computer's column has room to leave clear.

## 2026-11-18 · The table's moments end in slapstick: the plaza's stunts [D]

- **Decision [D]:** the founder's go, so that the table's moments are worth clipping and sharing, as party games' best clips are a character's comic failure and the table's reaction: the games' moments ask the plaza for short slapstick stunts, each picked by the founder. A launch into the fountain or onto its rim (the Impostor), blown back off one's pouf, scorched (Hidden Word's balloon in the face, Trivia's lightning), floated by a balloon (Hidden Word's word), and dizzy (first the ball, whoever it rolled into; after trying it, the founder moved it to the night's consolation prize, the last of the night's punishment, dizzy as their award is revealed, since kicking the ball around with friends left everyone dizzy all the time). They look physical without being physics: springs, arcs and squash, no physics engine and no new dependency, and a moment lasts no longer for them (`architecture.md` § 3.2, § 3.4).
- **How it's built,** the main agent's calls within it:
  - **A stunt is data a game names:** which one, from a closed list, whom it's for, and for a launch, where to, with its end-of-round moment or on its own as its news comes. The plaza alone decides how it moves and sounds, so a game that adds one touches only its own files, and the client carries it as it carries a reaction.
  - **Drawn over the pose, the crowd never moved:** each stunt is a pure function of its time, drawn over the character's own pose, so that it ends where the room has them, seated where they sat, a screen that comes in after it sees them there, and nothing a stunt does reaches the room or another screen.
  - **Quickened to fit, never slowed:** each is played in the time it's given, the moment's or a reaction's, and ends with the moment.
  - **What it draws besides comes in a piece of its own,** after the plaza's first frame, drawn with the programs the plaza has compiled already, so that nothing compiles as a stunt plays, and few draws: none more for a character, and one for each kind of effect.
  - **Its sounds were made for it,** synthesized from tones and noise, so that the six go together (`docs/sounds.md`).
  - **The test build's show** (`?plazaStunts=`) plays them by itself, before any game asks for one: the harness for the founder's pass and for the performance check's frames while they play.
- **Why:** the table is where the friends are; a clip of a friend flung into the fountain is what gets shared.
- **Rejected alternatives:**
  - **A physics engine:** weight, a step that differs between devices, and every screen could show the fall differently.
  - **Each game drawing its own:** every game would reach into the plaza, and the stunts wouldn't share a look.
  - **Moving the character in the crowd itself:** the room's walks would fight it, and a screen that came in meanwhile would see them where the stunt left them, not where the room has them.
  - **Animation clips made in a modeling tool:** a pipeline and a weight the plaza has none of, for motions that arcs and eases draw.

## 2026-11-18 · Who steps aside is the room's order, worked out from where each one stands

- **Decision:** of two who stand closer than personal space, the one later in the room's order steps aside, as a seat taken twice is kept by the one earlier, and the player who steps aside tells the room where they now stand (`architecture.md` § 3.4). The ticket set that rule; how it's worked out is the main agent's call:
  - **From where each one stands of its own accord, never from how they got there:** each spot is worked out in the room's order, each one stepped out of the personal space of those before it, from where its walk, its stroll or its rest puts it, all to the centimetre, as the room passes places on. Every screen has the same walks, so it works out the same spots, whatever its frames, bots included, who tell nobody where they stand; each one then eases to its spot.
  - **The player stays where they stepped aside to;** everyone else goes back to where they were told to stand once whoever they stepped aside for has gone. The player's own screen says where they stand, and tells it once they're there, so a spot they step aside to for a moment, as a neighbour comes to rest, isn't told.
  - **One who moves goes around whoever stands,** who no longer step aside for a passer-by, and one heading for a spot within someone's personal space walks on into it, and the two part once both stand: otherwise a walk to beside someone would be held off its goal forever.
  - **A player who comes to rest is told where they stand, to the centimetre,** once they rest, and a member told to stand within 0.15 m of where they stand eases there, rather than stay where they were drawn. A walk ends within a step of its goal and eases the rest of the way.
  - **As the page hides, or is left, the player stops,** unless at a table, and the room is told at once: the frames that walk and tell stop with the page.
- **Why:** the founder saw players standing together on different spots on each screen. Each screen stepped the others aside for its own player, each a way of its own, and told nobody, and a resting player was told again only 25 cm off, and drawn as far as 15 cm from where they were told.
- **What it costs:** a player who steps aside sends one walk, where they sent none, and a stop sends one more where it doesn't end as foreseen: a steered stop three or four walks, from two or three. Standing still sends nothing.
- **Rejected alternatives:**
  - **A push between two, eased on every frame, as before, with only the later one moving:** where each comes to rest would hang on the frames each screen draws and on how each got there, so a cluster, and a bot beside a player, which nobody tells, could still come out apart.
  - **Each player stepping aside only on their own screen, the others drawn where they tell:** two who never tell, as a bot or a player in the 2D plaza, stay one inside the other, and every walk that arrives late shows them so meanwhile.
  - **Changing the walk's shape,** to tell who steps aside: the room passes walks on knowing nothing of the plaza, and every screen already has what it needs to work it out.


## 2026-11-18 · A launch is a spring and a run back [D]

- **Decision [D]:** the founder tried the launch to the fountain and found it read as levitation, lifted off the seat and carried back in a hop; they asked for a spring under the pouf that throws the impostor, and the impostor running back to their pouf on foot, wet: the run back is the joke (`architecture.md` § 3.4).
- **How it's built,** the main agent's calls within it:
  - **Still drawn over the pose, the crowd never moved:** the run back is part of the stunt, along a path the stunt finds on the plaza's walkable grid, the same on every screen. So their seat stays theirs, a screen that comes in meanwhile sees them seated, and the next phase ending it puts them back as the room has them.
  - **The spring pops out of the pouf's top:** the poufs are drawn merged with the table, and stay as they are; they sink into theirs as it winds, and a coil pops out under them.
  - **A beat before the spring,** while the camera comes in on them, so that the close-up shows it throw them.
  - **The moment lasts no longer:** it shows the spring, the flight, the landing and the run setting off; the run goes on after it, in the plaza's own view, back by the phase's end. A moment over in its time leaves its stunts to finish, and the next phase ends them.
  - **The spring's sound is the boing** the stunts have already.
- **Rejected alternatives:**
  - **Walking them back in the crowd:** the room's walks and seats would have to give way to it, and a screen that came in mid-run would draw them elsewhere than the others.
  - **Squashing the pouf itself:** it's part of the table's merged draw; it would have to be drawn on its own, for a squash the character's own shows.

## 2026-11-18 · The last of the night is left dizzy [D]

- **Decision [D]:** the founder moved the dizzy stunt from the plaza's ball to a punishment for the last of the night: as the consolation prize (`lantern`) is revealed, the camera moves in on its first winner at the table, as the MVP's reveal does, in the award's own words, and they're dizzy for the moment's time, stars circling their head. The MVP's moment stays as it was, and no other award gets one (`architecture.md` § 3.18).
- **How it's built,** the main agent's calls within it:
  - **The moments are data:** the awards whose reveal brings one, in ceremony order, each its round, and the stunt its focus plays; the API's contract puts the MVP last, so the consolation prize's comes first.
  - **Dizzy for the stunt's own time,** 2.4 s from the reveal, within the close-up's 3.5 s: a moment's stunts are never slowed to fill it, and the plaza is left as it is.
  - **Only the focus is dizzy,** the first winner at the table, whom the close-up frames, though up to three may share the prize: the words name them all.
- **Rejected alternatives:**
  - **Dizzy on everyone who shares it:** those beside the focus in the close-up would wobble too, but the moment is about one face, as the MVP's.

## 2026-11-18 · The soak counts the stunts' pieces before any plays

- **Decision:** `npm run check:perf`'s count of what the 3D plaza holds draws what the stunts draw besides the characters, the stars, the smoke, the flash, the balloon, the water, the spring and the drips, as if a stunt played, though each stays hidden until one does (`tools/perf/probe.ts`, `readWebGL`). It finds them under the name the plaza gives their group, `stunts`. Nothing else hidden is drawn for the count, as the 2026-11-17 decision has it.
- **Why:** a game's moment may ask for a stunt in the middle of the soak and not before it, as the night's awards will once the last of the night gets dizzy as their consolation prize is revealed, and three.js puts a piece on the graphics card only when it first draws it: the soak read that as a leak (54 to 55 geometries, when the ball made people dizzy). Drawn at each count, the stunts' pieces are on the graphics card at both, and a leak still shows: whatever is put on the graphics card and never let go counts as before.
- **Rejected alternatives:**
  - **Every hidden object drawn for the count:** rejected on 2026-11-17, since hiding is the plaza's own choice and a hidden group could bring in a light, which changes every material's program; the stunts' pieces are meshes only, hidden only while nothing plays.
  - **The soak plays a stunt in its warm-up:** the faked room plays no game's moment for certain, and the test build's show of the stunts, the other way to play one, goes on for the whole soak, under its timed mounts too.
  - **The ball makes the player dizzy before the soak,** as it did while the ball made anyone dizzy: tied to the ball, which no longer does.

## 2026-11-18 · Streamer mode off brings the audience into the room, warned first [D]

- **Decision [D]:** the founder reversed the 2026-11-10 call that the door going live turned on stays on after the stream ("Streaming from OBS"): streamer mode off is the audience off, with nobody stranded, and the streamer is warned first, as a raid warns before it moves its viewers. The API's contract says how the room does it: as its last streamer turns their mode off, leaves, is removed or moves to the audience, the room turns off the door going live turned on and the host no longer picks; in the lobby the audience takes the free places, raised hands first, and during a game it does as the game ends; whoever doesn't fit takes a place later. A door the host turned on themselves stays on, and nothing of that happens (`architecture.md` § 3.21, § 3.22). How the app meets it is the main agent's call, which the founder may still change:
  - **It asks only where it brings someone in:** to the room's last streamer, where the view says the door that's on closes with the stream (`audience.closesWithStream`) and someone watches. Anywhere else, the mode goes off at once, as before.
  - **The counts are the view's,** as it shows them while the question does: who fits, and who comes in, are the room's.
  - **"Cancel" comes first and takes the focus,** as every question's safe choice, so that a press meant for something else never ends a stream; Escape, B and a tap outside cancel too.
  - **"They join when this game ends." only where someone fits:** in a full room it would promise what the words before it take back.
  - **What it brings is told by notices that go by themselves,** for a few seconds, where the host's goes: to each one the room seats as its stream ends, by the room's own word for it (`audience_seated`'s `live_ended`), and to the audience during a game, as the room stops being live with its door off. Never to one in the audience with their own streamer mode on, whom the stream's end doesn't bring in; but to one who moved to the audience themselves, whom it doesn't either, since nothing the room says tells how they came.
  - **A hand left up asks nothing once the host no longer picks:** the audience's card shows as in a room that never streamed, where "Move to the players" takes a free seat.
  - **A view without the door's field still reads,** as one with no door that closes, where the API's contract sends it always: the question never shows from a server that doesn't say it, and turning the mode off goes on as before.
- **Why:** turning the mode off left the audience stuck: the door stayed on, the host still picked, and "Move to the players" only raised a hand. A streamer ending a stream with viewers in the audience moves them into the room, so they should know before, and the viewers should know why they're in.
- **Rejected alternatives:**
  - **No question:** the streamer would bring a crowd into their room without knowing, and can't take it back.
  - **The counts as the press saw them:** an audience that changes while the question shows would leave it saying what's no longer so.
  - **Working out here who fits:** the room's order, raised hands first, then by arrival, and who it leaves out, are the server's.
  - **A notice to stay until "Got it":** it asks nothing of the player, as the host's doesn't, and a game's screen keeps no room for one.

## 2026-11-18 · The bar's Profile shows the level and the coins

- **Decision:** the bar's Profile shows the player's level on its chip and their coins by a coin, small, as the founder asked: on a computer after its word in the dock, as the room's panel puts a member's level after their name; on a phone, in its word's place under the avatar, since the bar is as tall as a picture over one line. The level is the session's, and the coins the account's shop's (`GET /api/me`'s `cosmetics`), which is now asked for once the player may play, rather than as the gestures' sheet first opens, and once more after a game or a Daily Trivia gave the player coins. Screen readers hear it by its word, then the level and the coins in words (`architecture.md` § 3.6). How is the main agent's call, which the founder may still change.
- **Why:**
  - **One source for the coins:** the shop already holds them and is kept up to date by every purchase, the sheet's and "Your character"'s. Asking for it as the player may play is one call per start, and the sheet then opens with it.
  - **Asked again rather than added up:** what a game gave is the server's number, but the coins the player has are what they earned less what they spent, on any device; the shop's answer is the server's own count.
  - **A phone's word gives way:** under the avatar, the word and the numbers would make three lines in a bar sized for two, and Profile's avatar would no longer line up with Friends' icon. The avatar says whose button it is, and screen readers still hear the word first.
  - **Its name says what it shows:** its word, then the level and the coins in words, so that it holds the words on the button, as WCAG 2.5.3 asks and the accessibility check's audit holds it to. It changes after a game, so the checks find the button by its mark.
  - **Nothing moves as the coins come:** in Discord, the bar shows as the sign-in ends, with the shop still on its way, so the coins hold their place from the first frame.
- **What it costs:** one more call to the API at each start, and the entry grows about 0.2 KB brotli.
- **Rejected alternatives:**
  - **"Your profile" asked for at each start** (`GET /api/profile`): it carries the player's history and achievements too, which the bar doesn't need.
  - **The coins a game gave added to the ones kept:** the count would drift from the server's after a purchase on another device, or an answer that already counted them.
  - **Named by its word alone, the numbers its description:** the name leaves out words the button shows, which the audit fails (`label-content-name-mismatch`).
  - **The numbers under the word on a computer:** two lines in a 44 px tab, for no more than one line says.
  - **The word over the numbers on a phone:** three lines in the bar (above).

## 2026-11-18 · The character's preview plays a gesture, with room for it

- **Decision:** the character's preview plays a gesture when asked, for the Shop, where picking one plays it (`architecture.md` § 3.4, § 3.20). The ticket set what it plays; how it shows is the main agent's call:
  - **Framed with room over its head for the highest a gesture lifts it,** a cheer's jump, worked out from the gestures' own shapes (`GESTURE_LIFT`), so that a top hat's crown stays in the frame at the jump's top. Still, the character stands about an eighth smaller in today's 120×144 preview, with that room over it.
  - **The flat drawing moves its whole body as the plaza moves it,** seen from the front, from the same poses (`gestureBody`): its lift a hop, its sway a roll about its feet, its lean the body shortening toward them, with the same room over it, so that it stands as tall as the 3D character in the same frame. Its arms stay. Keyframes the graphics card plays, a thirtieth of a second apart, so that nothing runs on the page while it plays, nor once it's over.
  - **With less motion, the shape the gesture holds, drawn once,** and the character as it stands at its end, with nothing eased in or out, and no frame in between: on the flat drawing, only the body's part of it, which only a bow and a laugh move, a little.
  - **Asked by a gesture and a key,** as the ticket has it: another gesture, or the same one with another key, plays from its start; none asked lets one under way end, so that a Shop that clears its pick on leaving a tab doesn't cut a gesture short.
- **Why:** framed as before, a cheer's jump took the top of whatever the character wears out of the frame, a top hat's crown and half its height; and a flat drawing moving by rules of its own would be a second record of how each gesture moves.
- **What it costs:** the still character is smaller in its frame; on the flat drawing, with less motion, a gesture whose shape is in its arms, as a wave, shows nothing.
- **Rejected alternatives:**
  - **The frame as before:** the jump left it.
  - **The camera following the jump:** with nothing in the frame but the character, the jump wouldn't show.
  - **A fixed sway or hop for each gesture on the flat drawing:** a second record of how each moves, to keep in step with the plaza's.
  - **Moving the flat drawing's arms too:** each frame would move parts of its SVG, which old Safari, on a reference device, doesn't move on the graphics card; the ticket asked for a sway or a hop.

## 2026-11-18 · The Impostor's reminder centers its word, and keeps its height

- **Decision:** beside the clues and the discussion, the player's card draws each part centered under the one before, as the role's reveal does: "Your word" over the word, its main line, and how to hide it under them; the impostor's, that they're the impostor over the category. The founder, playing on a computer, found the word at the card's right edge, where it read as a label's value rather than the card's point. The card keeps the lines of the word's face in its place, empty and unseen (`visibility: hidden`), as a swapped line keeps the larger's place (2026-11-17, "What a phase swaps as the player acts keeps the larger's place"), so that it's as tall face down as face up, before the round's card comes as after, and for either role (`architecture.md` § 3.9). How is the main agent's call.
- **Why:** the word is what the player looks at the card for, and the founder's rule is that nothing jumps: the card already grew by 16 to 38 px as it turned up, moving the clues under it, and with three lines it would grow by up to 49. Its back being as tall for either role keeps it from saying which the player is, which hiding the card is for.
- **What it costs:** where the options hide the word, the reminder is 95 px tall, where it was 46 to 52 face down and 68 to 90 face up; where they don't, it's 73, where it was 46 to 68.
- **Rejected alternatives:**
  - **The label and the word side by side, centered as a pair:** the word stays a label's value, and a long word leaves no room for the label.
  - **The height as a number:** the face's own lines hold it in any font, size and language, as the type scale changes them.
  - **The face itself drawn unseen while the card is down:** the word would be on the page while it's hidden, and a civilian's back would be taller than the impostor's.
  - **The same kept height at the role's reveal:** the impostor's big card is taller than a civilian's by the masks' disc and a longer hint, so a civilian's would stand much taller than its words. It keeps its own height, which grows as it turns up, as before. (Taken up on 2026-11-19, under the founder's rule that nothing jumps: "The role's big card is as tall for either role".)

## 2026-11-18 · One Shop: every piece and gesture tried on and bought in one place [D]

- **Decision [D]:** the founder decided on one place, named "Shop" / "Tienda", where everything is previewed and bought, with the preview always in sight and no page scroll on any platform, as games with a fixed catalog and earned coins do it: one screen, the character pinned, categories as tabs, trying on free, and one button that buys and wears. It amends "Buying is simpler: buy and wear in one press, and gestures bought where they're made" (2026-11-17) only where gestures were bought where they're made, and keeps the rest of it: one press buys and wears, no confirmation, the coins always in sight, the two lock looks, trying on sends nothing, "N more coins" with no button, a refusal partway keeps what was bought, the full words for screen readers, and the prices the server's. "Your character" becomes the Shop, the profile's row and the step titled "Shop" (`architecture.md` § 3.20, § 3.26). How is the main agent's call, which the founder may still change:
  - **Six tabs as a group of radio buttons,** the colors, the head, the face, the neck, the pattern and the gestures: the arrows go from one to the next and a controller's d-pad reaches each, as the character's choices are reached; Tab goes from the tabs to the tab's choices and on to the foot. A controller's shoulder buttons, which the standard mapping reads as simply as A and B, go to the tab before or after from anywhere in the Shop, the focus on that tab.
  - **The step fills the profile's sheet** (the sheet's `fills`), as tall as the sheet may stand, so that changing tabs moves nothing: the top, the tabs and the foot stay in sight, and the tab's choices scroll within their own place, which counts nothing toward the sheet's height, so that the sheet never asks for more than it has; where it still can't hold the rest and two rows of choices, all of it scrolls with the sheet.
  - **The layout follows the page's shape, read on the page's root,** never a media query, as the app's other short pages: on a phone held upright and on a computer, one part under the other, the preview smaller on a computer, where the plaza shows the player in close beside the panel, and on a phone shorter than 700 px; on a page as short as a phone held sideways (500 px) and on a computer's under 700 px, the tabs across the top, the preview and the coins at the left of the choices, and the foot in one line, its button first; and on a phone's page from 600 px down that isn't that short, as a phone at 200% zoom, nothing pinned, one part under the other scrolling with the sheet, as WCAG's reflow asks. The page's root says the 600 px step too (`pageLayout.ts`'s `SHORT_AT`). A computer at 200% zoom, laid out at 640×360, is a phone held sideways, which keeps its two columns: nothing is cut or wider than the screen there.
  - **The foot is a line and one button, by the tab:** on a piece's tab, the look's, as before, its pieces on the line, and in the button's place, how the tab's earned pieces are had, or the first's on a tab with none, rather than each one's, so that the foot stays a line or two; on the gestures', the gesture picked, its price on the line and "Buy for N coins", or how it's had or how many more coins it takes; nothing for one the player has or none picked, the line keeping its place. A refusal or a failure says why on the line, and the button, still there, tries again, so that the foot never grows a second button.
  - **A gesture picked plays,** on the preview and on the player in the plaza, on the player's screen alone, on every layout: nothing reads the layout for it, and a computer, whose camera is in close on the player, shows it best. Picked again, it plays again.
  - **One store for the account's shop** (`gestureShop.ts`), which the Shop and the gestures' sheet both read and buy with, so that a gesture bought in either is the player's in both at once.
  - **The avatar's choices stay after the tab's choices,** on every tab, until they move to the account screen. (Since 2026-11-19, on the account screen, after the nickname: "The Shop from the gestures' sheet, one press from the profile, and the avatar on the account".)
- **Why:** one place to learn, where the player sees on their own character what they're about to buy, gestures included, as the games with a fixed catalog and earned coins do it: Overwatch's gallery, Apex's, Pokémon GO's style shop and Animal Crossing's fitting room.
- **Rejected alternatives:**
  - **Tabs as a strip that scrolls sideways, or down the list:** a tab out of sight is a tab a player never finds, and six short names fit a phone's width.
  - **The top and the foot stuck to the sheet's own scroll:** what the focus or a zoomed walk scrolls into view would end under them.
  - **Container queries for the layout:** the old iPhone's Safari, a reference device, has none.
  - **"Save" on the gestures' tab:** a button there would save a look the tab doesn't show.

## 2026-11-18 · A chunk an older page can't fetch says a new version is ready

- **Decision:** where the share dialog's code doesn't come, the dialog asks the version watch for a check at once and waits for its answer: with a newer build out, it says "A new version is ready" with the platform's relaunch; otherwise, that it couldn't connect, with "Try again" (`architecture.md` § 3.24, § 4.1). The main agent's call, which the founder may still change.
- **Why:**
  - **The page can't get it any other way:** every build names its entry anew, and about half the chunks with it, and a deploy replaces every file the host serves, so a page older than the deploy asks for a name the host no longer has. "Try again" asked for the same name and got the same 404 forever, under a line that blamed the player's connection.
  - **The check is the one the page already trusts:** the version file says whether a newer build is out, as the notice in the plaza does; a failed fetch of it says nothing, so a device that's really offline still hears that it couldn't connect, and its "Try again" works once it's back.
  - **One answer, not two:** the dialog keeps the image's shape until the check answers, a moment, so that it never says one thing and then another.
- **What it costs:** one fetch of the version file each time the dialog's code doesn't come.
- **Rejected alternatives:**
  - **Keeping the previous deploys' files on the host:** the dialog would open as before on a page one deploy old, but the deploy would have to fetch and upload the live build's files each time, and a page two deploys old, as the test build's often is, would fail all the same.
  - **Reloading the page by itself:** it takes the player out of what they were doing without asking.
  - **Fetching the dialog's code as a game starts:** it helps only a deploy that comes during the game, and costs a cheap phone the fetch in every game.

## 2026-11-19 · The Shop from the gestures' sheet, one press from the profile, and the avatar on the account

- **Decision:** the founder decided (2026-11-18, "One Shop") that the Shop is the one place to buy, and that the avatar's choices go back to the account. How it's reached is the main agent's call, which the founder may still change (`architecture.md` § 3.1, § 3.6, § 3.20, § 3.26):
  - **The gestures' sheet buys nothing.** A gesture the player doesn't own keeps its price or its padlock, and its press opens the Shop over the sheet, in a sheet of its own, on the gestures' tab with that gesture picked and playing, on the preview and on the player in the plaza. The gestures' sheet stays under it, inert. The Shop's round Back, "Back to gestures and phrases", Escape, B, a tap outside and a save go back to it, the focus on the gesture pressed. A gesture earned another way opens the Shop too, whose foot says how it's had.
  - **The bar's Profile stays one button.** Its coins open nothing of their own, and the Shop's row stands under "Your profile"'s head, so the Shop is two presses from the bar: Profile, then the Shop.
  - **The avatar's choices are the account screen's,** after the nickname, as one more detail of the account, in the account screen's chunk.
  - **The Shop's shape comes with the entry,** as "Your profile"'s does, so that the Shop's frame over the gestures' sheet has it while the Shop's code comes; the Shop's code is shared with "Your profile"'s chunk.
- **Why:**
  - **A sheet over a sheet goes back by itself:** the gestures' sheet keeps the gesture pressed, and the Shop, closing, gives the focus back to it, as the account screen over "Your profile" does. Nothing has to remember where the focus was.
  - **Two presses on one button confuse a finger and a controller:** on a phone, the coins are a few millimetres under the avatar in a third of the bar, a target far under a finger's size, and a controller's d-pad goes from button to button, not into one. Splitting the button would put two targets where one was, or show the coins as a button only on a computer, a layout of its own. The Shop's row is in sight as the profile opens, at its top, on every size.
  - **The account holds what names the player:** the nickname and the avatar both show wherever the player shows, and both are saved at once; the Shop holds what's tried on and bought.
  - **A frame waits with the shape of what's coming,** as every screen's does: the Shop over the sheet opens at once, its shape in place, and the Shop takes it on as its code comes, so that one shape shows throughout.
- **What it costs:** the entry grows 1.37 KB brotli, the Shop's shape and its frame's layout, its sheet and the store that opens it, and the room's parts shrink 0.47 KB (`architecture.md` § 3.26).
- **Rejected alternatives:**
  - **Closing the gestures' sheet as the Shop opens, and opening it again on Back:** the sheet would open anew, its focus on its first gesture, and closing it then would give the focus back to nothing, since what opened it, the Shop's Back, would be gone.
  - **"Your profile" opened on its Shop step:** it asks for the whole profile, history and achievements included, that the Shop doesn't show, and its wait's shape is the profile's.
  - **The coins in the bar as a button of their own:** above.
  - **The avatar's choices as a step of the account screen:** one more press for one group of choices that fits under the nickname.
  - **The Shop's shape in the room's parts' chunk,** which every room fetches before the sheet can open, as "Buy" was: the entry would stay where it was, but the shape would show only where that chunk came, and the Shop's frame, which its chunk shares, would split into a chunk of its own.
  - **No shape, the Shop's code fetched as the sheet opens:** a wait with its words alone, wherever that code is slower than the press.

## 2026-11-19 · The role's big card is as tall for either role

- **Decision:** at the Impostor's role reveal, the big card stands as tall for a civilian as for the impostor, face down and face up, so that nothing under it moves as it turns, as the founder's rule that nothing jumps asks: where the options hide the word, it grew by 74 to 197 px for a civilian and 131 to 351 for the impostor as it turned up, moving "Got it" by 37 to 351. It amends "The Impostor's reminder centers its word, and keeps its height" (2026-11-18), and takes up what it rejected, the same kept height at the role's reveal (`architecture.md` § 3.9). The main agent's call, under that rule and with the card's back saying no role (`AGENTS.md`, rule 3), which the founder may still change. How:
  - **The card keeps both roles' faces in its place,** unseen (`visibility: hidden`) and hidden from screen readers, in the one cell the face that shows sits in, as the reminder keeps the word's: the civilian's, "Your word", the word and its hint, and the impostor's, the masks' disc, "You are the impostor", its hint and the category, each with the line "Tap to hide" takes where the options hide the word. The card is as tall as the taller, as each face's own lines lay it out, in any font, size and language.
  - **Nothing in them is a player's:** the word and the category are blank, a line each of its own type, and the rest are the card's own words, the same on every player's screen, so that the kept place is the same markup for either role, and before the round's card comes as after.
  - **A face shorter than the card sits in its middle,** as the back's "Tap to see your word" does.
- **Why:** the reveal is where each player looks at their own card, beside the others; a card that grows as it turns moves the one button the phase asks for, and a back as tall as either face keeps it from saying which the player is.
- **What it costs:** a civilian's card stands taller than its words, by the masks' disc and the impostor's longer hint: face up on a computer, 238 px where it was 179, and 212 where the options show the word, where it was 152; face down, as tall as face up, where it was 105. On a phone held sideways (640×360) and with the interface at twice its size on a big screen, "Got it" now starts under the fold, where only turning the card up had pushed it there: the page scrolls to it, and Tab and a controller's d-pad bring it into sight, as they did.
- **Rejected alternatives:**
  - **The word kept in the place, unseen:** the word would be on the page while the card is down, and the place would differ by role.
  - **The hints' lines kept blank, as the word's:** the impostor's hint takes two lines on a phone, which a blank line doesn't hold.
  - **The round's category kept in the impostor's line:** the place would change as the player's card comes, and the longest categories take one line down to a 320 px phone.
  - **The height as a number:** the faces' own lines hold it in any font, size and language, as the reminder's do.

## 2026-11-19 · 21 draws your table as one block [D]

- **Decision [D]:** the founder picked, of three concepts, "Your table, one block": in 21, the player's own table is one card, "Your table", whom they play against or the goal, the deck, their rivals' hands in a well, "vs" on a line across the card and their own hand at its foot; every other table is one line, its players' faces with a check for who stood, their names joined by "vs", and once every hand turned who won there, in the player's table's words, with no cards; and the points, once every hand turned, are a compact ranked list, two to a row on a phone and one on a computer, still sliding and counting up. On a computer, the other tables and the points stand in a narrow column at the table's right (`architecture.md` § 3.17). It replaces how 21 drew everyone else's hands, a row each, under the player's hand, and on a computer a card each in a grid ("21, Hidden Word, the Zapping and the night's awards on a computer", 2026-11-15). How is the main agent's call, which the founder may still change:
  - **The deal goes round the player's table alone,** whose cards alone the screen draws, in the players' order, so that no card waits on a seat nobody sees dealt: at a table of three, the last of its six cards flies at 450 ms, where with nine at the game it would fly at 990 ms, after pauses for six seats whose cards no longer show. One who watches sees no cards.
  - **game-kit's ranked list lays itself out in one column or two by the game's styles alone** (`--ranked-columns`, 1 by default): each row knows its place in both, and slides across as well as down. Every other game keeps one column, as it was.
  - **A place for each row, from 1, in the list's order,** as everyone's points sheet numbers them, rather than a place that equal totals share; the total in numbers, which a screen reader hears in words.
  - **What a check means is heard too:** after each name in a table's line, a screen reader hears what that one's hand reads, "Stood" or "Thinking…", as the rows said.
  - **The computer's narrow column stays while it holds nothing yet,** as with two at the game before every hand turned, so that the table never changes its width as the points come. (Amended the same day: the column holds the points from the hand's first moment, everyone where they stood before it, the same list sliding once every hand turned, so that the table and its column sit centered together; a phone still shows them only then. On a computer, which sits the hand in the middle of the height, every line the hand's result brings keeps its place from the start, unseen, the player's hint and Hit and Stand's, each other table's verdict and the audience's line, so that the block keeps its size and nothing moves as the hand settles and turns: the main agent's call, where a phone gives those places up as before.)
  - **One who watches keeps "Other tables"** over every table's line, as before, rather than a title of its own.
  - **Spaces in the table's card come down a little,** under its top, around "vs" and in the rivals' rows, so that a phone at 390×844, under the plaza's band, holds five at the game, and their points, with no scroll.
- **Why:** with every hand drawn alike, the player couldn't tell whom they played against: "Against Ana and Caro" sat at the table's top, and their hands three blocks lower; on a computer it read as one list, and with nine, a phone scrolled about 550 px once the points showed. One block says whom you play, and lines keep the rest in sight.
- **What it costs:** the other tables' cards no longer show, their first cards and backs included; their verdict says how they went once every hand turned.
- **Rejected alternatives:**
  - **The player's table drawn as a table,** a felt with the rivals seated across and the deck in its middle, and the other tables and the points as chips.
  - **"You against them" pinned under the header,** the other tables folded into one line that opens a sheet, and the points as tiles.
  - **The two-column list as a game's own markup:** the slide and the count-up are the ranked list's, which every game shares.
  - **The column count read in code:** the layout is the page's styles', as every screen's.

## 2026-11-19 · Hidden Word's clue over the board, and a call as the turn becomes the player's

- **Decision:** in Hidden Word, the word's category, its only clue, leaves the header's line for the phase, big over the board, its icon and its name in a heading's size, on every turn of the word and over the word's result. As the turn becomes the player's, a call says so over the middle of the board (over who plays when since 2026-11-20, "Hidden Word's turn call over who plays when, never over the board"), "You start!" on the word's first move, "Your turn!" after it, and to someone in the audience on its seat's turn, "Vote a letter!", then fades; and while the turn is theirs, the keys are ringed in pink, with "Your turn!" beside "Risk the word" (`architecture.md` § 3.12). How is the main agent's call, which the founder may still change:
  - **The clue in the phase, over the board,** rather than in the header's region over the turn order, where it would stay put from the turns to the result: there it would sit two rows from the board, and on a computer far from it. It holds its place on every turn of the word; the word's result is a phase of its own, which comes in anew with the clue over its board.
  - **The call reuses game-kit's beat** (`Pop`) and the pink game-kit marks whose turn it is with, in a display size, as its own small piece in the game (`parts/TurnCall.svelte`): no other game calls a turn yet, so it isn't game-kit's.
  - **The call follows the room's news, as the turn's sound does,** once a turn, and also on the game's first turn once the room says the game started here, which the news alone doesn't tell; the turn's sound plays then too. A screen that comes mid-turn, as on coming back to a game, makes no call: the lasting sign says whose turn it is.
  - **The lasting sign** is the keys' ring with "Your turn!" in words beside "Risk the word", so that it isn't told by color alone; the header's chip stays.
  - **A little less room between the turn's parts,** 12 px over the balloon's row and over what the turn says rather than 16, and 8 px between the clue and the board, so that a computer's turn still fits what its keys leave at 1280×720, as it did with no clue.
- **Why:** the clue sat in small, quieter words at the header's top left, and "Your turn!" was a small chip there too: whoever started a word didn't notice it was them.
- **Rejected alternatives:**
  - **The call as the strip's moment,** which moves the plaza's camera: the plaza is hidden or small on many screens, and the turn is the board's.
  - **The keys lit by color alone,** brighter or tinted: it would say whose turn it is by color only.

## 2026-11-19 · The strip frames those seated over the table's panel

- **Decision:** on a phone, where the table's panel goes under the strip along the top, its rounded top a panel's radius over the strip's foot, the plaza's camera frames those seated at the table in the part of the strip over the panel, rather than on the whole strip, behind the panel's top (`architecture.md` § 3.2, § 3.4). The client tells the plaza how much of the strip's foot the panel covers, from the theme's radius, and the strip's view is framed for the part over it, with more of the same picture under it, behind the panel's rounded corners. The main agent's call, which the founder may still change.
- **Why:** framed on the whole strip, a few seated stood in its foot, as close as the strip lets them come, and the panel covered them from their eyes or their mouths down: at 390×677, as Discord's on a phone, two showed from their eyes up, and on a phone turned sideways, where the panel covers 26 px of a strip of 117, everyone did. Over the panel, every seated avatar shows whole, down to where the table's top hides it.
- **What it costs:**
  - In portrait, one or two seated show a little smaller, at 74 px a metre at 390×677 where they showed at 85; from four, as big as before, and higher.
  - Turned sideways, the part over the panel is 91 px of the strip's 117, shorter than any strip the table's shot is framed for: everyone shows a fifth smaller, and the room for the names over them shrinks with it, so that long names side by side are cut short from about four seated, where ten showed whole.
- **Rejected alternatives:**
  - **The panel no longer over the strip,** its top at the strip's foot: its rounded corners would show the backdrop rather than the plaza, which the founder's boards draw behind them, and the game would lose 26 px of a phone's height.
  - **The picture moved up by the panel's 26 px, at the same size:** the room over the seated for their names would lose all 26 px of them, and turned sideways keep less than a row.
  - **The panel's 26 px in the plaza's own numbers:** the radius is the theme's, which the client knows, and the plaza knows nothing of what covers it, as with the bar's and the notices' covers.

## 2026-11-19 · A phone's strip looks from as high as the column

- **Decision:** on a phone held upright, the strip along the top looks at the table from as high as a computer's column, 34°, so that the table's top shows under those seated with what a game put on it, rather than from the table's own 16°, almost head-on (`architecture.md` § 3.2, § 3.4). It frames them as the band does, from what stands at the table: as far back as keeps each of them within the strip's width, and within its height the names over them, their faces and the table's top right before each of them, as far as what a game puts on it. The first row of names keeps under the buttons over the strip's top, which the client tells the plaza, as it tells it the panel over its foot. The pitch follows the strip's shape: as high as the column on a strip as tall for its width as a phone's in portrait, as low as the table's own shot on one as wide as a phone's turned sideways, which keeps what it showed, and eased between. The main agent's call, under the founder's ask to see the table under those seated, as on a computer, which the founder may still change.
- **Why:** on a phone, the strip and its band looked at the table almost head-on, and the table barely showed under those seated; on a computer, the column's higher look shows the table's top and the game on it.
- **What it costs:**
  - Those seated show smaller where the strip's height says how big they show: at 390×677, as Discord's on a phone, a pair at 55 px a metre where it showed at 74, five at 43 (56) and nine at 29 (34); at 390×844, a pair at 80 (95), and from five on, as big or bigger. The table's top takes height under them, and the names' first row keeps under the buttons.
  - Names raised onto the first row may go up beside the buttons on a strip too short for both, as at 390×677 with nine seated.
  - A window resized across the client's rule while seated, a computer's, moves the camera a little less smoothly: the player's pace on screen changes by up to 2.2% of the screen's shorter side in a frame, where it did by under 1.7%.
- **The band keeps its look,** from as low as the table's own shot: from 20° with the table's top under them, a band 100 px tall showed a pair a quarter smaller, and four to six two fifths smaller, for a sliver of the table at its foot, and names cut short from nine seated.
- **Rejected alternatives:**
  - **The band from higher too,** as above.
  - **The whole row of the buttons kept clear for every row of names:** at 390×677, a pair showed at 49 px a metre, and five at 27.
  - **The pitch by the strip's height in pixels rather than its shape:** the strip shrinking to the band would pass from high to low on every game that asks for the height.
  - **The strip's view framed for each shape its picture passes:** on its way to the band, the names' rows took a greater share of a shorter picture, and the camera swung by up to 40 cm a frame and back.

## 2026-11-19 · A pie in the face of whoever goes over at 21 [D]

- **Decision [D]:** the founder's go for more of the table's moments worth clipping, as the clips that travel are short, read without context or sound, and show a character's comic failure; within it, the pick is the main agent's: 21 throws a cream pie in the face of each one at the table whose hand went over, as every hand turns face up. A new stunt on the plaza's list, `pie` (`architecture.md` § 3.4, § 3.17).
- **How it's built,** the main agent's calls within it:
  - **As news, at the turn, never before:** a bust is its owner's until the hands turn for everyone, so the game asks for it as it reacts, from the view's outcomes once the turn came on this screen, beside the surprise those who went over already showed, which stays under it. A screen that comes in after the turn throws none, and streamer mode changes nothing, since nothing of a player's own cards reaches the strip.
  - **In a reaction's time:** 2.4 s from the turn, within the reaction's 2.5 s a game's news gets, so it plays at its own pace, and nothing waits for it: the result lasts what the room says, and the stunt is quickened to fit, as every one is, should it ever get less.
  - **Thrown from before them and to their side, flat with its cream and its cherry up,** turning its cream to their face only over the last of its flight: so it crosses the camera's view rather than coming down it, and from a camera above the table it reads as a pie before it hits. Then the tin stuck on the face, which the camera at the table sees square on.
  - **A light aluminium tin with its cream over the rim, 60 cm across:** a crust's brown tin read as a cookie on a face, and a smaller one was lost in a phone's band; light and as wide as a face and its cheeks, it shows on any character's color.
  - **The cream over the whole face but the eyes,** dollops on the body's own curve, drawn on the body as the avatars' meshes place it, so that it follows the head knocked back and the shake; the eyes look out of it, half shut and blinking, the deadpan the gag ends on. Round the eyes and the mouth only, it read as a white beard.
  - **Three pieces of the stunts' own,** the pie, the cream on a face and the cream that splatters, each one instanced mesh drawn with the programs the plaza has compiled already, the first two with their ink line; and a splat of its own, synthesized as the others are, the throw's whoosh the one the stunts have.
- **Why:** a pie in the face is the best known of slapstick's failures, a birthday tradition across Latin America, and going over 21 is the hand's failure; until now 21 asked for no stunt.
- **Rejected alternatives:**
  - **The cream as soot is, the body's color:** it would whiten the whole character, not the face.
  - **The cream as a picture on the face:** a texture, and a program to draw it, for what a few dollops draw with the programs the plaza has.
  - **Thrown from the camera's side, straight at the face:** the pie would fly away from the camera, shrinking, its arc hidden.
  - **The pie in place of the surprise for those who went over:** the surprise is the strip's reaction as it was, and the pie's own face comes over it while it plays.

## 2026-11-19 · Whoever picks alone gets the crickets

- **Decision:** under the founder's go for more of the table's moments worth clipping, Dilemma's reveal leaves whoever picked alone on their side against two or more alone with the crickets (`crickets`): a spotlight drops on them, they shrink into their seat, a cricket chirps, a tumbleweed rolls past before them, and the rest of their table turns to stare at them (`architecture.md` § 3.4, § 3.16). Awkward silence is a gag that reads in a clip without sound or context: one lit, everyone else turned to them. The pick, this stunt for this game, is the main agent's call within the founder's go, as is how it's built:
  - **Who is alone is whom the screen already says is:** no points from the view, and two or more picks of the other side, the audience's seat's counted as any, as the sounds and their line ("Only you") tell it (`fareOf`). With the seat on their side, they aren't alone, though the only one at the table there; with the seat and one other against them, they are. The seat itself never gets it.
  - **It takes the place of the surprise** whoever was alone had: its first beat is the same startled face, and both at once pulled their arms and lean two ways.
  - **The table stares without a new kind of data:** the game names only whoever is alone; the plaza finds everyone else seated at their table from where the crowd seats them, the same on every screen, and plays the stunt on them as a stare, drawn over their own pose, turning them to the one alone, silent, drawing nothing besides, and keeping their own face, a reaction's included, so that those who scored still grin.
  - **The spotlight draws with a program the plaza compiled already,** the street lamps' glows', a map's light added to what's behind it, so that nothing compiles as it plays: a mesh of its own for each alone at once, one draw each. It's dim where it falls on them, so that their face shows through it, and brightest over their head, where it reads from the column and the band.
  - **The tumbleweed rolls round the table's top before them,** where the strip and its band both show it, and across the ground before one standing.
  - **Its sounds were made for it,** as the other stunts' were: a cricket's chirp, three times, and the tumbleweed's rustle (`docs/sounds.md`).
- **What it costs:** the stunts' chunk grows by 1.6 KB brotli and their sounds by 23 KB, all fetched after the plaza's first frame; while it plays, a draw for each spotlight, and two for the tumbleweeds and their ink line.
- **Rejected alternatives:**
  - **The plaza darkened round the spotlight,** as a stage: the clearest spotlight, but it changes the plaza's light for everyone, over the table's dressing's own, for a stunt that's drawn over a pose.
  - **The spotlight as an instanced mesh:** one draw for any number at once, but a program of its own, compiled as the first one plays or ahead of it.
  - **Those who stare named by the game:** a new kind of data each game would have to work out, where the plaza already knows who sits at the table.
  - **Only who is alone at the table, the seat's pick aside:** the crickets would play under "1 picked like you", and not under "Only you".

## 2026-11-19 · Tomatoes for the but the table missed most [D]

- **Decision [D]:** the founder's go for more of the table's moments worth clipping; within it, the pick is the main agent's: Rate throws a volley of tomatoes at the author of the round's missed but, as a stage's audience would at a line nobody could read. A new stunt on the plaza's list, `tomatoes` (`architecture.md` § 3.2, § 3.4, § 3.14).
- **The ticket's "in frame" over its "as the result comes",** the main agent's call: the ticket asked for both, and the round's moment, which stays as it is, moves the camera in on the clearest clue's author as the result comes, always someone else, since each player writes one but a round. The close-up frames them at least 1.5 m wide, so on a phone nobody beside them shows, and on a computer only the two beside them: tomatoes thrown as the result came would fly at someone off screen. So where a moment plays, they wait for it to give the screen back, and fly on the strip; where none plays, at once. A clip of tomatoes flying at someone nobody sees is no clip.
- **What it costs:** after a moment, they fly about 3.5 s into the result. A result of a few seconds leaves too little after it, so there, none fly; a longer one leaves room for the whole volley.
- **How it's built,** the main agent's calls within it:
  - **A stunt asked as news may say when it's over by** (`StripCues.stunt`'s `until`, on the server's clock, as a moment's): small and generic, since any game's news stunt asked a while after its news may need it. The host has it over by then less a moment's margin, quickened to fit, and plays none with less left than a moment's words need: the moment's own two numbers, so that one rule holds for both. Left out, a stunt plays as long as a reaction, as before.
  - **From the camera's side, as from an audience before them,** halfway round between the way they face and the camera, so that none flies through them to their face: each screen throws from its own camera's side, as a flash bursts on it, and the splats are on the body, the same on every screen.
  - **Five tomatoes, about a sixth of a second apart, after a beat of 0.3 s,** so that the camera is mostly back on the strip for the first hit, and they read as a volley, not one throw. Several small red hits, 22 cm tomatoes and splats about 20 cm across, over a table's top: smaller ones were lost in a computer's column, and those on the belly behind the table.
  - **Shielding with the arms as far as they reach:** the characters' arms are short, so raised and swung forward they frame the face rather than cover it, and the head turning away and the eyes squeezed shut carry the flinch. The stunts' pose gained the arms' forward swing for it, which the characters' pose already had.
  - **The pie's sounds:** a whoosh every other throw, softer than one each, and a splat at each hit.
- **Why:** the missed but is the round's comic failure, its author the one a stage would boo; until now Rate asked for no stunt.
- **Rejected alternatives:**
  - **Thrown as the result comes, beside the moment:** most of the volley off screen during the close-up.
  - **Thrown with the moment, as its stunt:** the same, the camera on the clearest clue's author.
  - **The moment moved onto the missed but's author:** the ticket keeps the moment as it is.
  - **The volley waiting for the moment, but with no deadline:** in a short result, it would run into the next round's writing.

## 2026-11-19 · A watermelon on the head of whoever called STOP! too soon

- **Decision:** under the founder's go for more of the table's moments worth clipping, a round of Tutti Frutti drops a watermelon on whoever its result says called STOP! too soon and scores nothing for it (`bastaPenalty`): overconfidence punished, with the fruit the game is named after. It falls with a whistle, bonks, splits, squashes them into their seat, and they pop back up wearing half of it as a helmet while the other half lies cut face up on the table's top before them (`watermelon`, `architecture.md` § 3.4, § 3.13). The pick, this stunt for this game, is the main agent's call within the founder's go, as is how it's built:
  - **After the round's moment, as the tomatoes are:** the moment's close-up is on the round's top scorer, never the one penalized, who scores nothing; so the watermelon waits for it to give the screen back, then falls on the strip, over by the result's end, quickened to fit, and not at all with too little left (the news stunt's deadline, `until`, as Rate's tomatoes have it). Where no moment plays, it falls at once.
  - **What they wear on their head is hidden under the helmet,** left out of their look while it's on and back as it goes, as a stunt's face is given out: sunk into the head instead, a wide brim, a straw hat's or a top hat's, poked out of the body round the helmet.
  - **One shape for its halves,** a striped dome over a red face with its seeds, two for each watermelon: face to face as it falls whole, then one worn and one thrown off, in one instanced mesh with its ink line, drawn with the programs the plaza has.
  - **The half thrown off lands on the middle of the table's top,** nearer the camera than the faces: just before them, it covered their face from the band's low camera, and to their side, their neighbour's.
  - **Its sounds were made for it,** as the other stunts' were: a falling whistle, a hollow bonk and a wet crack (`docs/sounds.md`).
- **What it costs:** the stunts' chunk grows by 1.3 KB brotli and their sounds by 15 KB, all fetched after the plaza's first frame. While it plays, two draws for the halves and their ink line, and a new look given out twice, as the helmet goes on and off.
- **Rejected alternatives:**
  - **The watermelon with the round's moment,** on its top scorer's close-up: the one penalized is someone else, out of its frame.
  - **The hat sunk into the head under the helmet,** with the pose's `hat`: wide brims poked out of the body.
  - **The helmet perched on whatever they wear:** each hat its own height, and a top hat's would stand it a hat over their head.

## 2026-11-19 · Every chunk an older page can't fetch goes one way

- **Decision:** every place that fetches a chunk of its own says, where it doesn't come, what the share dialog says (2026-11-18, "A chunk an older page can't fetch says a new version is ready"): "A new version is ready" with the platform's relaunch where a newer build is out, and its own words with "Try again" otherwise (`architecture.md` § 4.1). The main agent's call, which the founder may still change:
  - **One way, not a copy per place:** `core`'s `fetchChunk` tells the two apart, `createChunk` holds a chunk a place draws, and `ui`'s `ChunkFailureNote` says it. `fetchChunk` moved from the client to `core`, so that a switch of language, whose state is `ui`'s, goes the same way.
  - **Outdated stays:** once a newer build took a chunk away, the place never fetches it again, as it opens again or otherwise, so that what says so never turns back into the wait for a fetch that can't work.
  - **Over the place's other failures:** where the account screen's parts or a member's card's code are gone, the screen and the card say a new version is ready whatever else failed, since the relaunch asks for the rest anew.
  - **The games keep their own note's look:** a game's screen, its lobby and a round's place say it where they say "Couldn't load the game.", with their own button.
- **Why:**
  - **Production deploys from now on:** after each release, every open page is older than the files the host serves, and at each place a "Try again" that asks for the same name gets the same 404.
  - **One way is one place to get right,** and a new place takes it by fetching through it.
- **What it costs:** one fetch of the version file the first time each chunk doesn't come, and none once a newer build is out; and 0.41 KB brotli in the entry, 238.89 to 239.30 KB (`architecture.md` § 4.1).
- **Rejected alternatives:**
  - **The plaza's notice alone,** which says a new version is ready as the check finds one: the place would still say it couldn't connect, with a "Try again" that can't work, under it.
  - **Keeping the previous deploys' files on the host:** as 2026-11-18 says.

## 2026-11-19 · One Invite: the bar's Friends becomes Invite, and the room's chip opens the room

- **Decision:** in a room, the bar's first button is Invite, with the share icon, where it was Friends, on a phone and a computer alike: one press does what the room's panel's Invite does, the platform's own way, Discord's invite dialog inside Discord, and on the web the share sheet, or the room's line and link copied where there's none (`architecture.md` § 3.6). The room's chip is the one way to the room's panel, on every layout, and the computer's Invite chip beside it goes, so that the plaza has one Invite, the same everywhere. The founder found the bar's Friends and the room's chip opening the same sheet confusing, and inviting is what a player in a room most wants. These are the main agent's calls within it, which the founder may still change:
  - **Out of a room, Friends stays in Invite's place,** (Replaced on 2026-11-19: with no plaza with no room, Friends goes from the bar, and Invite waits, faded, while the room comes, "Always in a room".) and opens the ways in as before, until a player is always in a room: there's no room to invite to, and it's the only way in that isn't Play. It's the simplest of the two that keep a player in no room able to get into one; the other, Invite left out and the ways in reached from somewhere new, would add a control that goes once that state does.
  - **Friends and Invite are one button,** which turns from one to the other, so that as Friends' sheet closes on the room a way in got the player into, the focus it gives back lands on Invite, where a button drawn anew would leave it on nothing.
  - **Where inviting isn't possible, Invite isn't there,** as the panel's isn't: from the room's audience, at a live room's door, or where the platform can't invite. Play keeps the middle of a phone's bar and Profile its end, and on a computer Profile comes first in the dock. Friends still waits, faded, while the player may not play yet.
  - **How it went says itself as the chip's Invite did:** a notice under the chips for 6 seconds, "Invitation copied!" or the code to tell, where the platform doesn't say it itself.
  - **The room's panel keeps its own Invite line,** with "Copy link" on a computer and the QR code, as the place a player who opened the room finds them. (Amended on 2026-12-14: in a public room, Invite, the bar's and the panel's, shares the player's own room and takes them there, and the panel's line is Invite alone, "A way to the player's own room from the entry, and Invite from a public room to it".)
  - **Its words are the panel's,** "Invite" / "Invitar", so no new text.
- **Why:** two buttons that open one sheet read as two ways to the same thing, and the way that invites took two presses. Out of a room, the bar's button has nothing to invite to, and Friends' ways in are what a player there needs until a room is always there.
- **What it costs:** nothing more: the computer's Invite chip's markup and styles go from the entry, and the bar's button takes its two looks, 239.32 to 239.27 KB brotli, in one run of `npm run check:size` on the sources before and after.
- **Rejected alternatives:**
  - **Invite out of a room, creating a room first:** a press that makes a room as it invites is Play's way, and a player who wants to join a friend's room would make one by mistake.
  - **Invite left out of a room, the ways in from somewhere else:** a new control for a state that goes away.
  - **Invite disabled, faded, from the room's audience:** a button that never works there; the panel shows none.
  - **The room's panel without its Invite:** "Copy link" and the QR code would need a new place, which isn't this change's.

## 2026-11-19 · Always in a room [D]

- **Decision:** a player is always in a room: there's no plaza with no room any more, the founder's call (`architecture.md` § 3.6). Opening the app with no room's link puts the player in their own room, which they host (amended on 2026-11-20: a player who arrives alone enters a public room, and their own room is where streamer mode and the Daily Trivia's link start, and where Leave goes, "A player who arrives alone enters a public room"), through the server's "my room" request (the contract's `mine`, `myRoom` in protocol), the same room on a reload or in a second tab while it lives and nobody else is in it. Inside Discord, the player's room stays the call's room. Leave takes the player home: their own room on the web, the call's in Discord; so do a link whose room is gone and a stay that ends without the player leaving, as the host taking them out, which Friends then says over the room's panel. "Create a room" and the bar's Friends go. These are the main agent's calls within it, which the founder may still change:
  - **Leave only shows where it goes somewhere new:** while someone else is in the room, a person here now or anyone in its audience, and never in the call's room inside Discord. (Amended on 2026-11-20: inside Discord, in a room the player moved to from the call's room, it shows alone too, since it goes back to the call's room, "Join a friend's room from inside a room".) Alone, home is the room the player is in, as the server gives the own room back while nobody else is in it, or one as empty, so Leave isn't offered rather than doing nothing visible: a button that does nothing reads as broken. It's read from who the room says is here, so it holds after a reload too, which comes back by the room's code. (Amended on 2026-11-20: in a public room it shows alone too, since it goes to the player's own room, "A player who arrives alone enters a public room".)
  - **Where home can't come,** as the servers full or too many rooms lately, the one state with no room: Friends opens by itself, saying why with "Try again" and the field for a room's code, the ways in it held before, "Create a room" gone. Never a silent plaza with no room. Play there goes home again and sits the player meanwhile, as it created a room before. With no room, the bar's Invite waits, faded, and the Daily Trivia's chip shows at the top, where it was for a player in no room.
  - **Home never takes the player back into the room they just left:** where it answers with that room, as the call's room does inside Discord, a stay there that ends without the player leaving, as the host blocking them, says why with "Try again" in the same place, and so does declining the call's room's live door, "You left that room.": going back in would only meet the block or the door again, over and over. It's read from the room home answers with, so it holds after a reload too.
  - **The room's chip holds its place while the room comes,** its shape where it'll show, as the page opens and as the player goes home, and the bar's Invite waits in its place, so that nothing jumps as the room comes. Leave closes Friends behind it, as the room it showed is gone.
  - **The Daily Trivia's card** keeps its place on the room's panel while the room waits for players, which a player alone in their own room always does.
  - **A link whose room isn't found** says "That room no longer exists." over the player's own room, rather than "There's no room with that code. Check it and try again.", about a code they never typed.
- **Why:** to a new player, the plaza with no room was odd, and it made switching rooms two steps: leave, then create or join. Rooms cost next to nothing while one person idles in one. The player's own room gives Play, Invite and the Daily Trivia one place from the first second.
- **Rejected alternatives:**
  - **Leave offered everywhere, doing nothing visible where it leads nowhere new:** a button that seems broken; or, leaving and coming back into the same room, a reconnection the player would see.
  - **Leave hidden in the room home found, wherever it came from:** with friends in the player's own room, leaving goes to a new room, and after a reload the app can't tell how the player came.
  - **Asking for the own room again on a reload:** with friends in it, the server makes a new one; the room's code in the address comes back to the same room.
  - **The Daily Trivia's chip beside the room's chip:** two chips crowd a phone's top row, and the room's panel already holds its card while the room waits.

## 2026-11-20 · Join a friend's room from inside a room

- **Decision:** in a room, the room's panel holds "Join with a code", the field for another room's code with "Join", and a code takes the player to its room in one step: the room they leave is told first (`room.leave`), as Leave tells it, so that it drops them at once and passes on the host, with no member left away there, and then they're in the new room, Friends closing behind them (`architecture.md` § 3.6). Only where someone else is in the room they'd leave, a person here now or anyone in its audience, bots and those away aside, they're asked first, "Go to the other room? You'll leave this one.", with "Stay" taking the focus; alone they go with no question. A wrong or expired code says so under the field, and the player stays. A room's link opened where the player was in another room leaves that one as well. The same inside Discord, where Leave from the friend's room goes back to the call's room. These are the main agent's calls within it, which the founder may still change:
  - **The code is looked for before anything is left,** and before the question: a wrong code never takes the player out of their room, and the question only asks about a room that exists. The room's own code says "You're already in that room." without asking the server.
  - **The field is the one where home can't come** (`CodeField.svelte`), labeled "Join with a code", under who's in the room and its cards, over the community's links: wherever the panel shows the room, its audience too, never at a live room's door, which holds the panel alone. "Join" says "Joining…" while the code's room is on its way.
  - **Friends closes as the player moves,** as Leave closes it: the room it showed is gone, the chip shows the new room at once, never home or no room between, and the focus goes back to the chip.
  - **The question is the one dialog Leave uses** (`MoveRoom.svelte`), its words the ticket's, and it comes in the room's panel's chunk, the only place a code is typed in a room. (Amended on 2026-12-13: a private room's way to a public room asks it too, "From a private room, a way to a public room".)
  - **A link on a page load leaves the room the player was last in without asking,** once the link's room is found and is another: the player chose the link outside the room, whose screen is already gone. A link that finds no room leaves nothing, and takes the player home, which may be that very room. The room is kept by its id and code, with the player's id, in the tab and on the device: the tab's first, so that a reload, whose link is that room, leaves nothing, nor does an old tab reloaded leave another tab's room; the device's in a tab that has none, as one a link opens from another app, where the old tab may be asleep and its player away. It's left on a stay of its own that nothing on screen follows, which tells the room once its socket lets the player in and closes, while the link's room comes; at a live room's door, it closes without going through it, since the player never said yes to that stream; and it gives up after 20 seconds. Where the page goes back into that room itself while the leave is on its way, as home after the link's stay ended at once, the leave is called off first, so that the two never take the player's place there from each other. Another tab still in that room is taken over, and says so with "Play here".
  - **Inside Discord, Leave from the friend's room shows alone too:** home is the call's room, which is another room. It's told by the call's room this page found, so a reload that came back to the call's room by its code still offers no Leave there.
- **Why:** with a player always in a room, joining a friend took two steps, Leave then the code, and a room's link opened in a room left the player a member away in the old one until the host's role passed on and someone took their place.
- **What it costs:** the entry grows 0.89 KB brotli, 239.50 to 240.39 KB, the field and the move's logic in it and the question in the room's panel's chunk [M: one run of `npm run check:size` on `dev` and on the branch]. A link opened in a room asks for one more ticket and opens one more socket, to the room left, for a moment.
- **Rejected alternatives:**
  - **Leaving first, then looking for the code:** a wrong code would take the player home, away from their friends, for nothing.
  - **The question alone too, or never:** alone there's nothing at stake, and a question there is one more press; never asking would take a player out of a game night by a mistyped press.
  - **Leaving the room kept as the page starts, before the link's room is found:** a link that finds none takes the player home, which may be that very room, and the leave and home would take the player's place in it from each other.
  - **Asking on a link's page load too:** the page would first open the old room again to see who's there, showing it before the link's room, for a choice the player already made.
  - **The room left kept on the device alone:** an old tab reloaded, as a phone does to a tab it put to sleep, would leave the room another tab plays in.
  - **The room left kept in the tab alone:** a link opened from another app opens a new tab, which knows no room, and the player would stay away in the old one, the very case this is for.
  - **Friends kept open on the new room's panel:** the field the focus was in goes with the old room's panel while the new one comes, and the chip already says where the player is.

## 2026-11-20 · Hidden Word's turn call over who plays when, never over the board

- **Decision:** in Hidden Word, the call that the turn has become the player's is laid over who plays when, under the header, rather than over the middle of the board; where the turn order is left out, as on a short place or at a word of one, it's laid over the middle of the header (`architecture.md` § 3.12). It supersedes where "Hidden Word's clue over the board, and a call as the turn becomes the player's" (2026-11-19) put it, and stays what it was: big, in the tip's pink, beating in, drawn over the layout without moving it, taking no tap and no focus, heard once from its status place, and gone at once with less motion. How is the main agent's call:
  - **Over the turn order,** which the header holds out of the phase, so that the call never follows the phase's scroll onto what the turn needs. On the player's own turn, the turn order rings their seat, which the call says in words. The call sits in the middle of it, or of the header, as far past it over as under where it's taller, and it's one call in one place either way, so that it doesn't start over as a place's height leaves the turn order out or brings it back, as a phone's strip shrinks to its band on the player's turn.
  - **Over the header where there's no turn order:** a short place has no other room that holds nothing the turn needs, and what the header says as the turn comes, "Your turn!" in its chip and the turn's whole time on its timer, the call says too or covers for less than two seconds of it.
  - **The call leaves the page after its moment,** by a timer as long as its showing and its fade, rather than stay on it unseen at the end of its fade: a CSS animation starts over wherever its element is drawn anew, so a call made while the game was out of sight, as while the player looks at the plaza, showed in full as the game came back, any time later in the turn, and one already seen showed again; and one made in a hidden tab waited for the tab to show.
- **Why:** over the board, the call covered the word's letters, and often the mistakes under them, as the turn became the player's and its time ran: the very moment they read the word to choose a letter.
- **What it costs:** for its moment, the call hides who plays when, or on a short place the header, its timer included. On the game's first turn, where the game's line as it starts shows over the header, a short place's call sits under that line.
- **Rejected alternatives:**
  - **The band between the turn and the keys:** it's in the phase, which scrolls where the turn is taller than its place, as at 1280×720 with a phrase of three words, and the band then holds the mistakes; a short place has no band at all.
  - **Over the keys, or beside "Risk the word":** the keys are what the player presses next.
  - **No call on a short place,** as the turn order isn't there: a phone of 360×640 is a short place, and the call is the louder of the turn's signs.
  - **A smaller call between the header and the word's clue:** on a short phone, nothing is between them.
  - **Rising from the header's foot where there's no turn order:** a computer's short place has a header of one row, and the call went past the frame's top, which cut it.

## 2026-11-20 · Partydita's team: a DEV mark, and an entrance with a spotlight and confetti

- **Decision:** the founder's call. One of Partydita's team, as the server marks them (the contract's `team`, in the room's view and in `player_joined`), shows a fixed mark by their name for as long as they're a member: "DEV" in every language, on a chip in the brand's tip pink with ink words, which screen readers hear as "Partydita team" / "Equipo de Partydita", over them in the 3D plaza, in the 2D plaza's list and on the room's panel. As one of them first comes into a room, their entrance plays on every screen there, theirs included: in the 3D plaza, a beam of light comes down from the sky on them, the piñata's confetti bursts over them and a short fanfare plays; on every screen, a notice, "A Partydita dev joined!" / "¡Entró un dev de Partydita!", for a few seconds, which screen readers hear once; and where the 3D plaza doesn't draw it, as off, hidden or without WebGL2, confetti in 2D over the screen. With less motion, no beam and no confetti. A reconnection, a seat taken from the audience and a member already in the room as the page connects play none (`architecture.md` § 3.29). These are the main agent's calls within it, which the founder may still change:
  - **The tip's pink, not the primary's yellow,** for the chip: the yellow is Play and each screen's one main action, and a yellow pill reads as a button. The live chip keeps the danger's fill, and their words tell them apart.
  - **In the 3D plaza, the chip comes before the name,** so that a long name cut short never cuts it; in the lists, after it, as the live chip.
  - **The notice lasts as long as the host's, 4 s,** where the founder said about three: one length for the few-seconds notices, which outlasts the 2.6 s of confetti under it.
  - **At a table, the 2D confetti falls:** the strip frames the table, not where they come in, so the 3D entrance wouldn't show.
  - **The fanfare plays with the 3D entrance alone,** at the player's volume, and with less motion too, with nothing drawn: it was made for the app, as the stunts' sounds were, and it comes in the entrance's piece of the plaza, so the entry carries none of it.
- **Why:** players notice and like it when the people who make the game play with them, and a mark that stays says who they are to whoever comes later.
- **What it costs:** the entry grows 0.89 KB brotli, 240.46 to 241.35 KB: what follows the room for an entrance, the notice, the chip, its texts and the party popper's icon; and the plaza's chunk 0.24 KB, 227.38 to 227.62 KB, the mark over a name and what fetches the entrance. The entrance's own piece, 0.96 KB, and its fanfare, 14.46 KB, are fetched after the plaza's first frame, as the stunts are; what draws the confetti, 1.67 KB, is a chunk the piñata's and the entrance's share, the piñata's own shrinking from 3.48 to 2.21 KB; and the 2D confetti is a chunk of its own, 0.96 KB and 0.09 KB of style, fetched as it first falls [M: one run of `npm run check:size` on `dev` at 2e8b7068 and on the branch].
- **Rejected alternatives:**
  - **Landing from the sky:** their character dropping into the plaza would move what the room's walks place, on every screen, and fight their own first walk.
  - **A red carpet** rolled out to the table: a prop laid across the walkable ground, which everyone would walk over or around, for a moment, and which the strip at a table wouldn't show either.
  - **The notice alone:** it says it, but it's no moment.
  - **No fixed mark, the entrance only:** whoever comes later, or reconnects, wouldn't know who's on the team.

## 2026-11-20 · A player who arrives alone enters a public room [D]

- **Decision:** the founder's call. Opening the app with no room to go to puts the player in a public room, where players who come alone meet others who speak their language, rather than in their own empty room (`architecture.md` § 3.6). "No room to go to" is: no room's link or code, not inside a Discord Activity, which keeps its call's room, not opened for the Daily Trivia (`?daily=1`), and streamer mode off. The server picks the room, through its public room request (the contract's `public` on `POST /api/rooms`, `publicRoom` in protocol), in the player's language: the public room they're already a member of, so that a second tab or the app opened again lands there too; else one with a free place, lobbies first, then the fullest; else a new one. It amends "Always in a room" (2026-11-19) for that case only: a link, a code, the Activity's room, home and what home says go where they went. (Amended on 2026-12-14: the entry's "Create a room with friends" starts in the player's own room, "A way to the player's own room from the entry, and Invite from a public room to it".) These are the main agent's calls within it, which the founder may still change:
  - **Leave shows in a public room, alone too,** and takes the player to their own room: that's how they go private. It's read from the room's view (`view.public`), which a reload keeps and the way in doesn't. A public room is never the player's own, as the contract says, so Leave never lands back in it.
  - **A public room the server doesn't give takes the player to their own room without a word:** any of the request's codes, a rate limit, no connection or an unexpected answer. The player never asked for a public room by name, and their own is where they'd be alone anyway. The server's maintenance shows its screen, as for any way in, and its "Try again" asks for the public room again.
  - **Streamer mode on starts in the player's own room:** strangers would be on the stream, and the room would go live for everyone in it. **So does a page opened for the Daily Trivia:** in a public room, a game a stranger starts would close its screen.
  - **The same start runs after a sign-out and a sign-in on the same page,** once the page's link is spent. Whether it goes to a public room is asked as it runs, so streamer mode turned on before then counts.
  - **A reload comes back to the same room by its code,** a public one too, as any room does. Back after being away long enough that the room let the player go, they come in again as anyone new while it lives; and a public room that's gone takes them home with "That room no longer exists.", as a link to any gone room does.
  - **While a public room comes, the table's placeholder doesn't assume the player creates or hosts it,** as it does while their own room comes: a public room may hold others already. Before the player may play, it assumes nothing, since the start may go either way.
  - **A public room keeps its language:** the lobby's language chip is there to read, for the host too, so the app never asks the room to change it (`localeFixed`, in game-kit's `LobbySnapshot`).
- **Why:** opening the app alone put the player in their own empty room, which felt lonely; a public room gives a player who comes alone people to play with from the first second.
- **What it reverses:**
  - 2026-11-11's public plazas only by appointment ("After the switch, the plaza is made to be shared, and light on the server") and its rejected "Public plazas open all day from the start", with the hold that 2026-11-12 ("The plaza serves the table") and 2026-11-15 ("After Threshold 12, the plaza's next steps come on dev before the switch") kept on them until the weekly night fills;
  - 2026-11-12's rejected "One 'Play now' into a public room" ("The plaza comes first: a bar on a phone, a dock on a computer"): a player who arrives alone is in one with no press at all;
  - and, for a player who arrives alone, 2026-11-19's own room as the page opens, and its Leave shown alone only where home is another room ("Always in a room").
- **What it costs:** strangers in a room, which the server keeps in check as its contract says: names and what players write in a public room go through the stream's stricter filter, and a member away long enough leaves it. The entry grows 0.11 KB brotli, 241.28 to 241.39 KB, the start's way and the protocol's request in it, and the plaza's chunk 0.03 KB, 227.58 to 227.61 KB [M: one run of `npm run check:size` on `dev` at e948a36a and on the branch].
- **Rejected alternatives:**
  - **A note where the public room was refused:** the player never asked for it, and their own room is where they'd be alone anyway.
  - **The language chip hidden in a public room:** the room's language is worth reading for whoever joins.
  - **Public rooms inside Discord:** the Activity's room is the call's, where the player's friends already are.

## 2026-11-20 · In a public room, anyone seated picks the game and starts it [D]

- **Decision:** the founder's call. In a public room, every member seated in it, not only its host, picks the game, changes its options and starts it, as the contract lets them (`room.select_game` and `room.start`): the strip of games over the lobby, the lobby's options, its pace, "More settings" and Start are theirs too (`architecture.md` § 3.8). One pure function says who may (`mayStart`, in the client's `gameHost/mayStart.ts`): the host, and in a public room, a member who is a player, never a bot nor someone in the room's audience. The games read it from their lobby's snapshot (`LobbySnapshot.mayStart`), never working it out themselves.
  - **Everything else stays the host's,** in a public room too, as the contract keeps it: the bots, the room's language, which a public room never changes anyway, removing and blocking, handing over the role, the audience's door and invitations, ending a game, and the night's awards, whose tile stays locked for anyone else, saying that the host opens it. (Amended on 2026-12-11: a public room has no host, and anyone seated in it adds and takes out the bots, opens the awards and moves a game on past what's over, while nobody does the rest, "In a public room, nobody hosts: anyone seated leads its flow".)
  - **Nobody is named as who picked the game, or who starts it, in a public room,** since anyone seated may have: "Picked by Sol" and "Waiting for Sol to start" show only where the host alone picks, and the audience of a public room reads "Waiting for a player to start".
  - **The recommended game, where the room holds none, is still picked by the host's app alone,** so that one ask goes out rather than one from every member; a public room opens with a game picked anyway, as the contract says.
- **Why:** strangers arrive in a public room one by one, and a host who stays without playing would leave everyone waiting.
- **What it costs:** the entry grows 0.19 KB brotli, 241.33 to 241.52 KB, the rule and the audience's new line in it, and the plaza's chunk is 0.13 KB lighter, 227.60 to 227.47 KB [M: one run of `npm run check:size` on `dev` at 82414fad and on the branch].
- **Rejected alternatives:**
  - **Naming the host as who picked the game in a public room:** someone else may have picked it, and the room's view doesn't say who.
  - **Every seated member's app picking the recommended game where the room holds none:** the same ask from everyone, for a room that, being public, always holds one.

## 2026-11-21 · A public room says so on its chip and its panel's head

- **Decision:** the founder's call. In a public room, where strangers may come in at any moment, everyone in it can tell at a glance: its mark, a globe and "Public" / "Pública", shows on the room's chip at the top of the plaza, after how many are in it, and on the room's panel's head, after "Room" or after the live chip. A private room shows none (`architecture.md` § 3.6). These are the main agent's calls within it, which the founder may still change:
  - **The globe,** the usual sign for something anyone can see, on a chip of its own in the raised tone, as a lobby's plain chips: the tip's pink is Partydita's team's, the danger's fill is live, and the primary's yellow reads as a button.
  - **Screen readers hear it as part of the chip's name,** after a dot it doesn't show, "Room KMRT · 4 · Public", and in the panel's head between the label, or the live chip, and the code.
  - **Where the panel's head has no room for both chips,** as on a 320 px phone with the live chip and "Leave", the mark goes under the live chip rather than shrink or cut anything. The room's chip holds it whole at 320 px, in Spanish too.
- **Why:** a player who meets strangers should know they're not among friends, and a player who came by a friend's link should know the room is open to anyone.
- **What it costs:** nothing measurable: the entry is 241.54 KB brotli on `dev` at 82414fad and 241.45 and 241.59 KB on the branch, and the plaza's chunk 227.53 KB and 227.62 and 227.57 KB, within the runs' own spread [M: one run of `npm run check:size` on `dev` and two on the branch].
- **Rejected alternatives:**
  - **"Public" in "Room"'s place on the chip,** as "Public KMRT · 4": narrower, but the chip would read otherwise in a public room than in any other.
  - **The globe alone on a phone:** narrower too, but the founder asked for a word, and an icon alone says less.

## 2026-11-21 · The Daily Trivia's card in a public room's lobby

- **Decision:** the founder's call. In a public room, the Daily Trivia's card shows on the room's panel whenever no game runs there, with others in it too, as it does in a room that waits for players; never while a game runs, and never to the room's audience. Private rooms keep the rule they had: the card while the room waits for players (`architecture.md` § 3.23). Within it, as in a room that waits, it shows in the community's card's place while today's play isn't finished, and once it is, the community's card due shows, and it only where none does (`roomCard.ts`).
- **Why:** a player alone always waits for players, so the card always showed to a player alone in their own room. A lively public room never waits, so the Daily Trivia would have had no way in there but the day's page's link.
- **What it costs:** one more case in the rule (`showsDailyIn`), which reads the room's view.
- **Rejected alternatives:**
  - **The Daily Trivia's chip at the top in a public room,** where it stands only where home can't come: one more chip beside the room's, on a row that has room for only one more on a 320 px phone.
  - **The card in every room's lobby:** a room of friends that's playing together has the night's and the community's cards, and the Daily Trivia waits for when they're waiting.

## 2026-12-04 · The plain table wears the Zapping's look [D]

- **Decision:** the table with no dressing on wears what was the Zapping's look: the top in the wheel's six colors round its curve, the prize wheel tilted up and turning, and a little of each game round it (`ON_TABLE`, `props/plainTop.ts`; `architecture.md` § 3.4). The Zapping wears no dressing of its own, and the `mix` look goes. Every other game keeps its dressing, and the table still stands plain at the choice, now in this look. This replaces the plain table's bit of each game, and the Zapping's look in "The table dressed for each game" (2026-11-15).
- **Why:** the plaza draws before the room's view comes, and with no view the table stands plain. The Zapping is the game the table recommends, which the host's app picks by itself where the room holds none, so nearly every room holds it, and the table changed from the plain look to the Zapping's a moment after the player came in: about 2 s on a computer against the test build, from "Play" to the room's view, and longer on a phone or a slow network. It read as a glitch, as if the table were still loading. Now a room that holds the Zapping shows the table as it first drew, and only another game's pick changes it, which says which game the room holds.
- **What it costs:** the cloth, the wheel and the props that the Zapping's look fetched as a piece of its own now come with the plaza, which grows 2.17 KB brotli, 227.57 to 229.74 KB; the entry stays as it was [M: `npm run check:size`, against `dev` at 9f5c17b8]. A room that holds another game still changes the table once its view comes. The wheel's box, the table's tallest, stops at its face, so that a tap on the ground just behind the table still walks there from a phone (`tables.ts`).
- **Rejected alternatives:**
  - **The top bare until the room's view comes,** then its look: the table still changes on every entry, from bare to dressed.
  - **A short animation as the table changes,** the plain look's props going and the next look's coming with a bounce: the change still comes a moment after the player is in, on every entry.

## 2026-12-04 · The plaza's first frame waits a while for what it shows [D]

- **Decision:** what the plaza view shows from the start is fetched as the plaza is built, and its first frame waits for it, 1 s at most past the moment it could draw (`FIRST_WAIT_MS`, `plaza.ts`; `architecture.md` § 4, 2): the facades' and the logo's textures, the ball, and on a day with a season, its pieces, built in slices before the first frame. What isn't in by then comes in as it arrives, as all of it did before. The stunts and the entrances, which nothing shows until a player calls them, still come after the first frame. This replaces the late textures, the ball and the season's pieces coming once the plaza had drawn (§ 3.4 and § 4 of `architecture.md` as they stood).
- **Why:** the plaza showed with blank houses, a sign without its logo and no ball, and in December without the tree, the gifts or the lights, which came in a moment later: it read as a plaza still loading. In headless Chromium against the test build, on a computer, everything came 0.25 s after the first frame, during the plaza's fade-in; on a phone 4 times slower on a slow mobile network, the first frame at 4.1 s, the facades at about 5.3 s and the season's pieces at about 5.6 s. On this branch's production build, served locally on the same phone, the ball, the season's chunk and the facades are in by 4.2 s and the first frame shows them all, where `dev`'s showed blank houses and no gifts or lights, the facades coming at 4.9 s and the season's chunk at 5.2 s.
- **What it costs:** the first frame comes later on a slow phone: the 3D plaza at 4.34 s rather than 4.02 s on a phone 4 times slower, and 4.48 s rather than 4.43 s on one 6 times slower, within the 5 s budget; the computer's, 0.40 s rather than 0.41 s. Building the season's pieces before the first frame rather than after it takes less of the page's time in long tasks as the plaza loads: 399 ms over 50 ms rather than 627 ms [M: one run of `npm run check:perf -- --date 2026-12-20` on `dev` at e514cdbe and on the branch]. The plaza's chunk grows 0.12 KB brotli, to 229.86 KB [M: `npm run check:size`].
- **Rejected alternatives:**
  - **Waiting for all of it, with no limit:** a slow or stalled network would hold the plaza, behind the splash, for as long as its slowest piece took, where a plaza without its dressing still lets the player in.
  - **Fading the pieces in as they come:** they'd still come after the plaza shows, a moment later on every entry.

## 2026-12-04 · A few walkers in production's plaza [D]

- **Decision:** production's plaza has 3 local walkers strolling about, the test build's walkers (`VITE_PLAZA_WALKERS`, `apps/client/.env.production`; `architecture.md` § 3.4). The test build keeps its 6. The setting loses its `TEST_`, since production reads it too. (Amended on 2026-12-11: production has 6 too, which give way to the room's members, "Six walkers in production, in the videos' looks, giving way to the room".)
- **Why:** before anyone else comes, production's plaza held the player alone, and felt empty. The walkers were already built, tested and measured, and keep off the seats and out of the close-up's way; the test build had them "so the plaza has some life to one testing alone", which is what production lacked.
- **What it costs:** 3 avatars more to draw, well inside the 30-avatar budget with a full room of 12 (§ 6). They're local to each plaza, so two players see them in different places, and they're no players: they have no name, no card and no seat.
- **Rejected alternatives:**
  - **As many as the test build's 6:** a plaza that busy before anyone comes would read as full, and they'd crowd the room's members once a room fills it.
  - **Walkers the server places, the same for everyone:** the server would hold fake players in every room for a plaza's looks.

## 2026-12-04 · Android opens the site as a Trusted Web Activity [D]

- **Decision:** Partydita's app on Google Play, `com.partydita.app`, is a Trusted Web Activity (`apps/android`; `architecture.md` § 1): a small app with no code of the client's, which opens https://partydita.com full screen in the phone's browser. A dev app, `com.partydita.app.dev`, opens the test build's site beside it. It replaces the production client's Android app in the same listing, and Capacitor for Android, which `architecture.md` § 1 proposed; Capacitor stays the proposal for iOS.
- **Why:** the app is the site, so every deploy reaches it with the next load, with no release on Play, and nothing of the client is built twice. The sites already vouch for both apps (`tools/android/assetLinks.ts`), and the sign-ins work as on the site, Discord's and Google's by redirect on the site's own origin. Capacitor would need a platform of its own, a native sign-in with Google, Discord's way back into the app, and a release on Play for every change: a threshold of its own.
- **What it costs:**
  - It needs a browser that opens a Trusted Web Activity, as Chrome, on nearly every Android phone; elsewhere, the browser opens the site with its bar.
  - A player of the earlier app who played as a guest comes in as a new guest: that app kept its session in itself, not in the browser. One signed in with Discord or Google signs in again.
  - Production's site has to name the key Google Play signs the app with before players install it, or it opens with the browser's bar.
- **Rejected alternatives:**
  - **Capacitor,** the client packaged in a web view of the app's own: above.
  - **Keeping the earlier Android app:** another client than the site's, with the look and the flows that 0.58.0 replaced.

## 2026-12-05 · The Daily Trivia offers itself to a server's channel [D]

- **Decision:** the founder's call. Inside a Discord Activity, every start of the Daily Trivia sends the Activity's instance, for the server to count the plays in each Discord server, never who played; and in a server's channel, a finished Daily Trivia's result offers to have it arrive there every day, with a button that opens Discord's page that adds the app to that server. It doesn't show where the server says the Activity runs in a DM or a group, nor outside Discord, never covers the result or the share's buttons, and its close is remembered on the device (`architecture.md` § 3.23). These are the main agent's calls within it, which the founder may still change:
  - **Asked before it shows, once per page:** the server says whether to offer it as a result first shows, and it shows only where the server answers with the link. The API's contract says not to offer it in a DM or a group, and only the server can tell. A check that fails says nothing, since the player asked for nothing, and nothing asks again that page.
  - **A fresh link on each press,** rather than the one the check brought: a link works only for a short while, and a result can stay on screen far longer.
  - **On the result as the screen opens on it again too,** not only right after the play: it's the same finished result.
  - **Its place and look:** a card under the share's buttons and when the next one comes, over the stats, with the Daily Trivia's calendar in a disc beside the question, and its button the secondary: sharing stays the result's main action.
  - **Its words:** "Want the Daily Trivia to arrive here every day?" / "¿Quieres que la Trivia del día llegue aquí todos los días?", "Add it to this channel" / "Agregarla a este canal" on its button, and a round close heard as "Don't show this again" / "No mostrar de nuevo". No line on who can complete it: Discord's page says so.
  - **Its button keeps it offered:** the app learns nothing back from Discord's page, so a player who came back without adding it can try again. Only the close hides it for good, on that device, in every server.
  - **A press that fails** says why under the button, as the share's line does; maintenance shows its screen, whose "Try again" presses again; and where the server says the Activity can't have it at all, not in a server's channel, no Discord sign-in, or nothing here to check it with, the offer goes for the page.
- **Why:** a channel that added the app gets the Daily Trivia every day with a button that opens the Activity there, which brings its players back each day; the players who'd want it are the ones who just played it there.
- **What it costs:** one call to the server per page where a result shows inside an Activity, and one more per press. The entry grows by 0.44 KB brotli, 241.65 to 242.09 KB, with the offer's store, its call and its texts, and the screen's chunk by 0.37 KB, 6.31 to 6.68 KB, and 0.14 KB of style [M: one run of `npm run check:size` on `dev` at 68fe8d05 and one on the branch].
- **Rejected alternatives:**
  - **Showing it in every Activity, and hiding it as a press meets `not_in_server`:** it would be offered in DMs and groups until pressed, where the contract says not to offer it.
  - **Telling a server's channel from Discord's SDK,** which reads it from the Activity's address: a capability more on the platform for what the server already says, and the server's word is the one that counts.
  - **Its button hiding it for good, as the community card's use does:** a player who closed Discord's page without adding it, or who can't add apps to that server, would never be offered it again, in any server.

## 2026-12-05 · The card after a game stands in a computer's margin where the table takes the whole screen

- **Decision:** at a computer's table with no plaza beside it (hidden, from the room's audience, or without the 3D plaza), where the table takes the whole screen, the card after a game stands at the foot of the margin its game's column leaves at the left, as wide as that margin and never narrower than 240 px, rather than at the top of the screen, centered, where it covered the strip of games and a game's end's head. On a computer it's then always at the screen's bottom left, over the plaza's column or the margin, and moves between them as the plaza hides or shows (`architecture.md` § 3.20). A phone keeps it at the top. It's the main agent's call, made fixing the card covering the strip where the table takes the whole screen, and it extends 2026-11-18's "The card after a game stands at the foot of a computer's column".
- **Why:**
  - **A full-screen table centers its game's column,** at most 800 px wide, and leaves the rest of the screen's width at its sides free from top to foot: a lobby's strip, its options and its Start, and a game's end's head, podium, ranking and actions, all stay within the column.
  - **The same corner as the column's,** so that on a computer the card has one place whether the plaza shows or not, and reads from the layout's own state: whether the plaza is beside the table, and the column's sizes the table's panel lays it out with.
- **What it costs:**
  - From a page 1280 px wide, the margin holds a card 216 px wide or more, whose words take more lines than at the top.
  - Narrower, as a Discord window on a laptop at 1000×600, the margin is 100 px and nothing on the table is free: the card, 216 px wide, reaches over the left of the column's foot, a lobby's players and, with a level up, the option over them. At the top it covered the strip's games from the third on and the eye instead.
  - On a phone, a table over the whole screen has no margin: the card stays at the top, over its strip of games, as before. Turned sideways, at 640×360, nothing on the screen as tall as the card is free, with the plaza beside the table or not: only a shorter card would fit.
- **Rejected alternatives:**
  - **At the screen's foot, centered:** a lobby's Start and a game's end's actions are there.
  - **The column's width, as if the plaza showed:** at 1280×720 it reaches 108 px over the column's foot, a lobby's players.
  - **The right margin, or the left one's top:** as free at the sizes that have room, but the card would stand somewhere else than over the plaza's column, and cross the screen as the plaza hides or shows.
  - **A shorter card on a short screen,** its lines side by side or fewer: what the card says changes, the founder's call.

## 2026-12-07 · Brazilian Portuguese, carried and offered per build [D]

- **Decision:** the founder's call. The app carries a third language, Brazilian Portuguese (`pt`), in every build, and offers it only where the build names it (`VITE_EXTRA_LOCALES`, `apps/client/.env.*`; `architecture.md` § 4): the test build and the dev server do, production doesn't, until the founder turns it on. Spanish and English are offered everywhere. These are the main agent's calls within it, which the founder may still change:
  - **Every text has a Portuguese one, English until it's translated.** The types require the language everywhere, so the tickets that translate it only change texts. `tools/i18n` counts the texts still in English, and fails while production offers Portuguese with any of them left.
  - **What a build doesn't offer is never picked:** the browser's languages, the saved choice and the switches all read the offered ones alone, and a room's content language chip lists only those. A player who picked Portuguese in the test build gets the usual pick in production.
  - **Named "Português", "POR" in a small switch,** whose short name starts its full one, so that a voice saying what shows presses it; the page says `pt-BR`.
  - **The Daily Trivia stays in Spanish and English:** a Portuguese player gets the Spanish one, as the server answers any other language. The Impostor has no regions in Portuguese, only its neutral one, shown as "Brasil".
- **Why:** the server plays Portuguese rooms already, with Spanish content where it has none of its own, and offers the language only where it's turned on. The app carrying it in every build lets the test build be played in it while the texts are translated, ticket by ticket, without a branch that drifts.
- **What it costs:**
  - The entry grows by about 0.1 to 0.2 KB brotli, 242.41 to between 242.52 and 242.60 KB, with the third language's names and loaders [M: one run of `npm run check:size` on `dev` at 6ec1a0c4, two on the branch]. Portuguese's texts are a chunk of their own outside the entry, as each language's are.
  - Google Sans's subset holds the letters of Google's own Portuguese texts for its button, "Continuar com o Google" and "Fazer login com o Google": F, m and z more, 3.77 to 4.00 KB. Roboto's Latin subset already held every letter of Portuguese.
  - Until they're translated, a test build in Portuguese shows English, with Spanish content in its rooms.
- **Rejected alternatives:**
  - **Reading the offered languages from the server as the app starts:** the language is picked before any call to the server, for the entry's first frame, and a call that fails would change the pick.
  - **Offering Portuguese in every build at once:** production would show English to Portuguese players until every text is translated.
  - **A short name "PT":** it isn't the start of "Português", so a voice saying "PT" wouldn't press it.

## 2026-12-07 · The games' names in Brazilian Portuguese [D]

- **Decision:** confirmed by the founder on 2026-12-07. Each game's Portuguese name is its `name/pt.ts`, and the texts that name a game say it the same way:

  | Game | In Portuguese |
  |---|---|
  | Tutti Frutti | Stop, its shout and its button "Stop!" |
  | Impostor | Impostor, a clue a "dica" |
  | Hidden Word | Palavra secreta |
  | Trivia | Quiz |
  | Daily Trivia | Quiz do Dia |
  | Tough Call | Você prefere? |
  | Rate Them | Que nota você dá? |
  | 21 | 21 |
  | Shuffle | Zapping |
  | Tonight's Awards | Prêmios da noite |

- **Why:** each is the name Brazilian players already give the game, or the question it asks, as Spanish's are.
- **Rejected alternatives:**
  - **"Forca" for Hidden Word:** the game draws a balloon that pops, not a gallows.
  - **"Quanto você dá?" for Rate Them:** it reads with a double meaning in Brazil.
  - **Keeping the English names:** only Impostor and 21 read the same in Portuguese.

## 2026-12-07 · The Daily Trivia in Brazilian Portuguese where the build offers it [D]

- **Decision:** the founder's call. A player whose language is Portuguese, in a build that offers it, plays the Quiz do Dia in Portuguese: today's status, a start and the channel's install ask the server for `pt`, and a shared result links the day's Portuguese page, `/hoje/14`. A build that doesn't offer Portuguese asks what it asked before, Spanish or English (protocol's `dailyLocale`, given the build's offered languages; `architecture.md` § 4).
  - **It replaces** the bullet of "Brazilian Portuguese, carried and offered per build" (above, the same day) where a Portuguese player got the Spanish Daily Trivia.
- **Why:** the server plays the Daily Trivia in Portuguese where it offers it, its questions, categories and answers and its public page, so a Portuguese screen no longer shows Spanish questions.
- **What it costs:** the entry grows by 0.01 KB brotli, 242.79 to 242.80 KB [M: one run of `npm run check:size` on `dev` at 8df00c70 and one on the branch].
- **Rejected alternatives:**
  - **Reading the player's language alone,** which the offered languages already narrow: the same requests today, but `dailyLocale` naming the build's languages keeps a build without Portuguese from ever asking for it, whatever language reaches it.

## 2026-12-07 · A public room's language chip shows its lock, and says why [D]

- **Decision:** the founder's call. In a public room, the host's language chip in the lobby shows a lock, and a press opens one short line in the place where the languages would open: "Public rooms keep their language." ("Las salas públicas no cambian de idioma.", "Salas públicas não mudam de idioma."). It closes as the choices close: the chip pressed again, or another chip opened. The press asks the room for nothing. These are the main agent's calls within it, which the founder may still change:
  - **The host's alone,** as the languages were the host's alone in any room: everyone else's chip stays there to read, with no lock, in any room. (Amended on 2026-12-11: a public room has no host, so the lock and its line are whoever leads its lobby's, anyone seated in it, "In a public room, nobody hosts: anyone seated leads its flow".)
  - **The lock at the chip's end,** where a list's chevron would be, in the name's muted color: Material Icons' round `lock`, as the kit's other icons are.
  - **The chip stays a button that says it's locked:** `aria-disabled`, so that a screen reader says it's unavailable and still lets it be pressed, and the line as its description, there unseen until the press shows it, so that the reason is said as the chip is reached.
  - **It lives in game-kit** (`OptionChip`'s `locked`, which `LocaleChip` gives), so every game's lobby has it without a change of its own. (Amended on 2026-12-13: a public room's lobby no longer shows the chip, and the lock and its line are gone, "A public room's lobby chip: its code goes".)
- **What it amends:** 2026-11-20's "A public room keeps its language" ("A player who arrives alone enters a public room"), where the chip was there to read, for the host too: the founder, hosting a public room, pressed it, nothing happened, and nothing said why.
- **How a player changes the language:** they leave to a room of their own, from the room's name at the top, then "Leave", and pick it there. The line doesn't say so: the founder wants it very short. (Amended on 2026-12-13: the chip offers a public room in each other language under the line, and a change in the settings asks to go to one, "From a public room, a way to one in another language".)
- **Why:** a control that does nothing when pressed reads as broken. A lock says it can't change before the press, and the line says why after it.
- **What it costs:** the entry grows by 0.03 to 0.04 KB brotli, 242.76 to 242.79 and 242.80 KB, with the line in the Spanish texts it counts; the chunk the games share grows 0.12 KB, the chip's lock, its line and their style, and the icons' chunk 0.07 KB, the lock [M: one run of `npm run check:size` on `dev` at 8162c595, two on the branch].
- **Rejected alternatives:**
  - **Saying in the line how to change it:** longer than the founder asked for.
  - **The chip hidden in a public room:** 2026-11-20 already turned it down, since the room's language is worth reading for whoever joins.
  - **The lock and the line for everyone in a public room:** the languages were never anyone else's to pick, in any room, so their chip has nothing to explain.

## 2026-12-09 · ¡Cambio!'s prototype, offered per build and drawn on its one button

- **Decision:** ¡Cambio!'s client, its first three microgames (`architecture.md` § 3.30), these are the main agent's calls within the ticket, which the founder may still change:
  - **Offered per build,** as Portuguese is (2026-12-07): listed where the build's setting names it (`VITE_EXTRA_GAMES`), the test build's and the dev server's, and never in production's, whose server doesn't play it.
  - **The rules are the server's own,** copied byte for byte and proved the same by its test vectors, never written again here, so that a device and the server never disagree on a verdict.
  - **A heart lost is read from the views,** a count that fell, and the player's own from their private verdict at once, since a game is given no events of the room's.
  - **The stage's words are drawn as generated content,** not text: the whole stage is one button, and an audit reads a button's visible text as what it must be named by, whatever screen readers hear of it. They're said beside it.
- **Why:** the prototype is for the founder to play in the test build before its rules settle; production's players see nothing of it.
- **What it costs:**
  - Production's entry carries its name and its card, about 0.45 KB brotli, 242.91–242.95 KB to 243.24–243.39 KB [M: `npm run check:size`], since the size check wants every game in the workspace a chunk of its own. Leaving them out of a build that doesn't offer them would need the check to know which games a build offers.
- **Rejected alternatives:**
  - **Listed in every build, as the other games:** production's table would offer a game its server refuses (`unknown_game`).
  - **The heart-lost events passed to games:** a change to every game's context for one prototype.
  - **The stage's words outside the button,** over it: a change to game-kit's stage, its layout and every action game's.

## 2026-12-09 · ¡Cambio!'s microgames are played by the player's own character

- **Decision:** the founder's call. In ¡Cambio!'s microgames, the player's own plaza character, drawn flat and whole, plays each one, where their avatar's face was the head of a balloon, of a car seen from above and of a stick figure (`architecture.md` § 3.30). It hops on a foot pump in Infla, drives a small car seen from the side in Estaciona, and jumps in the middle of La cuerda, whose rope the game's other players' characters turn, a post where there are fewer than two; and it reacts, straining while Infla's button is held, jumping for joy on a pass, its eyes crossed and its hat knocked off on a miss, and grey while out. How the drawing reaches the game is the main agent's call:
  - **One drawing, in game-kit** (`CharacterFigure.svelte`): the client's flat drawing moved there whole, with three faces added and its hat drawn apart where asked, and the client's frame holds it for the Shop and the flat portraits, which draw as before. Its colors, the characters' and the plaza's palette they come from, moved to `ui` (`characterColors.ts`, `plazaPalette.ts`), which the plaza reads and re-exports.
  - **A seat says what its player wears** (`GameSeat.character`): the character they chose, or until they choose, the one their id gives them, as the Shop and the plaza decide it, so that no game needs a rule of its own for it.
- **Why:**
  - **It's what players dress in the Shop:** their character playing makes what they wear theirs in the game too, which a face on a balloon didn't.
  - **One source for how a character looks flat:** a piece added to the plaza is drawn the same in the Shop, a portrait and a game, by the same code, and rule 6 holds: a game imports game-kit alone, and game-kit imports `ui`, never the plaza or the client.
- **What it costs:**
  - The entry grows by 0.04 to 0.12 KB brotli, 243.41 to 243.45 and 243.53 KB: the drawing, now with its three faces and its hat apart, is the one chunk the Shop, the portraits and the game share. ¡Cambio!'s chunk grows by 1.42 KB, 14.46 to 15.88 KB, with its three scenes and their star [M: one run of `npm run check:size` on `dev` at 2529dc7e and two on the branch; the game's chunk measured apart, brotli at its highest quality].
  - `ui` holds a palette that isn't the theme's: the plaza's red and the theme's red are two colors with one name, as they were before, each in its own module.
  - The drawing is the character from the front, as the plaza's flat portrait has it: in Estaciona, seen from the side, it still faces the player over the door.
- **Rejected alternatives:**
  - **The client handing its drawing to the games** through their context: the code that builds a game's context is in the entry, so the drawing would come with it, or be fetched apart, the game's scene drawing no one until it came, and every game's tests would need a stand-in for it.
  - **The colors in `ui` as values of their own,** the plaza keeping its palette: the same red and dark would be written in two places.
  - **The colors in game-kit:** the plaza, beside game-kit in the layers, can't import it.
  - **A copy of the drawing in the game:** two drawings to keep the same, piece by piece, each time a piece is added.
  - **The avatar's face kept, on a body:** the founder chose the character the player dressed, whose pieces the face doesn't show.

## 2026-12-11 · Emotes, the profile and the Shop frame the player [D]

- **Decision:** the founder's call. The sheets about the player show the player, rather than an empty table (`architecture.md` § 3.4, § 3.6, § 3.26):
  - **On a phone held upright,** while Emotes, "Your profile" with its steps or the Shop is open and the player isn't seated, the plaza's box over the sheet frames the player in close, turned to the camera and whole in the box. Every other sheet, as Friends, the settings, streamer mode's, the audience's or a share, still frames the table. It amends "On a phone, a sheet pushes the plaza into a framed box" (2026-11-12), whose box framed the table, never a close-up.
  - **On a computer,** while Emotes or "Your profile" is open and the player isn't seated, the camera takes the Shop's close-up at the left of their panel, the veils clear, as the Shop's try-on does ("Your character on a computer: the camera in close", 2026-11-15).
  - **A gesture or a quick phrase picked leaves Emotes open,** on every platform, for the next one; it closes as any sheet does, by its Close, a tap outside, Escape, B or Back. It amends "Gestures and quick phrases: Emotes opens a sheet" (2026-11-15), where a pick closed it.
  - **Seated at the table, nothing changes:** the strip or the column frames the table as before.
- **How,** the main agent's calls within it, which the founder may still change:
  - **One list of the sheets about the player, in the client** (`App.svelte`), and the two calls the plaza already had: the close-up (`lookAtPlayer`), with nothing at its right in the box, and the table (`frameTable`) for every other sheet. While the plaza is boxed, the client tells it that nothing covers its foot, since the bar hides under the sheet, so the close-up frames the player in the middle of what the row of the chip and the gear leaves of the box.
  - **The close-up's own framing, in the box too:** at least 3 m tall around the player, so that in the box's least height, 164 px with that row's 44 over its top, the player in a top hat stands about two fifths of the 120 px left.
  - **In the box, the close-up draws at the plaza's full rate,** as on a computer, rather than the table's capped one, so that a gesture plays as smoothly as in the plaza; the box is smaller than the screen.
- **Why:** with the player standing in the plaza, the box showed an empty table just as they changed their look or picked a gesture, and a pick closed the sheet, so they saw their gesture only as the sheet went, and opened it again for the next one. The close-up is the Shop's on a computer already, so no new camera was needed.
- **Rejected alternatives:**
  - **A view of its own for the player in the box,** as the table has (`camera/box.ts`): the close-up already frames the player within what covers the host's top and foot, and the box is its host.
  - **Each sheet saying it's about the player,** through the room the screen gives the sheets (`ui`'s `sheetRoom.svelte.ts`): a change to every sheet's room for three sheets that one screen holds.

## 2026-12-11 · Six walkers in production, in the videos' looks, giving way to the room [D]

- **Decision:** the founder's call. Production's plaza has 6 local walkers, as the test build does (`VITE_PLAZA_WALKERS`, `apps/client/.env.production`; `architecture.md` § 3.4), and the first six wear the looks of the characters in Partydita's videos, in a fixed order, held as character keys in the walkers' cast (`walkerDesigns`). As the room fills, the walkers give way: one leaves the plaza for each member besides the player, so that walkers and members stay at seven until the room has seven, and then no walker is left; they come back as members leave (amended on 2026-12-15: for each person, never for one of the room's bots, "The walkers wait for the room, and give way to its people alone"). No walker wears the look of anyone in the room: one whose look the player or a member wears is skipped, the next design taking its place. These are the main agent's calls within it, which the founder may still change:
  - **The plaza works it out itself,** from the members it draws and the player's look, which the client already gives it: no new call, and the plaza still knows nothing of rooms. Two looks are the same when the color, every piece and the accent are, whatever the mood or the gaze.
  - **The last walker in the cast's order leaves first,** so the videos' looks are the last to go.
  - **One who leaves shrinks away where it is,** and is taken out of the crowd, as a member who leaves is; **one who comes back grows in at a free spot,** off the seats (amended on 2026-12-14: where its stroll has it, "Walkers stroll in step on every screen"). The plaza keeps one design to spare, for a walker whose look the player wears: a member in a walker's look has already taken a walker's place.
  - **The rest of the cast follows the videos' looks,** reordered so that the first 18, which the performance check strolls, wear every accessory but the bow, which the cast never had, the player's own until they choose, and every face, neck and pattern. Two of them gained a piece for it: the one in cat's ears a bandana, and the one in a graduation cap a clown's nose.
  - **The performance check asks for 29 walkers,** so that its room's 11 others leave 18 strolling: the same 30 avatars as before.
- **What it amends:** 2026-12-04's "A few walkers in production's plaza", which turned 6 down because they'd crowd the room's members once a room fills: now they give way to them. That entry gets a note.
- **Why:** players meet in the plaza the characters they've seen in the videos, and a plaza with few in it has as much life as the test build's, while a full one has no more walkers than members leave room for.
- **What it costs:** with fewer than four in the room, production's plaza draws up to 3 avatars more than it did, 7 in all; with four, as many; from five on, fewer, and from seven on, 3 fewer. The plaza's chunk grows 0.44 KB brotli, 229.95 to 230.39 KB, and the entry 0.04 KB, 243.71 to 243.75 KB [M: one run of `npm run check:size` on `dev` at 43d6efda and one on the branch]. The performance check's first 18 walkers wear the cat's ears and the graduation cap besides, 3.8% more triangles than the 18 before, and its 30 avatars draw as they did: on a phone drawn on the CPU, 33.0 and 29.6 fps in the plaza against 33.4 and 28.6, and 30 fps in the box and at the table in every run; on a computer on Medium, 11.8 and 12.6 fps in the plaza against 12.2 and 12.7; no leak [M: two runs of `npm run check:perf` on `dev` at 43d6efda and two on the branch, in turn].
- **Rejected alternatives:**
  - **The client telling the plaza how many walkers to show and which looks to skip:** a new call carrying what the plaza already has, the members it draws.
  - **Hiding the walkers who give way, kept in the crowd:** others would walk round someone unseen, and the close-up on the player, which brings everyone back as it moves out, would bring them back too.
  - **Redressing a walker in the place of one skipped:** it would change its clothes before the player's eyes.
  - **Walkers the server places, the same for everyone:** as 2026-12-04 found, the server would hold fake players in every room for a plaza's looks.

## 2026-12-11 · The Android app's splash shows the sky alone [D]

- **Decision:** the founder's call. Until the page paints its own splash, the Android app shows the theme's sky alone, with no logo (`apps/android`; `architecture.md` § 1). The logo comes with the page's splash, as the browser fades the app's into it.
- **Why:** both splashes drew the logo, and as one faded into the other it jumped. Recorded frame by frame on a phone with a raised display size, the app's logo was 181 dp wide, centered on the whole screen, and the page's 203 CSS px, 60 % of the width, centered between the system bars, 9 px higher. The browser draws the app's image at a size of its own, and centers it where the page can't know, since the bars differ from one phone to another, so no size or place of the page's can match it on every phone.
- **What it costs:** for the moment before the browser paints the page, about a third of a second on that phone, the splash is the sky's color alone; a change to the app itself, so a new build on Play.
- **Rejected alternatives:**
  - **The page's logo at the app's size:** it ends the jump in size on the phone it was measured on, but not the one in height, nor on a phone where the browser draws the app's image at another size.
  - **No splash in the app:** the helper then shows nothing until the browser paints, and the app seems not to have opened.

## 2026-12-11 · A phone's lobby keeps its options and its whole description [D]

- **Decision:** the founder's call, after trying a game's lobby on a short phone that fit it with no scroll: the Start bar in one row, "How to play" as a round "?" beside the name, and no picture where the games' strip over the lobby shows it already stay; the options in one sideways row, the fold's head among them, and the description cut to two lines with a press that shows the rest go back to how they were. A lobby may scroll on a short phone again, by up to about a long description and a second row of options.
- **Why:** the founder found the options' row and the press for the rest of the description harder to read than the scroll they saved.
- **The accessibility check** no longer plays the lobbies on two short phones, which it did only to fail one that scrolls.

## 2026-12-11 · In close on the player, only whoever is in the camera's way steps aside [D]

- **Decision:** the founder's call: friends stay in view while the player gestures to them. In close on the player, under Emotes, "Your profile" and the Shop, whoever stands more than 0.5 m nearer the camera than the player steps aside only where they'd show over them, within two bodies' width of the camera's line to them, or where they stand more than halfway to the camera, and would show bigger than the player (`standsBefore`, `architecture.md` § 3.4). Whoever stands nearer the camera but further to a side stays. It's what "Your character on a computer: the camera in close" (2026-11-15) says, "Who stands beside or behind them stays", which the code had kept for whoever stood beside or behind them alone: anyone nearer the camera stepped aside, however far to a side, and since "Emotes, the profile and the Shop frame the player" (2026-12-11), friends gathered round the player vanished as they opened Emotes.
- **How,** the main agent's calls within it, which the founder may still change:
  - **Measured from the camera where it stands on that frame,** as the close-up at a table measures who's in its way, so that whoever comes near it on its way in steps aside as it comes.
  - **Two bodies' width,** the player's and theirs: nearer the line, some of the player shows behind them.
- **Rejected alternatives:**
  - **Nobody stepping aside under Emotes:** a friend right before the player hides the gesture they're picking, and one who walks by near the camera shows as big as the picture.
  - **Those in the way fading rather than shrinking away:** a new kind of drawing for the avatars, for one case.

## 2026-12-11 · The host's crown over their name, said as one comes in, and the night's points with a trophy [D]

- **Decision:** the founder's call, so that everyone in a room knows who hosts it (`architecture.md` § 3.4, § 3.6, § 3.7):
  - **The host's crown before their name over them,** in the 3D plaza and in the table's strip, before the team's "DEV" where both apply; nobody else's name wears it.
  - **As the player comes into a room with someone else in it, a line for 4 s,** where the host's notice shows: "Ana is the host" / "Ana es el anfitrión", or where they host it, "You're the host" / "Eres el anfitrión", and in Portuguese too. Never alone or with bots alone, as in the player's own room as the app opens, and never doubled with the notice that the host changed.
  - **Neither in a public room,** which will have no host there (`view.hostId: null`); until then, its host isn't marked.
  - **The night's points with a trophy** in place of the crown, so that the crown means the host alone. `ui` had Lucide's trophy among the chrome's icons already.
- **How,** the main agent's calls within it, which the founder may still change:
  - **The plaza takes an icon before a name** (`PlazaMember.icon`), one of the chrome's icons, beside the mark in words it had, which stays as it was. It's drawn in the icons' round strokes, in the primary's yellow, as the room's panel draws the host's crown, and before the mark, so that the host's name starts with the crown, then "DEV", then the name; it's measured with the name, so a long name cut short never cuts it, and the names at a table stack with it whole.
  - **One rule says whose name wears it,** in the roster both plazas read (`roster.ts`'s `crown`): the host's, in a room that isn't public. The player's own name isn't drawn over them, so a host sees the crown on nobody's name.
  - **Screen readers hear it in the 2D plaza,** the plaza's accessible path, since the 3D plaza's names are a picture they skip (`architecture.md` § 8): its list says "Host" / "Anfitrión" under the host's name, before where they are, as the room's panel says it, and its faces, which wore the host's crown in every room, wear it only where the 3D plaza's names do, so that a public room shows it nowhere in the plaza.
  - **"Someone else in it" is Leave's rule** (`othersHere`): a person here now besides the player, or anyone in the room's audience; bots and those away don't count.
  - **The line is the host's notice,** in its place, for its 4 s, heard once from its status, with its crown: one notice for both its news, so that a change while the line shows takes its place, and the two never show at once. It shows each time the player comes in, by a link or a code, through a live room's door, back after a stay that ended, into the next room on a move, and on a reload, and to the room's audience too, as the host's notice tells it; never as the room comes back from a reconnection, nor to those already in the room as someone comes in. The notice that the host changed is left as it was in a public room, where the role will have nobody to go to.
  - **A game's podium wears a trophy on the first place, as the night's points do,** the founder's call: the crown is the host's alone. It replaces the podium's crown of "The podium in the new look".
- **Why:** the host showed only on their row in the room's panel and on their card, which a phone keeps behind the room's chip: nothing marked them in the 3D plaza or in the table's strip, and nobody was told who hosts the room as they came in. And the same crown marked who led the night's points, in the same panel.
- **What it costs:** the plaza's chunk carries the icon's drawing, and the entry the line's rule and its texts; not measured here, since `npm run check:size` runs by hand before the merge. The accessibility check plays the line as `notice/host-here`, and as every state that starts in a room with others, Ana hosting it, shows it for its first 4 s.
- **Rejected alternatives:**
  - **A crown on the host's avatar in 3D:** a player may wear a crown as their character's accessory, and a second one would read as theirs.
  - **The crown as an emoji in the name:** each device draws it its own way, and it isn't the crown the room's panel and the host's notice show.
  - **The plaza's mark as a list of marks,** words or icons: it would change the team's mark's shape for one icon.
  - **A notice of its own for the line,** beside the host's: two notices about the host could show at once.
  - **The line with bots alone:** the player's own room as the app opens would say "You're the host" every time, to nobody.

## 2026-12-11 · In a public room, nobody hosts: anyone seated leads its flow [D]

- **Decision:** the founder's call. A public room has no host, as the contract says from this date (its view's `hostId` is always null there): strangers meet there, and the first one in held power over the others. What a host did splits by what it does to the others (`architecture.md` § 3.2, § 3.6 and § 3.8):
  - **Anyone seated in it leads its flow:** every member who is a player, never a bot nor someone in the room's audience. Since 2026-11-20 they pick the game, change its options and start it; now they also add the room's bots and take them out, in the lobby and on the room's panel, open the night's awards from their tile (amended on 2026-12-13: a public room has no strip, so its awards open as the night's final ends, "A public room's lobby shows only the Zapping"), and move a game on past what's already over: "Back to the lobby" on every game's podium and on the awards' night table, the Impostor's "Next round" at a round's result, and the awards' "Next".
  - **Nobody does what a host does to the others:** removing or blocking someone, "Make host", "End game", the audience's door and its invitations, the Impostor's skip of a turn and its early vote, and the Zapping's skip. They still read the room's host, so they show for nobody there; the room refuses any of them with a code of its own (`public_room`), which says "Nobody can do that in a public room." ("Nadie puede hacer eso en una sala pública.", "Ninguém pode fazer isso em uma sala pública.").
  - **One pure function says who leads,** `mayLead`, in the client's `gameHost/mayLead.ts` (`mayStart`, renamed, as it says more now): the host, and in a public room, a member seated in it who is a player. The games read it from what game-kit hands them, never from the room's host: the lobby's `LobbySnapshot.mayStart`, as before, and in a game, `GameSnapshot.mayLead`, which game-kit reads as `leading` (`screenRoomOf`), and `leadSeated` for one who leads and has a seat in what the view plays, as the room refuses a move from one who only watches.
  - **A room that isn't public is unchanged:** its host leads it, and does the rest.
- **How,** the main agent's calls within it, which the founder may still change:
  - **The language chip's lock and its line go to whoever leads a public room's lobby,** anyone seated in it, where 2026-12-07 gave them to the host alone ("A public room's language chip shows its lock, and says why"). With no host, the lock would show for nobody, and a press would do nothing and say nothing, which that decision was made to stop. The audience still reads the chip with no lock.
  - **The awards' tile no longer says who opens it:** only whoever may pick sees the strip, and they may open the awards too, so "Sol can open the awards" was left with nobody to show to, and its words went.
  - **It reaches production in one release with the room's side:** an app that offered these to the host alone would offer them to nobody in a public room with no host.
- **Why:** strangers arrive in a public room one by one. A host who stayed without playing, or who simply came in first, left the others waiting on them, or held power over them. Every phase of every game ends by its own deadline, so none needs a host to move on, and whoever bothers the others can still be reported.
- **What it amends:** 2026-11-20's "In a public room, anyone seated picks the game and starts it", whose "Everything else stays the host's" kept the bots and the awards the host's, and 2026-12-07's "A public room's language chip shows its lock, and says why", whose lock was the host's alone.
- **Rejected alternatives:**
  - **No lock for anyone in a public room,** every chip there to read: the press that did nothing and said nothing, which 2026-12-07 ended.
  - **The cut-short controls for anyone seated,** as the skip of a turn: one stranger could cut another short; the room refuses them anyway.

## 2026-12-12 · After the Daily Trivia, a player alone goes to a public room [D]

- **Decision:** the founder's call. A player who finishes the Daily Trivia the page opened for them, alone in the room the page started them in, isn't left there (`architecture.md` § 3.6):
  - **On the web,** where a page opened for the Daily Trivia (`?daily=1`) starts the player in their own room, they go to a public room in their language once they close its screen, as the start would have taken them but for the Daily Trivia.
  - **Inside a Discord Activity,** the offer of a public room in the Activity's room shows at once, with the player's nickname and "Change", rather than moving them: nothing takes anyone out of their call, or shows their Discord name to strangers before they confirm it.
  - **With someone else in the room, its audience included, or for a player who came by a link,** nothing changes.
- **How,** the main agent's calls within it, which the founder may still change:
  - **Alone is the offer's rule** (`aloneInRoom`): Leave's `othersHere`, with the player one of the room's members and no game running, so bots and those away count as nobody, and nobody is moved from a game. Inside an Activity, the offer counts who has it open too.
  - **Only after a Daily Trivia the page opened by itself,** from its link or in its Discord channel, **at the first close with today's play finished, once per page:** a player who opened it from its card, or who later leaves the public room for their own, stays where they chose. A close on a play left halfway changes nothing, since in a public room a game a stranger starts would close the screen of the play they mean to continue.
  - **Streamer mode keeps the player at home,** as the start does.
  - **Nothing is said,** as the start says nothing. Where no public room comes, the server's maintenance included, the player stays in their own room.
  - **A card the player put away earlier in the stay stays away** inside an Activity: they already said "Not now".
- **Why:** a page opened for the Daily Trivia starts at home so that a stranger's game never closes its screen. Once the play is done, that reason is gone, and the player was left alone in an empty room while public rooms may have people. Inside Discord, no Activity moves its players out of their call by itself, and Discord asks that a player confirm before their name shows to people from other servers.
- **What it amends:** 2026-11-20's "A player who arrives alone enters a public room", whose page opened for the Daily Trivia kept the player in their own room for as long as they stayed.
- **Rejected alternatives:**
  - **Moving the player inside Discord too:** it would take them from their call's room while their friends may still come, and show their Discord name to strangers before they confirm it.
  - **A notice before the move, with "Stay":** the start asks nothing either, and Leave takes the player back to their own room at any time.

## 2026-12-12 · In Discord, the player's account opens on every device

- **Decision:** the main agent's call, which the founder may still change. In Discord, the platform opens the player's account with Discord's token on a phone too, as it did only on a computer, and asks Discord who has the Activity open only once it has (`architecture.md` § 3.1, § 3.6). The share of an image stays on a computer.
- **Why:** in the founder's test, the offer of a public room never showed, on a computer or on a phone, alone in the Activity's room. Discord refuses its list of the instance's participants, and the subscription to its changes, to an SDK that isn't authenticated, though neither needs a scope; the SDK then keeps the refused subscription's listener and never asks again. The count stayed unknown, and nothing that waits on it, the offer and the way back to the call's room, could ever show. Asked before sign-in, as the platform did, they're refused on every device: on a computer the token came after.
- **What it costs:** one more sign-in by code at each start on a phone, quietly, behind the first screen, as a computer already had, where the player got in by the renewal or by accepting the terms. Discord asks the player nothing for it once they've agreed, and no new scope is asked.
- **What it amends:** 2026-11-15's "Discord's own share for an image, on a computer", whose token was fetched only on a computer.
- **Rejected alternatives:**
  - **Counting only who is in the Activity's room,** without Discord's list: the way back to the call's room needs to know that a friend opened the Activity while the player is in a public room, which only Discord's list tells.
  - **Asking before sign-in, and again once the account opens:** the SDK never sends a second subscription for an event whose first it keeps, so the count would never follow changes.

## 2026-12-12 · After a public game, a card invites the family [D]

- **Decision:** the founder's call. After a game's podium in a public room, a card asks "¿Juegas con tu familia?" / "Play with your family?" / "Jogar com a sua família?". Its button takes the player to their own room, never the public one, where the family would land among strangers and bots, and opens the platform's share for that room's link; its close puts it away (`architecture.md` § 3.6). A player who comes alone often has people around them who'd play, as a family at a holiday dinner, and the way to them was Leave, then Invite. (Amended on 2026-12-13: on the podium itself, no longer once the room is back in its lobby, "The family card moves to the podium".)
- **How,** the main agent's calls within it, which the founder may still change:
  - **At most once a day on the device,** on its own calendar, and once per page where the device can't keep the day. Once a session would show it again on every visit of the same evening; once a day reaches the player at the gathering, after their first game, and leaves every later one alone. Showing spends it, whatever the player does, so that it's never seen twice in a day, even dismissed by a game starting.
  - **After the podium, never on it nor mid-game:** once the room is back in its lobby, and once the card after a game, with what the game gave the player, has closed, so that the two never stack. It goes as the next game starts. Only for a player who had a seat in the game, and never after the night's awards, which end with no podium. (Amended on 2026-12-13: on the podium, after its actions, without waiting for the card after a game, and going with the podium, "The family card moves to the podium".)
  - **The own room is asked for as the card comes,** while the player stays, so that the press shares its link at once: a browser shares or copies only right after a press, and asked on the press, the answer would come too late on some, as Safari. The server gives that room back while it's still the player's, so it's the one Leave would take them to. A room that doesn't come shows nothing, and the next podium tries again.
  - **One press does both:** the invite, the platform's own way, as the bar's Invite, with the note of how it went, and the move to the own room, standing up from the table into the plaza, where that note shows and the family arrives. Closing the share sheet still leaves the player there, with Invite in the bar.
  - **Not inside a Discord Activity:** home there is the call's room, not the player's own, and Discord's invite brings friends into the call's Activity rather than sending a link; the way back to the call's room is already the Activity's own (2026-12-12, the offer and the way back).
  - **The offer's card's shape,** people in their disc, the question, a round close, "Not now", and the button as wide as the card, with the share's icon: the two cards that ask the player something between games read alike.
- **Why:** the button ends where the family can play: the player's room, its link on its way to them. A public room's code would seat them with strangers and the room's bots.
- **Rejected alternatives:**
  - **Asking for the own room on the press, then sharing:** the share would be refused where the browser no longer counts the press.
  - **Leave, then a second press on Invite:** two steps where one does, and nothing between them says why the player is alone in a new room.
  - **Moving only once the share is done:** the share sheet can take a while, and a game starting meanwhile in the public room would take the player out of it mid-game.
  - **A card on the podium itself:** it would crowd every game's end, which `game-kit` draws for every game, and ask during the result. (Amended on 2026-12-13: the founder took it, once the lobby's countdown left the card under twenty seconds there, "The family card moves to the podium".)

## 2026-12-12 · A public room seats its own bots [D]

- **Decision:** the founder's call. From the server's side of this date, as the contract says, a public room always has bots at its table: it seats them by itself while it has few people, and takes them out as more come, recounted in its lobby alone, never mid-game; it opens on a short Zapping, three rounds of three games, the last double, which matches no pace; and it refuses `room.add_bot` and `room.remove_bot` with `public_room`. The app follows it (`architecture.md` § 3.2, § 3.6, § 3.11, § 3.19):
  - **No bot controls in a public room:** neither "Add a bot" in the lobby's (+), which keeps its invite where the app can invite, nor the button that takes a bot out, in the lobby's list and on the room's panel. A room of the player's own keeps them, its host's.
  - **The short Zapping shows as a choice of its own:** "Custom" for the pace, as any options no pace sets, "3" for the rounds, held among the choices in its place, where they showed none held before, and the games on, as their chip counts them and opens them. Anyone seated may still change it.
  - **A kind line in place of the practice warning:** a game alone with the room's bots is still practice, with no XP or coins, but in a public room the lobby says "You play with bots until more people arrive" / "Mientras llega gente, juegas con bots" / "Enquanto chega gente, você joga com bots" rather than "Playing alone with bots: it's practice, no XP or coins". A room of the player's own keeps the warning.
- **How,** the main agent's calls within it, which the founder may still change:
  - **The line shows exactly where the warning would,** one person with bots that play: with two people the game counts, so neither line shows, and the foot keeps its shape while people come and go between two and four.
  - **No pluck for a bot a public room seats:** it arrives as someone leaves, so the pluck would say someone joined when someone left. A bot the host adds in their own room still plucks, as the production client's.
  - **"Not enough players" needs no change:** it's only a refusal of Start, which says nothing until pressed, and with the table filled by bots, no game's fewest are missing. Bots grow in and shrink away in the plaza as any member does.
- **Why:** a stranger who arrives alone in a public room finds a table ready to play, and nobody there chose the bots, so nobody is warned off them or offered controls the room would refuse.
- **What it amends:** 2026-12-11's "In a public room, nobody hosts: anyone seated leads its flow", whose anyone seated also added the bots and took them out.
- **Rejected alternatives:**
  - **The kind line whenever a public room has bots,** with two or three people too: it would say "until more people arrive" where the game already counts, and practice is what the line replaces.
  - **The short Zapping named as a pace of its own:** a fourth pace for one room's options, which any change turns into "Custom" anyway.

## 2026-12-13 · A public room's lobby counts down, and the podium plays again [D]

- **Decision:** the founder's call. From the server's side of this date, as the contract says, a public room's lobby counts down twenty seconds to start the game picked by itself (`RoomView.startAt`; ten at first, made twenty by the founder later the same day), and any game's podium can start the same game again with the same options (`room.again`): the host's in a room of the player's own, anyone seated's in a public room, never the night's final's, whose end opens the awards. The app follows it (`architecture.md` § 3.2):
  - **The countdown on the lobby's foot,** for everyone: "Next game starts in 8 s" / "La próxima empieza en 8 s" / "A próxima começa em 8 s", on the server's clock, never a start of the app's own. Whoever may start the game reads "Start now" / "Empezar ya" / "Começar já" on the same button, which sends the same `room.start` (amended on 2026-12-13: Portuguese was "Começar agora", which doesn't fit a phone's foot row beside who's at the table at 339 CSS px; "Começar já" does, as long as Spanish's, the founder's call).
  - **"Play again" on the podium,** beside "Back to the lobby", for the same people: "Play again" / "Jugar otra" / "Jogar de novo". It sends `room.again`, and a refusal says why in the lobby's words.
- **How,** the agent's calls within it, which the founder may still change:
  - **"Play again" is the podium's one primary where it shows,** and "Back to the lobby" and "Share" the secondary: the point of both changes is getting the group playing again soonest, and the lobby is one press away still. On a phone it takes the whole row under them, nearest the thumb. Where it doesn't show, the way back stays the primary, as before.
  - **The countdown is a line at the top of the foot,** centered, in the primary color, with the timer's icon, rather than a notice over the lobby: the foot is always in sight, so the line shows wherever the player scrolled, and it sits over "Start now", which it explains. Its seconds take one width (`steadySeconds`), so nothing moves as they count; the foot grows upwards as it comes, so "Start now" stays under the thumb.
  - **A screen reader hears it once, as it comes:** a timer inside a status that's always there, as the room's move notice counts. Hearing every second would drown everything else in twenty seconds.
  - **While it counts, nobody reads who they wait for:** the line on who starts it ("Waiting for a player to start") would contradict a game that starts by itself.
  - **The same game started again is a new game for the app:** mounted anew, its podium's exit out of sight, the player taken to its table again, its end counted as any game's. Games need no change but handing the frame what the app gives them.
  - **The family card needs no change:** it shows only once the room is back in its lobby, so "Play again" never shows it, and it goes as the next game starts, as a countdown starts it. (Amended on 2026-12-13: it moves to the podium, under "Play again", "The family card moves to the podium".) **The share dialog needs none either:** it stays open through the game's end in the same stay, as before, and a game started again doesn't change the stay.
- **Why:** between two games, a public room waited for someone to press Start, and strangers wait for each other; a private room's host had to go back to the lobby and press Start again for the same game.
- **Rejected alternatives:**
  - **"Back to the lobby" kept the primary, "Play again" secondary:** the safer press, but the slower one, and the one that loses the group between games.
  - **The countdown as a notice over the lobby,** as the move's: it covers the game's options, which anyone seated may still change before it starts.
  - **The countdown on the Start button itself** ("Start now · 8"): only whoever may start it would see it, and a label that changes every second is read again and again where the button has the focus.

## 2026-12-13 · From a public room, a way to one in another language [D]

- **Decision:** the founder's call. A public room keeps its language, and a player who landed in one in the wrong language, as when their browser or Discord is in English but they want to play in Spanish, now has a visible way out, a public room in the language they want, with the app's language switched to it (`architecture.md` § 3.2, § 3.6):
  - **In a public room's lobby, the language chip offers it:** a press opens "Public rooms keep their language." and, under it, a way to a room in each other language the build offers. A press on one switches the app's language and moves the player to a public room in it, looked for while they stay, as the Activity's offer and the Daily Trivia's end look for one. (Amended on 2026-12-13: a public room's lobby shows no options, so no chip; the room's panel and the settings offer the ways, "A public room's lobby shows only the Zapping", below, and the chip's ways and lock are gone, "A public room's lobby chip: its code goes", below.)
  - **In the settings, changing the language while in a public room** changes it at once, as before, and then asks on a card, "Go to a room in English?" / "¿Ir a una sala en español?" / "Ir para uma sala em português?", with "Stay" and "Go". A change made while a game runs waits for the room's lobby: nobody moves mid-game. (Amended on 2026-12-13: the card is gone; the settings show the way under the language picker, at any moment, and it goes at once, "A public room's ways out, in the settings and the room's panel", below.)
  - **Never in streamer mode,** as the start and the Daily Trivia's end keep streamers at home. Where no public room comes, the player stays where they are: a refusal says why on the card, which offers going again, and the server's maintenance shows its screen. (Amended on 2026-12-13: why shows where the press was, in the chip, the settings or the room's panel.)
  - **In the Discord Activity,** a public room reached from the Activity's keeps the Activity's room as home, from one public room to the next too.
- **How,** the main agent's calls within it, which the founder may still change:
  - **For anyone in the public room, seated or in its audience:** moving takes nobody else anywhere, unlike the room's language, which was only ever the host's to pick.
  - **Each way names its language in that language, in full,** "Ir a una sala en español", "Go to a room in English", "Ir para uma sala em português", with its `lang`, as the language picker names each language by its own name: a player in the wrong language may not read the one on screen. Like the languages' own names, these live beside them in `core` (`localeGoTo`), since only the texts of the language on screen are fetched.
  - **The chip keeps its lock** where it offers the ways, since the room's language still never changes, but is no longer said to be unavailable (`aria-disabled`), since its press does something now; why stays its description. With streamer mode on, it's as before: the lock and why for whoever leads the lobby, and the chip to read for everyone else.
  - **The settings' card is one card among the notices,** in the plaza and over the table's panel, as the Activity's offer, rather than a line inside the settings: a change made mid-game is asked about once the lobby comes back, when the settings are long closed. It names the language on screen, and shows only while that's the one asked for, so it waits for that language's texts. (Amended on 2026-12-13: gone, below.)
  - **The chip's way goes with no card while it looks,** since the press already said what to do, and asks for the room in the language picked rather than wait for its texts (`findPublic`'s language). Where no room comes, the card shows why. (Amended on 2026-12-13: the chip says why itself, below.)
  - **A change of the language in a room that isn't public, or before getting into one, asks nothing:** the language then picks the room as it always did. A public room the player came to by a friend's link in another language isn't asked about either, unless they change the language there.
  - **The card goes with the stay,** "Stay" and a change back to the room's language: one more change in a public room asks again.
- **What it amends:** 2026-12-07's "A public room's language chip shows its lock, and says why", whose line was a dead end, and its "How a player changes the language", which was to leave to their own room and pick it there. The settings changed only the interface's words, with the room and its games still in the other language, until the app was closed and opened again.
- **Amended the same day,** by "A public room's ways out, in the settings and the room's panel" (below): with the lobby's countdown and "Play again" (above), a public room is in its lobby for seconds between games, so the card, which waited for the lobby, effectively never showed. The card among the notices is gone, in the plaza, over the table's panel and for screen readers; the settings show the way themselves, under the language picker, in any phase, and the room's panel offers the ways too. The chip's ways stay as they are here.
- **Why:** strangers in a public room meet in its language, which the server never changes, so the way to play in another is to go where it's spoken. The player who needs it most may not read the language on screen.
- **Rejected alternatives:**
  - **Each way in the language on screen,** "Go to a room in Spanish": consistent with the line above it, but harder to find for the player who doesn't read it.
  - **Moving at once on a change in the settings:** the settings change what the player sees, and a move takes them away from the people they're with; the card asks first.
  - **The card inside the settings' language step:** the settings are closed by the time a game ends, and a second place would say the same. (Amended on 2026-12-13: the way is there now, as a line rather than a card, since the card never came.)
  - **The ways for whoever leads the lobby alone,** as the lock was: moving is the player's own, and the audience lands in the wrong language as easily.

## 2026-12-13 · The family card moves to the podium [D]

- **Decision:** the founder's call. With the public lobby's countdown (above), the card that asks whether the player plays with their family (2026-12-12, "After a public game, a card invites the family") would show in the lobby for under twenty seconds and go as the next game starts. So it moves to the podium of a game in a public room the player had a seat in, game-kit's end, with "Play again", "Back to the lobby" and "Share", and no longer shows in the lobby (`architecture.md` § 3.2, § 3.6). The rest stays as that entry has it: at most once a day on the device, never inside a Discord Activity, the same in streamer mode, its button inviting to the player's own room and taking them there, its close putting it away.
- **How,** the main agent's calls within it, which the founder may still change:
  - **Right after the podium's actions, never before them:** under "Play again", "Back to the lobby" and "Share", before the line that says when the room goes back to its lobby; on a computer, on a line of its own under them, at the right, that line staying at their left. Nothing it adds moves "Play again", and Tab and the d-pad reach it after the actions. On a phone whose podium fills the screen, as with five in the ranking at 390×844, its top shows at the screen's foot and the rest is a scroll away, as "Play again" itself is on a shorter phone: there's no room above the fold that wouldn't push "Play again" down.
  - **Compact, with no primary of its own:** the people's disc, the question, "Invite your family" with the share's icon and the round close in one row where it fits, as on a computer, and on a phone the button and the close on a row of their own under the question. "Invite your family" is the secondary, so "Play again" stays the screen's one primary. It sits on the ranking's card surface, as part of the end, rather than on a notice's floating sheet.
  - **It no longer waits for the card after a game:** that card, with what the game gave the player, stays five to seven seconds, at the top of the screen, or at a computer's table at the screen's left foot, and a public room's podium lasts ten: waiting for it would leave the family card three to five seconds. They no longer share a place, so they never stack.
  - **It goes with the podium:** where the podium ends without a press, as the room goes back to its lobby or plays the same game again, the card goes with it and doesn't follow to the lobby; showing it spent the day's show, as before. Its button still stands the player up from the table and takes them to their own room.
  - **Who sees it:** whoever is seated in the game at its podium, as its "Play again" is theirs in a public room (`mayLead`), rather than whoever has points in the room's last result once it's back in its lobby, as before. The own room is asked for as the podium comes, for the same reason as before: so the press shares at once.
  - **How it gets there:** game-kit's end draws it from a field the app fills in the game's context (`GameContext.family`, `FamilyCard`): whether it shows, and its two presses. game-kit owns its look, with its own buttons, in the app's words (`family.*`), and the app decides when it shows and what its button does. Each game hands it to its frame, one line each, as it hands "Play again": a game mounts its own screen, with nothing of the app's around it, so its frame's props are the one way in.
  - **Screen readers hear its question** from a status the game's end holds wherever the app offers the card, there before the card comes.
- **Why:** under twenty seconds in the lobby, with the next game about to take the screen, is too short to read the card, let alone decide; between games, a public room's player now spends the time on the podium.
- **Rejected alternatives:**
  - **Holding the lobby's countdown while the card shows:** one player's card would keep the whole public room waiting.
  - **Over the podium, as the card after a game:** on a phone it would cover the podium or its actions.
  - **Before the actions, or among them:** it would push "Play again" down, or stand a second main action beside it.
  - **Waiting for the card after a game, as before:** three to five seconds of a ten-second podium.

## 2026-12-13 · A public room's ways out, in the settings and the room's panel [D]

- **Decision:** the founder's call. With the public lobby's countdown and "Play again" (above), the card that offered a public room in the language picked in the settings ("From a public room, a way to one in another language", above) waited for a lobby that lasts seconds, and effectively never showed. The ways out of a public room move to where the player looks for them, at any moment of the room (`architecture.md` § 3.6):
  - **In the settings, under the language picker:** while the player is in a public room whose language isn't the one picked, the room's language and a way to a public room in the one picked, named in that language (`localeGoTo`). It shows in any phase, a game running too, and its press goes at once, as "Leave" does: the room is told, and the player stands up from the table.
  - **In the room's panel, in Friends, always in a public room,** for its members and its audience: a way to a public room in each other language the build offers, with how many people play in public rooms in it now, the server's count (`GET /api/public-rooms`), bots and audiences left out; and a way to the player's own private room, by the family card's path, never inside a Discord Activity, whose home is its own room.
  - **The card among the notices goes,** in the plaza, over the table's panel, and its line for screen readers.
  - **The lobby's language chip keeps its ways,** unchanged. (Amended on 2026-12-13: a public room's lobby no longer shows the chip, "A public room's lobby shows only the Zapping", below, and the chip's ways are gone, "A public room's lobby chip: its code goes", below.)
  - **As before:** the ways by language never show in streamer mode, and the private room's does; a refusal or failure says why where the press was, with the press going again; the server's maintenance shows its screen.
- **How,** the agent's calls within it, which the founder may still change:
  - **In the panel, right under "Invite", before the game line:** a heading, "Other rooms" / "Otras salas" / "Outras salas", over one group of rows, a setting's look, the languages first, each with the globe and named in its own language, then "Your private room" / "Tu sala privada" / "Sua sala privada", with a lock. It stays under the room's own actions, which come first, and in view without a scroll at 390×844. (Amended on 2026-12-13: the own room's row reads "Create a private room" / "Crear sala privada" / "Criar sala privada", "From a private room, a way to a public room", below.)
  - **The count is the people icon and the number,** on a chip at the row's end, as the audience's count is; screen readers hear it in full, in the language on screen: "12 people playing now" / "12 personas jugando ahora" / "12 pessoas jogando agora", "1 person playing now" / "1 persona jugando ahora" / "1 pessoa jogando agora".
  - **0 shows as 0, honestly,** and is heard as "Nobody playing now" / "Nadie jugando ahora" / "Ninguém jogando agora". The way stays: the server still finds the player a public room in that language.
  - **A language the count leaves out isn't offered,** and its way doesn't show: the server counts only the languages it offers, as Portuguese where it's off, so a missing one never reads as 0. With no count at all, as where the request fails or the server lacks it, every language the build offers shows, with no number and no error; a refresh that fails drops the numbers rather than keep old ones.
  - **The counts are asked as the panel shows the ways by language, and again every 30 seconds while they stay** (`PEOPLE_REFRESH_MS`), never while the panel is closed or in streamer mode.
  - **No count on the settings line:** it answers one question, the language just picked; the panel is where the player compares.
  - **The settings line:** "This room's language" / "Idioma de esta sala" / "Idioma desta sala", with the globe, the room's language by its own name at the line's end, and the way as a wide primary button under it, the step's one action.
  - **A way by language in the panel switches the app's language as it's pressed,** as the chip's ways do, so that the room found and the screen agree.
  - **Both go at once, with no question:** the press already says where. The settings and Friends close as the player goes, and they stand up from the table first. The chip's way still keeps them at the table, where the next room's lobby shows, as before.
  - **The chip says why itself:** with the card gone, a chip's way that finds no room reopens the ways with why under them (game-kit's `OptionChip`, `failure`), in the kit's words, the press going again.
  - **The own room's path is the family card's,** one helper both use (`moveAway`: stand up, then move), with no copy.
- **Why:** between games a public room is in its lobby for seconds, so a card that waited for it never came; the settings are where a player who just picked a language looks, and the room's panel is where they look at the room they're in.
- **Rejected alternatives:**
  - **The count on the settings line too:** two numbers in two places, for a question the line answers anyway.
  - **Hiding a language nobody plays in now:** its way works all the same, and hiding it would read as a language not offered.
  - **The ways at the panel's foot, after who's in the room:** out of sight on a phone with four or more in it.
  - **Asking before moving mid-game:** a second press for what the first already says; the founder's call is to go at once, as "Leave" does.

## 2026-12-13 · A public room's countdown in the plaza [D]

- **Decision:** the founder's call, on the team's research. A public room's countdown (above, "A public room's lobby counts down, and the podium plays again") showed only at the table, in its lobby. A player arriving lands in the plaza, where their entrance takes a few seconds, and at the end the app took them to the table without warning, the game already under way, so a newcomer saw nothing of it coming. Now, in the plaza (`architecture.md` § 3.6):
  - **While the room counts down, the plaza says it over Play,** naming the game picked: "Zapping in 15 s" / "Zapping en 15 s" / "Zapping em 15 s". The first time on the device, it takes the place of the "Start here" tip.
  - **Its last 3 s show big,** before the player is taken to the table.
  - **As someone arrives while the room counts down,** a short line says who: "Beto arrived" / "Llegó Beto" / "Beto chegou". As of this date, the server gives each newcomer time to look around, so a room's start (`startAt`) can move later as someone comes, up to a longest wait; the app reads it from every view.
- **How,** the agent's calls within it, which the founder may still change:
  - **The words:** the founder's short form, the game's name as the strip names it, then its seconds; a game this app doesn't have falls back to the lobby's "Next game starts in 15 s". The last seconds end on "Go!" / "¡Ya!" / "Já!", which stays until the room starts the game, so that the disc never empties before the player is taken. Neutral Latin American Spanish throughout.
  - **A chip over the plaza, not the tip's bubble:** the surface tone, lifted, a finger's height, the clock's icon and the words in the primary, as the lobby's foot writes its countdown, a step over Play, where the tip's arrow ends. It's news rather than a tip, and the primary ties it to Play, the way to the table, and to the lobby's line. Its seconds keep one width, so that nothing moves as they count. On a phone, its words wrap within the bar's middle, clear of Emotes and "Hit it!" over the bar's ends; on a computer, one line, its right edge on Play's. Unlike the tip, it shows at any height, since it says when the player is taken away.
  - **Who arrived is a smaller chip over the countdown,** for 4 s, out of the controls' flow, so that nothing under it moves. The app tells it from the room's view alone, by who's in it rather than by the countdown, which stops going later at its longest though people still come: someone in a counting view the last one didn't have, neither a bot, which the room seats by itself, nor the player; the last of them where several came at once. Whoever reloads or comes back from away is in the last view already, so isn't told. People a move brings are told the same way, since the view doesn't say they came by one. It's never told as the player comes in, and it goes as the countdown stops.
  - **The same line at the table:** one follower of the stay tells the plaza and the lobby alike, so the lobby's foot says "Beto arrived" over its countdown for the same seconds, in the same status, its card growing up by that line meanwhile, so that "Start now" stays under the thumb.
  - **The last seconds in a disc,** 128 px, the seconds in the primary on the surface tone, centered across the screen and a little over its middle: big enough to read at a glance on the founder's phone, about 339×660, and covering the plaza for those 3 s alone. Each second pops in from bigger and clear, and changes in place with less motion. It takes no press, and shows only where the bar does: never at a table, where the lobby counts, and hidden with a phone's bar under a sheet.
  - **Screen readers hear it once:** a timer inside a polite status that's always there, as the lobby's foot holds its countdown, so that the countdown is heard as it comes and who arrived as they do, never each second. The big seconds are for the eyes alone, since the status said when. Play isn't described by the countdown, as it is by the tip: a description that changes every second would be read stale.
- **Why:** a newcomer should see what's about to happen to them, and have the time to look around the plaza first, rather than be taken to a game already playing.
- **Amended on 2026-12-15,** by "A public room never takes the player from the plaza: Play joins the game", below: nobody is taken to the table anymore, so the countdown becomes a chip that joins the game, "Zapping in 12 s · Join", and the last seconds' disc goes. Who arrived stays.
- **Rejected alternatives:**
  - **The countdown in the tip's pink bubble:** it would read as a tip to close, and the tip's color is for tips and the urgent timer.
  - **A notice among the notices at the top:** far from Play, where the player is taken, and stacked with the others.
  - **Telling who arrived by the countdown going later:** at its longest it stays, though people still come.
  - **"Beto arrived" in the countdown's own line,** "Beto arrived · Zapping in 20 s": the line would change its width, and on a phone its lines, as the name comes and goes.
  - **A bigger countdown, for longer, or over the whole screen:** it would hide the plaza the newcomer is meant to look around.
  - **Each of the last seconds spoken:** three announcements a second apart, over whatever else is said.
  - **Nothing at the table:** the lobby shows the new face and the jump, but not why; with the follower already there, saying it costs the foot one line.

## 2026-12-13 · A public room's lobby: a catalog of the games, and the Zapping's options locked [D]

- **Decision:** the founder's call. A public room now always plays the normal Zapping at its defaults (every game, 5 rounds, the last one double), as the API's contract says from this date: nobody picks another game or other options there, and the room refuses `room.select_game` from anyone (`public_room`). What one stranger picked stayed for whoever came after, and with the lobby's countdown it started by itself. "Start now" and "Play again" stay, and start the Zapping. The app follows it (`architecture.md` § 3.2, § 3.8 and § 3.19):
  - **The game strip stays, as a catalog** of what the Zapping can bring, for anyone seated in the public room. Pressing a game offers "Play it in your private room" / "Juégalo en tu sala privada" / "Jogue na sua sala privada", which takes the player to their own room with that game picked; going back from the offer leaves them where they were.
  - **Inside a Discord Activity,** home is the call's room: the offer takes the player there, and picks the game only where they host it.
  - **The Zapping's options show locked,** with why, as the language does there: "Public rooms always play the normal Shuffle." / "Las salas públicas siempre juegan el Zapping normal." / "Salas públicas sempre jogam o Zapping normal."
  - **Nothing in a public room sends `room.select_game`.** A private room's strip and options are unchanged.
  - **Where a lobby still meets `public_room`,** as from a view a moment old, it says the rule and the way out, rather than only that nobody may: "Public rooms always play Shuffle. To pick the game, play it in your private room." / "En las salas públicas siempre se juega el Zapping. Si quieres elegir el juego, juégalo en tu sala privada." / "Nas salas públicas sempre se joga o Zapping. Se quiser escolher o jogo, jogue na sua sala privada." The game's own refusals and the room panel's keep their words for now.
- **How,** the agent's calls within it, which the founder may still change:
  - **The offer opens in place, under the strip,** as a chip's choices do, rather than as a dialog: the game's name and its card's line, "Play it in your private room" with the focus on it, and "Cancel", which gives the focus back to the tile. A press on the same tile closes it too, and on another, offers that one. It needs no Back, so Back at the table still takes the player to the plaza.
  - **The way there is one the app already has:** the room panel's way to the player's own room, looked for while they stay, why it didn't come said under the offer; inside an Activity, Leave, as the way back to the call's room goes. Play then sits them at the table again, where their room's lobby shows.
  - **The game is picked there by the player's app, as their press on it would** (at its quick pace), in place of the recommended game a new room opens on, once they're in and only where they host the room. Where they don't, or a game runs there, it's dropped.
  - **The catalog's strip is named "Games" for screen readers,** not "Change game", since it changes nothing here. The room's pick, the Zapping, stays ringed. The night's awards still open from their tile, as before: they're the room's own action, never a pick.
  - **The locks show to whoever leads the lobby,** anyone seated; its audience reads the chips with no lock, as with the language. "More settings" doesn't show.
- **Why:** the strip and the options offered a press the room now refuses. A catalog keeps showing what the Zapping brings, and turns the wish to pick one game into the way to the player's own room, where they can.
- **Amended the same day,** by "A public room's lobby shows only the Zapping", below: on a phone, the founder found the lobby overloaded for one that lasts seconds. The catalog, its offer and the carrying of a game to the private room go, and so do the locked options and their line; the way to the private room is the room panel's "Create a private room". The rule stays: nothing in a public room sends `room.select_game`, and a lobby that meets `public_room` still says the rule and the way out.
- **What it amends:** 2026-11-20's "In a public room, anyone seated picks the game and starts it" and 2026-12-11's "In a public room, nobody hosts: anyone seated leads its flow": anyone seated still starts the game, but picking it and its options are nobody's there.
- **Rejected alternatives:**
  - **Hiding the strip in a public room:** it shows the games the Zapping brings, and is the easiest way to a private room with one of them.
  - **The offer as a dialog over the table:** a layer, with Back of its own, for a choice the strip's own place holds.
  - **Hiding the Zapping's options:** the lock and why say what the room plays, as the language's lock does.

## 2026-12-13 · The texts the first screen doesn't show come after it [D]

- **Decision:** the founder's call: the entry gets its margin back without raising its budget, so that the first screen stays light on a cheap phone inside Discord, and the founder accepted splitting each language's texts into the first screen's and the rest. The entry had 0.06 KB to spare, and a change of 0.1 KB of texts failed the size check. Now it has about 5.2 KB, 244.79 KB brotli of its 250 on the change's commit (`architecture.md` § 4, § 6, § 7.49). How is the agent's call, which the founder may still change:
  - **Two parts per language, split by the entry's code:** a text the entry's code names is the first screen's (`packages/core/src/i18n/<locale>.ts`), and the first screen waits for it under the splash, as for all of them before; every other text is the rest's (`i18n/later/<locale>.ts`), a chunk of its own per language. The rule is the code's, not a list of screens, so `npm run check:size` can hold it: it fails if the entry's code names a text of the rest, which then moves to the first part.
  - **The rest come with the first screen that shows them,** beside its code, not after the first screen by themselves: every chunk the entry fetches that shows one of them waits for both (`withLaterTexts`), under its wait's shape, and says it couldn't connect where either can't come, as for its code alone. They come once, shared by every chunk that asks meanwhile.
  - **A switch of language waits for both parts** of the new one, since what's on screen may show any text.
  - **A text of the rest asked before they came is empty and has them fetched,** so that a place fetched without them by mistake shows its words as they come, rather than its key or nothing for good. None is.
- **What it costs:** the first time a screen fetched after the first one opens, it waits for one more request, at the same time as its code, which wasn't measured; after that, the texts are there, and cached. A text the entry starts showing has to move from the rest to the first part, in every language, which the size check asks for.
- **Why:** the check measured the entry 0.03 KB apart on two builds of the same files, and with 0.06 KB to spare, any change passed or failed by chance. The entry waited for every text of its language, of which it shows 339 of 791. Pinning the build's number while the size check builds makes its measurement hold still (`architecture.md` § 4.1).
- **What it amends:** 2026-11-17's "The entry carries one language's texts", whose rejected "split by screen" was what could go next: this split is in two, not by screen.
- **Rejected alternatives:**
  - **Raising the budget:** the founder's call is to keep it.
  - **Splitting by screen:** each screen's own texts, a dozen chunks per language, each to keep in step with its screen; two parts cleared 5 KB with one rule a check holds.
  - **The rest fetched by themselves right after the first screen:** the screens fetched after it would still have to wait for them, as they may open first, so it saves nothing a screen's wait doesn't, and fetches them for a player who opens none.
  - **The small logo drawn from the splash's copy:** it would drop the logo's own copy, 3.68 KB, which the size check counts beside the splash's; little over the 3 KB asked for, which the next texts would use up. It may still come on top of this.
  - **The games' options' readers out of the entry** (`atQuickPace`), 5.25 KB (`architecture.md` § 7.35): the host's press on a game would wait for its chunk before it could pick it, which changes how a game starts.

## 2026-12-13 · From a private room, a way to a public room [D]

- **Decision:** the founder's call. The ways to a public room showed only while the player was already in one, so a player in a private room, their own included, had no way to one but a fresh start or the Daily Trivia's end. Now a private room's panel offers them too (`architecture.md` § 3.6):
  - **In a private room's panel, in Friends, right under "Invite",** where a public room shows "Other rooms": a heading, "Public rooms" / "Salas públicas" / "Salas públicas", over one group of rows in the same look, a public room in each language the build offers, the language on screen first, each with the globe, named in its own language (`localeGoTo`), and with how many play in public rooms in it now, as a public room's panel shows them (`GET /api/public-rooms`, the same rules for a missing count and a refresh).
  - **A press goes the public ways' path:** the language switched to the one pressed, the public room looked for while the player stays, then the room left told first, the player stood up from the table, and moved there (`moveAway`), Friends closing behind them. Why none came shows under the row pressed, which goes again; the server's maintenance shows its screen.
  - **With someone else in the room,** a person here now or anyone in its audience, as Leave and "Join with a code" count them (`othersHere`), the press asks first with the question "Join with a code" asks, "Go to the other room? You'll leave this one.", "Stay" taking the focus. Alone, it goes at once.
  - **Never in streamer mode,** where strangers would be on the stream, **and never inside a Discord Activity,** where the public offer's card already covers a player alone, and Discord asks that a player confirm their name before strangers see it.
  - **A public room's panel is unchanged, but for its row to the player's own room,** which reads "Create a private room" / "Crear sala privada" / "Criar sala privada" (`room.mine`) rather than "Your private room": it reads as what the press does. Its lock and its path stay.
- **How,** the agent's calls within it, which the founder may still change:
  - **The same component as a public room's ways** (`OtherRooms.svelte`, `panelWays`), its heading in "Other rooms"' place, so that the panel keeps one order: "Invite", the ways, the game line.
  - **Every language the build offers, the private room's own included:** a private room's language says nothing of where its player wants to play with strangers. The one on screen comes first, as the likeliest. A language the server's counts leave out has no way, as in a public room.
  - **No row to the own room:** the private room may be it, and Leave already goes home.
  - **The question comes before anything else:** nothing is switched or looked for until "Go", so "Stay" leaves the language and the room as they were. A public room is always found or made, unlike a code's room, so there's nothing to check first. Once it goes, the row is busy while the room is looked for, and the maintenance screen's "Try again" looks again without asking again.
  - **The question is held where "Join with a code"'s is** (`roomMove.ts`, `ask`), so that Back, Escape and B close it, it covers Friends and the plaza as before, and a stay that ends or moves closes it. Its "Go" runs the way's own path.
  - **The Activity is told apart by where home is** (`Rooms.home`, the Activity's room where the app runs in one), as a public room's way to the own room is, with no platform check: a private room inside an Activity, a friend's by its code too, has no ways.
  - **From the panel alone:** the settings line and the lobby's language chip are unchanged in a private room, where the chip still changes the room's language for whoever may.
- **Why:** the founder asked for a way from a private room to a public room; without it, a player who once went private, or followed a friend's link, couldn't meet strangers again without opening the app afresh.
- **What it costs:** the entry carries the ways' few new lines and the question's second kind; the rows and their heading come in the room's panel's chunk. How much the entry grows is still to be measured (`npm run check:size`).
- **Amended on 2026-12-14,** by "Inside a Discord Activity, a private room's panel offers public rooms too", below: the founder's call is the same way on every platform, so a private room inside an Activity has the ways too, a press there always asking first and naming the nickname the player would play under.
- **Rejected alternatives:**
  - **Looking for the room first, then asking, as a code does:** the language would switch for a room the player may still turn down, or the switch would wait for an answer, and a public room is never missing the way a code's room can be.
  - **Going at once, as a public room's ways do:** a stray press would take a player away from their friends' game night.
  - **Leaving out the private room's language,** as a public room leaves out its own: it isn't a public room in that language.
  - **The ways in the settings and the lobby's chip too:** in a private room, the chip changes the room's language, and the panel is where the player looks at rooms.

## 2026-12-13 · A public room's lobby shows only the Zapping [D]

- **Decision:** the founder's call, after looking at a public room's lobby on their phone: the strip as a catalog, the offer to play a game in the private room, the Zapping's "Recommended", its long description and its locked options, the countdown over all of it, and in the foot a line on bots that wrapped into a narrow column and pushed "Start now" out of the row, were too much for a lobby that lasts seconds, starts by itself and always plays the normal Zapping. Now, in a public room's lobby, at every size and for anyone in it (`architecture.md` § 3.2, § 3.8, § 3.19, § 4):
  - **One short card:** the Zapping's picture, its name and its line, "A bit of every game" / "Un poco de cada juego" / "Um pouco de cada jogo", and under them, where bots would play, the line that sat in the foot, "You play with bots until more people arrive" / "Mientras llega gente, juegas con bots" / "Enquanto chega gente, você joga com bots". Nothing where they wouldn't. (Amended the same day: the Zapping's games on a turning wheel take the picture's place, with a line on how the match plays, "A public room's lobby shows the Zapping's games on a turning wheel", below.)
  - **Nothing else:** no game strip, no catalog or its offer, no "Recommended", no description and no options.
  - **The foot stays one row:** who's at the table and "Start now", with the countdown over them, as before. The line on bots no longer lives there.
  - **The way to a private room is the room panel's "Create a private room",** as it already was. The catalog and the carrying of a game into the private room go, with the code only they used.
  - **A private room's lobby, its strip, its options and its practice line are unchanged.**
- **How,** the agent's calls within it, which the founder may still change:
  - **The card is the lobby's own head, shortened,** rather than a new surface: the name and the line beside the picture on a phone, as a lobby with no strip over it lays them out, and the picture at the right on a computer, so that it lands where any lobby's shape stands. The line on bots takes the column's width under them, beside a bot's icon, in the muted color of the lobby's small words.
  - **"How to play" goes too:** the card is the picture, the name and the line, and the Zapping's games explain themselves as they come. A private room's lobby keeps it.
  - **The language chip goes with the options:** the way to a public room in another language stays in the room's panel ("Other rooms") and in the settings, as the way to the private room is the panel's. The chip's code for a public room's lobby stays, unreached, until the founder decides whether the chip comes back on the card or that code goes. (Amended on 2026-12-13: the code goes, "A public room's lobby chip: its code goes", below.)
  - **Nothing under who's at the table in a public room,** not even that bots only watch a game, so that the foot's row never breaks there.
  - **The night's awards' tile goes with the strip:** a public room opens them as the night's final ends, as before; nobody there opens them early from the table any longer.
  - **One rule in game-kit's lobby layout, by the lobby's `public`,** for whichever game a public room holds, rather than in the Zapping's lobby alone: it reads the room rather than naming a game. The other games' lobby tests drop their public-room cases, a state the contract no longer gives.
  - **The strip is the host's alone,** and a public room has none, so the strip's catalog role goes, and the table's shape lays out the short card in a public room.
- **Why:** nobody picks anything in a public room's lobby, and it lasts seconds: what matters there is what comes next and who's at the table. Every other piece was locked, or a way elsewhere the room's panel already offers.
- **What it amends:** 2026-12-13's "A public room's lobby: a catalog of the games, and the Zapping's options locked", whose catalog, offer, carry and locked options go; the lobby's part of 2026-12-13's "From a public room, a way to one in another language" and "A public room's ways out, in the settings and the room's panel", whose chip kept its ways; and 2026-12-11's "In a public room, nobody hosts: anyone seated leads its flow", whose anyone seated opened the night's awards from their tile.
- **Rejected alternatives:**
  - **A small icon strip over the Zapping's card,** the games it brings as icons: offered to the founder and not chosen. One more row, for what the Zapping shows as it plays.
  - **Only the table, no card:** offered to the founder and not chosen. The card says what's about to start.
  - **The line on bots kept in the foot, in fewer words:** it would still share the row with "Start now", and the founder's call was to move it.

## 2026-12-13 · A public room's lobby shows the Zapping's games on a turning wheel [D]

- **Decision:** the founder's call, after looking at the short card on a phone: it looked empty, and a player there could think only one game is played, since nothing showed that the Zapping brings every game, one at random each round. The game strip there would read as other games, either locked or pickable, while Start would still start the Zapping. Party games show a random pick's pool on a wheel: Mario Party 8 and Mario Party DS show the candidate minigames on a wheel and pick one at random. Now, in a public room's lobby, for anyone in it (`architecture.md` § 3.2, § 3.19, § 4):
  - **A big wheel fills the card's empty space:** one slice per game the Zapping can bring, each with that game's own picture, the one its tile shows in a private room's strip, turning slowly and never stopping on any, since the game each round plays is the server's to pick as the match runs. With less motion asked for, it stands still. Nothing on it takes a press, and nothing looks locked.
  - **Under it, one line on how it works,** from the room's Zapping options rather than copied numbers: "Each round, the wheel picks a game · 5 rounds, the last one counts double" / "Cada ronda, la ruleta elige un juego · 5 rondas, la última vale doble" / "Cada rodada, a roleta escolhe um jogo · 5 rodadas, a última vale em dobro". The line on bots stays under it, where bots would play.
  - **Which games:** the ones the Zapping can bring, as the app already knows them for the Zapping's options (the API contract's wheel), not a copied list.
  - **Screen readers hear the wheel once,** as the games it holds, in the language on screen.
  - **On a phone,** it sits under the name and the line, as big as the space allows without pushing the foot; **on a computer,** it takes the place of the Zapping's still picture.
  - **A private room's lobby and its strip are unchanged.**
- **How,** the agent's calls within it, which the founder may still change:
  - **The spin's wheel without its stand:** the slices, rim, hub and cream pointer of the wheel that picks each round once the match runs, so that the wheel in the lobby is the one that will pick. Each slice is in its game's card color, with its card's scene upright from the middle, its tile's soft light behind it, as big as its slice holds.
  - **One whole turn every 48 seconds, clockwise,** about seven seconds a game: a CSS animation of one layer's transform, which the graphics card draws, with no script running it. It turns only where the browser doesn't ask for less motion (`prefers-reduced-motion`), which is the app's one way of asking for it.
  - **On a phone, the wheel takes the still picture's place too,** rather than turning under it, since the Zapping's picture is a wheel already: the name and the line take the column's width over it. It's as big as fits in what the card leaves over the foot, never smaller than the still picture, and stays in the middle of that space.
  - **The line on how it plays** is the room's options' own: its rounds, and "the last one counts double" only where it does. It names the wheel the way the Zapping's rules do ("la ruleta", "a roleta").
  - **The games are those the room holds,** every one where it holds none, of those the app can play a round of, in the wheel's order, as the Zapping's games' chips list them. Where the app hands the lobby no other games, the card keeps its still picture.
  - **The pictures come with the other games' names,** as the app hands them to the Zapping (`OtherGames.rounds`), each now with its card's color and scene from the registry, so that no game imports another and none loads to draw its picture.
  - **game-kit's lobby layout takes a game's own picture and its line for a public room's card** (`briefPicture`, `briefLine`), as it lays out the rest of that card, for whichever game a public room holds; the Zapping draws the wheel.
  - **The lobby's shape while the Zapping's code comes** draws a disc where the wheel comes, and its line, so that the wheel comes in where its shape stood.
- **Why:** the wheel says, before anything plays, that the Zapping is every game, without a single button to press or anything that looks locked, and it's the same wheel the player then sees pick each round.
- **What it costs:** one CSS animation while the lobby shows, which only moves a layer the graphics card already holds, and a few lines of the Zapping's own texts in its chunk.
- **Rejected alternatives:**
  - **The same strip inside the card, with a light hopping between tiles:** offered to the founder and not chosen. Tiles read as games to pick, and a hopping light as a pick being made.
  - **A smaller wheel plus a list of the games' names:** offered to the founder and not chosen. Two pieces saying the same thing, in a card that lasts seconds.
  - **A wheel that stops on a game now and then:** it would say a game was picked, which only the server does, as the match runs.

## 2026-12-13 · A public room's lobby chip: its code goes [D]

- **Decision:** the founder's call, on what "A public room's lobby shows only the Zapping" (above) left open: the language chip doesn't come back on a public room's card, and the code only that chip used goes. The ways to a public room in another language are the room's panel's ("Other rooms") and the settings' alone (`architecture.md` § 3.2, § 3.6):
  - **Gone, with their tests:** the chip's lock and its line, "Public rooms keep their language." / "Las salas públicas no cambian de idioma." / "Salas públicas não mudam de idioma."; its ways to a room in each other language, and why one went nowhere; the lobby's `localeFixed` and `goToLocale`; game-kit's `OptionChip`'s `locked`, `ways` and `failure`, `GoToFailure` and the `lock` icon; and the client's way into the lobby, the launcher's `elsewhere`, and `publicWays`' `offered`, its `chip` place and `chipFailure`.
  - **Kept as they are:** the room's panel's "Other rooms" / "Public rooms", the settings' line, and a private room's language chip, which still changes the room's language for whoever leads its lobby.
- **How,** the agent's calls within it, which the founder may still change:
  - **Game-kit's chips are back to what they were before the lock** (2026-12-07): nothing else used it, since the Zapping's locked options already went with the short card.
  - **`failure.offline` leaves the kit's keys** (`KitKey`), which only the chip's way needed; the text stays, for the app's own screens.
- **Why:** nobody picks anything in a public room's lobby, which lasts seconds, and the panel and the settings already offer the same ways, the panel with how many play in each language. Code nobody reaches is kept up for nothing.
- **What it amends:** 2026-12-07's "A public room's language chip shows its lock, and says why", whose lock and line go; the chip's part of 2026-12-13's "From a public room, a way to one in another language" and "A public room's ways out, in the settings and the room's panel"; and "A public room's lobby shows only the Zapping" (above), whose chip's code stayed until this call.
- **Rejected alternatives:**
  - **The chip back on the public card,** as the one control under the Zapping's name and line: a control again on a card where nothing else is pressed, for a way the panel and the settings already offer.

## 2026-12-14 · ¡Cambio!'s second rules: a faster pace on the view's times, a beat, and verdicts for whoever watches

- **Decision:** ¡Cambio! takes the rules' second version (`sim` 2): no Estaciona, speeds from ×1.0 to ×2.0, a shorter order and payoff, and the match over as soon as no person is left standing (`architecture.md` § 3.30). The founder had found that watching bots after falling lasted minutes, that the speed-up didn't show, and that Estaciona couldn't be understood. How the screen takes it, the agent's calls within the ticket, which the founder may still change:
  - **Every step on the view's times,** never a length of the screen's own: the order, the play and the payoff from the schedule, the pause until the next view's `startsAt`. The block before stays on screen until the microgame it shows has had its payoff, never past the next block's start, and only then does the next block's countdown show, "Faster!" over it.
  - **A beat on the server's clock:** the countdown's `tick`, at half the volume, 90 beats a minute at ×1.0 and in proportion to the speed, 180 at ×2.0; and as each countdown shows, `yourTurn` as the jingle, played `speed` / 10 times as fast, so as much higher, an octave up at ×2.0, and as much shorter, as the pause it plays in is. Both through the game's sound at once or not at all, so neither with the sound off; nothing on screen moves with them. (Amended on 2026-12-14: each microgame's beats are counted back from its play's end, so that the change lands on one, its last three a fuse and the change a hit, "¡Cambio!'s change pays out, and is heard coming".)
  - **A playback rate in game-kit's sound** (`GameSound.playNow`'s `rate`, Web Audio's `playbackRate`): the one way a game can raise a sound's pitch, open to every game.
  - **Every screen that watches sees the verdicts,** one who fell, one with no seat and the audience alike, as the API's contract describes `results` for any screen that watches: a check or a cross over each face, said beside the stage as they come.
- **Why:**
  - **Read from the view, the pace is whatever the room plays:** a speed or a pause the server changes needs nothing changed here.
  - **The room answers fast:** it moves on as soon as it has every verdict, usually during the last payoff, which at ×2.0 lasts a fifth of a second. Taking the next block at once would cut the last result to the moment the room took to answer.
  - **The beat makes the speed heard,** as the header's "×1.5" and "Faster!" make it seen, with the sounds every game already has.
- **What it costs:**
  - ¡Cambio!'s chunk stays about the same, Estaciona's drawing out and the beat and the marks in: 19.28 KB brotli and 2.28 KB of style, from 19.3 and 2.4 KB. The entry carries only the sound's rate, a few bytes: 245.18 KB of the 250 KB budget [M: a production build's chunk at brotli's highest quality, and `npm run check:size`, on the branch].
  - A press while the last result shows goes to the next block, whose countdown takes none, as before.
- **Rejected alternatives:**
  - **New sound files, a jingle for each speed:** files to make and license for a prototype, where one rate does it.
  - **A beat synthesized in the game, as an oscillator:** a second audio context, or the page's handed to the games, against the page's one sound (§ 3.11).
  - **A visual pulse on each beat:** at 180 beats a minute it would flash three times a second, the limit, and the speed already shows in the header and in "Faster!".
  - **The verdicts only for one who fell:** the contract gives them to any screen that watches, and the audience watches the same block.
- [M: unit tests: the version 2 vectors whole, a block at ×2.0 walked on its schedule's times, the last result kept until its payoff ends and never past the next block's start, a `game_over` mid-block drawing the podium, the beat's tempo and the jingle's rate, the beat on the server's clock and a late one let go, the page's sound at a rate and silent with the volume off, and the marks from `results`. `npm run check:a11y`'s `cambio` states, a new one for one who fell among them. Not tested on Discord, on a real phone, or by ear: how the beat and the jingle sound is the founder's to judge.]

## 2026-12-14 · ¡Cambio!'s third rules: on past each goal, everyone's points side by side

- **Decision:** the founder's call, "Sigue hasta el cambio". ¡Cambio! takes the rules' third version (`sim` 3): each microgame's goal is its first few moments, passing it keeps the heart, and the microgame plays on until its play ends, each moment cleared past the goal a point; a miss past it ends the run alone, never costing a heart. The view counts the points (`extra`, `last.extra`, `points`), the pair's score (`pairScore`) and scores in thousands (`architecture.md` § 3.30). The founder had found that doing well meant waiting: in Infla and Apila, about 40 % of each microgame. How the screen takes it, the agent's calls within the ticket, which the founder may still change:
  - **One goal mark for every microgame** (`parts/Tally.svelte`), over the scene from its order on: a dot for each of the goal's moments, filled as each is cleared, a flag at its end raised once it's met, and the points past it in a yellow "+2" that pops in as each is made. It replaces each scene's own dots.
  - **Its sounds:** the goal met plays the pass (`correct`), each point a `pop`, and only a failure the miss (`wrong`); a run that ends past the goal sounds nothing more.
  - **A miss past the goal:** the star shows the miss, as the scene does, the check stays, the square doesn't shake, the strip keeps the heart, and "Missed, but no heart lost!" shows over the scene. (Amended on 2026-12-23: no miss ends the play any more, before the goal or past it, "¡Cambio! is one tap: nothing is held, a miss never ends the play, and there's time to read it".)
  - **Everyone's points under the strip's faces,** from a microgame's payoff until the next one's play starts; the block's last one through the wait after the block and the next countdown, from `last.extra`.
  - **The pair's score beside their hearts, always,** by a star.
  - **The podium:** the microgame reached, the score's thousands, with each player's points in the game under their name.
- **Why:**
  - **One mark reads the same in each microgame,** and each scene's own dots couldn't hold Infla's 12 balloons or Apila's boxes without end.
  - **The points stay long enough to be read:** the payoff alone lasts a fifth of a second at ×2.0.
  - **A miss past the goal is still a miss to see,** what the scene shows; what it costs, nothing, the check and the line say.
  - **The pair's score is what the pair plays for:** shown all along, as the hearts are.
- **What it costs:**
  - ¡Cambio!'s chunk grows by 1.27 KB, 19.28 to 20.55 KB brotli, and its style by 0.32 KB, 2.28 to 2.6 KB: the mark, the points and the goal's rules. The entry stays at 245.15 KB of the 250 KB budget [M: a production build's chunk at brotli's highest quality, and `npm run check:size`, on the branch].
- **Rejected alternatives:**
  - **A scoreboard over the square at the payoff:** it would hide the scene it follows, and a fifth of a second at ×2.0 is too short to read it.
  - **The points only at the payoff:** too short at the fastest speeds.
  - **Joy for a miss past the goal:** the scene shows the crash, the pop or the fall; the star cheering over it would contradict it.
  - **A dot for every moment, the goal's and past it:** Infla's 12 balloons and Apila's boxes without end don't fit.
  - **The pair's score only at the payoff:** the pair plays for it all along.
- [M: unit tests: the version 3 vectors whole and untouched, each microgame's goal and points from its `tally`, a microgame played past its goal and a miss past it ending the run alone, the result sent only when the play or the run ends, the sounds in order, the goal mark per microgame, the kept heart and its line, everyone's points from the payoff through the next order, the pair's score, and the podium's thousands. `npm run check:a11y`'s `cambio` states, two new ones for the points after a block, alone and in a pair. Not tested on Discord, on a real phone, against the test build's server, or by ear: how the goal and the points sound is the founder's to judge.]

## 2026-12-14 · ¡Cambio!'s fifth rules: the tower that is cut, the bridge and the charged jump

- **Decision:** the founder asked for ¡Cambio!'s next release to bring viral one-touch mechanics. ¡Cambio! takes the rules' fifth version (`sim` 5), with the fourth's changes in it, which the app never carried alone: Apila's tower is cut where each crate overhangs the one under it, and two new microgames, El puente ("¡Cruza!"), held to grow a stick and let go to drop it across a gap, and El salto ("¡Brinca!"), held to charge a jump and let go to jump (`architecture.md` § 3.30). The view doesn't change: everything the screen draws comes from the state it already replays. How the screen takes it, the agent's calls within the ticket, which the founder may still change:
  - **The cut piece falls in sight and stays:** it drops from where it was cut to the ground beside the tower, behind it, and lies there until the microgame ends. The base is the first crate's width, with no lip, so that the first cut shows against it.
  - **A perfect glows and sings,** in Apila and El salto: the top crate, or the post landed on, glows yellow behind it while the streak lasts, and an eighth note rises over it, drawn higher with each perfect in a row up to the fifth. Its sound is the point's `pop` played faster, so higher, up a major scale, an octave at the eighth in a row, in place of the point's `pop`; the goal met still plays `correct`.
  - **El salto marks each post's middle** in mint, as wide as a perfect's reach; El puente marks none, since its rules have no perfect.
  - **Both scroll a world to the right,** the star always a quarter of the way across, on ¡Cambio!'s own cliffs and posts, in its colors. Held, the star strains, as in Infla; in El salto it also squashes, flatter as it charges, which is the charge's only gauge. One who falls drops behind the cliffs into the gap, or into the water with a splash. (Amended on 2026-12-23: nothing is held; the stick and the charge grow by themselves and a tap ends them, "¡Cambio! is one tap: nothing is held, a miss never ends the play, and there's time to read it".)
  - **The verbs:** "Cross!" and "Leap!" in English, "¡Cruza!" and "¡Brinca!" in Spanish, as the ticket names them, and "Atravessa!" and "Salta!" in Portuguese.
  - **game-kit's one button names the controller's events** (`PAD_PRESS`, `PAD_RELEASE`, `ui`'s), which a game can't import from `ui`, so that a game's tests play a hold with the controller's A as they play one by touch, the mouse and the keyboard.
- **Why:**
  - **A cut seen teaches the rule:** a piece that vanished wouldn't say why the next crate is narrower.
  - **A rising note rewards a streak by ear,** with a sound every game already has, as the beat does with the rate.
  - **A middle that shows is one to aim for:** a perfect's reach is a small part of a post.
  - **A squash is a gauge on the star itself,** as Infla's balloon is its own, read from the screen with nothing to explain.
- **What it costs:**
  - ¡Cambio!'s chunk grows by 3.06 KB, 20.55 to 23.61 KB brotli, and its style by 0.34 KB, 2.6 to 2.94 KB: two scenes, the note, the cut tower and the rules' new parts. The entry stays where `dev` has it, 245.25 KB of the 250 KB budget, 245.26 KB on `dev`'s last CI run [M: a production build's chunk at brotli's highest quality, and `npm run check:size`, on the branch].
- **Rejected alternatives:**
  - **A sound file of its own for the note:** one more file to make and license, where a rate on one the game has does it.
  - **A cut piece that vanishes, or one that falls in front of the tower:** vanishing hides why the next crate is narrower; in front, it would hide the crate landing.
  - **A charge meter for El salto:** a gauge to read, where the squash shows the charge on the star.
  - **A middle mark on El puente's cliffs:** its rules judge only whether the stick reaches, so the mark would promise something that isn't there.
- [M: unit tests: the version 5 vectors whole and untouched; Apila's cut, its piece on the ground past the tower and the perfect's glow and note, from the replayed state; El puente's stick standing, falling, laid across a gap and short or long, the star walking and falling; El salto's squash, arc, landing, hop in place, perfect zone and fall; both microgames' verb, hold ring, goal mark and points, with the player's own character; a hold let go by touch, the mouse, the keyboard and a controller's A, each passing the simulation; the note's scale and its place among the sounds. `npm run check:a11y`'s `cambio` states, two new ones for El puente and El salto. Headless Chromium on the scenes drawn to HTML, for the eye. Not tested on Discord, on a real phone, against the test build's server, or by ear: how the note sounds is the founder's to judge.]

## 2026-12-14 · A stopped room pauses under a layer over the whole screen [D]

- **Decision:** the founder's call, as the server allows each account one device in a room, and closes the old device's socket as `replaced` without it coming back by itself: a stay that stopped pauses the room under a layer over the whole screen (`architecture.md` § 3.6, "The pause"), with the room as it last was frozen and dimmed behind it. Another device's says "You opened this room on another device" (`room.replaced`), over "It's paused here." (`room.pausedHere`), with "Play here", which opens the room here, so the other device shows the same; every other stop, the room with no place, the servers full, the door's time out, the connection lost or failed, says what it said before, with its "Try again". Under the primary, "Leave". Nothing opens the room again by itself, and Escape and B don't close it, as the maintenance screen.
- **How,** the agent's calls within it, which the founder may still change:
  - **"Leave" never opens this room again, nor sends `room.leave`:** where leaving goes somewhere else (`leaveGoesSomewhere`), a public room, others in the room or a home this page found elsewhere, it goes home without asking, as the leaving dialog's "Leave" does after it; where it would land in this same room, the player's own room alone or the Activity's, the platform closes the app quietly if it can, which only Discord can, its Activity closed with the normal code so that it shows no message (`Platform.close`); on the web and in the Android app, which can't close the tab or the app the player opened, there's no "Leave" there, and the primary is the one way on.
  - **The layer stays while the room opens again,** the primary saying "Joining…" and busy, until the player is in or it stops anew, so the room under it never shows as playable before it is.
  - **The plaza, the table and a game keep the room as it last was** under it, the player seated where they were: standing them up, as before, would move them for a stop they didn't choose, and the layer already covers it all. A game keeps its last views, but not live, as through a dropped connection (its room's `live` off), so that what it does as its room comes back, as the Impostor's clue draft sent again, runs when "Play here" brings the room back: kept live, a draft typed on this device wouldn't go again, and the one that counts could be another.
  - **One place says why:** the room's panel's note and Friends opening by itself for a stop go, since the layer says it over everything.
  - **Its texts:** "Play here", "Try again", "Leave" and "Joining…" are the keys the app already had; the title takes `room.replaced`'s key, whose old line "You’re playing in this room on another tab or device." it replaces, and the body is new (`room.pausedHere`).
- **Why:** a socket closed as `replaced` that came back by itself would take the room back from the other device, and the two would fight over it; and a note in a panel the player may not have open leaves a plaza that looks alive but isn't. A layer over the whole screen says where the stay stands, and leaves the choice to the player.
- **What it amends:** 2026-11-12's "Friends opens by itself", where a stay that stopped no longer opens it.
- **Rejected alternatives:**
  - **"Leave" opening the same room again, or telling it the player left:** the room the player just left on another device would take them back, or the other device would lose its place there.
  - **Escape or B putting the layer away:** behind it, nothing works until the room opens again, so the plaza would only look alive.
- [M: unit tests: the stops and their texts, the pause over the last room, busy while it tries and stopped anew, "Leave" going home, closing or absent, and never opening the room again nor leaving it; the plaza, the table and a game kept under it, the game's room not live there and live again once it's back; Discord's `close` with its normal code. `npm run check:a11y`'s `room/paused/replaced`, `room/paused/servers-full` and `room/paused/table`. Not tested in Discord or on a real phone.]

## 2026-12-14 · Inside a Discord Activity, a private room's panel offers public rooms too [D]

- **Decision:** the founder's call, after playing inside the Activity on a computer with other people in it and finding no way to a public room: the only one there was the public offer's card, which shows only after 20 seconds with nobody else in the Activity. The way to public rooms is now the same on every platform, with friends in the call too (`architecture.md` § 3.6):
  - **Inside an Activity, the call's room, and any private room, shows "Public rooms" in its panel as the web does:** the same rows, counts and order, with friends in the call or alone, never in streamer mode.
  - **A press goes as on the web:** the language switched, the public room looked for while the player stays, then the move.
  - **But it always asks first, alone too, and the question names the nickname the player would play under:** Discord asks that a player confirm before their Discord name shows to people from other servers. "Go" is that confirmation, as going is on the offer's card; "Stay" changes nothing, the language included.
  - **The public offer's card stays as it is,** and so does the way back to the call's room once someone new opens the Activity.
  - **Each player goes on their own:** taking the whole call to a public room together isn't part of it.
- **How,** the agent's calls within it, which the founder may still change:
  - **The question is the one "Join with a code" and the web's ways ask, in a second kind** (`MoveRoom.svelte`, held by `roomMove.ts`'s `ask`, which now says what the question says, `Asking`): "Go to a public room?" / "¿Ir a una sala pública?" / "Ir pra uma sala pública?", and under it the offer card's own line, "You'll play as Beto" / "Vas a jugar como Beto" / "Você vai jogar como Beto" (`activity.offerAs`), with the session's nickname, as the card names it. "Stay" keeps the focus first, and Back, Escape and B close it, as before.
  - **One question for one press:** where someone else is in the room, a person here now or anyone in its audience (`othersHere`), "You'll leave this one." / "Vas a salir de esta." comes over the nickname's line in the same question, rather than a second question after the first.
  - **"Go to a public room?" rather than "Go to the other room?":** alone, there's no other room in sight, and it says where the nickname will show.
  - **No "Change" in the question:** naming the nickname, with "Go" as the confirmation, is what Discord asks. A player who'd rather play under another name stays, and changes it on the account screen. A "Change" there would close the question to open that screen, a second path for a rare wish.
  - **The Activity is still told apart by where home is** (`Rooms.home`, the call's room there), with no platform check, as the way to the own room is.
- **Why:** with friends in the call, the offer's card never shows, so a player in the Activity had no way to strangers at all, while on the web the panel always offers one.
- **What it amends:** 2026-12-13's "From a private room, a way to a public room", whose "never inside a Discord Activity" and "a private room inside an Activity, a friend's by its code too, has no ways" go: its other calls stand.
- **What it costs:** one text in each language, in the part that comes with the room's panel, and a few lines in the entry for the question's second kind: the entry is 245.39 KB brotli of its 250 KB [M: `npm run check:size` on the branch].
- **Rejected alternatives:**
  - **Going at once alone, as on the web:** Discord asks for the confirmation before the name shows to other servers, alone too.
  - **The offer's card as the question:** a card among the notices, away from the press in the panel, which Friends would cover.
  - **A platform check for Discord:** where home is already says it, and only `platform/` may ask which platform it runs on.

## 2026-12-14 · ¡Cambio!'s sixth rules: the log and the tower that turn

- **Decision:** the last two of the viral one-touch microgames the founder chose for ¡Cambio!'s release. ¡Cambio! takes the rules' sixth version (`sim` 6), with two new microgames, each played for 5 s at ×1.0 so that there's room for points past the goal: Clavar en el tronco ("¡Clava!"), a tap to throw each knife into a turning log, and Bajar rompiendo ("¡Rompe!"), held to smash down through a turning tower of rings, let go before a black ring and pressed again when its gap comes round (`architecture.md` § 3.30). (Amended on 2026-12-14: Bajar rompiendo goes, and its calls below with it, "¡Cambio!'s seventh rules: Bajar rompiendo goes, and each control comes from the rules".) The view doesn't change: everything the screen draws comes from the state it already replays. How the screen takes it, the agent's calls within the ticket, which the founder may still change:
  - **The star throws from under the log,** straight up, so that the angle under the throw is the log's bottom, and a knife sticks where it lands there and turns with the log, which jolts. The knives the log came with have ink handles, the player's own sky ones.
  - **The next knife grows into the star's hand** while it comes, from the handle up, and is gone again on a tap too early.
  - **Arrows beside the log** show which way it turns, and turn around with it at level 3, where each knife that sticks reverses it.
  - **The knives left stand on the ground** beside the star, the one in hand not among them.
  - **A bounce is a spark where the knife hit,** and the knife falling, spinning, to the ground beside the star, which takes the blow.
  - **In Bajar rompiendo, the star is the ball:** it stands on the tower and smashes down feet first, the rules' ball where its feet are. Winding up, it crouches, flatter as the wind-up goes; smashing, it stretches, with speed lines over its head. A break knocks it back up onto the black ring, in a red burst.
  - **The tower is seen a little from above,** the top ring's face drawn all round, so that a black ring's gap shows wherever it is, behind the pole too, and lights up while it's under the star. Seams down its front and across its top turn with it, so that rings of one color still show it turning.
  - **Each ring broken flies off in pieces** of its color, and the tower goes up past the star, which stays where it stands on the screen.
  - **The verbs:** "¡Clava!" and "¡Rompe!" in Spanish, as the ticket names them, and "Throw!" and "Smash!" in English, "Crava!" and "Quebra!" in Portuguese.
- **Why:**
  - **A knife that grows into the hand shows the wait between throws:** mashing visibly sends it back, read from the screen with nothing to explain.
  - **Handles by who threw them** tell the player's knives, the ones that count, from those the log came with.
  - **From above, the gap is never out of sight:** seen straight from the side, it would be behind the tower half of each turn.
  - **The star as the ball** keeps the player's own character the one who plays, as in every microgame.
- **What it costs:**
  - ¡Cambio!'s chunk grows by 4.03 KB, 23.66 to 27.69 KB brotli, and its style by 0.36 KB, 2.94 to 3.30 KB: two scenes, their looks and the rules' two new microgames. The entry doesn't grow: 246.05 KB of the 250 KB budget, against 246.12 KB on `dev`'s CI run just before [M: `npm run check:size` on the branch, and on `dev`'s CI].
- **Rejected alternatives:**
  - **A ball apart from the star:** the player's character would only stand by and watch.
  - **The tower straight from the side:** its gaps would hide behind it half the time.
  - **A gauge for the knife's wait or the wind-up:** something more to read, where the hand and the crouch show it on the star.
  - **Every knife drawn alike:** the player couldn't tell which ones they threw.
- [M: unit tests: the version 6 vectors whole and untouched; the log's knives turning with it, the knife in hand growing and sent back, one thrown, stuck and bounced, the arrows turning around at level 3, from the replayed state; the tower's rings, black parts and gaps where the rules put them over its turn, the gap lit under the star, the crouch and stretch, the rings scrolling as they break, and the star knocked out on a black part; both microgames' verb, control's icon, goal mark and points, with the player's own character; a tap and a hold by touch, the mouse, the keyboard and a controller's A, each passing the simulation. `npm run check:a11y`'s `cambio` states, two new ones for the log and the tower. Headless Chromium on the scenes drawn to HTML, for the eye. Not tested on Discord, on a real phone, or against the test build's server.]

## 2026-12-14 · ¡Cambio! for everyone: in production, on the Zapping's wheel and as a round of it

- **Decision:** ¡Cambio! leaves the games a build lists only where it offers them. Every build lists it now, production's too, last in the lobby before the night's awards. It has no quick-pace pick, since it has no options. It joins the Zapping's wheel with its line and its card, and plays as a round of the Zapping in the view's third mode, `zapping`, which the server sends (`architecture.md` § 3.30). A profile says its best as how far the player got. These are the agent's calls within the ticket, which the founder may still change:
  - **The wheel's line:** "Up to 3 microgames, one button: pass them all!" / "Hasta 3 microjuegos, un botón: ¡pásalos todos!" / "Até 3 microjogos, um botão: passe todos!". It says what a round is, and the one button tells it apart from the other games. (Amended on 2026-12-23: a round is always 4, "4 microgames, one button: pass them all!"; see "¡Cambio!'s round of the Zapping is four microgames".)
  - **The round keeps the game's own screen, with what a round changes:**
    - no title over the stage, since the banner names it;
    - the speed still shows;
    - the rules say that each microgame made counts, that extras break ties, and that there are no hearts;
    - the countdown says how many microgames come, "3 microgames: make them all!";
    - nobody is out.
  - **The microgames are listed as a count and a pip each, not by name:** the countdown's count, and a pip per microgame in everyone's tally. The order still names each one as it comes, as in the other modes.
  - **A tally in the hearts' place:** each player's face and a pip per microgame. A ring is one still to come, a dot one made and a cross one missed. The player's own row comes first, from their private verdict. Everyone sees who is making it, as hearts show who is still in. A screen reader hears "Ana: 2 of 3 made".
  - **The profile's best:** "best: microgame 21" / "mejor: microjuego 21" / "recorde: microjogo 21". It's the score's thousands, as the podium's "Got to 21" reads it. The colon keeps it from reading as the best microgame.
  - **Teal for the wheel's eighth slice:** the card's six colors, then lilac, then teal. A wheel of all eight then has no two slices of one color side by side, the last and the first included.
  - **Its table, `tv`:** every game the lobby lists wears a look of its own at the plaza's table, so ¡Cambio! gets one. It's an orange cloth, an old TV set in the middle, as its card draws it, and a remote with one red button at each seat. The TV stands toward the open side, as Rate Them's big 10 does, so that it covers no face.
  - **The way for extra games stays, empty:** `EXTRA_GAMES` and `VITE_EXTRA_GAMES` stay for the next game that wants the dev environment first. No build names one, and the accessibility check no longer adds ¡Cambio!.
  - **How far a score got lives in the protocol** (`cambioReachedOf`), read by the podium and the profile alike, since the client doesn't import a game's own code.
- **Why:** the founder chose ¡Cambio!, with its viral microgames, for the next release. A public room plays only the Zapping, with all its games, so the wheel is where most players will meet it.
- **What it amends:** 2026-12-09's "¡Cambio!'s prototype, offered per build and drawn on its one button", whose "Offered per build" goes. Its other calls stand.
- **What it costs:**
  - ¡Cambio!'s chunk grows by 0.12–0.16 KB brotli, 27.69 to 27.81–27.85 KB, and its style by 0.04 KB, 3.32 to 3.36 KB.
  - The entry stays about where it was with its line on the wheel and its registry line: 246.03–246.18 KB of its 250 KB, against 246.04 KB on `dev`. The commit it names moves it by a tenth of a KB (`architecture.md` § 7.49).
  - The TV is a dressing chunk of its own, 0.63–0.64 KB. [M: `npm run check:size` on the `dev` this starts from and three times on the branch.]
- **Rejected alternatives:**
  - **Hearts in a round, as in mode `last`:** a round has none, since everyone plays every microgame. Hearts would show something that never changes.
  - **The microgames by name before the block:** the other modes never name what comes, and each order names its microgame as it comes.
  - **A podium of its own before the standings:** no round game shows its own, and the standings already rank the round.
  - **The best as points:** a score of 21,004 reads as points nobody scored.
  - **A pick of its own:** there's nothing to pick, so the room's defaults are the game.
  - **The plain table for it:** the table would look as it does for the Zapping, and wouldn't say which game it's set for.
  - **Removing the way for extra games:** the next game that wants the dev environment first would need it back.
- [M: unit tests: the registry's order in every build, production's too, the pick at the room's defaults, the wheel's line in every language and its rounds, the eight slices' colors, the round's tally, made, missed and to come, the private verdict first, those who left, the audience, no hearts and nobody out, the standings after a round of it, and the profile's best in every language. `npm run check:a11y`'s `cambio/ready/zapping`, `cambio/playing/zapping` and `shuffle/round/cambio` states. Headless Chromium on the test build, the room faked, the 3D plaza on the GPU: the table in `tv` during a game of it. Not tested on Discord, on a real phone, or against the test build's server.]

## 2026-12-14 · Walkers stroll in step on every screen

- **Decision:** the plaza's walkers stroll the stroll the room's bots do (`strollAt`), on the server's clock in a room, so that everyone there sees each walker where everyone else does (`avatars/walkerStroll.ts`; `architecture.md` § 3.4). Each screen used to stroll its own at random, so two players in one room saw them in different places. The agent's calls within the ticket, which the founder may still change:
  - **A walker's seed is its place in the cast,** `walker 0` to `walker 5` in production (`walkerSeed`): the same on every screen, and never a member's id, a player's UUID or a bot's `@bot:1`, neither of which has a space.
  - **The plaza is given its clock** (`sharedNow`): the client passes the room connection's, the server's, and where it gives nothing, outside a room or before the room's first welcome, the plaza takes the device's (`Date.now()`). A walker whose stroll moves it more than a metre in a frame, as when that clock turns from the device's to the server's, grows in at its new place rather than walk there: a jump at most once as the player comes into a room, and once as they leave it (amended on 2026-12-15: none as they come into a room the walkers waited for, "The walkers wait for the room, and give way to its people alone").
  - **At the walkers' pace:** the stroll is timed for the members' pace, 2.6 m/s, and a walker walks at 1.15 m/s, so it plays its stroll on that clock slowed by as much, about 2.3 times: each wait and walk lasts that much longer, each walk still ends before the next sets off, and its legs keep the pace the walk is timed for.
  - **A walker passes through people,** walking or standing, and nobody steps aside for one: anything a walker did for the player, whose place is each screen's own, would set it apart on that screen, and anyone stepping aside for a walker would make a walk only that screen saw. The walkers' own wandering, stepping off whoever isn't a walker, and giving up a walk when stuck go.
  - **Standing, walkers step aside for one another,** the later in the cast for the earlier, as every screen works out alike: with 6 walkers, two of them stood within half a metre of each other 2.4 % of the time, for up to 31 s [M: 4 hours of their strolls].
  - **With less motion,** a walker stands where its stroll has it as it comes, as before it stood where it was placed.
  - **The 2D plaza** draws no walkers, so it has nothing to change.
- **Why:** the plaza is where a room meets, and a walker one player points at has to be there on the others' screens. The room's bots already stroll in step on the server's clock with nothing sent for it, so the walkers reuse what the bots do.
- **What it amends:** 2026-12-11's "Six walkers in production, in the videos' looks, giving way to the room": one who comes back grows in where its stroll has it, not at a free spot. That entry gets a note.
- **What it costs:**
  - Nothing on the network: the client reads the clock its room connection already keeps.
  - A walker walks through whoever is in its way, the player included, rather than step off them.
  - A walker searches its path once a walk, about every 36 s, and each frame reads how far along it is; placing 29 walkers as the plaza is built took 9.3 ms on the PC of `architecture.md` § 7.2 in a unit-test run, 4.6 ms warmed.
- **Rejected alternatives:**
  - **The server placing the walkers:** as 2026-12-04 found, it would hold fake players in every room for a plaza's looks; this adds nothing the server sees.
  - **A stroll of the walkers' own, at their pace:** a second copy of the bots' stroll with other lengths, where slowing its clock keeps one.
  - **Walkers at the members' pace:** they'd hurry about as players do, rather than amble.
  - **Walkers that step off people, or go round them:** each screen's player stands somewhere of their own, so each screen would set its walkers apart from the others'.
- [M: unit tests: two screens' plazas, one built 40 s after the other, drew each walker within 1e-9 m of the other for 2 minutes; a screen built mid-walk put the walker where the other had it; per walker, 30 minutes of its stroll never faster than its pace nor off free ground, 10 minutes off the seats, each walk ended before the next set off, and one path search a walk; walkers led by the crowd, passing through people and stepping aside for one another only. Not tested on real devices, on Discord, or with two phones in one room.]

## 2026-12-14 · ¡Cambio!'s change pays out, and is heard coming

- **Decision:** the founder played the whole of ¡Cambio! on the test build and found the change between microgames unsatisfying: it always came mid-count, what was built vanished, and the points past the goal were paid out nowhere to be seen. Their call: the change pays out, and is heard coming. Neither the view nor the rules change, nor any time of the schedule: everything fits in the order and the payoff the server times. How the screen takes it, the agent's calls within the ticket, which the founder may still change:
  - **Each face carries the match's total** (`total.ts`, `parts/Total.svelte`): the view's `points`, the blocks over, and the block's `extra` as each result comes, the player's own first from their private view. The app only adds the server's numbers up to show them. It sits over the face's top left corner, a small cream pill with a star and the number, since the verdict takes the top right and the result's "+2" the foot. The strip's faces stand further apart for it, 8 px by 12 px from 4 by 8, and a pair's two faces 16 px from 2. As a round of the Zapping, it sits with each one's tally, the same.
  - **The payout:** as a face's total grows, the result's "+2" pops at the face's foot and flies up into the total, in the first 0.17 s, and the total then counts up to its new value, one by one, bumping as each lands, in the rest of 0.42 s. It follows the numbers as they come, so a player whose result comes late is paid late: the screen never pays ahead of the server.
  - **The freeze:** as each play ends, the payoff's first 0.15 s, or half the payoff where that's shorter, 0.1 s at ×2.0, holds the stage still: every animation of the scene pauses under a light cream veil, and goes on from there. The payoff lasts as long as before.
  - **The pulse lands on the change.** The beat was counted from the block's start, so the change fell anywhere in a beat: a 4 s microgame's slot is 7.35 beats at every speed. Each microgame's beats are now counted back from the end of its play, so that the change always lands on one. The 4 s and 6 s microgames' plays are 6 and 9 beats, so their play starts on a beat too; the 5 s ones' are 7.5, so one of their beats falls in their order. From the change, the beat rests until the next microgame's first beat, across the payoff and order between them, 1.35 beats before a 4 s microgame and 0.85 before a 5 s one.
  - **The fuse:** the last 3 beats before the change tick the beat's own `tick` at the full volume, rising from its own pitch up a major chord, 0, 4 and 7 semitones, and the time bar burns, red to orange with a cream spark at its end. It changes once and flashes nothing. Where the play lasts 2.5 s or less, a 4 s microgame from ×1.6 and a 5 s one at ×2.0, the beats come 0.42 s apart or closer, and only the bar burns: those beats tick as any other.
  - **The hit:** the change itself plays `basta`, the set's short low thud, on its beat, at every change, whatever the points.
  - **With less motion asked for,** nothing freezes, flies, counts or bumps: the total shows its new value at once. The bar still burns, and every sound plays.
  - **Screen readers** hear each one's total with their hearts, their tally or the pair's ("Ana: 3 of 4 hearts. Ana’s points: 7"), and with each result ("Ana: 2 extra, 7 in all").
- **Why:**
  - **The total is what doing well builds:** each microgame's points go somewhere that stays, rather than vanish with it.
  - **Counted back from the change, the beat leads to it,** whatever the microgame's length: no tempo makes every slot a whole number of beats, 4.9, 5.9 and 6.9 s at ×1.0.
  - **The freeze and the payout fit the payoff:** the server's times stay the only ones, and the next order comes when it always did.
- **What it amends:** 2026-12-14's "¡Cambio!'s second rules": the beat counted from each microgame's play's end, not the block's start, resting between microgames. That entry gets a note.
- **What it costs:**
  - ¡Cambio!'s chunk grows by 0.86 KB brotli, 27.82 to 28.68 KB, and its style by 0.32 KB, 3.35 to 3.67 KB. The entry's main script is the same 365.10 KB before compression on both, as nothing new rides with it; compressed it reads 246.42 KB of its 250 KB against 246.22 KB on `dev`, as the names of the commit and the chunks it carries move it [M: `npm run check:size`, on the branch and on the `dev` it starts from].
  - One more sound file, `basta`'s 2.2 KB, fetched as the game mounts.
  - The beat no longer keeps a steady pulse across a change: it rests a beat or so after each hit.
- **Rejected alternatives:**
  - **The points flying from the scene's mark into the player's face:** across the square into the strip, measured on every layout, for what each face already shows by its own "+2".
  - **A beat that never rests,** the last microgame's carried through the payoff: it would stutter against the next one's, a fraction of a beat apart.
  - **A spark that flickers:** at 180 beats a minute, the fuse's pace at ×2.0, it would flash more than three times a second.
  - **The fuse's ticks at every speed:** at ×2.0 they come 0.33 s apart, a rattle that says nothing the bar doesn't.
  - **New sound files for the fuse and the hit:** files to make and license, where the set's tick at a higher pitch and its thud do it.
  - **The total under the hearts or beside the face:** a chip taller than the 44 px slot under the square, or wider than it beside the square.
- [M: unit tests: the totals from `points` and `extra`, the player's own first, growing at each change, holding as a block closes, in a round of the Zapping too; the count paid in after the flight; each change on a beat at ×1.0, ×1.3 and ×2.0, the beats evenly back from it, the last three the fuse rising to the hit, a rest between microgames, only beats where the play is 2.5 s or less, a late beat let go, the jingle; the bar burning in the last three beats; the stage held still from the change for 0.15 s or half the payoff; each face's total drawn and said, the payout's words. `npm run check:a11y`'s `cambio` states, two new ones for the payout, alone and as a round of the Zapping. Not tested on Discord, on a real phone, or by ear: how the fuse, the hit and the freeze feel is the founder's to judge.]

## 2026-12-14 · ¡Cambio!'s seventh rules: Bajar rompiendo goes, and each control comes from the rules [D]

- **Decision:** the founder took Bajar rompiendo ("¡Rompe!") out of ¡Cambio! on 2026-12-14, as Estaciona went before. ¡Cambio! takes the rules' eighth version (`sim` 8): the seventh's rules, without it, and each microgame's control named in them, a tap or a hold (`MICROGAME[id].control`). Its scene, its look, its verb in every language, its accessibility state and its tests go (`architecture.md` § 3.30). The server now opens a match with a block of the four tapped microgames, each once, and the next with a held one, which needs nothing here. The agent's calls within the ticket, which the founder may still change:
  - **The order's icon and the words a screen reader hears with it read the rules' control,** and the app's own list of controls goes. The icon looks as before. (Amended on 2026-12-14: the order's finger moves, a hold's pressing down as its ring fills and a tap's tapping twice, each with its sound, "¡Cambio! says hold one way, and a tap on a hold fails where it shows".) (Amended on 2026-12-23: the rules name no control, since every microgame is a tap, "¡Cambio! is one tap: nothing is held, a miss never ends the play, and there's time to read it".)
  - **The first block's fixture is the four tapped microgames, each once,** as the server now opens a match. The second block's still opens on La cuerda, as the API contract's own example does.
- **Why:**
  - **It didn't read.** The founder played it several times and still couldn't tell how to play it:
    - two things to judge at once;
    - a press that showed nothing for a while;
    - and a drawing that read opposite to its rule.
  - **One source for each microgame's control:** the rules name it now, and a list of the app's own could fall behind them with the next microgame.
- **What it amends:** 2026-12-14's "¡Cambio!'s sixth rules: the log and the tower that turn", whose calls on Bajar rompiendo go. That entry gets a note.
- **What it costs:** nothing; it saves. ¡Cambio!'s chunk shrinks by 2.13 KB brotli, 28.64 to 26.51 KB, and its style by 0.18 KB, 3.66 to 3.48 KB. The entry stays at 246.21 KB of its 250 KB [M: `npm run check:size` on the branch, against CI's on the head it starts from].
- **Rejected alternatives:**
  - **The app's list kept, and tested against the rules:** two places for one fact, where reading the rules leaves one.
- [M: unit tests: the version 8 vectors whole and untouched, the copy the server's file by file by git blob hash; each microgame's order drawn and said with its rules' control, in English and Spanish, a hold's finger in a ring and a tap's alone; the log played by touch, the mouse, the keyboard and a controller's A, passing the simulation. `npm run check:a11y`'s `cambio` states, the tower's gone. Not tested on Discord, on a real phone, or against the test build's server.]

## 2026-12-14 · A way to the player's own room from the entry, and Invite from a public room to it [D]

- **Decision:** the founder's call. Every start went to a public room, so a player who came to play with their friends landed among strangers first, and a public room's Invite shared that public room, where the friends would land too. Now (`architecture.md` § 3.1, § 3.6):
  - **On the entry, under "Play", "Create a room with friends" / "Crear sala con amigos" / "Criar sala com amigos":** it gets the player in as "Play" does, with the nickname in the field and the same consent, but starts them in their own room rather than a public one, with Friends open on the room's panel and the focus on its "Invite": the share is one press away. It doesn't share on its own press: the room isn't there yet, and a browser shares only right after a press.
  - **Not on an entry opened from a room's link,** which already goes to the friends' room.
  - **Invite in a public room, the bar's and the panel's, invites to the player's own room and takes them there,** as the family card's button does (2026-12-12): the own room is asked for as the player comes into the public room, so that the press shares at once, then the player stands up from the table and moves (`moveAway`). With a game running, it shares at once, and the move waits for the game's end, its podium or the lobby, with a notice, "You’ll go to your private room when this game ends." / "Al terminar la partida, vas a tu sala privada." / "Quando a partida acabar, você vai pra sua sala privada.". Never inside a Discord Activity. The panel keeps "Create a private room".
- **How,** the agent's calls within it, which the founder may still change:
  - **The providers' buttons stay as they are,** their start a public room as "Play"'s: the way with friends is the guest's, the one way that needs nothing but a nickname. A player who signs in with an account reaches their own room with one press on Invite in the public room, which shares it too. A way with friends for each provider would double the entry's buttons, and carrying the choice through the provider's round trip would add a state to the sign-in for the rarer path. (Amended on 2026-12-15: a switch over the providers' buttons offers the way with friends to a provider's sign-in too, the choice kept in the tab through the round trip, "The way with friends for a provider's sign-in, and the lobby's (+) from a public room".)
  - **The consent names both buttons,** "By pressing “Play” or “Create a room with friends”, …": its words and their version don't change, only the button it names, which is now two, and both buttons are described by it. Where the way with friends doesn't show, it names "Play" alone, as before.
  - **The choice rides on the start** (`friendsStart.ts`): the press says which way it went, the start spends it as it runs, whatever else keeps it at home (the Daily Trivia's link, streamer mode), and Friends opens once the own room has the player, its "Invite" taking the focus. A room that doesn't come goes as home's does, and opens nothing more. The maintenance screen's and a failure's "Try again" press the same way again.
  - **One path for both Invites** (`publicInvite.ts`): the family card's, the own room asked for ahead, the invite first, straight from the press, then the move. While the room is on its way, the bar's Invite is busy, as it is while a room is, and the panel's is disabled.
  - **In a public room, the panel's Invite stands alone:** its "Copy link" and the QR code go there, since both carry the public room's link, while Invite shares the own room's.
  - **Where the own room can't come,** as for a rate limit, no connection or the server's maintenance, Invite invites to the public room, as before, until the room is asked for again; nothing says so, as nothing says the start went home.
  - **The own room is asked for again,** keeping the one it had meanwhile, as the player comes back to the plaza from a table, as Friends opens, and as the page comes back to the foreground: an own room nobody entered doesn't last for ever on the server. Never on a timer, which would copy into the app how long the server keeps it.
  - **The invite's note shows with the move's notice** while the move waits, and in the own room after it, as it shows only in the room it invited to.
- **Why:** friends who play together are the players who come back. A public room is right for a player alone, but a detour for one whose friends are beside them, and a public room's Invite that brought the friends among strangers and bots turned a night with friends into a public game.
- **What it amends:** 2026-11-20's "A player who arrives alone enters a public room", whose start the way with friends skips; and 2026-11-19's "One Invite: the bar's Friends becomes Invite, and the room's chip opens the room", whose Invite in a public room now shares the own room.
- **What it leaves:** a public room's lobby's (+) still invites to the public room; an own room asked for while the player idles in the plaza, in the foreground, may run out before Invite shares it. (Amended on 2026-12-15: the lobby's (+) invites to the own room too, "The way with friends for a provider's sign-in, and the lobby's (+) from a public room".)
- **What it costs:** the entry carries the two helpers and three texts in each language's first part: the entry grows 0.69 KB brotli, 246.31 to 247.00 KB of its 250 [M: `npm run check:size`, against `dev` at 8ad0be4e].
- **Rejected alternatives:**
  - **Sharing on the entry's press:** the browser counts the press only right after it, and the own room comes later, so the share would be refused where it isn't waited for.
  - **Asking for the own room on Invite's press:** the same, as the family card found.
  - **Moving at once mid-game:** it would take a seated player out of their game.
  - **Waiting for the game's end to share too:** the friends would wait for the game; the share goes now, the move later.
  - **Keeping "Copy link" and the QR code for the public room:** one line with two rooms' links.
  - **Asking for the own room on a timer:** it would copy into the app how long the server keeps an empty room.
- [M: unit tests: the entry's second button, its consent and its absence on a link's entry, in each language; the start's choice, spent once, and Friends opening on Invite only after the own room has the player; Invite's path, the room asked for at the stay's start, the share before the move, the move at once, after a game or never, again on a second press, dropped as the stay moves, and the fallback to the public room; the panel's Invite alone in a public room. `npm run check:a11y`'s `entry/friends`, `room/public/invite`, `room/public/invite-panel` and `room/public/invite-after-game`. Not tested on a real phone or with friends joining by the link.]

## 2026-12-14 · ¡Cambio! says hold one way, and a tap on a hold fails where it shows

- **Decision:** the founder found that some microgames are played by tapping and others by holding, and that it took several tries to tell them apart. The mix-up only goes one way: a tap microgame acts on the press, so holding never hurts it, and the mistake is tapping a hold microgame. Their call: one fixed hold signal in every hold microgame's order, the press answered in its first frame, and a tap on a hold failing where it shows why; the server's draw teaches the taps first. The rules don't change: this is drawing and sound only, and the server decides every outcome. The agent's calls within the ticket, which the founder may still change: (Replaced on 2026-12-23: there are no holds to say, "¡Cambio! is one tap: nothing is held, a miss never ends the play, and there's time to read it".)
  - **The order** (`order.ts`, `parts/Scene.svelte`): the same finger, in the same place and at the same size for both, presses down at a tenth of the way through the order, into the screen, 0.9 times its size from its wrist, in 40 ms. A hold's stays down while a yellow ring fills around its tip, clockwise from the top, full at nine tenths; a tap's lifts at three tenths, presses again at half way and lifts at seven tenths. At ×1.0 the order is 0.5 s: the press at 50 ms, a tap's second at 250 ms, a hold's ring full at 450 ms; at ×2.0, half of each.
  - **Drawn from the server's clock, frame by frame** (the runner's `orderAt`), rather than by CSS keyframes, so that one set of times serves the drawing and the sounds, and each press lands with its sound.
  - **With less motion asked for,** nothing moves: a hold's finger shows down in its full ring, and a tap's up, with none. It's read once as each microgame comes.
  - **The sounds, from the set:** a hold's press plays the reveal (`reveal`), a rising sweep of 0.42 s, `speed` / 10 times as fast as the jingle is, so that it lasts about as long as the ring takes to fill at every speed, an octave up at ×2.0; each of a tap's two presses plays the tap (`tap`), the sound the player's own press makes. One sweep against two clicks. Both on the server's clock, once each, a press a frame finds 60 ms late or more let go, as the beat's are, for whoever sees the order, one who watches included; with less motion asked for too.
  - **Infla's balloon swells in the press's first frame:** the simulation grows it 3,000 millionths in its first step at ×1.0, 0.2 of the square's units, unseen. It's now drawn up to 60,000 ahead of its size as a hold starts, a lead that runs out at half the growth's pace, so that it never stops growing, gone once the balloon has grown 120,000, about 0.35 s at ×1.0; and never more than half the way to the good zone's edge, so that it's never drawn in the zone before it's there. At the goal's start at ×1.0, the first frame's balloon is 30% bigger: 40 units tall, from 31.
  - **El puente's stick shows as a stub in the press's first frame:** the simulation's first step grows it 7,000 millionths, 2.5 units, under its own 5 of width. It's now drawn up to 33,000 ahead, about 12 units, gone once it has grown 66,000, about 24 units and 0.16 s at ×1.0, long before the shortest gap's 126,000.
  - **El salto's star crouches in the press's first frame:** the first step's charge squashed it by 0.4%. Its charge is now drawn 150,000 of reach ahead, a third of the way to its deepest squash: 89% of its height at once, deeper with the charge as before, exact from 300,000. With less motion asked for, it holds that crouch, still, while it's held, where it showed no charge at all.
  - **Every press snaps to its first frame,** never drawn between the step before it and its own; the star's face strains at once, as it did.
  - **A tap's failures:** in El puente, a stub of 12 units or more falls across the gap, short, and the star walks to its tip and falls, where a tap of one step drew 2.5 units, and one whose press and release came in the same step, nothing. In Infla, a balloon let go short sags back: it shrinks to 80%, wobbles, and slumps flat onto its mouth, 1.15 times as wide and 0.3 times as tall, in 0.6 s, under the empty outline, where a flat ellipse took its place at once; with less motion asked for, it lies flat at once. In El salto, a tap is a hop in place, as before.
- **Why:**
  - **Microgame collections that mixed inputs taught each one first, then mixed them with one fixed cue,** and a failure that shows why teaches best; floating hands and arrows teach worst. So the cue is small and binary, one look and one sound for each control, and the scene itself answers the press and the tap.
  - **A lead, not a floor:** a floor would stall the drawing until the simulation caught up with it; the lead keeps it growing, and is gone before anything a hold is judged on.
- **What it amends:** 2026-12-14's "¡Cambio!'s seventh rules": the order's icon moves. That entry gets a note.
- **What it costs:**
  - ¡Cambio!'s chunk grows by 0.47 KB brotli, 26.51 to 26.98 KB, and its style by 0.09 KB, 3.48 to 3.57 KB. The entry reads 246.29 KB of its 250 KB against 246.21 KB on `dev`, as the names of the commit and the chunks it carries move it: nothing new rides with it [M: `npm run check:size`, 2026-12-14, on the branch, against the last measured on `dev`].
  - No new sound file: the reveal's 5.4 KB is fetched as the game mounts, with the others.
  - The drawing leads the simulation by up to 60,000 millionths of a balloon, 12 units of a stick and a third of a crouch in a hold's first moments.
- **Rejected alternatives:**
  - **The order by CSS keyframes:** their percentages can't come from the times the sounds play at, two places for one timing.
  - **A hand or an arrow over the scene:** what teaches worst.
  - **New sound files,** as a held tone: files to make and license, where the set's sweep and tap tell the two apart.
  - **A hold's press heard as a tap, then a tone:** both would start the same, the difference only after.
  - **A one-shot CSS puff on the balloon:** it shrinks back to the balloon's size, shows nothing with less motion asked for, and can't be kept out of the good zone.
  - **The outline lit on a short release:** one more signal, where the empty outline over the flat balloon says it.
  - **An accessibility state for each order:** an order lasts 0.5 s at most on the server's clock, which the check's faked server runs in real time; holding one still would stop the page's clock, which the controller's walk polls on.
- [M: unit tests: the order's finger pressed at the same moment for both, a hold's down as its ring fills evenly, full before the play, a tap's twice with no ring, still with less motion asked for, the hold's down in its full ring and the tap's up with none; drawn so through the order at ×1.1; the sweep once and the tap twice, on each press, at ×1.0, ×1.1 and ×2.0, a late one let go; the runner's `orderAt`; in every hold microgame, at each level, at ×1.0, ×1.5 and ×2.0, the press's first frame 3 units bigger, a stick of 6 units or more, a crouch to 90% or less; never a balloon in its zone nor a stick across a gap before the simulation; a tap of four steps a stub short of half the gap, a flat balloon short of its zone, a hop in place. Not tested on Discord, on a real phone, or by ear: how the order and the sag feel is the founder's to judge.]

## 2026-12-15 · The walkers wait for the room, and give way to its people alone [D]

- **Decision:** the founder found that as Partydita finished loading, the plaza showed its walkers, and a moment later several shrank away, others grew in elsewhere and some jumped. The plaza draws before the room the player lands in says who's in it: its walkers strolled on the device's clock and gave way to nobody, then, as the room came, gave way to its members, its bots included, skipped any in the look of the player's character, and turned to the server's clock. Alone in a public room, its 3 bots at the table left 3 walkers of 6. Two changes (`architecture.md` § 3.4):
  - **The walkers wait for the room,** the agent's fix: while the player is on their way into a room, the plaza draws none, and once the room has let them in, they come, as many as its people leave, grown in where their strolls have them on its clock (`walkersWait`; the client's `roomOnItsWay.ts`). What the plaza shows as the room comes is what stays.
  - **The room's bots take no walker's place,** the founder's call: none gives way to a bot, and none is skipped for wearing a bot's look (`PlazaMember.sparesWalkers`), so that alone in a public room the 6 walkers stay, whatever bots come and go. People still take one each, as before.

  These are the main agent's calls within it, which the founder may still change:
  - **On its way** means with no press of the player's: a sign-in that gets them in by itself, the platform's or one back from a provider, a way in, or a room whose socket hasn't let them in yet. Not nobody signed in, the terms waiting, a room's door asking first, or no room able to come: those wait on the player, and the walkers don't wait with them.
  - **Read on every frame, not as it changes,** so that the walkers come on the first frame after the room lets the player in, once the members it came with have joined, whichever the plaza was told first.
  - **Not before the room is drawn in the plaza:** the client attaches the plaza to the room only once it's built, after its first frame, so a room that let the player in while the plaza loaded would have had the walkers come before its members (`PlazaRoom.attached`).
  - **No time limit:** a room on its way comes or fails, and a time limit would only bring back the change it's for, on a slow network.
  - **They never wait again:** leaving a room, or moving to another, takes none away; they change only as people come and go.
  - **A bot may wear a walker's look:** then two avatars there wear the same one, a bot and a walker. The bots wear the looks their ids give them, and none of `@bot:1` to `@bot:12` wears a walker's today [M: a unit-test run of their looks against the cast's seven].
- **What it amends:** 2026-12-11's "Six walkers in production, in the videos' looks, giving way to the room": the bots no longer take a walker's place. 2026-12-14's "Walkers stroll in step on every screen": no jump as the player comes into a room the walkers waited for. Those entries get a note.
- **Why:** what a player sees as the plaza comes should be what stays. A public room's bots sit at its table from the start, so counting them emptied the plaza for the lone arrival the walkers are there for.
- **What it costs:**
  - The plaza holds the player alone from its first frame until the room lets them in, then the walkers grow in.
  - With bots, the plaza draws more avatars: alone in a public room, 10, the player, 3 bots and 6 walkers, where it drew 7; in a full room of 12, whatever its bots, 18 at most, under the 30-avatar budget (`architecture.md` § 6).
  - The performance check asks for 19 walkers, not 29: its room's other person takes a walker's place and its 10 bots none, so it still strolls 18 and draws 30 avatars.
- **Rejected alternatives:**
  - **Holding the plaza until the room comes:** the plaza would wait on the network, which it never does.
  - **Bots spared in the count but not in the looks:** a walker would still change as a bot in its look came or went.
  - **Walkers sent away as the room comes, walking off rather than shrinking:** they'd still change before the player's eyes.
- [M: unit tests: with the wait on, no walker came while members joined; once it ended, the next frame brought as many as the people there left, small as they came and whole a second later, each within 1e-9 m of where a plaza that never waited had it for 30 s; with less motion they came at once; once come, they never waited again; three bots, one in a walker's look, sent none away and skipped none, while a person sent one; the client's rule said a room is on its way through every state of the stay and the sign-ins. Not tested on real devices or on Discord.]

## 2026-12-15 · A public room never takes the player from the plaza: Play joins the game [D]

- **Decision:** the founder's call (2026-12-14), on the team's research. A public room's lobby counted down and started its game by itself, and at zero the app took everyone in the room to the table from wherever they were, the Shop or Emotes open too: a player looking at skins was taken into a game, though only two people were there. More seconds were tried already and didn't fix it. In games with a plaza, the plaza never moves anyone: you play if you join. The server now keeps a public room's table: whoever sits at it plays, the countdown runs only while someone is there, and its bots fill it up to four; whoever is in the plaza watches the game, or not, and plays from the next round only if they sit. Now (`architecture.md` § 3.2, § 3.3, § 3.6):
  - **Play in a public room sits the player at its table,** and going back to the plaza stands them up (`room.sit`). Leaving, going away and a move keep the server's rules.
  - **Nobody is taken from the plaza:** as a game starts, the app takes the player to its table only where the room seated them in it.
  - **The chip over Play** reads "Zapping in 12 s · Join" / "Zapping en 12 s · Sumarme" / "Zapping em 12 s · Entrar", its press the same as Play. The last-3-seconds disc goes: nobody is taken anymore, so there's nothing to warn of.
  - **With a game running,** a player in the plaza sees "Join the next round" / "Entrar en la próxima ronda" / "Entrar na próxima rodada", whose press sits them: they play from its next round, as a late arrival does. (Amended on 2026-12-15: it reads "Join the game" / "Entrar a jugar" / "Entrar para jogar", and the table says when they play, "Watching at the table says so, and in the Zapping you follow someone".)
  - **The lobby lists who's at the table,** as the room's view says (`atTable`).
  - **Between games, whoever stays at the table stays in:** the podium, "Play again" and the lobby's countdown as before.
- **How,** the agent's calls within it, which the founder may still change:
  - **The table follows the screen** (`publicTable.ts`): the player is at the table while their screen shows it, by Play, the chip or a tap on the table, and the room is told wherever its view says otherwise, once for each choice on a socket. A socket opened again tells it again, since going away stood them up, as the API's contract asks. One rule covers every way to the table and back, rather than a message on each press.
  - **The chip is a button,** the same chip, lifted, its words in the primary, pressed smaller, with the focus ring the keyboard and a controller show. Screen readers hear it once as it comes, from the status it's in, its seconds a timer, and the button is named by its two parts, since a timer gives its words to no button.
  - **Only the room's members see it,** since its press sits, which the room's audience can't. The audience is still taken to watch a game as it starts, as before. (Amended on 2026-12-15: the audience isn't taken either, and the chip offers it the game to watch, "A public room's audience is offered its game, not taken to it", below.)
  - **"Join the next round" shows while any game runs** and the room doesn't have the player at its table, one who stood up mid-game too: they play that game to its end, and the next round only if they sit again. Its press takes them to the table, where they watch until the room seats them.
  - **The lobby lists the table alone, as the view says:** the player's own face comes as the room has them, a moment after Play.
  - **"Beto arrived" stays:** whoever comes in lands in the plaza, and the line still says the room is filling.
- **Why:** a player in the plaza chose to be there. Taking them to a game breaks what they were doing, and a game started for someone who isn't looking plays without them anyway.
- **What it amends:** 2026-12-13's "A public room's countdown in the plaza": its countdown becomes the chip's, which joins, and its last seconds go. That entry gets a note.
- **What it costs:** the entry carries the table's follower, the chip's press and two texts in each language's first part, and loses the last seconds' word; the disc's chunk goes. The entry grows 0.35 KB brotli, 247.10 to 247.45 KB of its 250 [M: `npm run check:size`, against `dev` at 4f0e9b37].
- **Rejected alternatives:**
  - **More seconds before the game:** tried; whoever looks away is still taken.
  - **"Join" beside the countdown, a control of its own:** two things over Play where one press does.
  - **Telling the room on each press alone:** a reconnection, or the room standing the player up as they went away, would leave the screen and the room apart.
- [M: unit tests: Play sits and the plaza stands up, once for each choice on a socket, again as the room opens again, and nothing in a private room or from the audience; in a public room, a game takes the player only where the room seated them, never from the plaza, and moves one who sat mid-game to their seat as the room seats them; the chip's countdown with "Join" and its next round, in each language, and nothing in a private room or the audience; the public lobby lists those at its table. `npm run check:a11y`'s `room/public/countdown`, `room/public/countdown/join`, `room/public/next-round` and `room/public/next-round/join`. Not tested on a real phone, inside Discord, or with strangers in the test build's public rooms.]

## 2026-12-15 · Watching at the table says so, and in the Zapping you follow someone [D]

- **Decision:** the founder's call (2026-12-15), on the team's research. One who came into a room mid-game, or pressed "Join the next round" in the plaza, sat at the table before a game they couldn't play, and only some games' own lines said why, in their own words and places: a player could think they were in, and press, and nothing happened. Now (`architecture.md` § 3.2, § 3.6, § 3.19):
  - **One chip at the top of the table says so,** the same in every game, the wheel's included, and goes by itself as the room seats them: "You're watching · You play next round" / "Estás mirando · Juegas en la próxima ronda" / "Você está assistindo · Você joga na próxima rodada" where the next round seats them, in the Zapping; "You're watching" / "Estás mirando" / "Você está assistindo" alone where a game seats them later, as ¡Cambio! alone.
  - **In a Zapping round, they go with someone:** one of the round's people, drawn at random, never themselves, a bot only where no person plays, marked on their face; a tap on another's face switches to them. At the round's end, the standings say how that one did, from the round's places: "Beto won the round!" / "¡Beto ganó la ronda!" / "Beto ganhou a rodada!", or "Beto came 3rd" / "Beto quedó 3.º" / "Beto ficou em 3º". Nothing of it is sent or saved.
  - **The plaza's chip mid-game** reads "Join the game" / "Entrar a jugar" / "Entrar para jogar": when they play is the table's to say.
- **How,** the agent's calls within it, which the founder may still change:
  - **Watching is the room's word:** the player is a spectator in the room's view, as the strip's eye already read it (`runningGame.ts`). "You play next round" shows only in the game that plays rounds of the others (`playsRounds`), whose next spin seats whoever watches, and not on its podium. In a match's last round it still shows: the room's next game seats whoever is at its table.
  - **The chip is under the buttons, wherever they go,** in the game's own place: neither a phone's slim band's sides nor the row between the buttons hold its words. Its words wrap between its two parts first. It hides while the player types, as the buttons do.
  - **Screen readers hear it once,** as it comes, from a status that's always there and empty while the player plays.
  - **The pick is drawn as the round comes,** among the match's players but the player and the audience's seat, the persons among them first; kept while that one plays, drawn again only if they leave the match. It's the player's screen's alone, so two who watch may follow different people.
  - **The faces go under the round's banner,** after "You're watching Beto" / "Estás mirando a Beto" / "Você está assistindo Beto", or under it where the row has no room; each a finger's target, a button named "Watch Beto" / "Mirar a Beto" / "Assistir Beto", pressed for the one followed, who wears the ring of anything picked.
  - **The line is the standings',** under their title, by that one's face, in the primary's yellow. A first place, shared or not, is a win; with no place, "Beto got no points this round" / "Beto no sumó puntos en esta ronda" / "Beto não fez pontos nesta rodada". The podium after the last round has its own places, and no line.
  - **English's ordinal ending by its own key** (1st, 2nd, 3rd, 4th, 11th, 21st); Spanish's "3.º" and Portuguese's "3º" alike for every place.
  - **Portuguese drops the article** of the issue's "Você está assistindo o Beto": a name says no gender, and "o" would be wrong before a woman's.
  - **The games' own watching lines stay,** inside the Zapping too: each says what the player watches in its own words, as Trivia's "You're watching this one.", where the game's controls would be, so that nothing there looks pressable. Inside the Zapping they repeat the chip, and Dilemma's says they play from its next dilemma, where they play from the Zapping's next round; both go to a follow-up issue. (Amended on 2026-12-15: inside the Zapping they say only "You're watching", "Inside the Zapping, a game's watching line says only that you watch".)
- **Why:**
  - **Watching someone gives the wait a stake.** Fall Guys has the eliminated spectate a random named player, switchable, rather than an empty view (comicbook.com, "Fall Guys update patch party"), and its party members first (Push Square, 2020-08). Live events give their watchers a stake in who wins with a prediction (sportsvideo.org, 2022-07-06, Megaphone TV's Prediction; nerdbot.com, 2026-04-02). The line at the round's end pays it off without points.
  - **A fixed label says the state,** as the Roblox Creator Docs' battle royale GUI does for its spectators. Board Game Arena's bug #54531 is the cost of not: spectators didn't see they were spectators, and thought they could play.
- **What it amends:** today's "A public room never takes the player from the plaza: Play joins the game": the chip's text mid-game. That entry gets a note.
- **What it costs:** the entry carries the chip and its two texts in each language's first part, 0.29 KB brotli, 247.45 to 247.74 KB of its 250 [M: `npm run check:size`, against `dev` at 2376b46c]. The follow is the Zapping's own chunk's.
- **Rejected alternatives:**
  - **Showing the followed player's own screen:** among strangers it could give away the Impostor, and the server would have to send players' private views to spectators.
  - **The chip in the band's sides, or between the buttons:** neither holds its words on the founder's phone.
  - **Dropping the games' own watching lines inside the Zapping now:** their places would show the game's controls alone, which look pressable; which ones can go is the follow-up's. (Amended on 2026-12-15: they stay, saying only that the player watches, "Inside the Zapping, a game's watching line says only that you watch".)
- [M: unit tests: the table's chip shows exactly while the player watches and goes once seated, with "You play next round" only in a game that plays rounds, before its podium; the pick never picks the player nor the audience's seat, picks a bot only where no person plays, stays while its pick plays and is drawn again once they leave; a tap switches; the round's line for a win, a place and no place, in English and Spanish, and English's ordinal endings; a round drawn for one who watches and for one who plays. `npm run check:a11y`'s `shuffle/round/watching`, `shuffle/standings/watching`, `room/public/next-round` and `room/public/next-round/join`, and their screenshots at 339×660 with the 3D plaza on the CPU, in English, Spanish and Portuguese. Not tested on a real phone, inside Discord, or with strangers in the test build's public rooms.]

## 2026-12-15 · Inside the Zapping, a game's watching line says only that you watch [D]

- **Decision:** the founder's call (2026-12-15), on the follow-up the entry before left open. Inside a Zapping round, a game's own line for one who watches, where its controls would be, no longer says when they play. The table's chip already says "You're watching · You play next round" / "Estás mirando · Juegas en la próxima ronda" / "Você está assistindo · Você joga na próxima rodada", and the games said it in their own units, wrong there (Dilemma's next dilemma, Trivia's next question, 21's next hand, Hidden Word's next word), or repeated the chip (Rate's, Tutti Frutti's and the Impostor's next round). In its place, so that nothing there looks pressable, the line says only "You're watching" / "Estás mirando" / "Você está assistindo". Played alone, each game keeps its own full line, as Trivia's "You're watching this one: you play from the next question" / "Miras esta pregunta: juegas desde la próxima", since there the chip says only "You're watching" (`architecture.md` § 3.2).
- **How,** the agent's calls within it, which the founder may still change:
  - **One helper for every game** (game-kit's `watchingLineOf`): the game's own line on its own, and as a round, the chip's first words. A game knows it plays as a round by the room's flag (`asRound`), which game-kit's reading of the room now carries to every phase on its screen (`ScreenRoom`), so that no phase needs it handed down.
  - **The chip's own words** (`table.watching`), rather than a text of its own: the line and the chip say it alike in every language, and there's nothing new to translate.
  - **¡Cambio! keeps its line,** "You're watching this game" / "Estás mirando esta partida", which says no when.
  - **Someone in the audience** who watches until the view seats its seat reads the same short line in a round: when the seat sits is the room's to say, and "You're watching" is true either way.
- **Why:** one place says when, in the match's unit; a second place, in another unit, contradicts it.
- **What it amends:** today's "Watching at the table says so, and in the Zapping you follow someone": its "The games' own watching lines stay", and its rejected "Dropping the games' own watching lines inside the Zapping now". That entry gets notes.
- **What it costs:** no new text, since the line is one the entry already carries, and the helper is a chunk of its own the games share. The entry grows 0.05 KB brotli with the round's flag in game-kit's reading of the room, 247.81 to 247.86 KB of its 250 [M: `npm run check:size`, against `dev` at fc5c9bb2].
- **Rejected alternatives:**
  - **No line inside the Zapping:** the controls' place would show the game's controls alone, dimmed, which look pressable.
  - **Each game's line without its "when"** ("You're watching this one" / "Miras este dilema"): seven new texts in three languages for what the chip and the round's banner already say.
  - **The round's flag handed to each phase:** a prop through twelve components, where the screen every phase gets can carry it.
- [M: unit tests: the helper in every language; the screen's flag, false where the snapshot leaves it out; each game the Zapping plays but ¡Cambio! drawn to HTML in English and Spanish for one who watches, as a round, the chip's words and not the game's line, and on its own, the game's line and not the chip's words (`asRound.test.ts`). `npm run check:a11y`'s new `shuffle/round/watching/line`, which waits for the exact "You're watching" in the Trivia round's controls' place, and `room/public/next-round/join`, which now waits for the Impostor's own line played alone, and their screenshots at 390×844 in Spanish: "Estás mirando" over the dimmed options under the chip's "Estás mirando · Juegas en la próxima ronda"; and alone, "Estás mirando esta ronda. Juegas desde la siguiente." under the chip's "Estás mirando". Not tested on a real phone, inside Discord, or with strangers in the test build's public rooms.]

## 2026-12-15 · A public room's audience is offered its game, not taken to it [D]

- **Decision:** the founder's call (2026-12-15), on the team's recommendation. A public room stopped taking its members from the plaza ("A public room never takes the player from the plaza: Play joins the game", above), but its audience, a full room's newcomers, who can't sit, was still taken to watch each game as it started, from wherever they looked, the Shop or Emotes open too: the same surprise. Now (`architecture.md` § 3.2, § 3.6, § 3.21):
  - **No game takes a public room's audience to it:** as it starts, as they come in while it runs, and as the next one starts, they stay where they look, the plaza, the Shop or Emotes.
  - **The chip over Play offers it:** while a game runs, "Room full · Watch the game" / "Sala llena · Ver la partida" / "Sala cheia · Ver a partida", with the audience's eye. Its press, Play's, takes them to watch it, as the room's panel's "Watch the game" does.
  - **Between games, nothing moves them either:** one who went to watch stays at the table as the game ends, its lobby there, and watches the next one there. Going back to the plaza is theirs.
  - **A private room's audience is as before:** taken to each game, and back to its plaza as it ends.
- **How,** the agent's calls within it, which the founder may still change:
  - **One rule says whom a game takes** (`followSeats.ts`): in a public room, only one it seated as one who plays; anyone else, its audience too, goes to the game by themselves, and one at its table already takes their place there, a member in their seat and the audience to watch.
  - **"Room full" only while the room has no seat to give** (`audience.seats`, as the audience's card says "The room is full"): one in the audience of a room with a seat, as one who moved there by themselves, reads "Watch the game" alone.
  - **"Ver la partida" rather than "Mirar la partida":** the room's panel's button says it already for the same press, so the two share the text, which moves to the first screen's texts.
  - **Its words wrap between their two parts first,** as the table's "You're watching" chip's do: on the founder's phone, "Sala llena ·" over "Ver la partida".
  - **Nothing while the lobby counts down:** the audience can't sit, and there's no game to watch yet.
  - **The table's "You're watching" chip and the Zapping's follow stay a member's:** the audience plays as the audience's seat, which votes, rather than waiting for a seat, and its screen says so already. Unchanged here.
- **Why:** in a public room the plaza moves nobody. A full room's newcomer looking at skins shouldn't be taken into a game they can't play, and one who chose to watch shouldn't be sent away between two games that start by themselves.
- **What it amends:** today's "A public room never takes the player from the plaza: Play joins the game", whose chip the members alone saw, the audience still taken to each game. That entry gets a note.
- **What it costs:** the entry carries the chip's third offer and "Room full" in each language's first part, and "Watch the game", which moves there from after it: 247.75 to 247.80 KB brotli of its 250, and 247.84 KB on top of the entry before, "Inside the Zapping, a game's watching line says only that you watch" [M: `npm run check:size`, against `dev` at fc5c9bb2, then on 425bec4d].
- **Rejected alternatives:**
  - **The room's panel alone, which offers "Watch the game" already:** a press further, and the plaza would say nothing of the game running.
  - **Back to the plaza as each game ends, as a private room's audience is:** a public room starts its next game by itself seconds later, so whoever watches would press again for every game.
  - **"Room full" always:** untrue where the room has a seat to give.
- [M: unit tests: a public room's game took its audience nowhere, as it started, as they came in, through its rounds, its podium and the next game, and left one who went to watch at the table as it ended, for the next one; one at the table in their own plaza watched it there as it started; a private room's audience was still taken to each game and back; the chip offered the audience the game to watch while one ran, "Room full" only with no seat to give, nothing in the lobby or in a private room, in English, Spanish and Portuguese. `npm run check:a11y`'s `room/public/watch` and `room/public/watch/press`. Not tested on a real phone, inside Discord, or in a full public room of the test build.]

## 2026-12-15 · The way with friends for a provider's sign-in, and the lobby's (+) from a public room [D]

- **Decision:** the founder's call (2026-12-15), on two of the follow-ups that 2026-12-14's "A way to the player's own room from the entry, and Invite from a public room to it" left. Now (`architecture.md` § 3.1, § 3.2, § 3.6):
  - **A public room's lobby's (+) invites to the player's own room too,** as the bar's and the panel's Invite do, and takes them there: the friends no longer land among strangers when the (+) is the press at hand. The lobby says nothing of how it went; the note shows among the plaza's notices, in the own room, after the move. With a game running, the move would wait for its end, as Invite's does, though the lobby shows only between games.
  - **The way with friends for a provider's sign-in:** a player who signs in with Discord or Google from the entry can start in their own room too, with Friends open on its Invite, as the guest's "Create a room with friends" does. Over the providers' buttons, a switch with the friends' icon and the same words, "Create a room with friends" / "Crear sala con amigos" / "Criar sala com amigos", off by default: their press goes by it, and the choice comes back with the page the provider sends back. No step, screen or text is added: a provider's sign-in is still one press, and the switch one more before it, for whoever wants their own room.
- **How,** the agent's calls within it, which the founder may still change:
  - **One helper for the three Invites** (`publicInvite.ts`): the lobby's (+) is `lobbyInvite`, which presses `go` where Invite goes to the own room, and elsewhere invites to the room the player is in, saying how under the lobby's options, as before.
  - **While the own room is on its way, the (+)'s press waits for it,** then goes as Invite would: game-kit's (+) can't be busy or disabled as the bar's Invite and the panel's are, and inviting to the public room meanwhile would put the friends among strangers. A browser may then refuse to share, past the press, and the note says the own room's code. The room is asked for as the player comes into the public room, before a lobby's (+) is in reach, so it's rare.
  - **The choice rides in the tab** (`friendsStart.ts`, the tab's `sessionStorage`), from the press until the start spends it, the guest's press and a provider's alike: one rule, which a reload keeps too. The provider sends the page back to the same tab, so the API's contract needn't carry it, as it carries a room's code (`startWithRoom`). Where the tab can't keep it, as a provider's app that sends the player back in another tab, the start goes as "Play"'s, as before.
  - **The switch has the guest's button's own words,** so that it names the same way, and the entry takes no new text; it sits in a group of its own, a settings row (`Row`), so that its words press it too.
  - **It starts as the tab's last press chose,** so that a sign-in that came back failed, to the entry again, keeps it on.
  - **Not on an entry opened from a room's link,** which goes to its room, **nor where the page goes on to the account screen,** whose line stands in its place: the player came for their account. There, a provider's press chooses "Play"'s way.
- **Why:** friends who play together are the players who come back, whether they came in as guests or with an account; and a public room's lobby is one more place where Invite is pressed.
- **What it amends:** 2026-12-14's "A way to the player's own room from the entry, and Invite from a public room to it": its providers' buttons, which started a public room alone, and what it left of the lobby's (+). That entry gets notes. Its other follow-up, an own room asked for ahead that may run out before it's shared, needs nothing of the app.
- **What it costs:** the entry carries the switch, the choice kept in the tab and the lobby's helper, 0.03 KB brotli, 247.75 to 247.78 KB of its 250: the settings' row and the tab's storage were in it already [M: `npm run check:size`, against `dev` at fc5c9bb2].
- **Rejected alternatives:**
  - **The providers' buttons for each way:** four buttons where two do, each drawn as its provider's rules ask.
  - **Asking after the provider sends the page back:** a step the guest's way doesn't have.
  - **One switch for every way, the guest's second button gone:** a press more for the guest's way with friends, which is one press.
  - **New words for the switch,** as "Start in my own room": a text in each language's first part, for the same way.
  - **Carrying the choice through the server,** as a room's code is: the contract has no field for it, and the tab keeps it.
  - **The lobby's (+) busy while the own room comes:** a new piece of game-kit's lobby context, for a moment that's rarely reached.
  - **Inviting to the public room while the own room comes:** the friends among strangers, which is what this ends.
- [M: unit tests: the lobby's (+) from a public room's lobby, the share before the move and nothing said in the lobby; mid-game, the share at once and the move at the game's end; waiting for the own room on its way, then going there; the room the player is in where the own room doesn't come, out of a public room and inside an Activity; the choice kept in the tab and back with the page the provider sends back, Friends opening there, spent by the start, the last press's across pages, and as "Play"'s where the tab can't keep it; the entry's switch over the providers' buttons in each language, off, on where the tab's last press chose, and absent on a link's entry, on the way to the account screen, without the way or without providers. `npm run check:a11y`'s `entry` and `entry/friends-account`. Not tested on a real phone, inside Discord, with a real provider's round trip, nor with friends joining by the link.]

## 2026-12-16 · The community night over Play [D]

- **Decision:** the founder's call (2026-12-16). The community's monthly game night in its Discord server, "Noche Partydita" ("Noite Partydita" in Portuguese, the same name in English), was announced only by the room panel's cards, inside Friends, which few players open. Now the game says it where every player looks, in a bubble over the plaza's Play, in public and private rooms alike (`architecture.md` § 3.1, § 3.3, § 3.6):
  - **The server says when:** the room's view carries the night (`communityNight`, its start and end on the server's clock) from a week before it starts until it ends, the same in every room, during a game and to its audience too. A server that doesn't send it shows nothing.
  - **Before it starts:** its name, its date and time in the player's language and time zone, a short line that everyone plays together on Discord with a prize for the winner, "Join" and a close.
  - **While it's on:** "Now" in the date's place, with "Join"; and nothing once it ends, by the server's clock, without waiting for another view.
  - **"Join"** opens the community's invite as the room panel's cards do, through the platform where a plain link can't.
  - **A close is remembered on the device per night and per phase:** closed before the night, the bubble shows once more as the night starts; a night with another start shows again.
- **How,** the agent's calls within it, which the founder may still change:
  - **Last in the place over Play:** the way to a public room's game and the first-time tip go first, since both lead to a game here and now; the night's bubble waits for them.
  - **Its use closes it too,** as the room panel's cards' does: whoever pressed "Join" has seen it, and the night's start shows it again.
  - **One value on the device,** the night's start and the phase last closed: closing the night's "Now" leaves nothing of it to show, and another night's start never matches.
  - **"Join" is the plaza's chip's word** ("Sumarme" in Spanish), with Discord's symbol before it, so that it says where it leads with no new text.
  - **The date in the device's time zone** and the language on screen, by `Intl` (weekday, day, month, hour and minutes): players are in many time zones, and the server sends a moment, never a zone.
  - **Its phase on the server's clock,** read only while the view carries a night, a few times a second, as a countdown on screen reads it, its words recomputed only as the night or the language changes.
  - **Not announced as it comes:** a region screen readers read where it stands, before the bar, "Join" described by its words. A week's notice isn't news, and a status would talk over the room.
  - **Not on a page laid out 500 px tall or less,** as the tip, as a phone on its side: it waits for a taller one.
  - **In the entry,** since it's over the plaza from the first screen: its code and its texts are in the entry's part.
- **Why:** the community's night is where the players who come back meet, and the plaza is where every player is; Friends' cards reach the few who open it.
- **What it costs:** 1.00 KB brotli of the entry, 248.05 to 249.05 KB of its 250 [M: `npm run check:size`, against `dev` at b3cd9841, then on ae79fd1b].
- **Rejected alternatives:**
  - **The room panel's cards alone,** as before: few open Friends.
  - **Public rooms alone:** a private room's friends are as likely to come to the night.
  - **A fixed time zone,** the server's or the founder's: a player elsewhere would read the wrong hour.
  - **Hiding it for good on a close,** as the cards: the night's start is the moment that matters most, so it shows once more then.
- [M: unit tests: the view's night read where it comes, left out where it doesn't and refused off its shape; its phase before, at and after its start and end, and nothing before the server's clock is known; a close kept per night and phase on the device, for the page's life without storage, the night's start and another night shown again; its date in English, Spanish and Portuguese in four time zones, the day moving with them; the bubble drawn in each language on a phone and a computer, "Now" in its date's place, its close named before "Join", "Join" by the community's invite and described by its words, and giving way to the public room's chip and to the tip. `npm run check:a11y`'s `room/night-bubble`, `room/night-bubble/now`, `room/night-bubble/public` and `room/night-bubble/audience`; and at 339×660, the founder's phone, in Spanish and English, the bubble clear of Play. Not tested on a real phone, inside Discord, in the Android app, nor against a server that sends the night.]

## 2026-12-17 · Garabato en cadena's screens

- **Decision:** the agent's calls in building the drawing game's screens on the API's contract, which the founder may still change (`architecture.md` § 3.31):
  - **Only where the dev environment's server plays it:** listed by `VITE_EXTRA_GAMES`, in the test build and the dev server, never production, until the server plays it there. (Superseded on 2026-12-19: "Garabato en cadena for everyone".)
  - **Streamer mode puts the phrase to draw in the secret card,** and a line where it would show says it's there. It's the one secret that breaks the game if the stream sees it: anyone in the chat could tell the describer. The phrase being written and the description being typed stay on screen, since a field can't go face down; the drawing received is the describer's to show.
  - **A draft once the work stays the same for 1.5 s,** the contract's pause, after each change to the words, each stroke's end and each undo; never while a stroke is drawn, nor on each key.
  - **What's on screen goes once more at the view's `endsAt`,** by itself, on the server's clock, even after "Done", which the room takes within its grace: a player who drew on to the last second, or whose earlier draft was lost, keeps their work. The pad and the field then take nothing more.
  - **Only what the player made on this screen goes:** one who came back mid-turn, with nothing on screen, sends nothing over what the room holds of theirs.
  - **No `at_step` on the game's actions** but "End game" and the podium's way back: the hurry moves the room's step under a player's work, and the server would refuse a draft, "Done", a like or the host's "Next" sent a moment before it.
  - **Start counts persons:** the protocol's `GAME_MIN_PERSONS` (3 here), which the lobby's Start and the app's wait for players both read, with a line that bots play but don't count. (Superseded on 2026-12-19, when the server's contract counted the room's bots toward the game's seats: "Garabato en cadena with bots".)
  - **The tools beside the pad on a screen wider than tall:** the pad grows, and the d-pad reaches the header's help from the tools, since a press on the pad moves its pen.
- **Why:** each one keeps a player's work, or keeps the game fair, with nothing the contract doesn't say.
- **What it costs:** 0.53 KB brotli of the entry, 249.29 to 249.82 KB of its 250, by the game's name and card, which every build carries, `room.blob`'s reading and the persons a game needs [M: CI's `npm run check:size`, at `dev`'s 505ef5e9 and on this branch]. 0.17 KB is left.
- **Rejected alternatives:**
  - **Everything secret in streamer mode,** the phrases and descriptions too: a field the player types in can't be face down, and the secret card holds one thing.
  - **A draft on each key or each point of a stroke:** many more messages for the same work, which the contract's pause asks against.
  - **No send at `endsAt` after "Done":** a draft that didn't arrive would leave the game to fill the step.
  - **`at_step` on every action:** a hurry would make the room refuse work the player sent in time.
- [M: a whole game on the dev environment's server, 2026-12-17, three guests in headless tabs: a phrase typed and never sent with "Done" went by itself at the hurried `endsAt` and opened its chain.]

## 2026-12-18 · Garabato en cadena's pad takes the screen

- **Decision:** the drawing turn lays out as the game's own place is (`architecture.md` § 3.31), after the founder found the pad too small on a computer and on a short phone:
  - **Beside, on a place at least 1.2 times as wide as tall,** the phase grows wider than the column, and the pad is as tall as the turn, the phrase over the tools at its right. (Superseded the same day where it put the phrase over the tools: it goes across the top, over the pad and the tools, "Garabato en cadena's phrase across the top, beside".)
  - **Tight, on a place under 644 px tall,** the header goes in one row with which turn of how many in the title's place, and "Draw this:" and the phrase share a line.
  - **The phrase is never cut:** a long one wraps under "Draw this:".
  - **Beside, the pad keeps its size under streamer mode's secret card,** which starts over the tools: the column scrolls the pad's foot out from under it where the player moves the card there.
- **Why:** the pad is the game. On a 1920×1080 screen it was 549 px in a column 980 px wide, and on a 339×660 phone 224 px of the column's 299; it's now 876 and 299. The title "Draw it" says what the phrase under it already says, and the turn's count fits where it was.
- **What it costs:** nothing on the entry: the layout is the game's chunk's.
- **Rejected alternatives:**
  - **The phrase on one line with an ellipsis:** it would hide words the player has to draw.
  - **A one-row look of game-kit's `Header` on a phone:** a piece every game shares, for one turn of one game; Dilemma's tight header already builds its row of game-kit's pieces in the game.
  - **The pad shrinking for the secret card's room beside:** a quarter of the pad lost for a card that sits over the tools.

## 2026-12-18 · The bucket's fill

- **Decision:** the draw kit's tools get a bucket, after the founder's playtest of Garabato en cadena asked for one to paint an area a color (`architecture.md` § 3.2, "The draw kit"):
  - **A fill is a stroke of thickness 3** (`FILL`), the one value the style byte's two bits of thickness had left: exactly one point, the one pressed, its own ink, never the eraser. The format keeps its version, 1, and the server reads a fill as the client does, refusing one with the eraser's bit or with other than one point.
  - **Its area is worked out on a raster a pixel a unit,** 512 a side, whatever size the drawing shows at: the pixels joined to the one pressed, side by side, within 16 of its color in each of red, green and blue; then a pixel further into a line's soft edge, never a pixel of a color drawn, with how much of it the filled color was.
  - **On screen, it's its outline in units,** a quarter of a unit under the line around it, which every canvas fills at its own size; on the raster, the fill recolors the soft edge rather than painting over it.
  - **Kept by its place** while the strokes before it are the same, on a plain canvas, on the page's own thread.
- **Why:**
  - **Thickness 3 rather than a version 2 of the format:** every drawing kept and every client already out reads the same, and a fill costs 5 to 7 bytes of the drawing's 16 KB. A version 2 would make each side tell the two apart for one tool.
  - **The square's own raster rather than the screen's:** an area worked out on the screen's pixels would differ between a phone's pad, a computer's and every screen of the room, and a line's soft edge, a pixel at a phone's size, could close a gap on one screen and leave it open on another. At a pixel a unit, every screen fills the same area, and working it out costs the same everywhere: under 13 ms on a computer.
  - **The tolerance, 16:** under half the least gap between two inks, orange and red, 70 apart, and room for the noise some browsers add to what a canvas reads back. From 8 to 48, every tolerance held at a closed line, went through a gap of a unit and left the same seam at a line's edge.
  - **A pixel into the soft edge, never a color drawn:** without it, a light seam showed along 2% of a line's edge on a 1030 css px pad and 9% on a 160 css px sketch; with it, none and 3%, a hint of a blend; a second pixel changed nothing. Taking only what's none of the colors drawn so far keeps a fill off the line itself, however often its area is filled again, and keeps a line's soft edge, which can come close to an ink nobody drew, as black's on white to gray, from passing for that ink.
  - **An outline rather than the raster's pixels scaled up:** scaled to a 1030 css px pad, the pixels showed a stair at every slanted edge and a bead at every turn of a line. The outline follows the line's edge to 0.04 units at any angle, and a quarter of a unit under it leaves no light hairline on a computer's screen while the line keeps its width.
- **What it costs:** Garabato en cadena's chunk grows 2.7 KB brotli, and the entry nothing: the bucket is game-kit's, in the chunk of each game that draws.
- **Rejected alternatives:**
  - **A version 2 of the format, or a kind of stroke of its own:** as above.
  - **Closing small gaps in a line before filling:** a fill that stops where the drawing shows a gap surprises as much as one that leaks; the bucket fills as a paint program's does, and a line drawn closed holds it.
  - **Growing the area a pixel or two into everything around it:** it eats a line by as much each time its area is filled again.
  - **A worker or an `OffscreenCanvas`:** the page's CSP keeps workers out, and an old iPhone's Safari has `OffscreenCanvas` only in part; a fill is worked out once, under 13 ms on a computer, and kept.
  - **A flood fill of our own over the strokes as shapes, without a raster:** a line's round caps, joins and the eraser's strokes make the area's edge as hard to work out as the canvas already draws it.

## 2026-12-18 · Garabato en cadena's phrase across the top, beside [D]

- **Decision:** the founder's call (2026-12-18), after playing the drawing turn full screen on a computer, where the phrase over the colors looked bad. Beside, on a place at least 1.2 times as wide as tall, the phrase goes in one row across the top of the turn, over the pad and the tools and centered on them, "Draw this:" and the phrase on one line as on a short place, a long phrase wrapping, never cut; the pad and the tools go under it. Streamer mode's line that the phrase is in the secret card takes the same row (`architecture.md` § 3.31).
- **How,** the agent's calls within it, which the founder may still change:
  - **The pad's side takes off the row and the gap under it:** the turn measures the row's height, as it already measures its own, so that the pad still fits the height with no scrolling, and it keeps its least, 120 px, and its bound by the tools' column.
  - **Stacked, on a place taller than that, nothing changes.**
- **Why:** in the tools' 300 px column the phrase read as one of the tools and wrapped sooner; across the top, it heads the turn as it does on a phone, over what the player draws.
- **What it costs:** the pad loses the row's height: at 1920×1080 its side is 837 px rather than 876, and at 1280×720 539 rather than 568 (`architecture.md` § 3.31). Nothing on the entry: the layout is the game's chunk's.
- **Rejected alternatives:**
  - **The phrase over the pad alone:** off the turn's middle, and shorter, so that a long phrase wraps sooner.
  - **The phrase in the header's row:** game-kit's `Header` is every game's, for one turn of one game.

## 2026-12-19 · Garabato en cadena with bots [D]

- **Decision:** the founder's call (2026-12-19), so that one person, or a group of two, can play the drawing game with the room's bots, as every other game: the server's contract now counts the room's bots toward the game's 3 seats from 1 person, a description of a bot's doodle scores for whoever described alone, and the contract asks a client that offers the game for a credit for the bots' doodles, which come from *Quick, Draw!* by Google, under CC BY 4.0 (`architecture.md` § 3.31).
- **How,** the agent's calls within it, which the founder may still change:
  - **The lobby's Start follows the room as every game's,** with no line on persons: the protocol's `GAME_MIN_PERSONS` names no game now, and stays for one that will, as the contract keeps the way for it.
  - **The reveal names whoever scored:** "+3 pts for Ana and Beto" where a person drew, and "+3 pts for Beto" alone where a bot did, the room's or the game's, by the drawing's `by`, as the contract says a client shows it. One who left still counts as the person they were.
  - **The credit is a line under the rules,** in the lobby's "How to play" and the header's "?", in each language, by game-kit's `RulesDialog`, which takes an optional `credit` for any game that needs one.
  - **Text alone, with no link to the license:** game-kit gives a game no way to open an external link, and the contract asks for one only where a client can. The license's name and version say which it is.
  - **The second rule says it too:** a description scores for whoever drew it unless a bot did.
- **Why:** a person alone, or two, couldn't play the game at all, and every other game plays with bots.
- **What it costs:** the entry only loses the game's line in `GAME_MIN_PERSONS`; the credit and the reveal's line are the game's chunk's and game-kit's.
- **Rejected alternatives:**
  - **The credit in the lobby's description:** it's the game in a line, and on a phone it's what stays on screen; the rules are where the game is explained, in the lobby and while it's played.
  - **A fourth numbered rule for the credit:** it isn't a rule.
  - **A link to the license, through the app:** it would take a new way in game-kit's context, on every platform, for one line.
  - **Removing `GAME_MIN_PERSONS`:** the contract still lets a game need persons besides its minimum.

## 2026-12-19 · Garabato en cadena for everyone [D]

- **Decision:** the founder's call (2026-12-19), after the test build's playtests: Garabato en cadena leaves the games a build lists only where it offers them. Every build lists it now, production's too, in the lobby's order, after 21 and before ¡Cambio! (`architecture.md` § 3.31).
- **How,** the agent's calls within it, which the founder may still change:
  - **No quick-pace pick:** its one option, the time, starts at Normal, and the API's contract has no presets for it, so the host's press picks it at the room's defaults, as ¡Cambio!'s does.
  - **No line on the Zapping's wheel:** the contract never plays it in the Zapping nor in a public room.
  - **Its table, `sketch`:** every game the lobby lists wears a look of its own at the plaza's table, as ¡Cambio! got `tv` when it joined every build. It's a sky cloth, the one bright color no other cloth wears, a pink cup of crayons in the middle, toward the open side, and at each seat a sheet with a doodled sun, as its card draws it, and a crayon, each seat's its own color.
  - **The way for extra games stays, empty,** as after ¡Cambio!: `EXTRA_GAMES` and `VITE_EXTRA_GAMES` stay for the next game that wants the dev environment first. No build names one, and the accessibility check no longer adds it.
- **Why:** the game plays with bots from one person now ("Garabato en cadena with bots"), and its screens passed the founder's playtests on the test build.
- **What it costs:** next to nothing on the entry, which every build already carried the game's name and card in: 249.87 KB brotli of its 250, against 249.85 KB with the game among the extra games, as the chunks' names move it; 249.77 KB before its dressing [M: `npm run check:size`, 2026-12-19, the three builds naming the same commit]. `sketch` is a dressing chunk of its own, 0.82 KB brotli. The game's chunk is the one the test build already fetched.
- **What it waits for:** production's release of it goes with, or after, the server's release that plays it in production; until then, production's server would answer `unknown_game` to its pick.
- **Rejected alternative:** **production naming it in `VITE_EXTRA_GAMES`:** that setting is for a game production's server doesn't play yet, and production always leaves it empty.

## 2026-12-21 · The entry's Play sits the player at the public room's table [D]

- **Decision:** the founder's call (2026-12-21), on the team's research into a new player's first screen. A new player who pressed "Play" on the entry landed standing in a public room's plaza, away from the table, with only the tip over the bar's Play, and had to press Play a second time before the room's countdown started, as a tester on a phone, in a social app's browser, found. Now the entry's "Play", where the start it gets the player in by goes to a public room, sits them at that room's table too, as a second press of Play would: the table opens at once, the room on its way, and its countdown runs once the room has them, with no other press (`architecture.md` § 3.1, § 3.8).
- **How,** the agent's calls within it, which the founder may still change:
  - **Play's own press, not a way of its own** (`play.ts`, `pressFromEntry`): the entry tells Play as its request goes, and Play presses itself as the start looks for a public room, the table opening while the room is on its way, as 2026-11-14's "Play sits the player at once, and the table says the room is on its way" does for every press. A room that doesn't come, a door, or one that never lets the player in takes them back to the plaza, and nothing sits them under a cover, as for any press.
  - **At the start, rather than once the room has the player:** the table shows in the frame the entry goes, where waiting for the room would show the plaza, and the tip over Play, for the round trips a phone feels, and leave that while for a press of the player's own to undo.
  - **Once, for the press that got the player in:** a press the server refused waits for the next, which calls it off; a start that goes anywhere else, and any later start, as after a sign-out, sits nobody.
  - **Where no public room comes,** as the servers being full, the start takes the player to their own room, as before, and they stay at its table, as a press of Play while that start was on its way leaves them: one rule for every press, rather than a way of its own to stand them up.
- **Why:** the entry's press already says "Play". 2026-12-15's "A public room never takes the player from the plaza" stays: nobody is taken to a table they didn't ask for, and a player who comes back signed in, or by any other way in, lands in the plaza as before.
- **What it amends:** 2026-11-20's "A player who arrives alone enters a public room", whose player enters with no press: the entry's press now seats them as well.
- **What it leaves:** "Create a room with friends", an entry opened from a room's link, a provider's sign-in and its switch, the Discord Activity, and anyone with a session start as before.
- **What it costs:** next to nothing on the entry, within the build's noise: 249.57 KB brotli of its 250 on `dev`, 249.54 KB with it [M: `npm run check:size`, against `dev` at b76dc1c4 and on the branch].
- **Rejected alternatives:**
  - **Sitting the player once the room has them:** the plaza and its tip would show for a moment between the entry and the table, and a press of the player's own meanwhile could be undone by it.
  - **Sitting every player who starts in a public room:** a player who comes back to the app chose nothing yet, and 2026-12-15's rule keeps them in the plaza.
  - **Standing the player up where the start falls back to their own room:** a rule of its own for a rare case, where a press of Play on its way already leaves them at the table.
- [M: unit tests: the entry's Play sits as the start looks for a public room, and nothing for their own room, a link's, the Activity's, none or a suspension; nothing without its press, once only, nothing under a cover, back to the plaza where the room never lets them in, and only the last press's start. `npm run check:a11y`'s `entry/play`. Not tested on a real phone or inside a social app's browser.]

## 2026-12-21 · The entry asks a player from an ad or a social profile for Play alone [D]

- **Decision:** the founder's call (2026-12-21), on the team's research into a new player's first screen. Where the link that opened the page was an ad's or a social profile's, its source starting with `ad-` or `bio-`, the entry offers no accounts, neither "or sign in with your account", its switch with friends, nor the providers' buttons, and its field takes no focus as it opens, its nickname not selected (`architecture.md` § 3.1, the entry). "Play", "Create a room with friends", the language's switch and the consent stay.
- **Why:**
  - A tester on an iPhone, inside a social app's browser, opened the entry from the app's profile link: no keyboard came, as browsers don't open one for a focus the page gives before the player touched it, and the nickname showed selected, with the system's handles, as a form waiting to be typed in.
  - Those browsers are where an ad's and a profile's links open, and Google refuses its sign-in inside them: its OAuth policy has refused embedded web views since 2021 (`disallowed_useragent`). Its button there only fails, and a session made there stays in that app's browser.
  - Whoever comes that way arrives cold, from a video: the first screen asks them for one press, "Play", which already gets them in and sits them at the table (2026-12-21, "The entry's Play sits the player at the public room's table").
- **How,** the agent's calls within it, which the founder may still change:
  - **One rule, by the link's source alone** (`fromSocialLink`, `apps/client/src/socialArrival.ts`): the source the platform already reads, in memory, and nothing new kept. The entry holds both changes on it.
  - **The field stays as it is,** its nickname written and its dice, and a tap on it focuses it as anywhere: only the focus the page gave by itself goes.
- **What it leaves:** every other source, `bio` from the site's links page, `invite`, `discord-server` and `streamer` among them, and none, open the entry as before; so does the Discord Activity, which has no entry. A player with an account plays as a guest and signs in later from "Your profile", which keeps what they played.
- **What it costs:** nothing measurable on the entry: 249.57 KB brotli of its 250 on `dev`, 249.53 KB with it, within the build's noise [M: `npm run check:size`, against `dev` at bda65ab8 and on the branch].
- **Rejected alternatives:**
  - **No focus for anyone on a phone:** the founder's call keeps today's entry for everyone but those arrivals, whose numbers this change is measured on.
  - **Telling a social app's browser by its user agent:** a platform check outside `platform/` (`AGENTS.md`, rule 5), and the link's source already says where the player came from.
- [M: unit tests: `fromSocialLink` for each ad's and profile's source, and none for `invite`, `discord-server`, `streamer`, `bio` and no source; the entry drawn in each language with no accounts and no switch for `ad-` and `bio-` sources, "Play" and the way with friends kept, and as before for the others. `npm run check:a11y`'s `entry/social`. Not tested on a real phone or inside a social app's browser.]

## 2026-12-21 · Garabato en cadena as a round of a private room's Zapping

- **Decision:** the server's API now plays Garabato en cadena in a private room's Zapping, on its wheel's eighth row, before ¡Cambio!, in a short hand of its own: no writing, a phrase from the deck at the start of each chain, one drawing and one description each, and one card per chain in the reveal, with no podium. The app lists it on the wheel with its line, and plays the round with the game's own screen, as the view's `zapping` says (`architecture.md` § 3.31). These are the agent's calls within the ticket, which the founder may still change:
  - **The wheel's line:** "Draw a phrase, guess a drawing: rescue the words!" / "Dibuja una frase, adivina un dibujo: ¡rescata las palabras!" / "Desenhe uma frase, adivinhe um desenho: resgate as palavras!". It says the round's two turns and how it scores.
  - **The round keeps the game's own screen, with what a round changes:**
    - the turns counted alone, "Turn 1/2" and "Turn 2/2", since the deck's first turn is nobody's;
    - the reveal titled "The drawings", "Drawing 2/4", with no album's owner, since the phrase is the deck's;
    - the deck's phrase under "The phrase", with no face, never "The game wrote", which the game's own play keeps for a phrase the game wrote for one who left;
    - the rules' first and third saying the round's, the second as the game's.
  - **The card is the album's steps as the game shows them,** the phrase with the drawing from its start, then the description, one under the other, rather than a card of its own: the same parts, the same "me encanta", report and hiding, and nothing new to lay out.
  - **"Next" sends the step on screen,** as in the game's own play: the drawing, then the description, which the reveal's pace never puts on the phrase alone, even before the clock is known.
  - **Blue for the wheel's ninth slice:** the card's six, then lilac, teal and blue. A wheel of all nine has no two slices of one color side by side, the last and the first included.
- **What it costs:** the entry grows by the line in three languages and the wheel's id, 0.08 to 0.15 KB brotli as the commit and the chunks' names move it, since every game's line rides with the registry, so that the spin says it without loading the game: 249.66 KB of its 250, against 249.51 KB on `dev` [M: `npm run check:size`, on the branch and on the `dev` it starts from, twice as `dev` moved: 249.63 against 249.55 KB, then 249.66 against 249.51 KB]. The round's screens are the game's chunk.
- **What it waits for:** production's release of it goes with, or after, the server's release that plays it in production; until then, production's server would refuse a match's list of games that names it, and its public rooms' wheel would show it.
- **Rejected alternatives:**
  - **A card of its own for the reveal,** the phrase and the drawing side by side: a second layout for the same steps, which a phone's column has no room for.
  - **No turn count in a round,** as other games hide their rounds' count: the round has two turns, and the second one's count tells the player there's more to do.

## 2026-12-21 · The games load ahead from the entry on, the Zapping first

- **Decision:** the games' modules load ahead once the plaza has come, drawn or in 2D, or the player sits at a table, whichever is first, wherever the player is, the entry included, rather than only once they're in a room and the plaza has come; and in the order a new player meets them: the game that plays rounds of the others, as the Zapping, then the games its rounds may be, those with a line on its wheel, then the rest, each group in the registry's order (`architecture.md` § 3.2). It amends 2026-11-16's "The games load ahead in a room", whose other calls stay: after the plaza, one at a time in idle moments, none on save data, a failure let be.
- **Why:** the founder, on a phone on the test build: the entry's "Play" seats a new player at a public room's table (2026-12-21, "The entry's Play sits the player at the public room's table"), whose lobby is the Zapping's, and the Zapping's module began to load only once the room had the player, so the table showed its shape, "Loading the game…", after "Getting the room ready…", instead of the Zapping's lobby and its countdown. That player comes cold, from a video, often in a social app's browser on a phone, where any loading screen loses them.
- **How,** the agent's calls within it, which the founder may still change:
  - **Everywhere once the plaza has come, not only where the entry offers Play:** every way in reaches a table within a press or two, and a rule by place would need the entry to tell the app what it shows. A page that never plays pays the games' modules after its plaza, about 275 KB brotli today, and nothing where the player asks the browser to save data.
  - **Still after the plaza, unless the player sits at a table first:** the plaza is what shows behind the entry, and on a slow network the games would hold back its first frame; but a player who presses "Play" before the games came waits for the Zapping's lobby, which the room brings within two seconds or so. There the Zapping's module shares the network with the room's requests and slows them, and the table still shows the Zapping's lobby sooner than when its module waited for the room (below).
  - **The order by the registry's marks** (`playsRounds`, `wheel`), not by where a line sits in it, so that a game added to the registry never comes before the Zapping. Which game a match's first round plays is the server's call; the app loads every game the wheel may land on next, and the round player still fetches the wheel's pick as it spins.
  - **The table's lobby and the room's parts aren't loaded ahead:** they're fetched as the table opens and as the room comes, and they came before the room had the player in every run (below): they need a round trip, the room several.
- **What it costs:** nothing measurable on the entry, its code a condition changed and the order's line. The games' bytes move from the room to the entry's idle moments after the plaza.
- **What it leaves:** the room's own wait, "Getting the room ready…", while the server makes the guest, finds the public room and opens its socket, about 0.8 s on a fast connection and 1.1 s on a slow one after the table opens: that's the server's round trips, not a chunk.
- **Rejected alternatives:**
  - **Loading the games only as the player sits at the table:** the table shows the Zapping's lobby as soon as the room has them, about 1.7 s after the press on a slow network, close to what the Zapping's module takes there, which a player who stayed on the entry a moment needn't wait for at all.
  - **Loading them with the first screen or the plaza:** they'd slow both on a slow network, for a player who hasn't pressed anything yet.
  - **The lobby and the room's parts in the same queue:** more code for chunks that already come before what they show.
- [M: headless Chromium as a phone at 360×740 with touch, a fresh guest from `/?from=bio-ig` each run, "Play" tapped as the entry showed or 3 s later. Before, on the test build at `dev`'s de7f9f57, the network as a slow phone's (1.6 Mbps down, 150 ms): the room had the player 1.7 to 1.8 s after the tap, only then was the Zapping's module asked for, its chunk and game-kit's shared one, about 53 KB with some twenty small ones, and the table showed "Loading the game…" over its shape until 2.5 to 2.8 s; unthrottled, for 0.04 s. Before and after side by side, the test builds of `dev` and of the branch served through the dev environment's API, uncompressed, so at 5.44 Mbps for about 1.6 Mbps of compressed files, 150 ms: "Play" as the entry showed, before, "Loading the game…" for 1.1 s after the room came, 1.38 to 2.54 s, in three runs; after, the Zapping's module came by 1.4 s, the room by 2.1 to 2.2 s, its requests slowed about 0.7 s by the module's download, and the shape went as the room came, about 0.35 s sooner than before, in three runs. "Play" 3 s after the entry: before, "Loading the game…" for 0.96 s; after, none, every game in before the tap. Unthrottled, 3 s after the entry: the eleven games' modules came 2.3 to 2.6 s before the tap, 274.6 KB brotli at its highest level with what they share beyond the entry, their styles and the later texts. Unit test: the order, on a fake registry listed out of it. Not tested on a real phone, nor inside a social app's browser.]

## 2026-12-21 · The player's own character, big, over the entry [D]

- **Decision:** the founder's call (2026-12-21), on the team's research into a new player's first screen, where drawing games such as Gartic Phone and skribbl.io put a big character in the middle, over the button. The entry shows the player's own character, big and alive, in the middle of what shows of the plaza, with the nickname over it as the field has it, as the dice writes it and as the player types (`architecture.md` § 3.1, the entry). It's the character the player plays as once "Play" or "Create a room with friends" gets them in. It keeps the sheet, its heading, field, buttons and consent as they were, so it doesn't take up "the name on a tag over the player's character in the plaza, with no sheet", which 2026-11-12's "The entry is one friendly field, and the consent one short line" rejected: the character is a picture over the plaza, and the sheet still asks the one thing.
- **Why:** the plaza over the entry showed no one, and nothing on the first screen moved to keep a new player there. A character of their own, already named as the field names it, says what the game is before a press.
- **How,** the agent's calls within it, which the founder may still change:
  - **The same character after the press, with no change to the server or its contract.** A new guest's character is drawn from their id (`characterFor`), which the server gives only as it creates them, so the entry can't show that one. It picks a look the same way instead, from a chance of its own (`entryLook.ts`): any body, a free accessory and a bright accent, as a new guest's. Nothing is saved before the press that accepts the terms, and showing it saves nothing. With that press, the guest's session saves it (`POST /api/account/profile`, `character`) before the app keeps the session (`Session.replaceWith`'s `after`), so that nothing sees the guest without it: the plaza, the room's ticket and the other players draw that character. Where the save fails, the guest plays as their id's character, as before.
  - **3D once the 3D plaza shows, on the plaza;** flat while it loads, and over the 2D plaza, on the dusk the portraits stand on (`CharacterPreview.svelte`, its `bare` look). It breathes and sways as the plaza's avatars do while they stand, by CSS animations of the plaza's own numbers (`idleMotion.ts`, `BREATH`, `SWAY_RATE`), which redraw nothing; it waves as it first shows and at each dice, and holds still with less motion.
  - **Nothing in it takes a press,** not a tap to wave either: a picture that does something on a press is a control the keyboard, a controller and screen readers would each need, over the plaza, beside the sheet's own. The dice already makes it wave. Screen readers hear it as the account's preview does, "Your character, as the plaza shows it" / "Tu personaje, como lo muestra la plaza", with no new text; its name, which the field says, is hidden from them.
  - **Where it stands:** on a phone held upright, the plaza's box over the sheet, beside the gear, whose row holds nothing else on the entry, and under the notices while they show; out of sight while a phone's keyboard pushes the box away, and where less than 88 px is left. On a computer, the plaza at the right of the title card.
  - **Its code is a chunk of its own,** which the entry asks for as it shows, with its texts; where it can't come, the entry is as it was.
- **What it costs:**
  - **The entry:** 249.81 KB brotli of its 250, against 249.59 KB on `dev`; the character's chunk is 1.01 KB, and 0.62 KB of style [M: `npm run check:size`, on the branch and on the `dev` it starts from, twice as `dev` moved: 249.76 against 249.63 KB, then 249.81 against 249.59 KB].
  - **A phone's load and frames:** none measurable. It draws flat while the 3D plaza loads, and in 3D once the plaza shows, so the first screen, its button, the plaza's first frame and the steady frames come as without it [M: headless Chromium, SwiftShader, a phone at 360×740 on a slow mobile network, the same production build with the character's chunk and with it refused, three loads each, medians: with the processor 4 times slower, the first button at 1,802 against 1,818 ms and the plaza at 4,761 against 4,719 ms; 6 times slower, 2,006 against 2,087 ms and 5,472 against 5,653 ms; and over 6 s of the entry after them, 60 frames a second, a 95th percentile of 17 ms and no long task either way]. So a phone draws it in 3D too, once the plaza shows.
  - **Play's way:** one more call, the profile's save, after the guest's, and one of the changes to a profile the server allows in a while. Every new guest's profile keeps a character from the start, which the account's avatar then offers as "My character". The character's mood and gaze still come from the id, so its face may look another way than on the entry.
  - **A provider's sign-in** keeps the account's own character: the look shown goes with a guest's press only.
- **Rejected alternatives:**
  - **The guest's request carrying the character,** for the server to save with the guest: one call rather than two, but a change to the server and its contract, which this one doesn't make. It's the clean way if the server's team wants it.
  - **A look shown and never saved:** the player would play as another character after the press.
  - **The flat drawing on phones,** for one WebGL canvas fewer: measured, the second canvas costs no frame once it has drawn, since it draws nothing while it stands.
  - **3D from the start,** as the entry shows: both drawing at once, the plaza's first frame came about 0.24 s later on a phone 4 times slower, 4,509 against 4,271 ms [M: as above].
  - **A tap to wave:** above.
- [M: unit tests: the look shown is the one the guest's press saves, with the guest's session, and the one the session then carries and the plaza is told; the guest plays as their id's character where the save fails; the session keeps the first one where the change fails or answers no session, and sends none after a failed call; the look takes free parts only; the name over it follows the field, trimmed, and shows none for an empty one. `npm run check:a11y`'s entry states. Headless Chromium on the test build at 360×740 by touch, from `/?from=bio-ig` and `/`: the character big in the plaza's box, waving at each dice with the new nickname over it, and the same character at the table after "Play". Not tested on a real phone or inside a social app's browser.]

## 2026-12-23 · A Zapping's round of Garabato writes its phrase again [D]

- **Decision:** the founder's call (2026-12-23), seeing the round on the test build: with no phrase of one's own, the round loses part of its fun, so the writing stays, with less time, and whoever writes nothing gets something generic. The server's API now plays the round's short hand in three turns, as the game on its own does: a phrase in 20 s, with the idea dealt and "Another phrase", a drawing in 45 s and a description in 20 s. Whoever writes nothing plays the idea they were dealt, as one the game filled. The app plays it with the game's own screens, amending 2026-12-21's "Garabato en cadena as a round of a private room's Zapping":
  - **The turns counted as the game's own,** "Turn 1/3", "2/3" and "3/3" (`header.ts`): the round starts at turn 0 now.
  - **Each card's phrase under who wrote it,** as any album's first step, or "The game wrote" and "out of time" where the game filled it; it takes a "me encanta" from the card's start, as the drawing does. "The phrase", the look of the deck's phrase nobody wrote (`StepCard`'s `deck`), goes, with its text.
  - **The rules' first:** "Write a quick phrase. The next player draws it, and the one after describes the drawing without seeing your phrase." / "Escribe una frase rápida. El siguiente la dibuja y el que sigue describe el dibujo, sin ver tu frase." / "Escreva uma frase rápida. O próximo desenha, e o seguinte descreve o desenho sem ver a sua frase."
  - **The wheel's line:** "Write, draw, guess: rescue the words!" / "Escribe, dibuja, adivina: ¡rescata las palabras!" / "Escreva, desenhe, adivinhe: resgate as palavras!", the game's own start line's three verbs.
- **What it costs:** nothing new. The wheel's lines are shorter, and the entry is 249.85 KB brotli of its 250 [M: `npm run check:size` on the branch].
- **What it waits for:** production's release goes together with the server's release that plays the three turns, with nobody connected: an older app would count the writing turn as "Turn 0/2".
- [M: unit tests: the header's three turns, the writing's idea and clock in a round, the card's phrase under who wrote it and its "me encanta", Beto's own phrase never his to like; `npm test` green; `npm run check:a11y` on the game's and the round's states, the writing's new one included.]

## 2026-12-23 · The entry's Play waits for the table [D]

- **Decision:** the founder's call (2026-12-23), on a phone on the test build, inside a social app's browser: the table still showed its loading shape after the entry's "Play". Now the entry stays, its "Play" busy ("Getting in…"), until the public room has the player and the table's panel, closed under the entry, has drawn what it shows first, and only then sits them, the table opening on the Zapping's lobby and its countdown rather than on its shape (`architecture.md` § 3.1, § 3.8). It amends 2026-12-21's "The entry's Play sits the player at the public room's table", whose call to open the table at the start, the room on its way, it takes back: the one-tap seat and everything else in it stay.
- **Why:** a player who comes from a video, often in a social app's browser, leaves at a loading screen; on the busy button they've just pressed, the wait reads as the press going through. What the table waited for was mostly the server's round trips, which no code loaded ahead can shorten [M: below].
- **How,** the agent's calls within it, which the founder may still change:
  - **The entry waits, rather than the code only loading sooner:** after the guest and its profile's save, the table waited for the public room, its ticket and its socket, 1.0 to 2.8 s, and then for the Zapping's lobby, 0.1 to 0.8 s [M: below]. Only the second is code. So the press asks for the table's code and the Zapping's at once, and the entry holds the player until both came and the room has them.
  - **The table's panel draws under the entry first:** once the room has the player and the code came, the panel mounts closed, out of sight under the entry, in the place it slides in from, and the player sits once its games' place says what it shows is there, its wait over (`GameLobby`'s `onReady`, through `TablePanel`): the table slides in with the Zapping's lobby in it, fading in, rather than on a blank panel for the lobby's first mount and then its shape, about 0.4 s on a phone 6 times slower [M: below]. Where the room runs a game, its own screen shows it, which the panel doesn't wait for. Where the public room didn't come and the player's own room has no game picked yet, the panel's word waits for the pick's lobby too.
  - **6 s at most** (`ENTRY_WAIT`, `play.ts`): past it, the entry goes and the table opens as it stands, the room on its way or its shape, as before, so a slow server never keeps a player on a busy button.
  - **The room's countdown starts as the player sits,** once the table is ready, as for any seat: with no second press, a few tenths of a second later than when the press sat them at the start, as the table's lobby mounts [M: below].
  - **Where no public room comes,** as the servers being full, the start takes the player to their own room, whose table the entry waits for the same way, as 2026-12-21's call kept them at it. Any other start, a door, or a room that never lets them in lets the entry go with nobody seated.
  - **Nothing shows its shape under the entry,** the room's chip included, and nothing sits anyone while it stays.
- **Rejected alternatives:**
  - **Loading the code sooner, and nothing else:** the code already came before the room in most runs (2026-12-21, "The games load ahead from the entry on, the Zapping first"); the shape stood for the server's round trips.
  - **A loading screen of its own:** another screen, where the button the player just pressed already says it's going.
  - **Sitting the player as the room has them, without drawing the panel first:** the table opened on an empty panel, then the lobby's shape, for about 0.4 s on a phone 6 times slower [M: below].
  - **A fixed number of frames after the panel mounted, rather than its own word:** a guess, which a slower phone's mount could outlast, and which a lobby that waits for the server, as the pick in the player's own room, would outlast every time.
  - **No limit to the wait:** a slow or stuck server would hold the player on the entry with nothing to do.
- **What it costs:**
  - **The entry:** about 0.3 KB brotli of code, which its budget doesn't have: CI measures 250.10 KB of its 250, over by 0.10 KB, against 249.81 KB on `dev` [M: `npm run check:size` in CI, on the branch merged with `dev` at f3eb1d1a and on that `dev`; at d5f728fb, 250.10 against 249.78 KB; locally, 250.06 KB]. The founder raised the budget for it (2026-12-23, "The entry's budget is 250.5 KB", below).
  - **The first game starts a little later,** by what the table waits for after the room has the player, as the countdown starts at the seat.
- [M, before: headless Chromium as a phone, at 339×660 and 360×740 with touch, its processor 4 and 6 times slower, on a slow mobile network (1.6 Mbps down, 150 ms) and a fast one (9 Mbps, 40 ms), a fresh guest from `/?from=bio-ig` each run, "Play" tapped as the entry showed and 1, 3 and 6 s later, the screen captured every 0.1 s, 32 runs, on the test build at `dev`'s b398ffb2. Every run showed the table's shape after the tap, 7 to 20 of its frames, 0.7 to 2 s: the entry went 0.9 to 1.8 s after the tap, once the guest and its profile were saved; the panel stood blank for about 0.17 s, then its shape said "Getting the room ready…" until the room had the player, 1.8 to 3.8 s after the tap, as the public room, its ticket and its socket came, then "Loading the game…" for 0.08 to 0.83 s, until the Zapping's lobby showed: longest on the slow network with "Play" tapped at once, as the Zapping's module still came, and 0.1 to 0.2 s with it in, its lobby's first mount on the slower processor.]
- [M, after: the test environment's server answered "the servers are full" to every new room for over an hour once the before's runs were done, the test build's own page included, so before and after were measured side by side without it: local production builds of `dev` at f3eb1d1a and of the branch, served compressed under Discord's CSP, the server faked as the accessibility check's `entry/play` fakes it, each of the API's answers held back by a phone's round trip and a moment of the server's, 400 ms on the slow network and 180 ms on the fast one, and the same 32 runs otherwise, the plaza in 2D. Before: every run showed the table's empty panel and its shape after the tap, 5 to 11 frames, the room chip's shape among them, until the Zapping's lobby at 1.03 to 1.99 s. After: none in any run. The entry stayed, "Play" busy, until 0.93 to 1.97 s, and the table slid in with the Zapping's lobby already in it as the entry went, no later than the lobby came before. Against the real server, in a run of the branch before the panel drew under the entry, on a phone 6 times slower on the slow network, the table opened 0.19 s after the room's welcome on an empty panel and then the lobby's shape, until the lobby 0.39 s later, and the room's countdown began 0.23 s after its welcome, at the seat, 5 s long.]
- [M: unit tests: the entry stays until the public room has the player and what its table shows first came, then sits them; at once where that came first; every other start, a door and a room that never lets them in let it go with nobody seated; through a public room that didn't come, the own room's table; nothing sits anyone under it; past the wait, with the room on its way, in, or not yet started; the last press alone. The table's code's fetch settles once it came or didn't. `npm run check:a11y`'s entry states. Not tested on a real phone or inside a social app's browser.]

## 2026-12-23 · The entry's budget is 250.5 KB [D]

- **Decision:** the founder's call (2026-12-23): the entry's budget goes from 250 to 250.5 KB brotli (`tools/size/budget.ts`, `architecture.md` § 6), so that the entry's "Play" can wait for the table (above), which took it over the old budget by about 0.1 KB.
- **Why:** half a KB brotli is a few milliseconds on a phone's slow network, while the loading shape it removes stood for 0.7 to 2 s after the press of a player who just arrived (above). A player who leaves at that shape costs more than the bytes.
- **Rejected alternatives:**
  - **Moving the games' card scenes out of the entry first:** each game's card scene is about 1 KB in every build, and only the table's choice draws them, so moving them would free several KB. It's the lasting fix, still open, but it would have kept the fix for the loading shape off the test build for longer, before a test the founder wants to run on it.
  - **Moving the wait's own code into a chunk fetched at the press:** the press would wait for that chunk first, on the slow network where the wait matters most.
- **What it costs:** the next change that adds to the entry meets the same edge, about 0.4 KB above this one. The games' card scenes are still the first thing to move out.

## 2026-12-23 · The entry's Play glows to invite the press [D]

- **Decision:** the founder's call (2026-12-23): the entry's "Play" pulses softly. It glows three times once the entry has settled, a ring of its own yellow with a wider glow past it, that comes and goes over 1.5 s, and then holds still (`architecture.md` § 3.1, the entry). The first glow, twice over 2 s as the entry showed, a shadow alone, couldn't be seen on the founder's phone: it was too faint, and over before the entry had settled.
- **How,** the agent's calls within it, which the founder may still change:
  - **A glow, not a blink or a swell:** a soft halo around the button, eased in and out, never on and off. The button's own press already scales it a little, which a pulse of its size would fight.
  - **Seen:** a ring of the button's yellow right at its edge, which reads against the button's own color and the sheet's, and a wider, softer glow past it, where a shadow alone faded into the sheet. It waits 1 s, so that it starts once the entry has come in, when the eye is on it.
  - **Three times, 4.5 s of motion, then still:** motion that starts by itself, lasts more than 5 s and plays beside other content needs a way to pause it (WCAG 2.2.2), and the entry's gear has no setting of the app's own for less motion. So the glow stops on its own before that, and never plays where the system asks for less motion.
  - **It stops as it's pressed,** at once, and stays still while the press is on its way, as long as the button is busy; a press that failed lets it play again, three times, for its "Try again".
  - **CSS alone,** in the entry's styles: no code, and nothing for a device to run once it stopped. The halo is a layer of its own over the button whose opacity alone moves, which the browser animates off the page's main thread: the plaza loading behind the entry keeps that thread busy, and an animated shadow is painted again on it each frame, so it stutters or stalls there.
  - **The plaza's Play doesn't glow:** its tip already points a first-timer to it, and a player who comes back meets it every time, where motion that never ends would be noise and one that stops would say nothing new. The entry is where a new player decides.
- **What it costs:** about 0.04 KB brotli of the entry's style, 14.77 KB against 14.73 KB on `dev`, which CI's measure of the whole entry doesn't see past the build's noise: 249.81 KB of its 250 on the merge with `dev`, as on `dev` [M: `npm run check:size` in CI, on the branch merged with `dev` at f3eb1d1a and on that `dev`; at d5f728fb, 249.91 against 249.78 KB; locally, the style on the branch and on `dev` at b398ffb2].
- **Rejected alternatives:**
  - **A pulse that never stops:** it would need a way to pause it (WCAG 2.2.2), which the entry has no room for.
  - **The button swelling:** it fights the press's own scale.
  - **The plaza's Play glowing too:** above.
- [M: headless Chromium on the test build at 339×660 with touch, from `/?from=bio-ig`: the button's one animation as the entry showed, 2 s twice; none while it was busy; again, from its start, once it wasn't; none 5 s later, the button as it was; none with less motion asked for. Not tested on a real phone or inside a social app's browser.]
- [M, the glow seen: headless Chromium on a production build at 339×660 with touch, from `/?from=bio-ig`: the halo's one animation, 1 s late, 1.5 s, three times; held at a glow's peak, the ring and the glow past it in the screenshot; none in its delay, while busy, after it ran, or with less motion asked for. The entry 250.25 KB of its 250.5 by `npm run check:size`, against 250.17 KB without it. Not tested on a real phone or inside a social app's browser.]

## 2026-12-23 · The Zapping's lobby says how many its games need [D]

- **Decision:** the founder's call (2026-12-23), on production with 2 people: a Zapping of the 21 and Doodle Chain gave the 21 every round, since Doodle Chain needs 3, and one of two games that need 3 ended at its first round. The server's API now starts the Zapping only with as many players as two of its games need (contract §16.2), and refuses with `not_enough_players` otherwise. The lobby says it before the press: while the games on need more than would play, "Start" is dimmed, with "Not enough players" under it, and under the options the host reads how many the Zapping needs with these games and the ways to get there, a bot, someone invited or other games (`games/shuffle/src/lobby/fewest.ts`).
- **How,** the agent's calls within it, which the founder may still change:
  - **From the contract's table,** each game's fewest players (`GAME_MIN_PLAYERS`), the second fewest of the games on; and who would play as the server seats them: the people here and not watching, and the bots where they play it. Only for what the lobby says: the server still decides.
  - **The whole line under the options, a word under "Start":** on a phone, the column under "Start" is too narrow for it, and grew the foot; under the options it takes the width, beside the games' chip, one of its ways out.
  - **Only the host reads it;** everyone else still reads who starts it.
  - **No mark on each game's chip:** the line under "Start" names the number, and the chips stay as they were. A chip that said "3+" would read as a rule of the chip, not of the room now.
- **Rejected alternatives:**
  - **"Start" pressable, and the refusal after it:** the generic "Not enough players to start" reads oddly under a game that says it plays from 2.
  - **Bots added by themselves to make the number:** the host picks who plays.
- [M: the lobby's tests in Vitest, drawn from fake snapshots; its state in `npm run check:a11y` (`table/lobby-zapping-short`), and its screenshots at 390×844 and 1280×720; two test guests against the dev environment's server: the 21 and Doodle Chain refused with 2, started with 2 and a bot. Not tested on a real phone or in Discord.]

## 2026-12-23 · The entry's Play gets the player in with one request [D]

- **Decision:** the founder's call (2026-12-23), on a phone on the test build: after "Play", the entry said "Getting in…" about as long as the table's shape had shown before, and they asked why the table didn't load while the player picks a name. Nothing about the player is sent before "Play", where they accept the terms, so what needs a player, their room, its ticket and its socket, can't start before it. So the guest's own request now asks for all of it: it makes the guest wearing the character the entry showed, and brings the public room the start would ask for, with its socket's ticket (`signInAsGuest`'s `start`; the contract's `character` and `room`). The app opens the room's socket with that ticket at once, and tells the room the player sits at its table as soon as it has them, while the table gets ready under the entry (`architecture.md` § 3.1, § 3.5, § 3.6). It amends 2026-12-21's "The player's own character, big, over the entry", whose save after the guest's request goes into that request.
- **Why:** after "Play", four requests went one after the other before the room's socket could open, each waiting for the answer before it: the guest, the save of their character, the public room and its ticket [M: below]. Only one of them needs to be waited for.
- **How,** the agent's calls within it, which the founder may still change:
  - **One request instead of four,** the guest's. Where its answer brings no room, as when a new public room had to open and the servers are full, the start asks for the public room as before, which then says why. Where the start goes anywhere else, with friends, by a room's link or in streamer mode, the request asks for no room.
  - **The ticket opens the first socket only:** every try after asks for its own, as before.
  - **The room is told the player sits as soon as it has them,** while the entry still waits for the table to be ready (2026-12-23, "The entry's Play waits for the table"), so that its answer comes meanwhile rather than after the table opens. Where the entry lets go without the table, they stand up.
- **Rejected alternatives:**
  - **Looking for the room before the press, with no player:** no request about a player can go before they accept, and a room alone, with no ticket, saves nothing over asking for it in the guest's request; it would also open a way to ask for rooms with no player at all.
  - **Keeping the character's save as a request of its own:** one more round trip, one after the other, for what the guest's request can carry.
  - **Opening the table at once, over its shape:** what the founder saw first (2026-12-23, "The entry's Play waits for the table").
- **What it costs:** about 0.23 KB brotli of the entry's code, 250.48 KB of its 250.5 against 250.25 KB on `dev` [M: `npm run check:size`, locally, on the branch merged with `dev` at 33b4a5b0 and on the branch before it].
- [M, before: headless Chromium as a phone at 339×660 with touch, a fresh guest from `/?from=bio-ig`, the screen captured every 0.1 s, on the test build as `dev` had it before this change, against the test environment's server. On a phone 4 times slower on a fast network (9 Mbps, 40 ms), "Play" 3 s after the entry showed: the guest answered 0.53 s after the tap, the character's save 1.16 s, the public room 2.06 s and its ticket 2.42 s; the room welcomed the player at 2.85 s, had them at its table at 3.10 s, and the Zapping's lobby showed at 3.15 s. On a phone 6 times slower on a slow network (1.6 Mbps, 150 ms), "Play" as the entry showed: 0.55, 1.06, 1.50 and 1.83 s; welcomed at 2.88 s, at the table at 3.68 s, the lobby at 3.70 s.]
- [M, after: the same, a test build of the branch served from the machine, compressed and as slow as the network, against the same server. Fast network: the guest's answer, with the room and its ticket, at 0.83 s, the room's socket at 0.87 s, its welcome at 1.42 s, the player at the table at 1.64 s, the lobby at 1.78 s. Slow network: 0.46 s, 0.52 s, 1.13 s, at the table at 1.34 s, the lobby at 2.56 s. One run each. As before, the table's panel stands blank for 0.2 to 0.3 s as it slides in, and on the slow phone, its plaza not yet drawn, the whole screen with it.]
- [M: unit tests: the guest's request carries the character and the public room's language only where given; its answer read with and without the room; the start takes a handed room and opens its socket with its ticket, with no other request, asks as before where none came, and drops it where it goes home, never for a later start; no room asked for where the start goes anywhere else; the connection's first try uses a given ticket and every try after asks for its own; the room told the player sits while the entry's Play is on its way, nothing more as the table opens, and stands them up where the entry lets go without it. Not tested on a real phone or inside a social app's browser.]

## 2026-12-23 · The entry's budget is 251 KB [D]

- **Decision:** the founder's call (2026-12-23): the entry's budget goes from 250.5 to 251 KB brotli (`tools/size/budget.ts`, `architecture.md` § 6). It replaces "The entry's budget is 250.5 KB" (above).
- **Why:** the 0.76.0 release's version bump took the entry over by 0.06 KB with no change to its code. The version and the commit it names are built into the entry, and they move its brotli size by tens of bytes from one build to the next. CI measured 250.50 KB at 4dae0777 and 250.56 KB at the version bump on top of it. A budget with no room left fails on that alone.
- **Rejected alternatives:**
  - **Trimming the entry first,** such as moving its join sound or the Google button's font and image into chunks of their own: it would have held the release back for a change with its own review. Making room in the entry is still the lasting fix, and the games' card scenes are still the first thing to move out ("The entry's budget is 250.5 KB", above).
- **What it costs:** the entry may grow 0.5 KB more before the next call.
- [M: `npm run check:size` in CI on the 0.76.0 version bump, 250.56 KB against 250.5.]

## 2026-12-23 · The lobby's line on practice is two words [D]

- **Decision:** the founder's call: the line on a game with bots took too much room on a phone. It was "Playing alone with bots: it's practice, no XP or coins", which wrapped, and took the row of who's in the room over "Start". It's now a bot's icon and "No XP" / "Sin XP" / "Sem XP".
- **How,** the agent's calls within it, which the founder may still change:
  - **It shares the row with "Start"** on a phone, as the lobby does without bots: no wider than how many are in the room, over it, it asks for no width of its own. Only the sentence for a game whose bots watch keeps a row to itself.
  - **The icon says it's about the bots, and coins aren't named:** they go with XP.
- **Rejected alternative:** "With bots: no XP", which at 339 CSS px still pushes "Start" to a second row.
- **What it amends:** 2026-12-12's "A public room seats its own bots", whose kind line stays as it was; only the warning it stands in for is shorter.
- [M: `table/lobby-practice` in `npm run check:a11y`, and its screenshots at 339×660, 390×844 and 1280×720. Not tested on a real phone or in Discord.]

## 2026-12-23 · Tutti Frutti says a word isn't allowed while it can still be changed [D]

- **Decision:** the founder's call (2026-12-23): instead of letting a player write a word on the moderation list and voiding it in the review, the game doesn't let them send it. The server no longer keeps such an answer, and tells its author alone which text it refused (`blocked` in the private view, `packages/protocol/src/tuttiFruttiPrivate.ts`); the field says "Word not allowed: try another" while it holds that text.
- **How,** the agent's calls within it, which the founder may still change:
  - **The server decides, the field shows:** the list isn't in the app, since anyone can read this repo and its build, and it's stricter while someone streams. So the mark comes with the save, once the player stops typing for a moment or leaves the field, not at each key.
  - **The mark is on the text, not on the field:** it goes as the player changes a letter, with nothing to wait for, and comes back if they write the same again.
  - **It doesn't count toward STOP!,** whose button says how many are left, as with a wrong letter.
  - **What changed goes before STOP!:** a refused STOP! saves nothing, so the sheet sends what it still held first (`games/tutti_frutti/src/sheet.ts`). Otherwise, on a device whose button doesn't take the focus from the field, the player would read that a word isn't allowed, but not which.
  - **If time runs out on it,** that category is empty, with nothing said to the others.
- **Rejected alternatives:**
  - **Refusing the whole save:** the rest of the sheet would be lost with it, while the clock runs.
  - **Taking the word out of the field:** the player would see their text vanish without knowing why.
- **What stays:** the review's "not allowed" line, for an answer kept before the list turned stricter, as someone began to stream mid-round, and for a server from before this change.
- [M: unit tests: the private view read with and without `blocked`; the mark on the refused text alone, spaces aside, out of the count, and gone once it changes; the sheet sent before STOP! and once; the field drawn with it in English and Spanish. Its state in `npm run check:a11y` (`tutti_frutti/writing/blocked-word`), and its screenshots at 339×660 in English, Spanish and Portuguese. Not tested on a real phone or in Discord.]

## 2026-12-23 · ¡Cambio! is one tap: nothing is held, a miss never ends the play, and there's time to read it [D]

- **Decision:** the founder's call (2026-12-23), after playing it: tapping in some microgames and holding in others isn't understood, it all goes by too fast to be understood, and whoever "loses" a microgame should go on playing, the heart lost but the game not blocked. ¡Cambio! takes the rules' ninth version (`sim` 9): every microgame is played by the same single tap, a miss costs a heart and never ends the play, and each microgame lasts longer and speeds up less (`architecture.md` § 3.30).
- **How,** the agent's calls within it, which the founder may still change:
  - **The three held microgames stay, turned into taps:** Infla's balloon, El puente's stick and El salto's charge grow by themselves, and a tap ends them. Infla's order says "Stop!" / "¡Para!" / "Para!", what its tap does.
  - **El salto shows its jump:** with nothing held, the charge had no hand to feel it, so a dotted arc and an arrow show where a tap would land now, the arrow mint over the next post.
  - **One cue for all:** the order's finger taps once, with the tap's sound, and the rules' screen says each microgame is one tap at the right moment. The ring, the double tap and the reveal's sweep go.
  - **Only the press counts,** during the play: how long the button stays down is nothing, and a tap in the order or while the world holds still after a miss does nothing, so nobody pays for one tap too many.
  - **A miss before the goal costs one heart, however many come after,** and shows what it cost at once, on the player's own screen, before the server says so: a big broken heart over the scene, the heart in the strip and a broken heart in the goal's flag's place. Then the same moment comes again, or the next one. In the Zapping, with no hearts, a cross.
  - **Points count after a miss too,** so that there's something to play for until the change.
  - **The times are the rules':** an order of 1 s, 6 s of play, 7 in Apila, and a payoff of 0.7 s, at speeds from ×1.0 to ×1.4, where they were 0.5 s, 4 to 6 s and 0.4 s, up to ×2.0.
- **Why:** one input is one thing to learn, and it's the button's own: the whole screen is one button. A cue for each control was the last try at telling the two apart, and it didn't. A play that ended at the first miss left whoever needed the practice most looking at a still scene.
- **What it amends:** 2026-12-14's "¡Cambio!'s third rules", whose miss ended the run; "¡Cambio!'s fifth rules", whose two microgames were held; "¡Cambio!'s seventh rules", whose controls came from the rules; and "¡Cambio! says hold one way, and a tap on a hold fails where it shows", which goes whole. Those entries get a note.
- **What it costs:** ¡Cambio!'s chunk grows by 0.27 KB brotli, 26.99 to 27.26 KB, and its style by 0.22 KB, 3.57 to 3.79 KB: the drawn jump and the broken heart, less the holds. The entry reads 250.39 KB of its 251 KB against 250.41 KB on `dev` [M: `npm run check:size`, 2026-12-23, on the branch and on `dev`]..
- **Rejected:**
  - **Taking the three held microgames out:** four are too few for a block of four not to repeat itself, and theirs are the scenes that read best.
  - **Every microgame held:** La cuerda, Carril and Clavar en el tronco have nothing to hold.
  - **A miss with no pause:** what went wrong goes unseen, and the next moment comes on top of it.
  - **A heart for each miss:** one bad microgame would end the match for whoever is learning it.
- [M: unit tests: the ninth version's vectors, whole; each microgame's looks from its replayed state, a miss and the try after it included; a press in the order or in the pause after a miss doing nothing; the heart taken once, before the room's verdict and not again with it; points after a miss; the order's one tap, drawn and said in the three languages. `npm run check:a11y -- --state cambio/playing` in Spanish at 339×660, its screenshots with motion and with less: each microgame, a miss with hearts and in the Zapping. Not tested on a real phone, on Discord or for the sound's real latency.]

## 2026-12-23 · ¡Cambio!'s round of the Zapping is four microgames [D]

- **Decision:** the founder's call (2026-12-23): a round of a single microgame is too little. The server now plays 4 different ones in every round, a block as the game's own, where it drew 1, 2 or 3. The wheel's line says so: "4 microgames, one button: pass them all!" / "4 microjuegos, un botón: ¡pásalos todos!" / "4 microjogos, um botão: passe todos!".
- **Why:** with one microgame, a round was about 6 s of play against 12 s of wheel, countdown and standings, and everyone who made it tied. With 4, a round takes about 31 s, as the other short games' do.
- **What stays:** the round's screen, which already drew as many microgames as the view lists. The countdown keeps its line for a single one, which a round from an older server can still bring.
- **Rejected:** 3, which never repeats a microgame of the match's last ¡Cambio! round, but plays 6 s less.
- [M: unit tests, on a round of 4: what it says before its block, each one's tally and total. `npm run check:a11y -- --state cambio`, and its screenshots. Not tested on a real phone or on Discord.]

## 2026-12-25 · On a phone, what a game asks for never waits below a scroll [D]

- **Decision:** the founder's call, after playing in person with a big group on their own phones: nobody found where to write their clue in the Impostor, since the field was under the list of players and had to be scrolled to. Whatever a phase asks of the player stays fixed in sight on a phone, and the rest scrolls behind it.
- **How,** the agent's calls within it, which the founder may still change:
  - **The Impostor's clue** goes in the frame's foot, as a sheet at the screen's foot, with a pink top edge on the player's own turn; so do whose turn it is and the host's "Skip". "Ready to vote" and "Vote now" share a row there, in the discussion.
  - **More than four players go two to a row,** in the clues, the discussion and the vote, and in the discussion, how many point at each goes under their clues, on a line of its own.
  - **The 3D strip shrinks to its band** while the Impostor's clues, discussion and vote are on, as other games' busy phases do, and the countdown to the vote is the header's chip alone, rather than a second one, big, under it.
  - **The header is one row** where a game shows no points, time nor category, and the host's "End game" is a round cross on a phone. Both give their height to the phase: ¡Cambio!'s square, whose side is what the height leaves it, grows with it.
  - **The notices at a table** (who hosts, that a stream ended, that one of Partydita's team came in) show over the header rather than over the foot, where they'd cover the field for 4 s.
  - **Garabato en cadena's describing** fits a phone: the drawing takes what the field, "Done" and who's done leave it, and "Done" sits beside the field.
  - **What closes a result** is in the frame's foot: "Ready" in Tough Call's rounds and Hidden Word's words, and the host's "Next" in Garabato's reveal. The rest of a result still scrolls, since it's only read.
- **On ¡Cambio!'s square,** which looked tiny on several iPhones: it's as wide as the height left lets it be, and an iPhone in Safari has less of it than an Android of the same width, with two rows of players from seven on, and the match's banner in the Zapping. With nine players, its side goes from 247 to 277 CSS px at 375×553, 319 to 343 at 375×629 and 354 to 358, the whole width, at 390×664; in the Zapping, 267 to 301 at 375×629 and 302 to 336 at 390×664, and the same 247 at 375×553.
- **Rejected:**
  - **Scrolling to the field as the turn comes:** the player who scrolls back to read the clues loses it again.
  - **A smaller drawing on every screen:** a computer has the height for it whole.
  - **The field over the clues,** at the top: far from the thumb and from the keyboard, and the word's card would go under it.
- **What it amends:** 2026-11-08's strip on phones, which the Impostor kept whole; and 2026-12-11's "The host's crown over their name…", whose notice at a table sat at the foot.
- [M: headless WebKit and Chromium at 375×553, 375×629, 390×664 and 412×785 with touch, with nine and with twelve players, the 3D plaza on: the clue's field whole in sight in every one, at 574 px of 664 where it was at 1,198. `npm run check:a11y` on the Impostor's, ¡Cambio!'s and the notices' states. Not tested on a real iPhone.]
- [M: headless WebKit at 375×553, 375×629, 390×664 and 412×785 with touch, with nine players, the 3D plaza on: Garabato's describing scrolled 70 px alone and 162 in the Zapping at 390×664, the field and "Done" past the screen's foot, and now scrolls nothing in any of them but 23 px in the Zapping at 375×553, with the field and "Done" in sight. "Ready" and "Next" were past the foot in the three results, and are in sight in every one. On a phone turned sideways, at 750×342, the describing still scrolls to its field.]

## 2026-12-25 · A room's code has its place in sight [D]

- **Decision:** the founder's call, after a night in person where nobody found how to get into a private room by its code: the place for the code must be in plain sight, and the menu that held it, simpler. The entry had none at all, since it took for granted that friends come by a link; and once in, the field sat at the foot of the room's panel, below a scroll.
- **How,** the agent's calls within it, which the founder may still change:
  - **On the entry,** "I have a code" beside "Create a room", both under "Play" and as tall as the one button they replace. It asks for the code under the nickname, and one press gets the player into the room, as its link would (`rooms.invite`).
  - **"Create a room with friends" is "Create a room"** there, so that both fit side by side at 348 px. The providers' switch keeps the whole words.
  - **In the plaza,** the same words beside the room's chip, while the player isn't with friends yet: in a public room, or alone in their own. They open the room's panel with the field focused.
  - **In the room's panel,** the field goes right under "Invite", then who's in the room, and the ways to public rooms after them, which had the place under "Invite": what a group in person needs comes first.
- **Rejected:**
  - **The field always open on the entry:** one more thing to fill in for the many who come with no code, on the screen where most leave.
  - **One field for the nickname and the code:** short words are both.
  - **A camera to read the QR code:** a phone's own camera does already.
- **What it amends:** 2026-11-20's "Join a friend's room from inside a room", whose field sat over the community's links; 2026-12-13's "From a private room, a way to a public room", whose ways sat under "Invite"; 2026-11-19's "Always in a room", which kept a second chip out of a phone's top row; and 2026-12-14's "A way to the player's own room from the entry", whose button said "with friends".
- **What it costs:** the entry grows 0.60 KB brotli, 250.33 to 250.93 KB, of the 251 KB it may weigh [M: `npm run check:size`].
- [M: unit tests: the code as the start's plan, in any case, what it says where it finds no room, and what isn't one; the entry's buttons and the consent in the three languages; the panel's order. `npm run check:a11y` on the entry's and the rooms' states, `entry/code`, `entry/code/bad`, `entry/code/join` and `room/have-code` among them. Not tested on a real phone, whose keyboard should open with the field.]

## 2026-12-25 · The Daily Trivia offers itself to a group after its third game [D]

- **Decision:** the founder's call. A group that has played three games of its night in a Discord server's channel is offered to have the Daily Trivia arrive there every day, between games. Until now only a finished Daily Trivia's result offered it (2026-12-05, "The Daily Trivia offers itself to a server's channel"), which stays as it was. These are the main agent's calls within it, which the founder may still change (`architecture.md` § 3.23):
  - **At the head of the table's lobby,** under the night's standing: it's what everyone at the table sees between games. The room's panel, where the community's cards are, is folded until someone opens it.
  - **To every member, the host or not:** the app can't tell who manages the server, so a line under the question says that whoever does adds it, before anyone presses. It amends 2026-12-05's "no line on who can complete it" here, where most who read it can't. A short screen keeps that line for screen readers alone, and there Discord's page says it.
  - **The night's games are the room's own count,** as everything about the night reads it, and there each round of a Zapping is a game: a whole Zapping is enough by itself. A count of the app's own would differ between two people who came in at different times.
  - **Only in a private room with another person in it:** the strangers of a public room aren't the server's people, and someone alone has nobody to agree with.
  - **Asked of the server from the group's first lobby on:** the answer is there before the card's time, and the card doesn't push the lobby down under a finger.
  - **One close for both places:** whoever doesn't want it says so once.
- **Why:** the group that is having a good time together is the one that would want a reason to come back tomorrow, and it may never open the Daily Trivia to meet the offer there.
- **What it costs:** at most one call to the server per page, as before, now also for those who sit at a table with someone in an Activity and don't play the Daily Trivia. The table's chunk carries it, and the entry only hands it down: 247.08 KB without it and 247.12 with it, less than what a build's names move [M: `npm run check:size`, 2026-12-25].
- **Rejected alternatives:**
  - **On the room's panel, as a card of its own beside the community's:** nobody meets it who doesn't open the panel.
  - **Over the podium:** it would compete with the result, and with "Play again".
  - **Only to the host:** whoever hosts a night isn't always who manages the server.
  - **Asking the server as the third game runs,** so that only a group that gets there asks: the table's code isn't there while a game runs, so the entry would follow the night for it, on every device, Discord's or not, to spare a call.
- **What it doesn't know:** whether the server already gets the Daily Trivia in another of its channels. The answer to the ask doesn't say it, and adding it here moves it.
- [M: unit tests: when it shows and which groups ask the server; the card drawn for the host and for everyone else, in the three languages. `npm run check:a11y -- --state table/lobby-channel`, inside a faked Discord, its screenshots, and by hand there, at 339×660 too, and that closing it takes it away and leaves the focus on the table. Not tested inside Discord, nor adding the app to a real server from it.]

## 2026-12-25 · The games' options come with the table

- **Decision:** the games' options, with their readers, their builders and their presets, leave the entry and come with the table's chunk, which is what sends each game's quick pace (`architecture.md` § 6, #1189).
- **Why:** the entry had 0.03 KB left of its 251 KB, and the commit's and the chunks' names move it by about 0.1 KB from one build to the next: `dev` went over it, 251.02 KB, with nothing wrong in the change merged. Now it weighs 247.08 KB.
- **What it amends:** 2026-12-13's "The texts the first screen doesn't show come after it", which left them in, since the host's press would wait for each game's chunk. The table's own chunk holds them instead, and there's no press on a tile without it, so nothing waits.
- **What it costs:** a file of 3.70 KB the table asks for with its own, which was in the entry before. A game that joins the contract says its pace in `pickGame.ts`, or that it has none, or it doesn't compile.
- **Rejected alternatives:**
  - **Raising the budget:** there was something to take out, and the founder's call is to keep it.
  - **Each game's options in a chunk of its own,** as the bundler makes them by itself: eight more files for the table to ask for.

## 2026-12-26 · A phone turned sideways gives the game the whole screen

- **Decision:** on a phone turned sideways, the plaza steps aside while a game plays, the way back and the other buttons go at the game's sides, and each game lays side by side what goes one under another upright. Held upright, a round of the Zapping keeps its header to one row, the strip's band and the match's banner step aside while the player types, and a long question of Trivia's is drawn smaller. It carries on 2026-12-25's "On a phone, what a game asks for never waits below a scroll", which was tried with phones held upright alone.
- **Why:** sideways, the plaza's band took a third of the height and the headers another, and what was left was too short to play in: ¡Cambio!'s square came to 75 px a side, very likely the "tiny square" told of on iPhones, though nobody could say whether those were turned; Trivia's options, 21's "Hit" and "Stand" and Garabato's field were under a scroll. Upright, a five-line question hid Trivia's fourth option in the Zapping, and Tutti Frutti's field was cut in half over the keyboard.
- **What it gives,** at 656×309 [M: headless Chromium, with nine players, alone and in the Zapping; also at 667×331 and 750×342, and in WebKit]: the phase has 253 px of height where it had from 100 to 180, ¡Cambio!'s square is 235 px a side, and what each game asks the player to press or write is in sight without scrolling. A list as long as the table, as whom to vote for with twelve players, still scrolls.
- **What it amends:** 2026-11-12's "On a computer, the plaza is a column beside the game", which left the strip on top on a phone turned sideways too. With no strip to grow there, the moment at a round's end shows as its card.
- **Rejected:**
  - **Asking the player to turn the phone back:** a browser can't lock the orientation on an iPhone, a notice over the game stops a round that runs, and whoever plays lying down wants it sideways.
  - **The plaza as a column at the side, as on a computer:** it leaves the game about 400 px of width, a phone's upright, with half its height.
  - **The band kept, thinner:** under 60 px, its faces no longer read, and it still costs the game a fifth of the height.
  - **A setting:** it would have to be found while a round runs.
- **Not tested on a real iPhone turned sideways,** nor inside Discord there.

## 2026-12-26 · The Daily Trivia is gone [D]

- **Decision:** the Daily Trivia is removed from the app, not hidden: its card, its chip, its screen, its offer to a server's channel, its two achievements, "Full Week" and "Steady", the XP it doubled, and what only it used, as sharing a text the platform's way (`textShare`). The server switched it off first, in dev and in production, and drops its side in its own repo.
- **Why:** Partydita is for playing with others, and the Daily Trivia was played alone. It asked for a place on almost every screen, before the community's card on the room's panel, on the suspended account's screen, after a group's third game and inside a server's channel, and didn't earn it.
- **What it reverts:** every entry above about the Daily Trivia, 2026-12-25's card after a group's third game among them. They stay as what was decided then. `architecture.md` § 3.23 stays empty, so that the sections after it keep their numbers.
- **What a player keeps:** the XP, the level and the coins it gave. The two achievements go, unlocked or not.
- **What an old link does:** `?daily=1` opens the app as any other address.
- **The order in production:** the server first, then this client. The client before this one shows nothing of the Daily Trivia once the server has none. This one, on a server that still counts the two achievements, would show them as new ones it doesn't know.
- **What it weighs:** the entry goes from 247.34 to 244.12 KB brotli [M: `npm run check:size`, on the change before this one and on this one].
- **Rejected alternatives:**
  - **Leaving the code, switched off:** every change to the room's panel, the public rooms' offer or the start would go on being made and checked around something nobody sees.
  - **Keeping it for one more month, to measure it better:** nothing a month could show would change the answer.

## 2026-12-26 · ¡Cambio!'s square on an upright iPhone

- **Decision:** on a phone held upright, ¡Cambio!'s faces always go under its square, which stays in the middle of the screen; up to nine of them go in one row; and on a page up to 600 px tall, the plaza's band steps aside while the game asks for the height. `npm run check:iphones` opens the game at the sizes Safari leaves on the iPhones most in use, and fails where the square is off the middle or smaller than it was.
- **Why:** nine people played in the same room, and on several iPhones, held upright in Safari, the square was small and out of place. The stage put its slot beside the square in any place wider than tall, and Safari's bars, the plaza's band and the match's banner left such a place on the shortest pages, where two rows of faces took a quarter of the width: on an iPhone SE, the square was 247 px a side, 47 px left of the middle. The iPhones a little taller kept it in the middle, but down to 297 px of the 361 it could have, under two rows of faces.
- **What it gives,** with nine at the table, in a round of the Zapping [M: in WebKit at each size, 0.77.1 → this change, part of it from the entries of 2026-12-25 and the one on the phone turned sideways]:
  - an iPhone SE, 375×553: 247 px, off the middle → 309;
  - a 13 mini, 375×629: 267 → 343, the whole column;
  - a 14, 390×664: 302 → 358; a 15 or 16, 393×659: 297 → 361; a 17 Pro, 402×681: 319 → 370, the whole column in each;
  - the same iPhones with Safari's address bar set at the bottom, which takes about 27 px more: from 247 to 292, two of the four off the middle → from 318 to 370, all in the middle.
- **What it corrects:** the entry on the phone turned sideways, above, which took the "tiny square" told of on iPhones for one turned sideways. Those were held upright. Sideways it was too small as well, and what that entry decided stays.
- **Rejected:**
  - **Fewer faces, or none, on a short page:** it's where everyone's hearts, tallies and points show, and one row costs 44 px.
  - **The faces over the square:** the microgames draw in all of it.
  - **The band stepping aside on every phone:** from 602 px up, the square is already at least 85 % of the width, and the plaza is where the round's winner shows.
- **Still short:** an iPhone with its screen's larger text, 320 px wide, where nine faces take two rows: 225 px, in the middle.
- **Not tested on a real iPhone.**

## 2026-12-28 · An event's page is a page of its own

- **Decision:** an event, a quiz for a crowd in one place, opens at `/e/CODE` on a page apart from the app's, with its own entry (`apps/client/event/index.html`) and its own build, which adds it to the client's folder. Only the test build carries it.
- **Why:** a guest scans a code, writes a name and answers. Nothing of the app's start helps them, neither the entry character, nor the plaza, nor the room, and all of them would have to load on whatever network the place has. Apart, a phone fetches about 105 KB, against an entry of 244 KB before the plaza [M: `npm run check:size`, and the page's own files over the network].
- **What it leaves alone:** the app's entry, its texts and its budget don't change, and no room or game knows of events.
- **What it shares:** the theme, the faces, the fonts, the QR code's encoder, the sockets and the protocol, from inside `apps/client`. A change to those reaches both.
- **Rejected:**
  - **A route inside the app:** each guest would load the app's entry, and each of the page's states would be one more in `App.svelte`.
  - **A thirteenth seat onward in a normal room:** a room is a table, with a host who plays, reactions, an audience and games in turn. A crowd needs none of it, and each of those would need a rule for 150 people.
  - **A workspace of its own, `apps/event`:** it would need the client's faces, fonts and sockets moved to packages first, for one page still being tried.
  - **In production's build too, unlinked:** whoever found the address would open a page whose server isn't there.

## 2026-12-30 · An event's page is a party in the plaza

- **Decision:** an event's screens show the plaza at night: a string of lights across the top, the houses lit at the foot, and the guests standing in it as their characters, on the big screen and on their own phone. What's asked is on a cream sign, the clock is a ring over it, the options are keys with a deeper edge, and the best three stand on a podium with a crown for the winner. The page's big words and buttons are in Fredoka; the rest stays in Roboto, and every color comes from the theme.
- **Why:** the page worked and looked like a form: words on a plain sky, with the characters, which are what Partydita has of its own, drawn as small as an icon. A screen a whole room looks at while it waits has to look like the party has started, and a guest who sees their own character come in knows they're in.
- **What it amends:** 2026-11-12's "One theme: Mango", for this page alone: the theme's colors stay, and the page adds letters of its own over its type. The app's own screens keep Roboto.
- **What it costs:** a guest's phone fetches about 119 KB where it fetched 105, 16 of them the font, and still draws 60 frames a second with its processor 6 times slower [M: headless Chromium]. The app's entry doesn't change.
- **Rejected:**
  - **The 3D plaza behind it:** its code alone weighs several times the whole page, on whatever network the place has.
  - **Pictures for the background:** each would be a file to fetch, at a phone's shape and at a projector's. Drawn in the page, one scene fits both.
  - **Everyone of a crowd on the big screen:** past a few rows, neither a name nor a face reads from the back of the room. The newest show, with how many more there are.
- **Not tested on a real phone, a projector or a television.**

## Open

- **The final license,** when the repo opens.
