// The focus on a half, from one dilemma to the next: each dilemma draws its halves anew, and the
// reveal draws none that take the focus, so a focused half goes and the focus falls to the page. The
// game remembers the place of the half that last had it, and the next dilemma's half in that place
// takes it, so that the keyboard and a controller carry on where they were. Once the focus moves on
// to anything else, it's forgotten, and the focus is never taken from what has it.
import type { DilemmaSide } from '@partydita/protocol';

export interface HalfFocus {
	/** The focus went to `target`, in the game. */
	moved(target: EventTarget | null): void;
	/**
	 * A new dilemma's halves are drawn: where a half had the focus last and nothing has it now, the
	 * half `halfAt` its place takes it.
	 */
	restore(page: Document, halfAt: (side: DilemmaSide) => HTMLElement | null | undefined): void;
}

/** The side of a half, as it's marked (`data-half`), or null for anything else. */
function sideOf(target: EventTarget | null): DilemmaSide | null {
	const side = (target as { readonly dataset?: DOMStringMap } | null)?.dataset?.half;
	if (side === '0') return 0;
	if (side === '1') return 1;
	return null;
}

export function halfFocus(): HalfFocus {
	let held: DilemmaSide | null = null;
	return {
		moved(target) {
			held = sideOf(target);
		},
		restore(page, halfAt) {
			if (held === null) return;
			const active = page.activeElement;
			if (active !== null && active !== page.body) return;
			halfAt(held)?.focus({ preventScroll: true });
		},
	};
}
