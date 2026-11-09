// What the room's news brings from one screen to the next, which the sounds, the strip's cues and
// the round's moment follow: a phase that comes in anew, as each round's writing, each but's rating
// and its reveal, the round's result and the game's end. The same one coming back, as the room opens
// again, or with its view changed, as who has written or guessed, brings nothing new.
import type { RateGame } from '@partydita/protocol';
import { enterOf } from './header';

/** Whether `now` comes in anew after `before`: another phase, round or but on screen. */
export function entered(before: RateGame, now: RateGame): boolean {
	return enterOf(before) !== enterOf(now);
}
