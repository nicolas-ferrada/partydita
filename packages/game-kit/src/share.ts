// A game's result as the image the app shares, as the game hands it over: its podium's best three,
// and for the night's awards, the award it features. Only what the players are called, never anything
// one wrote. The app adds the game's name and its brand, draws it on the device and offers it the
// platform's way. A game's frame tells game-kit's pieces under it whether the app offers it, as the
// game's end does with its "Share".
import { getContext, setContext } from 'svelte';
import type { IconShape } from './icons';
import { PODIUM_PLACES, podiumOf } from './podium';
import type { Standing } from './standings';

/** One the image names: who, as the screen names them, and their avatar. */
export interface SharedPerson {
	readonly id: string;
	readonly name: string;
	/** Their avatar key, as the room gives it, or null for their initial. */
	readonly avatar: string | null;
}

/** One of the podium on the image, with their points as the game words them and their place. */
export interface SharedPlace extends SharedPerson {
	readonly points: string;
	/** From 1: ties share one, as the podium shows them. */
	readonly place: number;
}

/**
 * The award the image features, as the ceremony shows it: its icon, the game it's about, its title
 * and its line, all in the app's words, and who took it. Never what someone wrote that it quotes.
 */
export interface SharedAward {
	readonly icon: IconShape;
	/** It teases, as the ceremony draws it in pink rather than gold. */
	readonly teases: boolean;
	readonly game: string;
	readonly title: string;
	readonly line: string;
	/** Who took it, in the ceremony's order. */
	readonly winners: readonly SharedPerson[];
}

/** What the image of a game's result shows: its best three, best first, and maybe an award. */
export interface SharedResult {
	readonly podium: readonly SharedPlace[];
	readonly award?: SharedAward;
}

/**
 * Opens the app's sharing of `result` as an image, over the game, as a press asks for it: the app
 * draws it with the game's name and its brand, and offers it the platform's way.
 */
export type ShareResult = (result: SharedResult) => void;

/** How many of the podium the image shows, as the podium does. */
export const SHARED_PLACES = PODIUM_PLACES;

/**
 * The image of a podium: who stands on it of `standings`, the best three who scored, as the game's
 * end stands them, each by name, avatar and points as `who` gives them.
 */
export function sharedPodium(
	standings: readonly Pick<Standing, 'id' | 'total' | 'place'>[],
	who: {
		readonly nameOf: (id: string) => string;
		readonly avatarOf: (id: string) => string | null;
		readonly points: (total: number) => string;
	},
): readonly SharedPlace[] {
	return podiumOf(standings).map(({ id, total, place }) => ({
		id,
		name: who.nameOf(id),
		avatar: who.avatarOf(id),
		points: who.points(total),
		place,
	}));
}

const SHARE = Symbol('the app’s sharing of a result');

const NONE = (): ShareResult | undefined => undefined;

/**
 * Tells every piece drawn under the calling component whether the app offers sharing the game's
 * result, as `share` says now and on every change: undefined where it doesn't.
 */
export function tellShare(share: () => ShareResult | undefined): void {
	setContext(SHARE, share);
}

/** The app's sharing of the game's result, as a frame over the calling piece tells: none under none. */
export function shareUnder(): () => ShareResult | undefined {
	return getContext<(() => ShareResult | undefined) | undefined>(SHARE) ?? NONE;
}
