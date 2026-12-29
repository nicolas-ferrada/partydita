// What the host does from either of their screens, and what to say when the event didn't take it. A
// second press of the same thing waits for the first's answer, and nothing else does: with a slow
// signal, starting right after another press still starts. An event that moved on meanwhile, as when its clock did it first, needs no words: the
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
	/** The next step is on its way: another press of it does nothing. */
	readonly moving: boolean;
	/** Holding the answers, or letting them go, is on its way. */
	readonly holding: boolean;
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
	let going = $state.raw<readonly string[]>([]);
	let note = $state<PlainKey | null>(null);

	/** Asks the event for one thing, which `what` names apart from the others. */
	async function ask(what: string, action: EventAction): Promise<void> {
		if (going.includes(what)) return;
		going = [...going, what];
		note = null;
		const outcome = await connection.act(action);
		going = going.filter((other) => other !== what);
		if (outcome === 'taken') return;
		if (outcome !== 'lost' && PASSED.includes(outcome.refused)) return;
		note = outcome !== 'lost' && outcome.refused === 'no_guests' ? 'noGuests' : 'notTaken';
	}

	return {
		get moving() {
			return going.includes('next');
		},
		get holding() {
			return going.includes('hold');
		},
		get note() {
			return note;
		},
		next: (view) => void ask('next', nextInEvent(view)),
		hold: (on) => void ask('hold', holdEvent(on)),
		remove: (id) => void ask(`remove ${id}`, removeFromEvent(id)),
		again: () => void ask('again', playEventAgain()),
	};
}
