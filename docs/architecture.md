# Architecture

**Marks:** **[M]** measured or verified · **[P]** proposal, to be validated in T0 · **[I]** inference.

## 1. Stack

- **Strict TypeScript, with Vite.**
- **Three.js for the plaza,** with the WebGL2 renderer [M]:
  - WebGL2 is on ~99% of phones;
  - WebGPU can't be a requirement, because ~27% of Android devices lack it.
- **UI in HTML and CSS, written in Svelte 5** (`decisions.md`). That way the app gets the system keyboard, accents and the browser's accessibility, which matter in typing games. Svelte only draws: the client's state model, timers and intents are plain TypeScript.
- **Packaging** [P]:
  - Capacitor for Android and iOS;
  - Electron for Steam (Windows and, later, Linux and Steam Deck).
- **The server** is authoritative and lives elsewhere. The app knows only its API, over HTTPS and a WebSocket with JSON messages, as defined in `packages/protocol` (`AGENTS.md`, rule 2).
  - **In local development,** the dev server forwards the page's `/api/…` calls, the room socket included, and the terms and the privacy policy that the consent links to, to the API's origin (`apps/client/.env.development`), so the page reaches the API on its own origin from `localhost` or a phone on the same network. That origin is the dev server's setting only and never in the build. The web sign-in by redirect works only on the API's own origin, so not locally.
  - **The test build** is served from the dev origin, https://dev.partydita.com, the API's own, as production will be served from partydita.com after the switch (`plan.md`, Threshold 10). Inside Discord, the dev environment's Discord app opens it.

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

- **Its name,** as a translation key, for the screens that say where the app runs.
- **What it reports,** when it knows it:
  - the player's preferred locale. Neither the web nor Discord reports one, and the app goes by the browser's languages. Discord's SDK reads the player's Discord locale (`userSettingsGetLocale`, with the `identify` scope) only once it's authenticated with Discord's own token, and the app gets that token only from a sign-in that needs no acceptance: not from the renewal at start, nor after accepting the terms. The locale would come on some starts and not others, switching the language back and forth;
  - the kind of device, phone or computer. Discord names it when it opens the Activity.
