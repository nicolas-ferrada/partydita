// Which gesture a character's preview plays, and how far in it is: one asked for plays once, from
// when it's asked, and asked again, by a key of its own, it plays over from the start.
import { GESTURE_SECONDS } from '@partydita/plaza/gestures';
import type { PlazaGesture } from '@partydita/protocol';

/** A gesture the preview plays: which, the key it was asked with, and since when. */
export interface GesturePlay {
	readonly gesture: PlazaGesture;
	readonly key: number;
	/** When it was asked, in milliseconds, on the page's clock. */
	readonly since: number;
}

/**
 * What plays once `gesture` is asked with `key` at `now`, after `playing`: the same gesture with the
 * same key goes on as it was, another gesture or another key plays from the start, and none asked
 * leaves the one under way to end.
 */
export function nextPlay(
	playing: GesturePlay | null,
	gesture: PlazaGesture | null,
	key: number,
	now: number,
): GesturePlay | null {
	if (gesture === null) return playing;
	if (playing?.gesture === gesture && playing.key === key) return playing;
	return { gesture, key, since: now };
}

/** How far into `play` it is at `now`, in seconds, or null once it's over or when none plays. */
export function playAge(play: GesturePlay | null, now: number): number | null {
	if (play === null) return null;
	const age = Math.max(0, (now - play.since) / 1000);
	return age < GESTURE_SECONDS ? age : null;
}
