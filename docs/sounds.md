# Sounds

The games' sound effects, in `packages/game-kit/src/sounds/`, and the room's, in `apps/client/src/sound/`: the production client's own files, so that the games and the room sound as they do there. Every one is in the public domain under **CC0 1.0** (https://creativecommons.org/publicdomain/zero/1.0/): all but one are from Kenney's packs (https://www.kenney.nl), and `your_turn.mp3` was made for the production client and dedicated to the public domain under the same license.

Each was converted to mono MP3, which every browser decodes, Safari on an iPhone included, with its leading silence trimmed and its peak normalized to −3 dB. Each plays at the player's volume, except where it has its own gain under it (`SOUND_GAINS`, in `packages/game-kit/src/sound.ts`).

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

These are all of the production client's effects. A new one comes with its row in this table.
