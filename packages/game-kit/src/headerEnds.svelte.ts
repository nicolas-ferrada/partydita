// The page's own controls at the ends of a game's header row (`HeaderEnds`), as a game's frame tells
// the header drawn in it, which lends the app its places for them while it's drawn, and as the frame
// learns whether the app's controls are in them, to lay itself out for them. A game's own header
// row, as the Zapping's banner, lends its places the same way.
import { getContext, setContext } from 'svelte';
import type { HeaderEnds } from './context';

const ENDS = Symbol('the header’s ends');

const NONE = (): HeaderEnds | undefined => undefined;

/**
 * Tells the header drawn under the calling component the page's own controls, as `ends` says now,
 * and says whether they're in its places now (`used`).
 */
export function tellHeaderEnds(ends: () => HeaderEnds | undefined): { readonly used: boolean } {
	let used = $state(false);
	setContext(ENDS, (): HeaderEnds | undefined => {
		const given = ends();
		return (
			given && {
				lend(places, tell) {
					const takeBack = given.lend(places, (on) => {
						used = on;
						tell(on);
					});
					return () => {
						takeBack();
						used = false;
					};
				},
			}
		);
	});
	return {
		get used() {
			return used;
		},
	};
}

/** What a header row holds for the page's own controls. */
export interface HeaderEndsPlaces {
	/** Whether the app's controls are in its places now, which it lays itself out for. */
	readonly used: boolean;
	/** Attaches its place at the row's start. */
	readonly start: (element: HTMLElement) => () => void;
	/** Attaches its place at the row's end. */
	readonly end: (element: HTMLElement) => () => void;
}

/**
 * Lends the app the calling header row's places for the page's own controls, for as long as both
 * are drawn, where the component over it tells them.
 */
export function lendHeaderEnds(): HeaderEndsPlaces {
	const ends = getContext<(() => HeaderEnds | undefined) | undefined>(ENDS) ?? NONE;
	let start = $state.raw<HTMLElement>();
	let end = $state.raw<HTMLElement>();
	let used = $state(false);
	$effect(() => {
		const given = ends();
		if (given === undefined || start === undefined || end === undefined) return;
		const takeBack = given.lend({ start, end }, (on) => {
			used = on;
		});
		return () => {
			takeBack();
			used = false;
		};
	});
	return {
		get used() {
			return used;
		},
		start: (element) => {
			start = element;
			return () => {
				if (start === element) start = undefined;
			};
		},
		end: (element) => {
			end = element;
			return () => {
				if (end === element) end = undefined;
			};
		},
	};
}
