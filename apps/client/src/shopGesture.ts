// The gesture picked on the Shop's gestures' tab, and the key the preview plays it by: each pick,
// the same gesture's again included, plays it from its start, and nothing else does.
import type { PlazaGesture } from '@partydita/protocol';

/** The gesture picked last, none yet, and how many times one was picked. */
export interface GesturePick {
	readonly gesture: PlazaGesture | null;
	readonly key: number;
}

/** The Shop as it opens, on `gesture` where it opens with one picked, which plays as it shows. */
export const firstPick = (gesture: PlazaGesture | null = null): GesturePick => ({
	gesture,
	key: 0,
});

/** `gesture` picked after `pick`: the one the foot offers, and played again from its start. */
export function pickGesture(pick: GesturePick, gesture: PlazaGesture): GesturePick {
	return { gesture, key: pick.key + 1 };
}
