// A gesture picked in the Shop as its preview plays it (`previewGesture.ts`): each pick plays from
// its start, the same gesture's again too, and nothing else the player does starts it again.
import { describe, expect, it } from 'vitest';
import { nextPlay, playAge } from './previewGesture';
import { firstPick, pickGesture, type GesturePick } from './shopGesture';

const SECOND = 1000;

/** What the preview plays as `pick` reaches it at `now`, after `playing`. */
const played = (playing: ReturnType<typeof nextPlay>, pick: GesturePick, now: number) =>
	nextPlay(playing, pick.gesture, pick.key, now);

describe('a gesture picked in the Shop', () => {
	it('plays nothing until one is picked, and plays one picked from its start', () => {
		const opened = firstPick();
		expect(played(null, opened, 0)).toBeNull();
		const bow = pickGesture(opened, 'bow');
		const play = played(null, bow, 2 * SECOND);
		expect(play).toMatchObject({ gesture: 'bow' });
		expect(playAge(play, 2 * SECOND)).toBe(0);
	});

	it('plays the same one again from its start when it’s picked again', () => {
		const bow = pickGesture(firstPick(), 'bow');
		const first = played(null, bow, 0);
		const again = played(first, pickGesture(bow, 'bow'), SECOND);
		expect(again).not.toBe(first);
		expect(playAge(again, SECOND)).toBe(0);
	});

	it('plays another one picked mid-play from its start', () => {
		const bow = pickGesture(firstPick(), 'bow');
		const first = played(null, bow, 0);
		const cumbia = played(first, pickGesture(bow, 'cumbia'), SECOND / 2);
		expect(cumbia).toMatchObject({ gesture: 'cumbia', since: SECOND / 2 });
	});

	it('goes on as it was while nothing is picked, as the tab or the look changes', () => {
		const bow = pickGesture(firstPick(), 'bow');
		const first = played(null, bow, 0);
		expect(played(first, bow, SECOND)).toBe(first);
	});

	it('plays the one the Shop opens with as it shows', () => {
		const play = played(null, firstPick('cumbia'), 0);
		expect(play).toMatchObject({ gesture: 'cumbia' });
		expect(playAge(play, 0)).toBe(0);
	});

	it('plays the one the Shop opened with again from its start when it’s picked again', () => {
		const opened = firstPick('cumbia');
		const first = played(null, opened, 0);
		const again = played(first, pickGesture(opened, 'cumbia'), SECOND);
		expect(again).not.toBe(first);
		expect(playAge(again, SECOND)).toBe(0);
	});
});
