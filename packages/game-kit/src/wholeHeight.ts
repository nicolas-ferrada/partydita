// A piece of a phase that lays itself out in up to the phase's whole height where the page is laid
// out for a computer, as the game's end, its podium beside its ranking, which scrolls within itself:
// it asks the frame it's drawn in, which then gives the phase as much of its body's height as what
// it holds needs, and no more than the body has, the piece scrolling within itself past that; and
// where even what it can't scroll within doesn't fit, lets it go past, for the body to scroll. The
// frame's styles say it for a computer alone (`data-layout`): on a phone, the phase scrolls in the
// column as any other.
import { getContext, setContext } from 'svelte';

/** Asks for the phase's whole height, until the call it returns lets go. */
export type AskWholeHeight = () => () => void;

const WHOLE = Symbol('the phase’s whole height');

const NOWHERE: AskWholeHeight = () => () => {};

/**
 * The asks of the pieces under a frame, which tell `held` whether any holds the whole height, as the
 * first asks and the last lets go: one phase's piece may come before the last one's goes.
 */
export function wholeHeightAsks(held: (holding: boolean) => void): AskWholeHeight {
	let holders = 0;
	return () => {
		holders += 1;
		if (holders === 1) held(true);
		let gone = false;
		return () => {
			if (gone) return;
			gone = true;
			holders -= 1;
			if (holders === 0) held(false);
		};
	};
}

/** Tells a piece drawn under the calling frame how to ask for the phase's whole height. */
export function tellWholeHeight(ask: AskWholeHeight): void {
	setContext(WHOLE, ask);
}

/** How the calling piece asks for the phase's whole height, as a frame over it tells: none under none. */
export function wholeHeightUnder(): AskWholeHeight {
	return getContext<AskWholeHeight | undefined>(WHOLE) ?? NOWHERE;
}
