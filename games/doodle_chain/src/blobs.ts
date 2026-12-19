// The drawings the room keeps, asked for by their blob id as the screen needs each one, once each
// for as long as the game's screen stays: a drawing never changes once written. One the room
// didn't give, as one asked for a moment early, is asked for again the next time it's needed.
import type { ActionOutcome } from '@partydita/game-kit';
import type { Drawing } from '@partydita/game-kit/draw/drawing';
import { fromWire } from './wire';

export interface Blobs {
	/** The drawing with blob id `id`, or undefined where the room didn't give one this app reads. */
	get(id: string): Promise<Drawing | undefined>;
}

/** The drawings, read with `read`, which asks the room for one blob (`readBlob`). */
export function createBlobs(read: (id: string) => Promise<ActionOutcome>): Blobs {
	const kept = new Map<string, Promise<Drawing | undefined>>();
	return {
		get(id) {
			const known = kept.get(id);
			if (known) return known;
			const asked = read(id).then((outcome) => {
				const drawing =
					outcome.ok && outcome.answer.t === 'blob' ? fromWire(outcome.answer.value) : undefined;
				if (drawing === undefined) kept.delete(id);
				return drawing;
			});
			kept.set(id, asked);
			return asked;
		},
	};
}