- **Where the player plays, as a room shows it to the others** (`roomPlatform`, one of protocol's `ROOM_PLATFORMS`): `web` in a browser, and in Discord, `discord-desktop` or `discord-mobile` by the kind of device Discord names, else `discord`.
- **Identity:** the session token for the server, kept on the device apart from the preferences; whether a player with no session signs in on the entry screen (`entry`), or the platform signs them in by itself (`signIn`): the web has the entry, and Discord signs the player in with their Discord account; and whether a provider's sign-in takes the whole page there and back (`redirect`): the web's does, and Discord's Activity can't leave its frame. The web and Discord keep the token in the browser's storage. Where the device can't store it, a session lasts as long as the page.
  - **Discord's sign-in** asks its SDK's `authorize` for a code with the `identify` scope and `prompt: 'none'`, so that Discord asks the player in its dialog the first time, and never again once they agreed. A player who says no there gets Discord's OAuth2 error, 5000, which the platform reports as declined.
  - **The session** lives in `core` (`createSession`), which the client assembles: the signed-in player, the session's claims and whether they carry the current terms' acceptance, or none, as a store that the screens read as `$state.raw`. The token itself never leaves it.
  - **It's renewed** at every start, in the background, or where the platform signs the player in by itself, before the player counts as signed in (below); before a room ticket, when less than `TICKET_RENEWAL_MARGIN_MS` is left before its `exp`; and after a generic `401 unauthorized` on a call that sent it, once, and the call is retried once. Calls answered that way together share one renewal. An endpoint that gives `unauthorized` a meaning of its own leaves it to its caller.
  - **It's forgotten** when a renewal answers a code that says it's dead (`REFRESH_ERROR_CODES`), when any call that sent it answers `session_revoked`, as its account no longer exists, and when the player logs out on this device. A failure for a session that another one replaced meanwhile forgets nothing. A renewal or a new session that comes back after that logout is dropped, and so is a renewal of a session that another one replaced meanwhile, as a sign-in's.
  - **The API client** (`createApiClient`, in `core`) sends each call that protocol describes to its `/api/…` path, relative to the page: the app is served from the server's own origin, or through Discord's proxy. Its `fetch` is injected. A call fails with an `ApiError`, which carries the status and the server's code, generic ones included; a `NetworkError`; or protocol's `ProtocolError`, for an answer off the API's shape. No error's message carries the session or a player's data.
  - **A failed call shows the same on every screen** (`describeFailure`, in `core`), and an endpoint's own codes are left to its caller:
    - `503 maintenance` shows the maintenance screen over everything. The step that met it hands it its retry (`report`, on the store the client creates), and "Try again", or A and Enter, runs each such step again, once per press. The screen stays while they run, and goes unless one meets it again.
    - Any `too_many_*`, an endpoint's own included, asks the player to wait a moment, where the action was.
    - No connection, and an unexpected failure (`internal`, another generic code, a code the app doesn't know, or an answer off the API's shape), each say so where the action was, with "Try again".
    - Nothing calls the server again by itself, ever: no timer and no loop. The exceptions are the session's renewal after a generic `401`, above, the Activity's sign-in asking for a second code when Discord refused the first, below, the web sign-in's start renewing a session it says no longer works, below, and the room connection opening its room again (§ 3.5).
  - **The entry screen** shows where the platform has one and there's no session, under the screen's bar and its notices, over the plaza, which loads behind it and holds still. A session kept on the device counts from the first screen: the plaza shows at once, the renewal runs behind it, and the entry comes back only once the session is forgotten, the player standing up first if they sat at a table.
    - The nickname comes already written, one of the client's suggestions (`apps/client/src/nicknames.ts`), in the language on screen until the player types. The field says and keeps the nickname's limit (`NICKNAME_MAX_LENGTH`).
    - Above it, the consent (`Consent.svelte`, for every screen that asks for the terms): what Partydita stores, the terms and the privacy policy in the language on screen (`/terms?lang=…` and `/privacy?lang=…`, on the page's own origin, each in a new tab, or outside the app where the platform opens them, below), and that accepting confirms the player is 14 or older and accepts both.
    - "Accept and play" creates a guest with the consent version, in the same press (`signInAsGuest`), and nothing is sent before it. A nickname the server refuses (`bad_nickname`, `blocked_word`) says why under the field, which takes the focus back. A `consent_required` says this version is out of date (§ 4.1). Anything else shows as any failed call does.
    - On a phone, it fits the part of the screen the keyboard leaves, the visual viewport, and keeps the button in view under the field while the player types.
    - Once the player is in, the screen's bar shows their avatar and nickname, which open the account screen (below).
  - **Where the platform signs the player in by itself** (`apps/client/src/activitySignIn.ts`), as Discord's Activity does, there's no entry. At start, a session kept on the device is renewed first, and the bar shows the player only once the server says it's alive. With none, or a dead one, the platform's code signs the player in (`signInWithDiscordActivity`). Meanwhile the plaza shows and walks, and the bar says it's signing in.
    - Discord's own token in the sign-in's answer is never read or kept.
    - An account that hasn't accepted the current terms gets "Before you play" (`BeforeYouPlay.svelte`, which every screen that asks for the terms shows with its own call), over the plaza as the entry is, the player standing up first if they sat at a table: the consent, "Accept" and "Not now". It takes the focus itself, not on "Accept", so that a press meant for something else never accepts. The pending sign-in's token stays in memory only. "Accept" finishes it (`acceptPendingSignIn`), and one that ran out starts the sign-in again. "Not now" drops it, and the bar says playing needs the terms, with a button that signs in again, which shows them again.
    - Discord refusing the code (`discord_exchange_failed`) gets a second code from the platform, never a third. The player declining in Discord's dialog, Discord limiting the server, and the server failing to create the profile each say so in the bar; anything else shows as any failed call does. Each comes with a button that signs in again: a renewal that couldn't tell is tried again, and a sign-in starts anew.
    - A session forgotten after the start leaves the bar saying so, with a button that signs in again.
  - **Where a provider's sign-in takes the whole page there and back** (`apps/client/src/webSignIn.ts`), as on the web, the entry offers "Continue with Discord" and "Continue with Google" under "Accept and play". A press starts the sign-in with the session there is, so that a guest becomes the account or merges into it, and the platform sends the whole page to the provider (`redirect.go`): no popups, which browsers inside other apps block. The button says so until the page is gone, and the buttons work again if the browser shows the page again from its cache. The same start (`signInWith`) takes what to ask for besides: linking the provider to the signed-in account (`intent: 'link'`), and a room or the account screen to come back to.
    - A start that answers `unauthorized` for the session it sent renews it, which forgets a dead one, and starts once more with what's left, never more. Renewing it, rather than forgetting it at once, keeps a guest whose session only ran past its `exp`.
    - The page that comes back reads how it went once, as it starts (`redirect.takeReturn`), and the platform removes the sign-in's parameters from the address, keeping any others, so that a reload repeats nothing. Nothing outside `platform/` reads or sets the page's address for it.
    - Signed in, the page picks up the session while the bar says it's signing in, and the entry waits. If picking it up fails with no connection or something unexpected, the entry says so with "Try again", which picks it up once more on each press, as it may still be waiting. Nothing left to pick up (`login_expired`) says the sign-in ran out, with no "Try again".
    - An account that hasn't accepted the current terms gets "Before you play", as in the Activity. "Accept" finishes the sign-in, which waits in a cookie rather than in the app, and one that ran out says so on the entry. "Not now" drops it, and leaves the player as they were, with nothing said.
    - A failure says why under the providers' buttons, each code with its text, but the player saying no at the provider, which needs none.
    - Where the sign-in said to go on to, an invite's room or the account screen, is kept for those screens (`destination`).
  - **A signed-in session without the current terms** (`apps/client/src/sessionConsent.ts`): once the start is over, the renewal and the platform's sign-in or the one that came back, a session that still doesn't carry them gets "Before you play" once, over the plaza, since the player may have accepted on another device. Where the platform signs the player in by itself, once its sign-in first has the player in, a "Try again" after a start that failed included (`consentCheck.ts`). It asks once per page load. "Accept" records the acceptance (`acceptConsent`) and keeps the session it answers; one whose account no longer exists is forgotten, and the platform's own sign-in, where there is one, signs in again. "Not now" leaves the player signed in, with a note under the bar, in the plaza, that playing needs the terms, and a button that shows them again. Where a sign-in came back to the account screen, only the note shows: the player came for their account, which they can use, or delete, without accepting anything.
  - **The account screen** (`apps/client/src/AccountScreen.svelte`), which the player in the bar opens, covers everything but the maintenance screen, as the graphics menu does: the plaza holds still behind it, Escape and B close it, and the focus goes in and comes back. It shows what `GET /api/me` says as it opens, and changes it in place:
    - The nickname, with its limit. "Save" sends a changed nickname only, and the session the server answers is kept, so the bar shows it at once. What the player types while it's on its way stays in the field, unsaved. A refused one says why under the field.
    - The 3D character the plaza draws the player as (`CharacterPicker.svelte`, `characterChoices.ts`): the body's color, the accessory or none, and the accessory's color, each a group of radio buttons, the colors named in words beside their group, and the accessory's color waiting while there's no accessory to show it. It starts from the character the profile has, or, until the player chooses one, from the one their id gives them, which every screen draws them in meanwhile (§ 3.4).
      - Picks go nowhere until "Save", so the arrow keys pick within a group, as radios do, Tab goes from one group to the next, and a controller's d-pad reaches every choice and A picks it. "Save" sends the character's key (`characterKey`, never one off the lists), and nothing when the profile has it already. The session the server answers is kept, so the player's own plaza draws it at once, and the room the player is in is told (§ 3.6). A refusal says why under it.
      - Beside it, a preview of the character as the plaza draws it (`CharacterPreview.svelte`, § 3.4), which follows each pick at once. It fetches the plaza's code only as it shows, the plaza's own chunk, which the entry never carries. Until it has drawn, and wherever it can't (the 3D plaza turned off or fallen back to 2D, no WebGL2, its code failing to load, or its canvas losing its context), the character is drawn flat, in HTML and SVG, from the plaza's own colors for each name (`CharacterFlat.svelte`) [M: headless Chromium, with WebGL2 and without].
    - The avatar, as one group of radio buttons: the automatic one (the account's Discord photo, else its Steam photo, else the initial, never the Google photo), the initial, "My character" once the profile has a 3D character, the portrait of the character it has then (§ 3.10), the twelve presets, and each linked account's photo the server lists, with the current choice marked. A pick is saved at once, so the arrow keys only move the focus, and Space, a click, a tap or A picks. The server names the current choice by what it draws, so the automatic one shows as marked only right after it's picked.
    - The linked accounts. Where the platform can send the page to a provider and back, an account links the providers it lacks, by the web sign-in with `intent: 'link'`, and unlinks one while another stays, after a confirmation that warns, for Discord, that its Activity would create a new account next time. The confirmation shows in place, with its focus on "Cancel"; "Cancel", Escape and B cancel it, and only it (`Menu.claimBack`), but not while its call is on its way, and the focus goes back to the button that asked. A guest signs in instead, which keeps everything. Each comes back to the screen (`open: 'account'`), which then opens again and shows why it failed, if it did, with the entry's "Try again" where picking up the session may still work. It says so once: closing the screen clears it (`dismiss`). Inside the Activity, they're only listed.
    - The ways out, last (`apps/client/src/leaveAccount.ts`), by who the player is and what the platform's identity offers, never by which platform it is:
      - "Log out" forgets the session on this device, with no call, and drops a renewal still on its way. "Switch account" does the same, for the entry to sign in with another account. Only an account's, and only where the platform has an entry: inside the Activity, the account is Discord's.
      - "Log out everywhere" (`POST /api/account/logout-all`) says the other devices are out as soon as their session runs out, since it can't be renewed, and then forgets the session on this device too. Only an account's: a guest's would log out this device as well, and a guest who loses their session loses their profile, with no way back, so a guest signs in with a provider instead.
      - "Delete my account" (`POST /api/account/delete`), for every player, guests included, says what goes (the profile, its history and totals, and its links to other accounts) and that it can't be undone, with the button that deletes in red. Then the session is forgotten on this device.
      - Once the session is forgotten, the screen closes, and the entry shows, or, where the platform signs the player in by itself, the bar's "Your session ended." with "Sign in", which after deleting creates a new account.
      - Logging out everywhere and deleting each ask first, in a small dialog over the screen, which waits behind it. Its focus starts on "Cancel", never on the button that confirms, and comes back to the button that opened it. "Cancel", a tap outside, Escape and B cancel it, and only it (`Menu.claimBack`), but not while its call is on its way. A failure says why in it, as any failed call does.
    - A `session_revoked` from any of its calls forgets the session, and the screen closes.
- **Opening a page outside the app,** such as the terms, where a link can't (`externalLinks`). A link from Discord's Activity frame doesn't open, and the page's own origin there is Discord's proxy, so the SDK's `openExternalLink` opens the page at the site's public origin, the build's `VITE_SITE_ORIGIN`. On the web, a link opens in a new tab by itself.
- **The Activity's room** (`activityRoom`): inside an Activity, everyone in the same instance shares one room, which the server finds by the instance's id. Discord's SDK reads it as it starts (`instanceId`), and the platform gives it once the SDK is ready, or rejects where the SDK never got there. A browser runs in no Activity: on the web it is unavailable.
- **Invite** (`invite`): invites friends to a room, given its code and its link (`toRoom`), and settles with how it went, never with an error, so that the button can always tell the player: the platform's own dialog opened, the link was shared or copied, the player cancelled, or it failed, where the caller can show the room's code instead.
  - In Discord, its SDK's invite dialog (`openInviteDialog`), which needs no scope and invites to this Activity, and so to its room, with neither the code nor the link. Discord refuses it in a DM or a group DM, and where the player may not create an invite to the channel: that comes back as a failure, as does an SDK that never got ready.
  - On the web, the system's share sheet (`navigator.share`) where the browser has one and can share the link, and otherwise the link copied to the clipboard, saying which. The player closing the sheet is a cancel, and nothing is copied behind it. A sheet the browser refuses, as in a frame not allowed to share, copies the link instead. A browser with neither, as on a page outside a secure context, or one that refuses to copy, fails. A browser shares or copies only right after the player presses something, so the invite is asked for straight from the press, with nothing awaited before it. A press the browser doesn't count, as a controller's button may not be, fails, and the code shows instead.
  - **The room's link** is the site's page with the room's code and the language of its preview, `/?room=CODE&lang=es`, built in one place (`roomLink`, in protocol), where the client reads the room back from (`readLoginReturn`). The client builds it at the site's public origin, the build's `VITE_SITE_ORIGIN`, since the page's own origin in Discord is its proxy, which serves nothing outside the Activity, and at the page's own origin where the build has none (`apps/client/src/roomLinks.ts`).
  - Nothing logs or reports the room's code.
- **Local storage** on the device, for preferences only.
- **Lifecycle:** getting ready (in Discord, the SDK's handshake, which the first screen never waits for), pause, return to the foreground and close.
- **Relaunch:** how the player leaves this version for a newer one that's out (§ 4.1): the text of the button that does it, as a translation key, and the function it runs.
  - On the web, it reloads the page.
  - In Discord, a reloaded page would never get Discord's ready signal, which it sends once per Activity. So it closes the Activity with the SDK's `close`, with a message in the player's language asking them to open it again.
- **On-screen keyboard,** for the Steam Deck controller.
- **Thermal state,** to lower the quality (§ 5): nominal, fair, serious or critical, as a store that tells it now and on every change. It is unknown until the platform reports one, and whenever it reports one the app doesn't know.
  - Discord's mobile app reports it, on Android and iOS, with its SDK's `THERMAL_STATE_UPDATE` event. The event needs no authorization, so the platform subscribes once the SDK is ready, before sign-in. If subscribing fails, the state stays unknown.
  - A browser has no thermal state: on the web it is unavailable.
- **Who's speaking on the call** (`speaking`), for the plaza to show on their avatars: unavailable on every platform so far.
  - A browser has no call the players share.
  - Discord's SDK tells it with its `SPEAKING_START` and `SPEAKING_STOP` events, which need the `rpc.voice.read` scope on an SDK authenticated with the player's Discord token (`authenticate`). The app asks only for `identify`, never reads that token (above), and the room's view doesn't say which Discord account each member is. Asking for more is the founder's decision.
- **Hardware acceleration help:** how to turn it on wherever the player is (Discord, a browser, the app), shown when the device draws without its graphics card.
- **Purchases,** later.

**Implementations:** `web` and `discord` from day one, then `capacitor` and `electron`.

### 3.2 `GameModule` (in `game-kit`)

A game is a module in `games/<id>/` (`AGENTS.md`, rule 6), which its package exports by default. It declares:

- **Its id,** as the room names the game (`GameId`).
- **Its texts:** its own keys, in every language the app ships, from its own folder. English is typed as its exact strings (`as const`), so that each text's parameters are checked, and every other language has exactly its keys (`GameTranslation`). The app's own dictionaries stay the app's: the host gives the game a translation function over its keys (`GameTranslate`), in the language on screen, which switches with the app's. A test checks every game the app lists: its module is the one listed, and its texts have the same keys and parameters in every language, none empty. Unit tests compile Svelte components as the app does, so that test loads each game's own module, and a game's tests can draw its screen to HTML (`svelte/server`).
- **`mount(target, context)`,** which draws the game in an element the host keeps under the strip, and returns the game mounted, whose **`unmount()`** settles once the game's exit transition has played. The host removes the element only then, or after `EXIT_LIMIT_MS` whatever happens, so that a game that never settles can't hold its screen.

The context (`GameContext`) gives the game everything it uses, injected, and the game looks nothing up:

- **The room as the game draws it** (`room`), a store of snapshots (`GameSnapshot`), each replaced whole by the next: the phase, its deadline on the server's clock, the room's `step`, the public view and the player's private view, in the game's own shape for its own readers (§ 3.3), who plays it (`seats`: each one's id, name, avatar, and whether they're a bot or away), who the player is, who hosts the room (`host`), whose host controls the server takes from no one else, whether they only watch, and whether the room is live or opening again (`live`), so that a game coming back sends again what the server may have lost with the socket.
- **`act`,** the room connection's actions (§ 3.5), with the `step` the player acted on, settling with how it went.
- **The server's clock** (`clock`), which every countdown runs on.
- **`t`,** its own texts, and **`kit`,** game-kit's, which the game hands to game-kit's pieces (`KitTranslate`), in the language on screen too. game-kit's texts are the app's, in its dictionaries in `core` (`scoreboard.*`), as `ui`'s are: game-kit is part of the app, a game's own texts are the game's alone, and one dictionary keeps one check that every language has every text. The host gives them over game-kit's keys alone.
- **The strip** (`strip`), as narrow as a game needs it: whether it shows, and who it shows at the game's table, from its left to its right (`atTable`), so that the game can line its own players up under them. A game never imports the plaza or Three.js, and says everything in 2D too, so that without the strip nothing is lost.
  - **Its cues** (`StripCues`), which the game asks of it by its players' ids: who points at whom (`point`, by who points, each call in place of the one before, so that whoever it leaves out lowers their arm), whose turn it is, who stands out (`turn`), and a reaction for a moment (`react`: surprise, suspicion or joy). The plaza draws them (§ 3.4).
  - The host keeps the cues of the game running, hands them to the plaza while the strip shows, and to a plaza that shows it later, and clears them from a plaza it lets go and as the game ends. A reaction is a moment: one asked while no strip shows is gone, and one from a game that ended goes nowhere.
  - The end-of-round moment, requested by name from the catalog of moments (reveal someone, celebrate, tie) [P], extends it with its own ticket.

**What a game shares of the app's look:** the app's `Button` and `Avatar`, which game-kit hands on, since a game imports nothing of `ui` (`AGENTS.md`, rule 6). The avatar takes its words from whoever draws it, a game's own texts included, and without them it's a look beside a name. It draws a 3D character's portrait in a game as on every screen (§ 3.10), with nothing for the game to do. No platform capability yet: one a game needs comes through its context. How many players a game takes is the server's to say, and its refusal to start says so. The audience and stream mode come with their threshold (`plan.md`, Threshold 9).

**The scoreboard** (`Scoreboard.svelte`), which game-kit gives every game to draw where it shows the scores:

- **The server's totals in order** (`standings.ts`), most first, never added up nor changed: the board only orders them. Equal totals share a place, and the next total takes the place after all of them; a tie is said as one. The round's points show beside the totals where the game gives them.
- **Who's who:** each one who plays by their name and avatar, dimmed while away; the player marked; the winners the server names marked, whatever their totals, since a game may break a tie or leave out one who left; and those who left and the audience's seat keeping their points, as someone who left and the audience. Every mark is said in words too, and screen readers hear each number with what it counts.
- **Twelve on a phone in portrait:** rows 40 px tall, the numbers in columns of their own and the name taking the rest, cut short with an ellipsis. Twelve take about 510 px, which scroll with the game under the strip [M: headless Chromium, 360×640].
- **When it shows is up to whoever draws it:** its rows rise into place, one after another, whenever it's drawn, and appear at once when the player asks for less motion. So a round's result shows it as it settles, and the end-of-round moment, which covers the game while it plays, can draw it as it shrinks back.
- **Its ordering stands alone** (`@partydita/game-kit/standings`), so that the app reads a last game's result with it (§ 3.6) without loading any of game-kit's components into the entry.

**The game host** (`apps/client/src/gameHost/`):

- **The registry** (`registry.ts`) is the one place that lists the games this app has: each game's id, its loader, always a deferred `import()` of its package, so that each game is a chunk of its own and adds nothing to the entry, and the plaza's table it's played at. `npm run check:size` fails if any game in `games/` isn't a chunk of its own outside the entry.
- **Loading and mounting** (`host.ts`): while the player is one of the members of a room whose view runs a game this app has, its module loads by itself as the game starts, or as the player comes into the room while it runs, and the game is mounted. Meanwhile its screen says it's loading, and a module that failed to load says so, with "Try again". The game stays mounted through the room's changes and its reconnections, given each snapshot, and is unmounted when the view's game goes, as on `game_ended`, when another one starts, and when the stay ends. Then the version watch checks for a newer build (§ 4.1). The room's audience gets nothing yet.
- **A game this app doesn't have,** an id it doesn't know or a game whose module isn't in this version, loads nothing: a card under the room's panel says it isn't in this version yet, and the room goes on.
- **The game's screen** (`GameScreen.svelte`) takes the place of its table's panel: "Back to the plaza" and "Hide plaza" over the game, which takes the rest of the screen under the strip, or all of it without the 3D plaza or with it hidden, and plays the same. It stays on the page while the game runs, hidden while the player looks elsewhere, so that the game stays mounted: going back to the plaza stands the player up, and sitting at the game's table again shows the game as it is.
- **Seating** (`seating.ts`, `followSeats.ts`): as a game starts, or runs as the player comes into its room, the player is taken to its table from wherever they look, whatever covers the plaza, and sits in their seat there (`Views.seatAt`). Every screen works out each member's seat from the room's view alone, so all of them agree: those who play take the table's seats in the room's order, from the best framed one outward, then those who watch; past the table's seats, they stand by it. At that table, the player moves as their seat changes, as when someone ahead of them leaves, and sitting there again takes their seat. The others are drawn seated from their own walks, the 2D plaza's included, and bots, which walk nowhere, are seated by every screen (§ 3.7). At a game's table, the player keeps their seat whoever else is drawn in it: elsewhere, the room's order still says who keeps a seat.
- **Spectators,** members who watch the game until it lets them in, get the game too, and sit at its table after those who play: they see it as it goes, in the same layout as everyone, rather than walk a plaza that shows nothing of it, and they can still go back to the plaza.

### 3.3 Protocol (`packages/protocol`)

- **Content:** the server's API as the app consumes it: the types and the validation of every request, message and error code.
- **Changes:** an API change is agreed with the server before it lands here.
- **Validation:** everything that arrives from the server is validated before it is used.
  - A parser checks a whole value and throws one `ProtocolError` when it's off-shape, which names where, never the value.
  - Fields the app doesn't know are left out, never refused, since the server may add fields at any time.
  - A field that may be missing (`?`) and one that may be null (`| null`) stay apart in the types.
- **Calls:** each endpoint is a function that describes one call to it (`ApiRequest`): its method and path, whether it sends the session, its body, the parser of what a success answers, and the error codes it answers besides the generic ones. Nothing in protocol sends it: the API client does.
- **Error codes:** each endpoint's are a string union, so a code it never answers doesn't type-check as one. A code arrives as a string, since the server may send one the app doesn't know, and `isErrorCode` narrows it to an endpoint's.
- **The room's socket:** JSON messages both ways, read and written in protocol, sent and received by the room connection (§ 3.5).
  - `readServerMessage` reads a frame's text whole, and throws the same `ProtocolError` when it isn't JSON or a message is off-shape. A message of a type the app doesn't know reads as `null`, to ignore, never as a failure, since the server may add types at any time.
  - What a game owns, its public and private views, its options and its events' data, is kept as it came, for the game to check with its own readers (below).
  - The room's own events are read one at a time (`readRoomEvent`), so an off-shape one can be skipped while the view, which is the truth, still applies.
  - Each room action is a function that describes it (`Action`): its type, its payload, and the error codes it may be refused with besides any action's. `actMessage` makes it an `act` with its id.
  - **The 3D character** (`characters.ts`) is three names joined by dots, each from its list as the API documents it (`CHARACTER_BODIES`, `CHARACTER_ACCESSORIES`, `CHARACTER_ACCENTS`). Its key is built by `characterKey`, which never builds one with a name off the lists, and its type takes only names from them. The server's keys stay strings in every view, and `readCharacterKey` reads one, a key off the shape or with a name off the lists reading as none, as a newer server's names would. The colors and the models are the app's (§ 3.4).
  - A walk in the plaza is built by `buildWalk`, in the shape the server takes: one thing at most besides the place, and the place to the centimetre. How far a place, a table or a seat may go is the server's to decide, and the app copies none of its limits: the server drops a walk it doesn't take.
  - Every `err` code and close code is listed with whether the client reconnects by itself after it. One the app doesn't know doesn't stop it.
- **The games:** what every game shares is in `games.ts` (the games' ids, the audience's seat, the podium phase, and the codes several games share), and each game's own parts are in its files (`impostor*.ts`).
  - The room's view carries the content language and, in the lobby, its bots. The room's actions for games (picking one, the content language, starting and ending, adding and removing bots) are built like any room action.
  - Each game reads what it owns with its own readers: its options as the room holds them, its phase and public view, the player's private view, and its events, each throwing the same `ProtocolError` when off-shape.
  - The public view is checked for the phase it's in, so each phase's type has the parts that phase always has, such as whose turn it is during the clues. The private view is checked by its shape alone, since it comes right after the `state` that changed it.
  - A game id, a phase or an event the app doesn't know reads as `null`, never as a failure, since a newer server may add them: the room goes on, and the next phase the app knows brings a view it can draw.
  - A game's action carries the round it's for, and the turn where it takes one, so that a late tap is refused rather than land on the next. The game's `stale` and the room's `stale_action` both mean "too late": the app ignores it.
  - A game's options are built by the game's own builder, such as `selectImpostor`, from a preset or field by field. It sends only the options the contract defines, and checks each against the range the server's API documents for `room.select_game`: a value out of range never leaves the builder. Options are read back without the ranges, so a value a newer server takes still reads.
- **The numbers the API gives its clients,** such as the heartbeat's interval, the reconnection's backoff, an action's timeout, how often a walk may go out and when a clue's draft goes out, are each one exported constant, never repeated. What the server accepts, such as a clue's length, isn't copied: its refusal says so.

### 3.4 The plaza (`packages/plaza`)

The 3D plaza, behind one function and the handle it returns:

- **`createPlaza(host, options)`** creates the plaza in a host element. Its canvas fills the host and follows it when resized, and it shows the plaza view, which follows the player.
  - It settles once the first frame is drawn.
  - If the plaza can't start, as on a device without WebGL2, it rejects and leaves nothing behind.
  - Its options:
    - `window` is the page's window, whose keys, gamepads and focus walk the player. The client passes its own.
    - `reducedMotion` keeps still what moves only for show, keeps walkers from strolling, makes the avatars' idle sways smaller and keeps the ring that marks a tap from growing. Walking and the camera work the same. It follows the browser's preference when left out.
    - `walkers`, none when left out, fills the plaza with that many local walkers, so the test build can check the 30-avatar budget (§ 6) by hand. The client reads it from a build setting, `VITE_PLAZA_TEST_WALKERS`.
    - `testMembers`, none when left out, names members that the plaza adds and walks itself, as if a room passed their walks on (below), so the test build can check the room's members by hand. Each walks a plaza of its own, unseen, tapping, steering, sitting down and going away now and then, and what that plaza tells of it reaches the members a moment later. The client reads how many from a build setting, `VITE_PLAZA_TEST_MEMBERS`, and names them after the entry's nickname suggestions. The test build has none, since real rooms fill the plaza, and 18 walkers: with a full room of 12, 30 avatars.
    - `device`, phone or computer, sets the strip's frame cap and the first quality tier (§ 5). The client passes the platform's device when it reports one, and otherwise a phone when the primary pointer is coarse. Left out, it's a phone, the cheaper cap.
    - `quality` is the player's graphics setting (§ 5): `'auto'`, where the governor picks the tier and the resolution, or a tier held fixed (`'high'`, `'medium'` or `'low'`). Automatic when left out.
- **The loop:** the plaza draws a frame on every screen refresh until `stop()`, and draws nothing at all while stopped. `start()` goes on from where it was: its clock moves only by each frame's time, so nothing jumps.
  - At a table, once the camera has arrived, it draws on every n-th refresh only (§ 5). The idle animation goes on, at the capped rate.
- **The tables** (`TableId`: Impostor, Tutti Frutti, Trivia and Twenty-one):
  - `sitAt(table, seat?)` walks the player to the table's best framed seat that no member holds, and sits there, while the camera moves to the table's strip shot. With every seat taken, the player stands by the table. Given a seat, by its place among the table's seats, as a game's seating gives it (§ 3.2), the player sits there even if a member does, or past the table's seats, stands by it; at the table already, they move there, and the camera stays.
  - `seatsFromLeft(table)` lists the places of the table's seats as its strip shows them, from left to right.
  - `standUp()` stands the player up where they are, while the camera moves back to the plaza view.
  - `changeSeat()` walks the player at a table to another seat there that no member holds, or with none free, to stand by the table, and the camera stays. It's for when a member sat in the player's seat too and keeps it: which one keeps it is the client's to say, by the room's order.
  - `watchNearTable(listener)` tells which table the player stands next to, if any, now and on every change.
  - `onTableTap(listener)` tells each table that a tap or a click on the canvas lands on, in the plaza view. A tap on a table never also walks the player to the ground behind it.

  The plaza only reports. The client decides what a tap or the table near means, and when to sit. No table opens while something covers the plaza, whatever asks: a tap, the 2D plaza's buttons, the button by the table near, or A and Enter. A game that starts is the one exception: the player goes to its table behind whatever covers it (§ 3.2). The entry covers it until the player has entered, and "Before you play", the graphics menu, the account screen, the dialog that asks to confirm leaving the room, a room member's menu and the maintenance screen cover it too. A cover keeps what's behind it out of reach with `inert`, and where the browser has none, as Safari before 15.5, it hides it from screen readers and takes its controls out of the Tab order by hand (`inertWhile`, in `ui`).
- **The camera** moves from one view to the next on a critically damped blend, and never cuts. Each view is a shot refit to the host's shape as it changes: the plaza view, which follows the player (below), and each table's strip, framed for a 1440×260 strip. A move to a table starts, and a move back ends, wherever the plaza view looks then. The strip itself is the client's layout: the client shrinks the host, and the plaza follows it, drawing each new size in the same frame.
- **The avatars:** the local player's, the room's members' (below), and the test build's walkers.
  - **What they wear** (`avatars/character.ts`): each name in the character's lists maps to a color or an accessory the plaza draws, the client's own and not the server's, and every accessory shows its accessory's color somewhere on it. A player who never chose wears the character their id gives them, picked from the same lists by a chance seeded with the id, always with an accessory; their mood and their gaze come from their id whatever they wear. The module brings no Three.js (`@partydita/plaza/characters`), so the account screen draws the same choices flat from it, and its test fails if Three.js comes into it.
  - `setPlayer({ id, character } | null)` draws the local player in their character, or until they choose, in their id's, as every screen in their room draws them. The client gives it the session's (`playerLook.ts`). With null, before anyone signs in, the player wears the plaza's default look.
  - A new look, the player's or a member's, is put on where the avatar is, as it moves: only its colors and what it wears change.
  - Each part of an avatar (its body, arms, feet, eyes, mouth, each accessory) is one instanced draw, plus its ink hull, however many avatars wear it. A mood picks its mouth and lids per instance, and an instance color dims an away member's in the same draw. Every part is there from the start, since anyone may come wearing it, but one that no avatar drawn wears is hidden and costs no draw. It's shown while the plaza compiles its programs, so that a member who comes wearing it stalls no frame. Who wears what is given out again only when someone comes, goes or changes, and the parts grow, twice as big each time, to hold however many avatars there are.
  - An avatar's state is a set of goals (where to walk or which way it's steered, which way to face, its arms and how far each swings forward, its lean, its height, whether it sits, and the cue a game asks it to show), and each frame its pose moves toward them on a critically damped spring. A goal changed mid-way bends the motion from where it is, so nothing snaps.
  - They walk the plaza's walkable grid, around its obstacles, along A* paths, or the way they're steered, sliding along whatever is in the way and never into a blocked cell.
  - The parts come in two sets, rounder ones for close framings and lighter ones for far ones, picked by how big the closest avatar looks whenever the framing changes, as on a resize, and not as the camera follows. A part nobody wears is built in the new set only once someone does.
- **The room's members:** the client tells the plaza who's in the room and where each one walks, and the plaza draws them. It knows nothing of the room: the client maps the room's messages to the plaza's own types (`Walk`, `PlazaMember`).
  - `setMember(id, { name, away, character })` adds a member, or updates the one there. They wear the character they chose, or until they choose, the one their id gives them, so the same player looks the same on every screen. A member away shows dimmed, and so does their name. They stop where they are, whatever walk was moving them, and hold still there. A walk that comes meanwhile waits, and the latest one is played once they're back, aged by then.
  - `moveMember(id, walk, since?)` moves a member as a walk says: where they are, `at`, and standing still there, walking to `to` along the plaza's own paths, steered toward a `heading` (degrees, 0 toward +x and 90 toward +z) at walking pace until the next walk, or sitting in a `seat` (a table and the seat's place among its seats) or on their way there. A walk is played on the next frame, and only the latest one counts.
    - Each walk is played from wherever the member is drawn, so a new one bends the motion from there and nothing snaps. A member drawn more than 1.5 m from where the walk puts them walks there at twice their pace, back to their own once they're no longer behind, and one more than 8 m away appears there, growing in from nothing, rather than walk all that way.
    - A steered member follows a ghost of where the walk puts them: from `at`, on along the heading at their pace, easing into it as their own avatar does where they steer it, and sliding along whatever is in the way. They're steered along the heading, plus however fast closes the gap to the ghost, up to twice their pace. Their pace is how far they went between two steered walks at least half a second apart, so a half-tilted stick or a wall keeps them slower. Not heard from for 2.5 s, they stop where the ghost got to.
    - A walk that began `since` seconds ago, or that came while the plaza held still, has aged by the time it's played: a walk or a seat they'd have reached by then puts them there. A member placed for the first time appears where their walk puts them now, or, with no walk on the next frame, at the plaza's entrance, where the local player starts too.
    - A seat is drawn as the walk says, even one someone else holds. A seat past the table's seats stands them by the table, and a table the plaza doesn't have leaves them standing where they are.
    - A member stands a step aside for whoever stands too close, as walkers do, so two told to stand on one spot ease apart.
  - `removeMember(id)` takes a member out: they shrink away where they are. With reduced motion, members appear and go at once.
  - **The strip's cues** (`cues.ts`), what a game asks the avatars at its table to show (§ 3.2): `setCues({ pointing, turn })` holds until the next call, and `react(ids, reaction)` shows a reaction for a moment. Everyone is named by their id in the room, the player by the id `setPlayer` gave, and found among the avatars on every frame, so a member who comes later picks up their cue, and one who goes drops it. Someone the plaza doesn't have shows nothing.
    - **Pointing:** the body turns 40% of the way toward whom it points, 29° at most, so its face stays to the camera, and the arm on their side rises above level, over a neighbour's shoulder, swung forward the rest of the way. It swings 34° forward of straight out at least: further to the side, it would sink into a neighbour at the table, unseen. Whoever no cue names any more lowers their arm and turns back the way they faced.
    - **Whose turn:** they rise 18 cm and turn to the camera.
    - **Reactions,** for 2.5 s: surprise, with an open mouth, arms flung out and leaning back; suspicion, with heavy lids, leaning in; joy, with a grin and both arms up. The mood is the face alone, given out as a new look is, and a reacting avatar keeps pointing. With reduced motion, a reaction is its mood alone.
    - Each cue moves the avatar's goals, so a new one bends the motion from where it is and nothing snaps. One walking walks with its arms down, and shows its cue once it stops.
    - Without the 3D plaza, or with it hidden, nothing draws them: the game says it all in 2D.
  - **Names:** each member's name shows over them, in the plaza view and in the strip: the page's own text, in a layer over the canvas, each name moved over its member's head on every frame drawn. The page sets text sharply at any size and density, in the player's font, and a name costs the GPU nothing, where a texture of each name would cost a draw, blur when the camera comes close and need drawing again for each pixel ratio. A name is set as text, never markup; it's moved only when it moves by a whole pixel; the layer lets every tap through and screen readers skip it. Only members drawn have their name shown (§ 5).
- **Walking:** the plaza reads its input itself, through the web's pointer, keyboard and gamepad events on the window it's given, so it asks nothing of the platform. No way of walking needs hover (`AGENTS.md`, rule 14).
  - A tap or a click on the ground walks the player there along a path, and a ring marks the spot. A drag or a long press isn't a tap. A tap is offered first to whatever on the plaza takes taps, the tables, and lands on the ground if none does.
  - The arrow keys, W, A, S and D, and a controller's left stick steer the player that way on screen. The stick is read in the standard mapping, past a dead zone, on the plaza's own frames and only while a gamepad is connected. Steering eases in and out, turns the avatar without a snap, and drops a tapped walk; a tap waits until the keys and the stick are let go.
  - The keys don't walk while a field, a list or editable text has the focus, and every key is let go when the window loses the focus or the page hides, so the avatar never walks on by itself.
  - Walking takes the focus off whatever control has it, so the action button then acts on the plaza: next to a table, it sits there.
  - While the player sits at a table, nothing walks them or stands them up: the keys are left to the page, the stick isn't read, and a tap on the strip does nothing. Back in the plaza, walking goes on.
  - `setWalking(on)` turns walking off the same way while something covers the plaza, as the graphics menu does, and on again once it's gone. A walk a tap set off stops where it is.
- **The local player's walk:** `onWalk(listener)` tells the client the player's walk now, and each change of where they go: a tap's destination, once; a new heading while steered, by a degree or more; stopping, with where they'll come to rest, so that the others walk them there rather than past it; sitting at a seat, with its table and its place, as soon as the player heads there; and standing up. Each carries where the player is. While steered, it tells the walk again at least once a second, with where they are then, since the others play the heading themselves and would drift. The plaza tells every change, and how often it goes to the room is the client's.
- **The plaza view's camera** keeps the overview's angle: the whole plaza seen from high above its front edge.
  - On a screen as wide as 16:10 or wider, it frames as the overview does. On a narrower one, it opens its field of view, up to a limit, from the same distance, and keeps its top edge where the overview's is: the extra height shows the plaza's floor rather than sky, and the player stays big enough to see on a phone in portrait.
  - It rests on the overview and moves only as far as keeps the player within a slack around the middle of the part of the screen that nothing covers (below). It keeps its view within a margin of the walkable ground, unless the player would otherwise near the screen's edge: the player always comes first.
  - **What covers the top of the screen:** `setTopInset(pixels)` tells the plaza how many CSS pixels at the top of its host something covers. The client tells it the bottom of the room's panel under the bar and its notices, as any of them changes, and nothing at a table, where the bar rises out of the strip's way. The slack, and the furthest the player may go from the middle, are measured in the part below it, and the camera only looks further back for it: it frames the plaza the same, and the covered part shows the plaza further back, behind what covers it.
    - One number, in the pixels the client measures: the plaza knows nothing of what covers it, and takes the number as a share of its host's height on every frame, as the host resizes or the screen turns.
    - A cover of more than 60% of the host counts as 60% (`MAX_COVER`): in the 40% below, the player at the back of the plaza still stands whole within the slack on a screen of any shape, and a host covered further down, as for a moment while it grows back from a table's strip, is too short to frame for.
  - It eases after where it should look on a critically damped blend, so it never jumps or overshoots. A screen of a new shape is framed at once. A cover that changes eases in at the same pace, even then: a panel that folds, a notice that comes or goes, or the move back from a table never moves the camera at once [M: headless Chromium, with the player at the back of the plaza: folding the room's panel moved a member's name there 33 to 36 px, never more than 2 px in a frame, on every phone in § 3.6's measures].
- **A lost WebGL context:** the plaza lets the browser restore it, and draws nothing while it's lost.
  - Restored, three.js builds its GPU state again, and the plaza goes on as it was, textures and all [M: headless Chromium, with `WEBGL_lose_context`].
  - Not restored within a short grace period (`RESTORE_GRACE_MS`), it's lost for good: `onLost(listener)` tells it, once, or at once when it already is, and the plaza can't draw again. The grace period runs only while the page shows, because a phone may drop a hidden page's context and restore it only once the page shows again.
- **The quality** (§ 5):
  - `setQuality(setting)` draws at another setting from now on. A fixed tier starts at its sharpest; automatic goes on from where it is.
  - `capTier(tier | null)` holds the plaza at or below a tier, moving there at once, until it's called with null: for a device running hot. After that, the governor climbs back only with headroom.
  - `onTooSlow(listener)` tells, once, that even the low tier at 1× can't hold 30 fps in the plaza view. The plaza goes on drawing until it's stopped: hiding it is the client's. Shown again, it never says so again.
- **`software`:** whether the device draws the plaza without its graphics card, on the CPU (§ 5). The plaza tells it two ways:
  - before it creates its own context, it asks a canvas of its own for a WebGL2 context with `failIfMajorPerformanceCaveat`, and lets it go at once: a browser that refuses it draws on the CPU;
  - then it matches its renderer's name, the graphics card's own where the browser tells it, against the renderers known to draw on the CPU (SwiftShader, Microsoft Basic Render Driver, llvmpipe, softpipe, Software Rasterizer, Mesa OffScreen, GDI Generic, Apple Software Renderer).

  On automatic, a plaza that draws on the CPU starts on the low tier (§ 5). Nothing about the renderer is logged.
- **`stats()`:** the frames drawn since it was created, and in the last second, the screen's refresh rate as measured, and the tier and the pixel ratio it draws at. The canvas also carries the tier as `data-tier`, for the CSP check and a tester looking at the page.
- **`dispose()`:** stops it, removes its canvas and frees every GPU resource it holds. All of a plaza's state lives in that plaza, so one created afterwards starts the same.
- **A character's preview** (`createCharacterPreview(host)`): one avatar alone, in the plaza's parts, dusk light and ink, on a small canvas of its own that fills its host, turned a little to show what it wears. It draws a frame only when `show(id, character)` changes it or its host's size changes, and nothing in between. It throws, leaving nothing behind, where the device can't draw WebGL2, says once if its context is lost (`onLost`), and `dispose()` frees its canvas and its GPU resources.
- **Characters' portraits** (`createPortraitRenderer()`): a character's head and shoulders, in the plaza's parts, dusk light and ink, on the plaza's dusk sky (`PORTRAIT_DUSK`), the same whoever wears it, happy and looking ahead, as a square PNG of 192 px: sharp at 64 CSS px, the biggest an avatar shows, on a screen of 3 pixels to each. One renderer draws every portrait in turn, on a small canvas of its own that's never shown, so that a page holds one WebGL context for them all however many players it shows. `render(character)` settles with the picture:
  - the programs a portrait needs first compile in the background where the browser can (`compileAsync`);
  - the picture is copied into a buffer on the GPU, and read only once a fence says the GPU has done it, asked every few milliseconds. Read at once, as a canvas's `toBlob` does, it held the main thread until the GPU had done all it had queued, the plaza's frames included: 6–12 ms a portrait on an integrated GPU, and up to 93 ms where a program compiled at its first draw [M: headless Chromium];
  - it's encoded from a 2D canvas kept in memory, so that encoding it reads nothing back from the GPU.

  It throws, leaving nothing behind, where the device can't draw WebGL2, rejects once its context is lost, which it says once (`onLost`), and `dispose()` frees its canvas and its GPU resources.
- **The seats' places,** apart from the plaza (`@partydita/plaza/seats`): `seatPlaces(table)` gives where a table's seats are, in their order, the best framed first, from the plaza's own layout, for a client with no 3D plaza to seat its player (§ 3.7). It's a module of its own that brings neither Three.js nor the rest of the plaza, so the entry can load it, and its test fails if Three.js comes into it.

### 3.5 The room connection (in `core`)

A player's stay in a room lives in one connection (`createRoomConnection`), which starts opening the room as it's created. The client gives it the room (a `RoomRef`, from creating one, finding one by its code or the Activity's), the session, where the player plays (`RoomPlatform`), and what core can't reach by itself: the socket's opener, which puts the page's `wss:` (or `ws:`) origin before the socket's path, the timers, a clock that never goes back, and randomness. Tests drive all of them with fakes.

- **Opening:** it asks for a ticket, renewing the session first when its `exp` is near (§ 3.1), and opens the room's socket with the ticket and the platform. Getting the ticket, the socket opening and its first message each get `OPENING_STEP_MS`, and a step past it is a failed try.
  - The first message is a `welcome`, and the player is in. At the door of a room where someone streams, it's `live` instead: the player comes in by sending `join`, once they said yes.
- **Where it stands,** a store the screens read as `$state.raw`, replaced whole on each change: opening (`connecting`), at the door (`door`), in the room with the room as it is (`in`), opening again with the room as it last was (`reconnecting`), or out and why (`out`).
- **The room** as the screens draw it: the view and its `seq`, the player's private view, who is online, and the audience's and a stream screen's parts.
  - A `welcome` replaces it whole. A `state` applies when its `seq` is newer. One that skips a `seq` still applies, since its view is the truth, and a `hello` asks for a fresh `welcome`, once until it comes. A message off the API's shape asks for one too, and is left out.
  - Where each other member is in the plaza (`walks`), by id: the `welcome`'s, then each `walk` as it comes. A member who goes is dropped. It's kept apart from the store, since walks come several times a second, and each would make every screen that reads the room draw again.
  - Every message goes to whoever listens (`onMessage`), in order, once the connection took it in: the plaza takes the walks from there.
- **Sending:** `send` sends a message in the room or at its door, and `walk` the player's walk in the room's shape (`buildWalk`). How often walks go out is the caller's (`WALK_INTERVAL_MS`). After a `welcome`, the room has no walk of the player's until the next one goes out.
- **Actions** (`act`): each goes out in the room as an `act` with an id of its own, and with the view's `step` when the caller gives it (`atStep`). It settles with how it went (`ActionOutcome`), never with a rejection, once the room has taken in the message that answers it:
  - on the first answer with its id: an `err` refuses it with its code, and a `state`, an `fx` or an `ack` says it's done. What comes with its id after that, as a `state` behind its `err`, is ignored;
  - with no answer in `ACTION_TIMEOUT_MS`, it fails as timed out, and the socket is checked with a heartbeat whose own answer, an `hb_ack`, is the only one that counts, since others' news can keep coming while this socket's uploads are stuck;
  - outside the room, or when the socket drops before its answer, it fails at once as offline. Nothing waits for a socket that's gone;
  - with no answer, the room may have done it or not: `retry` sends it again with the same id and `step`, which the room never does twice, and a retry while it still waits shares that wait. A refused action changed nothing, and trying again is a new action.

  An id is random, at least `ACTION_ID_MIN_LENGTH` long, with a count after it so that no two of a connection's are the same, and says nothing about the room or the player.
- **The server's clock** (`clock.now()`), which every countdown runs on: the server's time in milliseconds since the epoch, or null before the first `welcome`.
  - After each `welcome`, `CLOCK_PINGS` pings go out, one at a time so that none waits behind another. Each `pong` estimates how far the server's clock is, as if it was read halfway through the round trip, and the estimate is the median of that `welcome`'s, so that a slow one doesn't count. Until the first comes back, the `welcome`'s `serverTime` stands in.
  - It runs on the clock that never goes back, so the device's time changing moves nothing, and it's kept while the room opens again.
- **The overdue nudge,** for a phase whose timer the room may have lost: once the phase's `deadline` is `OVERDUE_NUDGE`'s wait past on the server's clock, plus a random part, `room.advance` goes out as an action, and again after each such wait while the phase stays. Until the first goes, its wait is counted again whenever the clock's estimate changes, as the pings after a `welcome` correct it. A phase that moves on, as a new `step` says, starts it over, and it rests while the player isn't in the room. The room closes the phase only if its own clock agrees, so the nudge decides nothing.
- **Staying connected:**
  - A heartbeat every `HEARTBEAT_INTERVAL_MS`, and any message within `HEARTBEAT_ANSWER_MS` answers it, but after an action that timed out, or once the app comes back to the foreground, only an `hb_ack` does. With none, the socket is dead: it's let go, and the room opens again. A wait whose timer fired late (`LATE_TIMER_MS`), as after the device slept, beats once more before deciding, since an answer may still be waiting to be read.
  - The client tells it when the app comes back to the foreground (`checkNow`): it beats at once, waiting for the heartbeat's own answer, since others' news can keep coming while this socket's uploads are stuck, and asks for a fresh `welcome`. While it waits to open the room again, it tries at once.
  - A socket that closes, goes dead or doesn't open opens the room again by itself, with a new ticket each time, after `RECONNECT_BACKOFF`'s wait: its first one, doubling with each failed try up to its most, plus a random part. A `welcome` starts it over.
  - After every few failed tries in a row (`RESOLVE_AFTER_FAILURES`), a try first asks whether the room's code still finds it. No room, or another one, means the room is gone. Anything else says nothing, and the try goes on.
- **The end of a stay** (`out`), after which nothing opens the room again but `retry`, as "Play here" and "Try again" do (§ 3.6):
  - the player leaves (`leave`): `room.leave` goes out, and the socket closes normally. While it's opening, the room isn't told;
  - a close, or an `err` without an action's id before it, says not to come back by itself (`CLOSE_CODES`, `SOCKET_ERROR_CODES`), with its reason. A room closed as expired is gone, and the server's maintenance shows the maintenance screen;
  - the room is gone;
  - there's no session for the ticket, or it turned out dead;
  - a ticket the server refuses in a way a timer mustn't try again, shown as any failed call is (`describeFailure`): too many tickets waits for the player, maintenance shows its screen, and anything else is unexpected. No connection, a server error and an answer off the API's shape try again with the backoff.
- **Privacy:** it logs nothing, and no state it tells holds the ticket. What a refused socket throws, which can hold its address and so the ticket, goes no further.

### 3.6 Getting into a room (`apps/client/src/rooms.ts`)

How the client gets the player into a room, and out of it, on top of the room connection (§ 3.5):

- **When:** once the player may play (`readyToPlay.ts`): signed in with a session that carries the current terms; where the platform signs the player in by itself, once its sign-in has them in; and not while a provider's sign-in that came back picks up its session or waits on "Before you play". Until then, nothing shows and nothing is sent.
- **By itself, once per page:** the room the page was opened with, else the Activity's room, where the app runs in one (`activityRoom`), with the player's language for a room created now. A room's link wins.
  - The page's `?room=CODE` is read as the page starts, before a provider's sign-in that came back with it takes its parameters out of the address, so a link joins its room after the entry, after "Before you play", and after a sign-in by redirect alike. Anything but a code's letters is ignored (`roomCode`, in protocol).
  - A provider's sign-in takes the whole page away, and the address with it, so its start asks to come back to the room the player is in or waits to get into, from the entry and the account screen alike (`startWithRoom`).
- **Otherwise, a panel** over the plaza, 3D or 2D, under the screen's bar and its notices (`JoinRoom.svelte`), which the 2D plaza leaves clear. Not at a table, where it would cover the strip or the table's panel: it waits until the player stands up.
  - "Create a room", whose content comes in the player's language.
  - "Join" with a room's code, typed in any case, which Enter in its field presses too. It's read in the API's shape before it goes, and a text that can't be a code says so without spending one of the player's tries at a code. A controller reaches the field as it does any control, and the letters come from the device's keyboard, on screen where it has one.
  - Where the app runs in an Activity, a button that goes to its room, as at the start.
  - One way in at a time: the button of the one on its way says so, and the others wait for it.
- **Failures** say why in the panel, each from its code: no room with that code, too many wrong codes, too many rooms lately, the servers full, and the Activity's room unreachable, for any of its codes or a platform that never said which Activity this is. Maintenance shows its screen, whose "Try again" goes the same way in again, and anything else shows as any failed call does (§ 3.1). Nothing is tried again by itself.
- **In a room,** the stay lives in its connection, which the rooms' state holds with the room and the way in (`kind: 'room'`), and the screens read where it stands from it. It's opened with where the player plays (`Platform.roomPlatform`), and with sockets that the browser's WebSocket opens on the page's own origin (`roomSocket.ts`): `wss:` on an `https:` page, and `ws:` on a local dev server.
  - As the page shows again (`visibilitychange`), the stay checks its socket (`checkNow`, § 3.5), which the page may have slept through (`foreground.ts`). A page that only lost the focus, as to a window beside it, kept running, and checks nothing.
  - **Reconnecting:** the plaza and the room's panel stay as they were, and the room's next `welcome` brings them up to date. Once the room has been opening again for longer than a grace (`RECONNECTING_GRACE_MS`, in `reconnectingNote.ts`), long enough for the backoff's first few tries, as when every room reconnects at once after the server deploys, a quiet note under the screen's bar says it's reconnecting, until the `welcome`, or until the stay is over and says why (below). A quick reconnect, as most drops heal, shows nothing. The note never takes the focus, has no button, and isn't shown at a table, where the bar is out of the way. Each reconnect, as it starts, asks the version watch for a check (§ 4.1).
- **The room's panel** (`RoomPanel.svelte`) takes the same place, over the plaza, 3D or 2D, and not at a table. Everything it shows comes from the room's view and who's online, as the connection keeps them, and every change it asks for is an action the room decides on (§ 3.5).
  - Its first line: the room's code, big and set apart letter by letter to read out loud; how many are in the room, which folds who's in it away and brings them back; "Invite", where the platform can (`Platform.invite`, § 3.1); and "Leave". It holds one line down to a phone 320px wide.
  - Under it, who's in the room, in the room's order, on one line that scrolls sideways, and on a screen at least 600px wide and tall, on as many lines as they need: each member's avatar, their name, and in words whether they're the player, host the room, are a bot or are away (`roomMembers.ts`). The host's avatar wears a crown, and an away member's is dimmed. Screen readers hear who the host is as it changes: handed over, away too long, or gone.
  - In the lobby, where the room's view tells its bots (`view.bots`), the host's row for each bot ends in a button that takes it out (`room.remove_bot`), with no asking first, since adding one back is a press away. A refusal says why, as the table's lobby does (§ 3.8).
  - It starts unfolded, except on a screen in landscape shorter than 480px, as a phone turned sideways, where it starts folded (`panelFold.ts`). Each time the screen turns between portrait and landscape, the same rule applies again, once: in between, the panel stays as the player leaves it, and a page that only grows or shrinks, as the browser's bars come and go or a window is resized, keeps it. B and Escape fold it, in the plaza, once no dialog is open, and the focus on a member goes to the fold.
    - In portrait, the plaza view's camera keeps the player below it (§ 3.4). With the player at the back of the plaza, in English and Spanish alike, the panel unfolded ends at 46% of the screen's height at 320×568, at 38% (39% in Spanish, whose bar is a little taller) at 360×640, at 43% at 375×553, an iPhone 7's Safari with its bars, and at 28% at 390×844. The player stands whole under it: a member beside them, at the same depth, has the foot of their name 13 to 73 px below it [M: headless Chromium].
    - In landscape, who's in the room fits one line, so the panel unfolded ends about as far down on any screen, and takes more of a shorter one: 61% of the screen's height at 640×360 and 56% at 844×390, in English and Spanish alike, and in Spanish 51% at 860×430, 46% at 960×480, as much as at 320×568, the most in portrait, and 37% at 1200×600 [M: headless Chromium]. Hence the 480px: under it, the panel unfolded would take more than on any phone in portrait. Phones turned sideways are shorter, and tablets turned sideways and computers taller. A computer's window, or a Discord pane, shorter than that starts folded too, since the panel would take as much of it.
    - At 640×360, unfolded, it ends past the most the camera leaves to a cover (§ 3.4): the player stands whole just under it, and a member's name beside them is under the panel [M: headless Chromium]. Folded, it ends at 46% there, and the name shows, and at 42% at 844×390.
  - Until the room welcomes the player, it says they're getting in.
  - While a game runs, a line under the first says which, by the name of the id the room gives it in the player's language, and "a game" for one this app doesn't know (`runningGame.ts`). A member who only watches it, a spectator, says so on their row, and the player who does is told they'll join when the game lets them in. Who plays is the room's view's to say (`players[].role`), so a change, as the player seated, shows with the next view. The 2D plaza's list of who's in the room says the same: the game over the list, and who watches. The game itself is played at its table (§ 3.2), and the line goes once the game ends.
  - Back in the lobby, the same line says which game was last (`view.lastResult`), and who had the most points, as the server counted them, and how many (`lastResult.ts`): those tied in the room's order, then those no longer in the room, the player marked. A member goes by their name in the room now, one who left by the name the room kept for them (`names`), the audience's seat as the audience, and anyone else as someone who left. The room's view names no winners, and a game may break a tie or leave out one who left, so the panel says who had the most points rather than deciding who won (`AGENTS.md`, rule 1). With no points kept, it says the host ended the game, and with none above zero, that nobody scored. It shows once a game ends, until the next one starts. At 360×640, with three tied at the top, the panel unfolded ends at 47% of the screen's height (49% in Spanish), and the player stands whole under it [M: headless Chromium].
  - A newcomer the room puts in its audience instead, as when it's full (`Welcome.audience`), isn't one of its members. The panel keeps the room's code and says it's full, with "Leave" alone, which leaves at once: there's no place to give up. Their plaza draws nobody of the room, and the 2D one lists nobody, since the room passes the audience no walks; and nothing goes out as a member's: no walks, no nickname or avatar, no member's menu. Nothing of the audience's own yet.
  - "Invite" is asked for straight from the press, with the room's code and its link (`roomLinks.ts`) in the language on screen. A link copied says so, and an invite that failed shows the code to tell friends instead. The platform's dialog and the share sheet say how it went themselves.
- **A member's menu** (`MemberMenu.svelte`, `memberMenu.ts`), from another person's row, covers the screen as the dialog that asks to confirm leaving does. A bot's row and the player's own have none.
  - It offers reporting them to anyone, and to the host, handing them the host's role, removing them, who may come back with the code, and blocking them, who can't while the room lasts.
  - Each of the host's asks first, and a report asks why: their name, their avatar, their behavior, or something else. Each step starts with the focus on "Close" or "Cancel", so that a press meant for something else never acts.
  - Done, the host's closes the menu, and the panel shows what it did. A report says it was sent, and so does one that repeats an earlier one, which the room ignores.
  - A refusal says why from its code: not the host anymore, no longer in the room, away, too few players left for the game, or too many actions. Any other is unexpected. With no answer, "Try again" sends it again with the same id, which the room never does twice. A member who left meanwhile says so.
  - "Close", "Cancel", a tap outside, Escape and B close it (`Menu.claimBack`), but not while its action is on its way, and the focus goes back to the member's row.
- **The player's own nickname, avatar and 3D character,** saved on the account screen while in a room, reach the room (`roomProfile.ts`): once the session the save answers is kept, the room is told the new name (`room.rename`), the new avatar's key that session carries (`room.set_avatar`) and the new character's key (`room.set_character`), each only when it changed. While the portrait is the character, a new character changes the avatar's key too, and both go. One the room doesn't take says so in the panel, with "Try again", and a nickname the room's own stricter rules refuse says it can't show it.
- **A stay that won't open its room again by itself** says why, from the close's reason or the error the connection's end carries (§ 3.5), all in one place (`stayEnd`, in `rooms.ts`):
  - The host removed the player, who may come back with the code, or blocked them, also as they come back with it; the room is gone: its code finds no room, or another, or the server closed it as expired; or the room, or its audience, is full, which trying again at once won't change. The stay ends, and the player is back in their own plaza, where the panel says which until they pick another way in.
  - Another tab or device took the room over: the room's panel says so, with "Play here", which opens the room again here, and the other one then says the same.
  - The server's maintenance: its screen, whose "Try again" opens the room again, unless the stay ended meanwhile.
  - Anything else, which can work again: the room's panel says why, with "Try again". Too many sockets in the room says it has no place for the player right now, a ticket refused for too many tries asks to wait a moment, and no connection says so too. Anything else, a reason the app doesn't know included, says the connection to the room was lost.

  Meanwhile the panel shows the room as it last was (`lastRoom.ts`), even a panel that came back only as the player stood up. A player at a table stands up first, where the panel waits for them (`standUpOnEnd.ts`). Leaving, and a session that ends (below), end the stay themselves, with nothing of their own to say.
- **Leaving** asks first, in a dialog that covers the screen as the graphics menu does (`LeaveRoom.svelte`): its focus starts on "Stay", and "Stay", a tap outside, Escape and B close it. "Leave" tells the room and closes the socket (`RoomConnection.leave`), and the player is back in their own plaza, with the panel.
- **The page's address** carries the code of the room the player is in, or is getting into or waits for by its code, replaced in place with the rest of the address kept, so that a reload comes back to it (`roomAddress.ts`). Out of a room, the code is taken out, and so is a code that found no room, so that a reload doesn't spend another try.
- **A session that ends** ends the stay, telling the room, and drops a way in on its way: both were its player's.

### 3.7 The plaza follows the room (`apps/client/src/plazaRoom.ts`)

The client follows the player's stay in a room (§ 3.6) from its start, whether a 3D plaza is drawn or not: it draws the room's members in the 3D plaza, sends the room where the player is, and lists the members in the 2D plaza. The plaza knows nothing of the room: the client maps the walks both ways between the room's shape and the plaza's own (`walkWire.ts`).

- **The members:** each of the room's players but the player, in the room's order, each in the character the room's view says they chose, and dimmed while away. A key this app can't read counts as none, and they wear their id's. They're added, renamed, redressed, dimmed and taken out as the room's view changes, all taken out when the stay ends or the room changes, and left as they are while the room opens again.
  - Each one is moved by their walk in the `welcome`, aged by how long ago the room got it on the server's clock, and then by each `walk` as it comes. Their latest walk is kept with when it began, so that a member missing from a new `welcome` stays where they were, and a plaza drawn later, or in place of another, places each one where their walk has taken them by then. The player is never drawn as a member, whatever id a walk carries.
  - A seat at a table this app doesn't have, as a newer one's may be, leaves them standing where they are.
  - **Bots** walk nowhere, so while a game this app has runs, every screen seats each bot playing it in its seat at the game's table (§ 3.2), as if it sat down long ago: a bot drawn for the first time appears there, and one drawn near walks there.
- **The player's walks** (`walkSender.ts`): each one the plaza tells (§ 3.4) goes out no sooner than `WALK_INTERVAL_MS` after the last, a later one replacing one that waits, so that the last word always goes out, and nothing goes out that wasn't told, so nothing does while the player stands still.
  - The walk now goes out as a plaza is attached, and again after each `welcome`: the room forgets the player's walk with the socket it came on. A plaza let go takes its walk with it.
  - None goes out from the audience or a stream screen, whose walks the room ignores.
- **A sit's `pos` is where the player is as they head to the seat,** not the seat's place, which the contract asks for. A plaza plays a sit from where the member is, along its own paths, to the seat it finds by its table and number, and ages it by how far that is: with the seat's place, a plaza drawn later would put the member in the seat while they're still on their way there. The room passes walks on knowing nothing of the plaza's map, so only the plazas read the place.
- **A seat taken twice** is kept by the member earlier in the room's order (`view.players`), so that every screen agrees on it without asking anyone (`seats.ts`). Whenever the player's walk, a member's or the room's order changes, a member earlier who sits in the player's seat, or is on their way to it, keeps it, and the plaza is asked once for another one (`changeSeat`, § 3.4), which goes out as any walk does. A member later who sits there too is moved by their own client. At the table of a game running there, nobody gives up a seat this way: the game says where each one is (§ 3.2), every screen seats them by the same rule, and another one drawn in the player's seat is only on their way elsewhere.
- **The 2D plaza's list** of who's in the room (`roster.ts`): each one in the room's order, the player marked, and at which table each sits, or in the plaza. It changes as members come, go, sit or stand, never on every walk.
- **Sitting from the 2D plaza:** while the 2D plaza shows in place of the 3D one, which has no WebGL2, is turned off or hid itself for being too slow, there's no plaza to tell the player's walk, and the client tells the room itself where they sit (`flatSeat.ts`), so that the others see who sits at which table whatever plaza each one has (`AGENTS.md`, rule 9).
  - A table opened there sits the player in a seat there that no member holds: the one they sat in, when a 3D plaza that lost its context at that table left them there, else the best framed free one, as the 3D plaza picks. With every seat held, they don't sit, and nothing goes out, as with one who stands by a full table in 3D. Back in the plaza, they stand up where they sat.
  - **Their `pos` is the seat's place,** as the rule above asks: the 2D plaza has no ground to walk on, so the player is in the seat as soon as they sit. A plaza then finds nothing left to walk, and puts the member in the seat: hurrying there from where it draws them, or appearing there when far away or drawn for the first time. Standing up, they stand at the same place, as one who stands up from a seat in 3D does.
  - The seats' places come from the 3D plaza's own layout, through a module of the plaza package that brings no Three.js and nothing else of it (`@partydita/plaza/seats`), so that the entry still loads without the plaza (§ 4). So does the place where one stands by a table with no seat there (`standPlace`): the walkable place nearest its middle, where the 3D plaza walks the player at a full table, and where every plaza stands a member whose seat is past the table's.
  - At the table of a game running there, the player sits in the seat the game gives them (§ 3.2), whoever else is there, and moves to it as a game starts at the table they sit at. Past the table's seats, they stand by it at that same place, never in a seat the game gives someone else.
  - A seat taken twice is settled the same way, with no plaza to ask: when a member earlier sits in the player's seat, the client takes another one free there itself, at once, and sends it, or, with none, stands the player up where they sat.
  - A 3D plaza hidden behind the 2D one tells the room nothing meanwhile, and shown again, where it has the player goes out. The 2D plaza's walk goes out again after each `welcome`, as a plaza's does, and it stays when a 3D plaza is let go.

### 3.8 A table before its game (`apps/client/src/TablePanel.svelte`)

At a table (§ 3.4), its panel takes the screen under the strip, or all of it with no strip, and the 2D plaza's table buttons open the same one. It names the table, and has the way back to the plaza and, while the plaza draws, the switch that hides it. Before a game:

- **The other tables** than the Impostor's say their game is coming soon. Out of a room, the Impostor's says to get into one first, and while the room opens, that the player is getting in.
- **The Impostor's lobby** (`ImpostorLobby.svelte`), in a room with no game running. Everything it shows comes from the room's view (`tableLobby.ts`), and every choice is an action the room decides on: a choice shows as picked only once the room holds it.
  - **The host** picks how long it plays from a preset (`IMPOSTOR_PRESETS`: quick, normal and long), which picks the Impostor too, opens the options to pick each one and the language of the games' words (`room.set_locale`), adds bots while the room has fewer than it may and takes them out (`room.add_bot`, `room.remove_bot`), and starts it once the room holds the Impostor (`room.start`).
  - **Everyone else** sees the options as the room holds them, and that they wait for the host to pick the game or start it. They have no control that would change them.
  - **Who's in the room**, bots included, as the room's panel lists them, and that bots only watch where the room says they don't play the game (`view.bots.humansOnly`).
  - **The options** (`impostorChoices.ts`) are rows of buttons, the one the room holds pressed, rather than list boxes, since a gamepad's d-pad reaches each button. The categories go by pack, named by the app's own keys in the player's language, since the room's view names them only during play, and in its content language; one a newer server offers is "another category". The regional words are the room's content language's, and a region of the other language shows as the neutral one it plays as. Each timer and count goes by steps within the ranges the API takes, with "auto" where it has one, and a value the room holds between two steps shows among them, pressed.
  - **A change goes out whole** (`changeImpostor`): the options the room holds with the change over them, since one left out takes its default. A preset sets only its rounds, and keeps the rest.
  - **One ask at a time** (`lobbyRequests.ts`): each waits for the one before it to be answered, and is built only then, so that a quick run of picks never undoes one with another built from an older view. A pick the room already holds goes nowhere, unless another is on its way, which may change what the room holds first: the last pick wins. A refusal says why from its code: too few or too many players, too many bots, the room full, not the host, a game already on, options or a language the room can't use, a bot no longer there, or too many asks. Any other is unexpected. One with no answer offers "Try again", which sends it again with the same id, while nothing went after it.
- **While a game runs,** a game this app has takes the panel's place with its own screen (§ 3.2), the Impostor's as § 3.9 tells, and for any other the panel says the game would appear there.

### 3.9 The Impostor's screens (`games/impostor`)

The Impostor is a game module (§ 3.2): the server runs it, and its screen shows the server's views and sends the player's intents.

- **What it draws from** (`screen.ts`): each snapshot, read with the game's own readers (§ 3.3), the phase and its public view, and the player's private view, and nothing else. A phase the app doesn't know, or a view off the API's shape, says that part doesn't show in this version, and the next one it can read draws again.
- **The player's card,** their word, or that they're the impostor, with the category, comes only from their private view, and only for the round the public view is in, since the private view can lag a moment behind it. Where the options hide it (`hideWord`), it starts face down and turns on a tap, and back on another. It's on the player's own screen alone: one who watches, and the impostor, never get the word until the round's result makes it public. A test draws every phase to HTML as a civilian, the impostor and one who watches, and checks it.
- **Each phase:**
  - **The role's reveal:** the card, and "Got it" (`game.ack_role`), with who has seen theirs, never what it says.
  - **The clues:** whose turn it is, the round's turns lap by lap, each one's clue as it comes, a missed one and why, and those still to come. On the player's own turn, their field, what it answers and "Send", which Enter presses too, with the room's refusal under it, such as a clue too long, a blocked word or one given already. The card stays at hand.
  - **The discussion,** when the options have one: each player points at who they suspect for everyone to see, and a tap on the same one takes it back; who points at whom; "Ready to vote", and how many are.
  - **The vote,** and the runoff among the tied: every seated player but the player, or the runoff's candidates. The player's vote shows from their private view, and changes on another tap until the phase closes. Who has voted shows, never for whom.
  - **The vote's result:** who was voted most and whether they were the impostor, or a tie, or no votes, how many votes each got, and who voted for whom.
  - **The caught impostor's guess:** they pick the word among the options, a wrong one marked as tried, with the tries left. Everyone else sees the options and waits.
  - **The round's result:** what happened, and why a round cut short was, the word, the impostor, their wrong pick, and the scoreboard (§ 3.2): everyone's totals as the server counted them, with the round's points beside them, and that nobody scored when nobody did.
  - **The podium:** the winners as the server names them, all of them in a tie, the scoreboard with them marked, and why a game ended early.
- **The scores during a round:** under every phase that doesn't show them itself, "Scores" opens the scoreboard in place, and closes it, to players and to one who watches alike. It's under the phase rather than in the bar over it, which a phone's width would take from the round's category.
- **The host's controls,** only on the host's screen: skipping the turn on now, opening the vote early and ending the game (`room.end_game`) ask first, in place, with the focus on "Cancel", and Escape cancels. "Next round" and "Finish", which move on from a part already over, don't.
- **Actions** (`asks.ts`): each carries its round, and its turn where it takes one, and the `step` of the snapshot the player acted on. A refusal that says it came too late (`STALE_ERROR_CODES`) says nothing; any other says why from its code (`refusals.ts`), until the step moves on; one with no answer says it may not have gone through, with "Try again", which sends it again with the same id. Only the latest action of each kind says how it went: one the player replaced, as a vote they changed before its answer came, only stops waiting, so that "Try again" never puts back a choice they moved on from, and what one kind says stays when another kind goes through.
- **The clue's draft** (`draft.ts`): what the player types on their turn goes out as `IMPOSTOR_CLUE_DRAFT` says, a pause after they stop typing, and on every change in the turn's last stretch, by the server's clock. While the room opens again, nothing goes, and back on the same turn the draft goes again, since the server may have lost it with the socket. A draft too long even for one says so under the field, before the clue is sent, as the latest draft's answer says, never an older one's.
- **While the room opens again** (`live` false): a line says so, and every control waits, dimmed. The field keeps what's typed.
- **Countdowns** run on the server's clock and only show the time: nothing on the screen closes a phase.
- **The phone's keyboard** (`keyboard.ts`): while the clue's field has the focus, the field follows the visible part of the page (the visual viewport), not the whole window. Where the keyboard covers the page's foot, the field, what it answers and "Send" sit right above the keyboard, as wide as the screen, on one line where it's wide enough, since a phone turned sideways leaves little height under the strip. With a keyboard of 190 px over a phone at 844×390, they sit between the strip's foot, at 117 px, and the keyboard's top, at 200 px [M: headless Chromium, with the keyboard simulated]. Not yet on a real phone.
- **One who watches** sees the game as it goes, with no control for it, and is told they'll get a seat at the next round.
- **While the strip shows,** the players to point at or vote for line up as the strip shows them, from its left to its right (`lineUp.ts`).
- **The strip's cues** (`cues.ts`): in the discussion, each player points at who they suspect, and once the votes are revealed, at who they voted for; during the clues, whoever gives the clue stands out. As the game moves on, the table reacts: surprised as the vote is revealed, suspicious as one marks someone new, and glad for those who scored the round and for the game's winners. A screen that comes mid-phase, as the first after joining a game that runs, brings no reaction, and the same phase coming back as the room opens again brings none either. The audience's seat points at no one.
- **Touch, mouse, keyboard and controller:** every control is a button or the field, nothing hangs on hover, and the d-pad reaches each one, A presses it [M: headless Chromium, with a controller simulated].
- **Its weight:** a chunk of its own, about 13 KB brotli and 2.5 KB of style, the scoreboard included, loaded as a game starts [M: `npm run check:size`].

### 3.10 Avatars and portraits (`packages/ui/src/avatar/`, `apps/client/src/portraits.ts`)

Every avatar (`Avatar`, in `ui`) is drawn from the key the server sends: the initial, a preset, a photo, or with a `c:` key, its 3D character's portrait (`readAvatarKey`, a character this app doesn't know drawing the initial). The same key draws the same portrait on every screen: the bar, the room's panel, the account screen, the avatar picker and a game.

- **One portrait per character key, for the page:** rendered the first time an avatar asks for it, and kept as an image, by its object URL, for as long as the page lives. Every avatar showing that key shows that image, whoever wears it. Until it's there, and if its image fails, the avatar shows the initial, as for a photo.
- **The seam with `ui`:** `ui` renders nothing, so it holds neither the plaza nor Three.js (`AGENTS.md`, rule 7 and § Layers). It says what an avatar asks of the portraits (`Portraits.watch(key, character, show)`), and the client provides them once, as it starts (`providePortraits`), where every avatar finds them. A slot, rather than an avatar's props or a Svelte context, because a game draws the same `Avatar` in a Svelte tree of its own, which the app's context doesn't reach and which knows nothing of portraits, and because the portraits are one cache for the whole page anyway, which the client creates on purpose. With none provided, an avatar draws the initial.
- **How** (`createPortraits`): in 3D, by the plaza's renderer (§ 3.4), once the 3D plaza has drawn on the graphics card, so its chunk is already there; and flat where 3D can't: without WebGL2, with the plaza off or fallen back to 2D, where it draws on the CPU, on which compiling the renderer's programs would stall the page as the plaza's do (§ 5), and once the renderer fails to start or loses its context, for the rest of the page. One portrait that fails in 3D alone is drawn flat.
  - The flat portrait is the account screen's flat drawing of the character (`CharacterFlat.svelte`), framed as the 3D one, on the same sky, as an SVG image (`flatPortrait.ts`).
  - A portrait stays as it was first rendered, flat or in 3D, even once the plaza draws in 3D.
- **When:** never before the plaza shows, 3D or 2D, so never on the first screen's way: the client tells the portraits how to render as the plaza's state changes (`setMode`), and until then they wait. Then one at a time, in the order asked, each after the next paint, in the next moment the browser says is idle (`requestIdleCallback`), or right after the paint where it can't say, as Safari. Each took at most a few milliseconds of the main thread, and no frame came late for them (§ 7.4).
- **Choosing it:** the avatar picker offers "My character" once the profile has a character (§ 3.1), and the room the player is in is told, as for any avatar (`room.set_avatar`, § 3.6).

## 4. Loading

1. **The entry:** a minimal shell, without the plaza, interactive as soon as possible.
2. **The plaza:** its code downloads once the first screen is painted, and its textures (the facades, the logo and the Impostor's baked light) after the plaza's own first frame. Until then, the first screen says it's loading. The client marks the plaza's host with how it's going (`data-plaza`: loading, drawn, or 2d once the 2D plaza shows), which the CSP check waits for.
   - Before fetching the code, the client asks a canvas of its own for a WebGL2 context, and lets it go at once. It asks after the first paint, which creating a context could hold up. Without WebGL2, the code is never fetched, and the 2D plaza shows (§ 5).
3. **The error reporter:** the entry's first module catches the page's uncaught errors and unhandled rejections, and keeps the first few. Once the first screen is painted, the reporter's code downloads and sends them, and each one after, through the server's relay on the page's own origin.
   - A report carries the error's type, message and stack, the release (`partydita@<commit>`), the environment, the platform's id, the screen's size, whether there's a connection, and the user agent. No player, page address, query, cookie, breadcrumb or trace: addresses lose their query, and the page's and a socket's keep only their origin.
   - A page sends a few at most, each error once, never retries one, and sends none while the relay says to wait.
   - A build without the reporter's settings (`apps/client/.env.example`) catches nothing, fetches nothing and sends nothing.
4. **Each game:** loads when a game it plays starts, as a chunk of its own (§ 3.2).
5. **A character's preview:** the account screen's preview fetches the plaza's code as it shows, the same chunk the plaza loads, which is already there wherever the 3D plaza drew (§ 3.1).
6. **Characters' portraits:** nothing of their own. Once the plaza shows, they render in 3D with the plaza's chunk, already there, or flat (§ 3.10).

### 4.1 A newer build

An open page keeps its code after a new build is deployed, so it checks for one (`apps/client/src/version/`, with the version file's name and reading in `core`'s `version.ts`, which the build and the test build's Worker read too):

- **The build's number:** the build writes it to `version.json` at its root, and the page knows its own. It's the time the build was made, in milliseconds, which only grows from one deploy to the next, whichever machine builds it. The dev server serves the file too.
- **The check:** the page fetches the file relative to itself, so from its own origin, never from a cache. The test build's Worker sends it with `no-store`, so no proxy keeps it either.
  - The first check comes a minute after the page loads, and the next about once a minute while the page shows. A page that comes back to the foreground checks at once if a check is due. A hidden page checks nothing, and checks never come more often.
  - `VersionWatch.check()` asks for one, as the room does each time it starts reconnecting, since that may follow a deploy (`version/onReconnect.ts`), and as a game ends: it runs at once only if a check is due.
  - Only a higher number counts, since an older file can still be served for a few seconds while a deploy spreads. An equal or lower number, a missing or off-shape file, or a failed fetch say nothing.
- **`consent_outdated`,** from any call to the server's API, says the app is out of date too, and so does a guest sign-in's `consent_required`, since every one carries this version's consent.
- **The notice:** "A new version is ready", with the platform's relaunch (§ 3.1), under the screen's bar in the plaza, 3D or 2D, and never at a table, where a game will be. It never takes the focus, and screen readers read it as a status. Once it shows, the checks stop.

## 5. Quality and fallback

- **Plaza quality tiers,** picked per device and adjusted live. Their values live in one place, `packages/plaza/src/quality/tiers.ts`:

  | Tier | Pixel ratio, from its sharpest down | The sun's shadow | The ink outline | Most avatars drawn |
  |---|---|---|---|---|
  | High | 2×, 1.75×, 1.5× | yes | yes | all |
  | Medium | 1.5×, 1.25× | no | yes | 24 |
  | Low | 1.25×, 1× | no | no | 12 |

  - No tier draws sharper than the screen, so phones never draw above 2×, and on a screen at 1× only the tiers step. 1× is only the very last step, because the 3D looks blurry at 1× on a dense phone screen [M].
  - The shadow goes first and the ink outline last: the outline is the cozy look's, and the low tier is the last one before no 3D at all. In headless Chromium's software renderer, at 1280×720 and 1×, with 31 avatars: everything on drew 11 fps, without the outline 14, the medium tier 14, the low tier with the outline 17, and the low tier 19 to 20 [M].
  - The local player is always drawn. Past the most, the first avatars in the plaza's order are: the local player, then the room's members in the order the client added them, then the walkers. A member past the most has no name shown either.
  - Phones and computers both start on the high tier, at its sharpest: a low-end phone, the A24, held 80 fps at 2× with 36 avatars inside Discord (§ 7.1), so the governor steps down only the devices that need it. A device that draws on the CPU starts on the low tier instead (below).
  - A switch changes things in place, so nothing is rebuilt and nothing moves: the drawing buffer's size, drawn again in the same frame; the sun's `castShadow`; the ink hulls' `visible`; and how many instances are drawn. Once the late textures are in, the plaza compiles the other tiers' programs ahead, with `compileAsync`, so that a switch never stalls a frame compiling them [M: a 67 ms frame at the first switch without it, and none with it, on a desktop GPU]. Not where it draws in software: compiling there runs on the CPU and stalled the page for up to about 1 s on a slow machine [M: headless Chromium], and such a plaza starts on the low tier and rarely climbs. A tier it reaches anyway is compiled then. A stall would still play as a slower frame: the plaza's clock caps a frame's step.
- **The governor** (`packages/plaza/src/quality/governor.ts`) moves along the ladder: the tiers in order, each from its sharpest resolution down to its least sharp.
  - It counts only the frames drawn at full rate in the plaza view: not at a table, where the strip is smaller and capped, not while the camera moves, and not in the 2 s after a load, the late textures, a resize, a view change, a pause, the page showing again or a step of its own.
  - It judges each 2 s window by its mean frame rate. An interval between two frames counts as 500 ms at most, so a stall weighs as one slow frame.
  - Under 27 fps, it steps one rung down: 90% of § 6's 30 fps, so that a screen at 30 Hz that drops a frame now and then still holds.
  - At 45 fps or more for 15 s straight, it steps one rung up. A rung it climbed back to and then had to leave is never climbed to again in that plaza, so it never flips between two rungs.
  - The target is the same on every device. A higher one on computers was left out: a power-saving mode, such as Safari's Low Power Mode, holds a fast machine at 30 fps, and frame times alone can't tell that from a slow GPU.
  - Under 27 fps on the last rung, the low tier at 1×, the plaza says it's too slow, once. In the plaza view, the client stops it and shows the 2D plaza, with a note that the 3D one was too slow and "Show the 3D plaza". At a table, it hides the strip as "Hide plaza" does, with the same note. Shown again, it goes on from the low tier at 1× and never hides itself again.
  - In headless Chromium's software renderer, started on the high tier, it stepped to the low one at 1× in about 8 s at 1280×720, and the plaza hid itself at about 12 s; on a phone's screen at 3×, it stepped through each resolution and tier and held at the low tier at 1.25× [M]. Now that the plaza starts there on the low tier (below), at 1280×720 it hides itself about 4 s after its first frame, and on the phone's screen it holds at the low tier at 1.25× [M].
- **The graphics setting:** Automatic (the governor, and the default), High, Medium, Low and Off.
  - A fixed tier holds that tier, and the governor still steps its resolution within it. Only Low, whose last rung is the ladder's, can hide itself.
  - Off shows the 2D plaza and disposes of the 3D one, which then draws nothing, and turning it back on loads it again. With Off saved, a load never fetches the 3D plaza's code.
  - The device remembers it (`Platform.storage`, key `graphics`), and any other value found there counts as Automatic.
  - A gear in the screen's bar opens it: radio buttons that a finger, a mouse, the keyboard (Tab, the arrows, Space, Escape) and a controller (the d-pad, A, B) all pick from.
  - The test build's readout shows the tier and the pixel ratio.
- **A device that runs hot** (`Platform.thermal`, § 3.1) [P]:
  - While the thermal state is serious or critical, the client caps the plaza at the low tier (`Plaza.capTier`). It drops there at once, from any tier, and the governor keeps to the low tier's resolutions. A fixed High or Medium holds the low tier too while the cap lasts.
  - At nominal or fair, or with the state unknown, the cap lifts, and the plaza climbs back only as the governor's rule allows: at 45 fps or more for 15 s per rung.
  - The client follows the state for as long as it drives a 3D plaza, hidden for being too slow included, and stops once the plaza is let go: disposed of, turned off or replaced by the 2D plaza.
- **During a game:**
  - with the strip visible, a gentle idle animation keeps it alive, rendered at a capped rate: 30 fps on phones, 60 on PC [P]. It never looks frozen;
  - a cap is the screen's refresh rate divided by the whole number that brings it closest to the target, with ties going to the higher rate:
    - on phones (target 30), 30 fps on 60, 90 and 120 Hz screens;
    - on PC (target 60), 60 fps on 60 and 120 Hz, 72 on 144 Hz, and 55 on 165 Hz.

    Rendering every n-th refresh keeps frames at even intervals, while skipping an uneven share of refreshes shows as stutter [I];
  - the refresh rate is the median of the recent intervals between refreshes. A measured rate wobbles around the screen's, so two rates within 1 fps of being equally close count as a tie: otherwise a 144 Hz screen would flip between 72 and 48 fps;
  - with the plaza hidden, it renders nothing [M: 0 WebGL frames in Discord].
- **Software rendering** (the device draws without its graphics card, as Discord does with hardware acceleration off):
  - It's detected by the renderer's name (SwiftShader, Microsoft Basic Render Driver, llvmpipe…) and by asking for a context with `failIfMajorPerformanceCaveat`, and the plaza reports it (`software`, § 3.4). Both checks are needed: Chrome's SwiftShader is caught by its name only [M: locally, and in headless Chromium].
  - On automatic, the plaza starts on the low tier, at its sharpest, rather than step down to it through slow frames, and the governor goes on from there [M: headless Chromium]. A tier the player picked holds as it would anywhere. It's where the plaza starts, not a cap, so a device running hot caps it apart, and lifting that cap leaves this start alone.
  - The player gets a one-time, dismissible notice with the platform's hardware acceleration help (§ 3.1), so it names Discord's steps in Discord and the browser's in a browser [M: headless Chromium]:
    - It shows under the screen's bar once the 3D plaza has drawn, over it, and over the 2D plaza if the 3D one hides itself for being too slow, which the notice explains: the 2D plaza then starts below it. It doesn't show over a 2D plaza for any other reason: no WebGL2, the setting at Off, or a context lost for good.
    - At a table it hides, since it would cover the strip or the panel, and it shows again back in the plaza until it's dismissed.
    - It never takes the focus, and screen readers read it as a status.
    - Only its button dismisses it, by touch, mouse, Enter, Space or a controller's A. Escape and B go back elsewhere, and a notice shown once mustn't go for good on a key pressed for something else.
    - Dismissed, it's remembered on the device through the platform's storage, and never shows again there. Where the device can't store it, it's dismissed until the page loads again.
  - The CSP check draws the 3D plaza with SwiftShader, whatever the machine has, and fails unless its first frame is on the low tier and the notice shows.
- **3D portraits** are images, rendered once per character on each page, not live 3D, and drawn flat where the 3D plaza can't draw on the graphics card (§ 3.10). The chosen character is kept in the player's profile, as the API's `character`.
- **Without WebGL2, or if 3D fails,** the plaza falls back to a 2D view and the games keep working:
  - The client shows the 2D plaza when the device has no WebGL2, when the 3D plaza's code fails to load or `createPlaza` rejects, and when its context is lost for good (§ 3.4). A plaza that drew is let go and disposed of.
  - The 2D plaza is HTML and CSS in the plaza's dusk colors, under its papel picado: the plaza's name, a note on why it's flat, and the tables as big buttons. The note says the 3D plaza isn't available on the device, or that it's turned off or was too slow, and then "Show the 3D plaza" brings it back.
  - A table opens the same table view as in 3D, with no strip: its panel fills the screen, and there's no plaza to hide. Back returns to the 2D plaza. In a room, the others see the player sit there and stand up again (§ 3.7). Every step works by touch, mouse, keyboard and controller.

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

### 7.1 Inside Discord (2026-11-06)

A throwaway build ran as a Discord Activity. It had the cozy look on its technical diet, 36 avatars (30 walking and 6 at the table), and a fixed sequence of scenes. Some scenes were skipped on some devices, but the heaviest one, the whole plaza, was measured on all of them [M]:

| Device | Whole plaza | Table | In-game strip | Reveal |
|---|---|---|---|---|
| Samsung Galaxy A24 (Mali-G57 MC2, 4 GB, 90 Hz), Discord Android, 2× resolution | 80 fps (1% low 45) | 85 | – | 62 |
| Samsung Galaxy S25 Ultra (Adreno 830), Discord Android | 60 | – | 60 while moving | 60 |
| PC, GeForce RTX 5070 Ti, Discord desktop, 144 Hz | 144 | 144 | 143 | 144 |
| PC, Radeon RX 6700 XT, Discord desktop, 60 Hz | 60 | – | 60 while moving | 60 |
| PC with Discord's hardware acceleration off (software rendering) | 24 | 24 | 61 | 27 |

- **No frame took over 50 ms on any device with a GPU,** and no WebGL context was lost.
- **The first frame came 1.2–3.5 s after launch.** About 290 KB downloaded before it: Three.js, the scene and Discord's SDK.
- **The S25 Ultra stayed at 60 fps** although its screen goes to 120 Hz. The A24 passed 60 inside Discord, so Discord itself doesn't cap. The likely cause is the phone's adaptive refresh rate, which drops when nothing is touched [I].
- **On the S25 Ultra (device pixel ratio 4.25), the 3D looked blurry at 1× and sharp at 2×.**
- **Not tested:**
  - Discord on iOS: the current Discord no longer installs on iOS 15, so an iPhone 7 plays in the browser, where § 7 applies;
  - the software-rendering notice inside Discord.

### 7.2 The room's members (2026-11-08)

The test build's members walking, steering, sitting and going away, with their names over them, in headless Chromium on a desktop PC (Ryzen 7 9800X3D), which paces its frames at 60 fps. Its integrated GPU is the processor's own Radeon, with 2 compute units, which Chromium was told to draw on (`--force_low_power_gpu`): the nearest this PC has to a PC without a dedicated GPU, and not the reference one. Each load settled for 10 s, then the plaza's frames were counted for 10 s, in two runs [M]:

| Load | The player alone | 12 members | 12 members and 18 walkers |
|---|---|---|---|
| Integrated GPU, 1920×1080, Automatic (High, 1×) | 60 fps | 60 | 60 |
| Integrated GPU, a phone's screen (390×844 at 3×), Automatic (High, 2×) | 60 | 60 | 60 |
| Integrated GPU, 3840×2160, High held | 42 | 35 (1% low 30) | 33 |
| SwiftShader, the CPU, a phone's screen, Automatic | 33 (Low, 1.25×) | 33–35 (Low, 1×) | 35–37 (Low, 1×) |
| SwiftShader, 1280×720, Medium held | 17 | 13 | 13 |

- **Each frame's work on the main thread,** the crowd, the members, the names and three.js's draw calls, went from 0.30 ms with the player alone to 0.40 ms with 12 members and 0.55 ms with 30 avatars, on this PC's processor.
- **At the low tier,** which draws 12 avatars, the 12th member wasn't drawn, and their name didn't show.
- **On the CPU at 1280×720,** the plaza starts on the low tier and hides itself anyway (§ 5): Medium was held only to see what the members cost there.
- **No CSP violation, console error or uncaught exception,** under Discord's CSP, with the names shown.
- **Not tested:** the reference devices (an old iPhone, a low-end Android tablet, a PC without a dedicated GPU), Discord on any device, and members fed by a real room.

### 7.3 A full room (2026-11-08)

A full room of 12, the player and 11 others, fed to the client as the room's own messages through the real room connection and the plaza's wiring to the room (§ 3.7), plus the test build's 18 walkers: 30 avatars. The same PC, browser and settings as § 7.2 [M]:

| Load | A full room and 18 walkers |
|---|---|
| Integrated GPU, 1920×1080, Automatic | 60 fps |
| Integrated GPU, a phone's screen, Automatic | 60 |
| Integrated GPU, 3840×2160, High held | 32–33 |
| SwiftShader, the CPU, a phone's screen, Automatic (the low tier) | 30–34 |
| SwiftShader, 1280×720, Medium held | 11–12 |

- **On the GPU,** 60 fps held even with all 11 others steered at once, about 40 walks a second in all.
- **The room's messages** took 0.1–0.4 ms of the main thread a second.
- **On the CPU,** one run of the full room had stalls that weren't explained, one of them partly while a message was handled; a third run had none, and its slowest message took 8 ms.
- **Not tested:** the reference devices, Discord on any device, and a real room of 12 (the real rooms tried had 3 members).

### 7.4 Portraits (2026-11-08)

The test build, served under Discord's CSP, in headless Chromium on the PC of § 7.2, with the server's API and the room's socket faked in the page: a player whose avatar is their character's portrait, in the bar from the start, then a room of 12 whose 11 others each wear a character of their own, whose portraits render as the room's panel shows them. On the PC's dedicated GPU (a GeForce RTX 5070 Ti), on its integrated one as in § 7.2, without WebGL2, and on the CPU with SwiftShader. The main thread's tasks come from Chromium's trace, and the frames from the page's own [M]:

| Setup | Portraits | Each portrait's work on the main thread | Frames over 25 ms while the room's 11 rendered |
|---|---|---|---|
| Dedicated GPU, 1280×720 | 3D | 0.2–1.1 ms | 0 of 47 |
| Dedicated GPU, a phone's screen (390×844 at 3×) | 3D | 0.4–1.1 ms | 0 of 47 |
| Integrated GPU, 1920×1080 | 3D | 0.3–2.3 ms | 0 of 57 |
| Integrated GPU, a phone's screen | 3D | 0.3–1.2 ms | 0 of 58 |
| No WebGL2, a phone's screen (the 2D plaza) | flat | 0.8–2.3 ms | 0 of 37 |
| SwiftShader, the CPU, a phone's screen | flat | 1.1–4.4 ms | as many as with presets instead |

- **On the GPU,** the plaza held 60 fps while they rendered, every frame 16.7 ms after the last, as in the 2.5 s before the room.
- **The first screen:** the bar's portrait started 18–155 ms after the 3D plaza's first frame, never before it, and without WebGL2, after the first screen's first frame, as the 2D plaza showed.
- **On the CPU,** the room's 11 others, drawn in the plaza, took it from 60 fps to about 20–30 whether they wore portraits or presets: the flat portraits changed nothing that could be told apart.
- **No console error, warning or uncaught exception,** under Discord's CSP.
- **Choosing "My character"** on the account screen sent the room `room.set_avatar` with the portrait's key, and the bar and the room's panel showed the portrait.
- **Not tested:** the reference devices; Discord on any device, including whether its own CSP takes the portraits' `blob:` images, as the app's copy of it does; Safari, which has no `requestIdleCallback`; and a real room.

### 7.5 The strip's cues, with 12 at the table (2026-11-08)

The test build, built locally in its mode with its 18 walkers, and served under Discord's CSP, with a room of 12 faked in the page: the player and 11 bots in an Impostor game, whose room's socket the test played, at the Impostor's table, where 6 sit and 6 stand by: 30 avatars. In headless Chromium on the PC of § 7.2, drawing through Direct3D 11 on its integrated Radeon (2 compute units) or on its GeForce RTX 5070 Ti, at 60 Hz. Each load settled for 5 s, then the plaza's frames were counted for 10 s, and the main thread's time in its frame callbacks was summed, per frame drawn [M]:

| Load | No cues | Whose turn, a new one each second | All 12 pointing, each re-pointing and reacting each second | The votes revealed, all 12 pointing |
|---|---|---|---|---|
| Integrated GPU, 1920×1080: the strip capped at 60 fps, High, 1× | 60 fps, 0.81 ms | 60, 0.80 ms | 60, 0.64 ms | 60, 0.65 ms |
| Integrated GPU, a phone's screen (390×844 at 3×): capped at 30, High, 2× | 30, 0.83 | 30, 0.66 | 30, 0.65 | 30, 0.55 |
| RTX 5070 Ti, 1920×1080 | 60, 0.53 | 60, 0.52 | 60, 0.46 | 60, 0.58 |
| RTX 5070 Ti, a phone's screen | 30, 0.67 | 30, 0.73 | 30, 0.76 | 30, 0.76 |

- **The strip held its cap in every load,** and the plaza its tier.
- **The cues cost nothing measurable:** the main thread's time per frame moved as much from one load to the next without them. With them, no frame's callbacks took over 1.5 ms.
- **No CSP violation, console error or uncaught exception.**
- **Not tested:** the reference devices, Discord on any device, a real room of 12, and drawing on the CPU.
