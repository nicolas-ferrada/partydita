# Plan

The rewrite reaches the production client's features in eleven thresholds, a twelfth gives it its new look, and a thirteenth gives a computer its own. Each one is a GitHub milestone with its tickets and a threshold issue.
- The agent works through the tickets on its own.
- At the end, it stops and fills in the threshold issue with where to test and what to check.
- The founder tests by hand, in a browser and inside Discord.
- The next threshold starts only when that test passes (`AGENTS.md` § Workflow).

Threshold 10 makes this client ready for production, Threshold 11 gives it the founder's redesign, Threshold 12 gives a computer its own look, and production keeps the current client until after all three (below the table).

**Thresholds 7 and 8 are tested together.** 21, the Zapping and the night's awards are all built first, and then the founder tests them in one playtest with friends, the Zapping included: Threshold 7 doesn't stop for a test of its own.

| # | Threshold | What works at the end | The founder's test |
|---|---|---|---|
| 0 | **Skeleton** | The repo builds an empty app in Svelte 5, in Spanish and English, through `Platform` on the web and in Discord. Every PR check runs: types, lint, tests, layers, size budget and Discord's CSP. A test build is deployed. | Open it in a browser and in Discord (PC and phone), and switch the language. |
| 1 | **The plaza** | The cozy plaza on its technical diet, with: quality tiers; the 2D fallback; hide plaza; frame caps; the software-rendering notice; animations that never snap; walking by touch, mouse, keyboard and controller. | Discord on PC and on a low-end Android phone. |
| 2 | **Entry and account** | Consent; guest, Discord and Google sign-in; sessions; name and avatar; the account screen (sign out everywhere, unlink, delete); error reports; the new-version notice. | Sign in each way. |
| 3 | **The room in the plaza** | Create and join a room by code, the Activity's room, the lobby with everyone in the plaza, the host, reconnection, spectators and invites. | Three people, on PC, phone and browser. |
| 4 | **First game: Impostor** | Impostor end to end, with: the strip and its cues; the end-of-round moment; the scoreboard; the 3D portrait. | A full match with friends. |
| 5 | **Typing games** | Hidden word and Tutti Frutti, with the phone keyboard and accents. | A match of each. |
| 6 | **Answer and vote games** | Quiz, Rate and Dilemma. | A match of each. |
| 7 | **21** | The last game, 21. Doubt left the pack, and is out of scope. | With Threshold 8's, in one playtest. |
| 8 | **The night** | Shuffle, the night's awards, and profiles with ranks. | A night with Shuffle and awards. |
| 9 | **Audience and stream** | The audience that votes, and streamer mode: one switch, with the game-breaking secrets face down in the secret card. | With an audience, and streaming with streamer mode on. |
| 10 | **Parity and switch** | The client ready for production: the whole checklist against the production client, the Daily Trivia, sharing a result as an image, the accessibility and performance passes with everything they find fixed, the device's data carried over, the page's head, and the release flow. | The whole checklist. |
| 11 | **The new look** | The founder's redesign of the whole app (`decisions.md`, 2026-11-12): one theme, Mango; the plaza first, with a bar on a phone and a dock on a computer; sheets that push the plaza into a framed box on a phone; the plaza as a column beside the game on a computer; the entry as one friendly field, and the consent as one short line under a new version; one game over with its podium, timers as numbers, and the options' gradients; the brand's logo. | Every screen on a phone and a computer, in a browser and inside Discord. |
| 12 | **The computer's look** | The founder's design of a computer's own screens (`decisions.md`, 2026-11-15, "The computer's own look"): one app that adapts, the same screens and flows as a phone in a computer's shape; a computer's layout from a Discord window's size; the column as the plaza alone, framing the table; a game's header in one row, and a row under it with who has done the step and the points; games, lobbies, the game over and the Daily Trivia in the width; the entry as a title screen; the room's chip with its faces and Invite, and the Daily Trivia's chip; panels that show they scroll; the camera close to your character as you edit it; and the interface a quarter bigger from 1600 px wide. | Every screen on a computer, in a browser at several sizes and inside Discord's window, popped out too. |

**Then production moves.** After Threshold 12, dev is polished, a game night is played on it, and what it finds is fixed. Only then do partydita.com and the Discord app move to this client, by a plain deploy, at the founder's go (`decisions.md`, 2026-11-11, "The switch is a plain deploy, after a game night on dev").

**From the end of Threshold 10, the work gathers in `dev`,** the default branch, which the test build is deployed from, and `main` is production's: it moves only by a release, at the founder's OK (`AGENTS.md` § Workflow; `decisions.md`, 2026-11-11, "The work gathers in dev, and main is production's"). The fixes from Threshold 10's test, Thresholds 11 and 12, the polish and the game night's fixes all merge into `dev`, and 0.58.0, the first release (`CHANGELOG.md`), is what production moves to.

Some thresholds need changes on the server, agreed through its API (`AGENTS.md`, rule 2): how the plaza syncs where each player walks (Threshold 3), storing the chosen 3D character (Threshold 4), and the consent's new version (Threshold 11).

**The Daily Trivia** comes to this client in Threshold 10, before the switch (`decisions.md`, 2026-11-10, "How profiles meet the production client"). Until then, the profiles show its achievements and what it doubled as the server sends them.

**After the switch,** the plaza serves the table (`decisions.md`, 2026-11-12, "The plaza serves the table"). Its next steps, recorded in `decisions.md` (2026-11-10 and 2026-11-11), come in this order: two short checks in real Discord, the player's status and Discord's own way to share a picture; the weekly night on the stage, open to everyone, with the night's awards; the postcard of the night; the table dressed for each game; the plaza dressed for each season's festivities; and gestures, quick phrases, a ball and a piñata, to see whether players stay in the plaza between games. Two wait on what play shows: the houses and the fair stalls, on the ball and the piñata keeping players in the plaza; and public plazas open all day, on the weekly night filling. How a new language joins is recorded there too. None of it changes the thresholds above.
