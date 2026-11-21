# Sounds

The games' sound effects, in `packages/game-kit/src/sounds/`, and the room's, in `apps/client/src/sound/`: the production client's own files, so that the games and the room sound as they do there. Every one is in the public domain under **CC0 1.0** (https://creativecommons.org/publicdomain/zero/1.0/): all but one are from Kenney's packs (https://www.kenney.nl), and `your_turn.mp3` was made for the production client and dedicated to the public domain under the same license.

The plaza's stunts' sounds, in `packages/plaza/src/stunts/sounds/`, and the fanfare of the entrance of one of Partydita's team, in `packages/plaza/src/entrance/`, were made for this app: synthesized from sine tones and noise, so that they go together, and under the repo's own license (`LICENSE`).

Each was converted to mono MP3, which every browser decodes, Safari on an iPhone included, at 44.1 kHz and 96 kbps, as the others are, with its leading silence trimmed and its peak normalized to −3 dB. Each plays at the player's volume, except where it has its own gain under it (`SOUND_GAINS`, in `packages/game-kit/src/sound.ts`, each of the stunts', in `packages/plaza/src/stunts/stunts.ts`, and the fanfare's, in `packages/plaza/src/entrance/entrance.ts`).

| File | Plays | Source | License |
|---|---|---|---|
| `tap.mp3` | a clue comes | Kenney, [Interface Sounds](https://kenney.nl/assets/interface-sounds): `select_001` | CC0 1.0 |
| `correct.mp3` | a verdict that's good news for the player's side | Kenney, [Interface Sounds](https://kenney.nl/assets/interface-sounds): `confirmation_002` | CC0 1.0 |
| `wrong.mp3` | a verdict that's bad news for the player's side | Kenney, [Interface Sounds](https://kenney.nl/assets/interface-sounds): `error_004` | CC0 1.0 |
| `tick.mp3` | each of a phase's last seconds, while it waits on the player | Kenney, [Interface Sounds](https://kenney.nl/assets/interface-sounds): `tick_002` | CC0 1.0 |
| `reveal.mp3` | a new phase | Kenney, [Interface Sounds](https://kenney.nl/assets/interface-sounds): `maximize_006` | CC0 1.0 |
| `vote.mp3` | a vote cast, and the votes' result | Kenney, [Interface Sounds](https://kenney.nl/assets/interface-sounds): `drop_001` | CC0 1.0 |
| `flip.mp3` | the roles dealt | Kenney, [Casino Audio](https://kenney.nl/assets/casino-audio): `card-place-1` | CC0 1.0 |
| `round_win.mp3` | a round the player scored | Kenney, [Music Jingles](https://kenney.nl/assets/music-jingles): `jingles_HIT10` | CC0 1.0 |
| `game_win.mp3` | a game the player won | Kenney, [Music Jingles](https://kenney.nl/assets/music-jingles): `jingles_HIT11` | CC0 1.0 |
| `basta.mp3` | a round stopped with ¡Basta! | Kenney, [Interface Sounds](https://kenney.nl/assets/interface-sounds): `bong_001` | CC0 1.0 |
| `pop.mp3` | a soft landing, as a draw's, quieter than the rest | Kenney, [Interface Sounds](https://kenney.nl/assets/interface-sounds): `drop_002` | CC0 1.0 |
| `lose.mp3` | a loss, as a balloon that popped | Kenney, [Music Jingles](https://kenney.nl/assets/music-jingles): `jingles_PIZZI14` | CC0 1.0 |
| `your_turn.mp3` | the turn becoming the player's | The production client's own: two rising notes, G and D, 0.55 s, sine tones with an exponential decay, generated with FFmpeg | CC0 1.0 |
| `deal.mp3` | a card dealt | Kenney, [Casino Audio](https://kenney.nl/assets/casino-audio): `card-slide-1` | CC0 1.0 |
| `blackjack.mp3` | a 21 on the deal | Kenney, [Music Jingles](https://kenney.nl/assets/music-jingles): `jingles_HIT15` | CC0 1.0 |
| `join.mp3`, in `apps/client/src/sound/` | someone else joins the room, while no game runs | Kenney, [Interface Sounds](https://kenney.nl/assets/interface-sounds): `pluck_001` | CC0 1.0 |
| `whoosh.mp3`, in `packages/plaza/src/stunts/sounds/` | a stunt flings someone off, launched or blown back, or throws a pie, or every other tomato of a volley | made for the app: noise through a band-pass sweeping up from 350 Hz to 3 kHz, swelling and falling away, 0.5 s | `LICENSE` |
| `splash.mp3`, there too | a launch lands in the fountain | made for the app: a burst of low-passed noise, then a few quick rising sine blips as bubbles, 0.8 s | `LICENSE` |
| `thud.mp3`, there too | someone lands on their feet, back where they were, or on their back | made for the app: a sine dropping from 155 to 45 Hz, with a soft knock of low-passed noise, 0.3 s | `LICENSE` |
| `zap.mp3`, there too | someone is scorched | made for the app: a wobbling square wave at about 100 Hz under bright clicks of noise, dying away, 0.6 s | `LICENSE` |
| `whistle.mp3`, there too | a balloon lifts someone | made for the app: a sine gliding up from 520 Hz to 1.5 kHz with a little vibrato and breath, a slide whistle, 0.8 s | `LICENSE` |
| `boing.mp3`, there too | someone goes dizzy, or a spring throws someone out of their pouf | made for the app: a sine at about 170 Hz wobbling fast and dying down, with its overtones, 0.7 s | `LICENSE` |
| `splat.mp3`, there too | a pie hits someone in the face, or each tomato of a volley hits them | made for the app: a slap of low-passed noise, a squelch of noise through a band-pass sweeping down from 1.85 kHz to 350 Hz, a sine thumping down from 150 to 55 Hz under it, and a few wet crackles, 0.45 s | `LICENSE` |
| `chirp.mp3`, there too | a cricket chirps, three times, while someone is alone with the crickets | made for the app: two chirps of four quick pulses of a sine at about 4.6 kHz gliding a little down, with a faint overtone and a soft echo, 0.6 s | `LICENSE` |
| `rustle.mp3`, there too | a tumbleweed rolls past someone alone with the crickets | made for the app: noise through a band-pass round 3.5 kHz, swelling as it rolls by and louder as it lands from each of three hops, with sparse crackles, 1.5 s | `LICENSE` |
| `fall.mp3`, there too | a watermelon falls on someone's head | made for the app: a sine gliding down from about 1.9 kHz to 520 Hz with a little vibrato and breath, louder as it comes, 0.52 s | `LICENSE` |
| `bonk.mp3`, there too | the watermelon hits their head | made for the app: two sines, round 190 and 470 Hz, dropping a little and dying fast, over a soft click of low-passed noise, 0.28 s | `LICENSE` |
| `crack.mp3`, there too | the watermelon splits | made for the app: a snap of band-passed noise, then a squelch through a band-pass sweeping down from 1.6 kHz to 400 Hz, with a few wet drips, 0.4 s | `LICENSE` |
| `fanfare.mp3`, in `packages/plaza/src/entrance/` | one of Partydita's team first comes into the room, as the beam lands on them | made for the app: four notes of a brassy tone, each a sine with eight overtones, rising from G to C and E, 0.11 s each, then a C major chord held under its high G with a little vibrato, 1.25 s | `LICENSE` |

These are all of the production client's effects, the stunts' and the fanfare. A new one comes with its row in this table.
