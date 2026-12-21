# Product

## What it is

**Partydita** is a pack of short, phase-based games for groups of friends. It is played as a Discord Activity, in the browser and in apps, with cross-play: friends on different platforms play in the same room. Voice is Discord's, when there is any, and no game depends on it.

## Motto: works everywhere

It is the heart of the product. Partydita has to run on:

- **Platforms:**
  - Discord on desktop, in the browser, on Android and on iPhone;
  - the browser;
  - the Android and iOS apps;
  - Steam, starting with Windows and then Steam Deck.
- **Devices:**
  - low-end phones and tablets;
  - old iPhones, with iOS 15 or newer;
  - PCs without a dedicated GPU.

When something flashy clashes with running on more devices, running wins. The flashy parts are added through quality levels, never as a requirement.

## The plaza

- **Every room is a plaza.** Players appear as avatars, walk on the ground and sit at a table to play.
- **A player is always in a room** (`decisions.md`, 2026-11-19, "Always in a room"). Opening the app with no link puts them in a public room in their language, where players who come alone meet, which the server picks, the same one on a reload or in a second tab while they're in it (2026-11-20, "A player who arrives alone enters a public room"). A new player who pressed "Play" on the entry sits at its table in that press, and its countdown starts with no other press; anyone else lands in its plaza (2026-12-21, "The entry's Play sits the player at the public room's table"). With streamer mode on, or opened for the Daily Trivia, they start in their own room, which they host, the same one on a reload or in a second tab while nobody else is in it; inside Discord, it's the call's room. Leaving a room takes them back to their own, or to the call's in Discord, and Leave only shows where it leads somewhere new: from a public room, always. There is no plaza with no room and no "Create a room": inviting friends is the way to play together. Where no room can come, the app says why and offers to try again.
- **The plaza comes first.** It fills the screen, and Play sits the player at the table, with Invite, which brings friends into the room in one press, and their profile beside it: in a bar at the foot on a phone, at the screen's bottom corners on a computer. The room's chip at the top opens the room: who's in it, its code and Leave. The settings sit behind a gear in a corner (`decisions.md`, 2026-11-12, "The plaza comes first", and 2026-11-19, "One Invite: the bar's Friends becomes Invite, and the room's chip opens the room").
- **It has a table and a stage.** The table, in the middle of the plaza, launches every game, and the stage is for live events.
- **The plaza serves the table.** Partydita is a pack of party games with a plaza around them, not a social world with games in it: the plaza is where the group gathers, waits, reacts and shows its characters, and playing stays one press away (`decisions.md`, 2026-11-12, "The plaza serves the table").
- **Next,** first what brings a group back to the table (`decisions.md`, 2026-11-10, 2026-11-11 and 2026-11-12), much of it on `dev` before the switch, as Threshold 13 (`plan.md`):
  - the night's awards on the stage, and a weekly night there, open to everyone;
  - a postcard of the night, and everything shared carrying a way back in;
  - the table dresses for the game it plays, and nobody moves to change games;
  - the plaza dressed for each season's festivities;
  - gestures and quick phrases, and toys with no rules, starting with a ball and a piñata;
  - who is speaking on the call, shown at the table while playing (2026-11-08, "Who's speaking on the call waits");
  - **only if play shows they're wanted:** fair stalls with short games, and the players' houses, which they decorate and others can visit, if the ball and the piñata keep players in the plaza. Meeting more people came sooner: a player who arrives alone enters a public room (2026-11-20).
- **Style: cozy.**
  - Round, pastel characters with an ink outline and one accessory each.
  - A Latin American plaza with painted facades, papel picado and warm dusk light.
  - It has to read well on a phone screen.
  - The interface around it has one theme, a festive dusk: a violet sky with bright colors over it, and Play in mango yellow (`decisions.md`, 2026-11-12, "One theme: Mango").

## The games

- **They are 2D** and launched from the plaza.
- **While playing, the plaza shows beside the game:** on a computer, the plaza is a column at the left, framing the table, and the game fills the rest; on a phone, the plaza is a strip on top.
  - the table with the players, who point at whoever they voted for and react;
  - the game takes the rest of the screen, under the strip or beside the column;
  - while it shows, it is always gently alive, never frozen;
  - on every platform the plaza can be hidden, and while hidden it uses no battery;
  - if the device draws without its graphics card, the plaza switches to a lighter quality, and a one-time notice says how to turn hardware acceleration on.
- **At the end of a round,** the plaza grows to full screen for the result and shrinks back with the scoreboard. It can be skipped.
- **Each player picks their portrait:** their Discord photo, their 3D character or a preset.
- **A game's podium, and the night's table, can be shared as an image:** a phone's story with the game's name, its best three and, for the night, the award it features, drawn on the device. In a browser it goes to the share sheet or downloads; inside Discord, to Discord's own share dialog on a computer, and on a phone it shows for a screenshot. A "postcard of the night" can grow from it, in Threshold 13 (`plan.md`).
- **The rules are the same on every platform.**
- **The UI is in English and Spanish.**
  - It starts in the player's language: the one they picked on this device, else the one their platform or browser names, else English.
  - The player switches it in the settings, or on the entry, at any time, and the device remembers the pick.
  - More languages join after Threshold 10, one at a time (`decisions.md`, 2026-11-10, "How a new language joins").

## Streaming

- **Streamer mode is one switch,** in the settings, which the device remembers: the secrets that would break a game go face down into a card the streamer covers with their webcam.
- **A live room sends newcomers to its audience,** which watches and votes as one more seat, and the host picks who plays, so that a code seen on stream seats nobody.
- **Streamer mode off is the audience off:** when the room's last streamer turns it off, the audience comes into the room as players, as many as fit, and the rest as places free up. The streamer is warned first, with how many are watching (`decisions.md`, 2026-11-18, "Streamer mode off brings the audience into the room, warned first").

## The Daily Trivia

- **Five questions a day, the same for everyone,** and one try per player per day. Each question is read alone for a moment, then its four options open with the time to answer; the result says how many were right, the points and the streak of days played in a row, and what the play gave toward the player's level.
- **It's played alone, from the plaza, full screen:** its card shows on the room's panel while the room waits for players, as for a player alone in their own room, and in a public room's lobby, with others in it too, while the server has one today. It's not a room game: no table, no strip, and nothing changes for the others.
- **Coming back the same day,** the card shows how the day's play went, or how far one left halfway got, with a way to go on; the result adds the player's stats over every day, each question with its answer, and when the next one comes. Leaving mid-question costs that question, so the app asks first.
- **It's the server's:** the day, the questions, what counts and every point. Where the server has none, the app shows nothing of it.
