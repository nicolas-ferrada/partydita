// What the host does from either of their screens, one thing at a time, and what to say when the event
// didn't take it. An event that moved on meanwhile, as when its clock did it first, needs no words: the
// screen shows it.
import {
	holdEvent,
	nextInEvent,
	playEventAgain,
	removeFromEvent,
	type EventAction,
	type EventView,
} from '@partydita/protocol';
import type { EventConnection } from './connection';
import type { PlainKey } from './texts';

/** The refusals that say only that the event went on first. */
const PASSED: readonly string[] = ['stale', 'wrong_phase', 'too_late', 'unknown_guest'];

export interface Hosting {
	/** Something is on its way: another press does nothing. */
	readonly busy: boolean;
	/** What to say of the last press, or null. */
	readonly note: PlainKey | null;
	next(view: EventView): void;
	hold(on: boolean): void;
	remove(id: string): void;
	again(): void;
}

/** What the button that moves the event on says, by where it stands. Null once it's over. */
export function nextLabel({ phase, index, total }: EventView): PlainKey | null {
	switch (phase) {
		case 'lobby':
			return 'start';
		case 'question':
			return 'close';
		case 'reveal':
			return index === total - 1 ? 'results' : 'next';
		case 'over':
			return null;
	}
}

export function createHosting(connection: EventConnection): Hosting {
	let busy = $state(false);
	let note = $state<PlainKey | null>(null);

	async function ask(action: EventAction): Promise<void> {
		if (busy) return;
		busy = true;
		note = null;
		const outcome = await connection.act(action);
		busy = false;
		if (outcome === 'taken') return;
		if (outcome !== 'lost' && PASSED.includes(outcome.refused)) return;
		note = outcome !== 'lost' && outcome.refused === 'no_guests' ? 'noGuests' : 'notTaken';
	}

	return {
		get busy() {
			return busy;
		},
		get note() {
			return note;
		},
		next: (view) => void ask(nextInEvent(view)),
		hold: (on) => void ask(holdEvent(on)),
		remove: (id) => void ask(removeFromEvent(id)),
		again: () => void ask(playEventAgain()),
	};
}
