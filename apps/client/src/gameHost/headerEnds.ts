// The page's own controls at the ends of the game's header row (game-kit's `HeaderEnds`), as the way
// back: the game running lends the screen its header's places for them while it shows, and the
// screen moves them there, rather than keep them in a row of its own, where the page is laid out for
// it. Of the headers that lend theirs, as a game whose exit still plays and the one mounted after
// it, the last one's are used, and each is told whether its own are, so that the controls are in
// one place at a time.
import type { HeaderEnds, HeaderPlaces, Readable } from '@partydita/game-kit';
import { createStore } from './store';

export interface HeaderEndsPlace extends HeaderEnds {
	/** The header's places the screen puts its controls in now, or null for its own row. */
	readonly places: Readable<HeaderPlaces | null>;
	/** Whether the screen puts its controls in a header's places, where one lends them, from now on. */
	want(on: boolean): void;
}

/** A header that lends its places, and what it's told. */
interface Lender {
	readonly places: HeaderPlaces;
	readonly used: (on: boolean) => void;
	/** What it was last told, so that it's told only of a change. */
	on: boolean;
}

/** For as long as the page lives. */
export function createHeaderEnds(): HeaderEndsPlace {
	const places = createStore<HeaderPlaces | null>(null);
	// The headers that lend their places, the last one to lend them last.
	const lenders: Lender[] = [];
	let wanted = false;

	/** Tells each header whether its places are used now, and the screen which to use. */
	const settle = (): void => {
		const top = lenders.at(-1);
		for (const lender of lenders) {
			const on = wanted && lender === top;
			if (lender.on === on) continue;
			lender.on = on;
			lender.used(on);
		}
		places.set(wanted && top ? top.places : null);
	};

	return {
		places: {
			subscribe: places.subscribe,
			get state() {
				return places.state;
			},
		},
		lend(given, used) {
			// Its own entry, so that lending the same places twice takes back one alone.
			const lender: Lender = { places: given, used, on: false };
			lenders.push(lender);
			settle();
			return () => {
				const index = lenders.indexOf(lender);
				if (index < 0) return;
				lenders.splice(index, 1);
				settle();
			};
		},
		want(on) {
			wanted = on;
			settle();
		},
	};
}
