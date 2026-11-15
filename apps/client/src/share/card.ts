// What the image of a game's result shows, before it's laid out: the game's name in the language on
// screen, its best three and the award it features, as the game handed them over, and the app's line
// under them. Nothing else: never the room's code, nor anything a player wrote but their name. A
// layout draws it (story.ts); the night's postcard is another card (nightCard.ts) and another layout
// (postcard.ts), drawn the same way.
import {
	SHARED_PLACES,
	type SharedAward,
	type SharedPerson,
	type SharedPlace,
	type SharedResult,
} from '@partydita/game-kit/share';

export interface ShareCard {
	/** The game's name, in the language on screen. */
	readonly game: string;
	/** Its best three, best first. */
	readonly podium: readonly SharedPlace[];
	/** The award it features, or null. */
	readonly award: SharedAward | null;
	/** The app's line, which says where to play, and goes with the image as its text. */
	readonly line: string;
	/** The app's name, where its logo can't show. */
	readonly app: string;
}

/** The card of `result`, from the game's own words, with the game's name and the app's words. */
export function cardOf(
	result: SharedResult,
	words: { readonly game: string; readonly line: string; readonly app: string },
): ShareCard {
	return {
		game: words.game,
		podium: result.podium.slice(0, SHARED_PLACES),
		award: result.award ?? null,
		line: words.line,
		app: words.app,
	};
}

/** Everyone the card names, the podium's and the award's winners, each once. */
export function peopleOf(card: ShareCard): readonly SharedPerson[] {
	const seen = new Set<string>();
	return [...card.podium, ...(card.award?.winners ?? [])].flatMap(({ id, name, avatar }) => {
		if (seen.has(id)) return [];
		seen.add(id);
		return [{ id, name, avatar }];
	});
}

/** Every text the card draws, for the font to load the letters they need. */
export function textsOf(card: ShareCard): string {
	const award = card.award;
	return [
		card.game,
		card.line,
		card.app,
		...card.podium.flatMap(({ name, points, place }) => [name, points, String(place)]),
		...(award
			? [award.game, award.title, award.line, ...award.winners.map(({ name }) => name)]
			: []),
	].join(' ');
}
