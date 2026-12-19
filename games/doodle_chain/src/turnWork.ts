// A turn's work as the screen sends it: a phrase or a description goes as its words, a drawing as
// its base64, each as the game's draft and its "Listo".
import { doodleDone, doodleDraft, type DoodleWork } from '@partydita/protocol';
import type { Play } from './play';
import { createWork, type Work } from './work';

/** The work of a turn whose work is words (`text`) or a drawing. */
export function turnWorkOf(play: Play, kind: 'text' | 'drawing'): Work {
	const work = (wire: string): DoodleWork => (kind === 'text' ? { text: wire } : { drawing: wire });
	return createWork({
		draft: (turn, wire) => play.act(doodleDraft(turn, work(wire))),
		done: (turn, wire) => play.send('done', doodleDone(turn, work(wire))),
		clock: play.clock,
		timers: play.timers,
	});
}

/** What "Listo" offers: to deliver, or to change what's in, and whether it has anything new. */
export interface Deliverable {
	/** The room counts the player among who delivered. */
	readonly isIn: boolean;
	/** There's work ready that isn't what this screen delivered. */
	readonly news: boolean;
}

/** "Listo" for work `wire`, `ready` to go, by what the room counts and what this screen delivered. */
export function deliverableOf({
	wire,
	ready,
	delivered,
	isIn,
}: {
	readonly wire: string;
	readonly ready: boolean;
	readonly delivered: string | null;
	readonly isIn: boolean;
}): Deliverable {
	return { isIn, news: ready && !(isIn && wire === delivered) };
}

/** Whether "Listo" may go now: something new, the room live, nothing on its way, time left. */
export function mayDeliver({
	deliverable,
	live,
	sending,
	ended,
}: {
	readonly deliverable: Deliverable;
	readonly live: boolean;
	readonly sending: boolean;
	readonly ended: boolean;
}): boolean {
	return deliverable.news && live && !sending && !ended;
}
