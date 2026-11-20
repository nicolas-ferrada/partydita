// Which image a game's result is drawn as, and what drawing it needs: the night's postcard where the
// game hands over a whole night, as the night's awards do, and otherwise a phone's story of its
// podium, as the production client's card.
import type { SharedResult } from '@partydita/game-kit/share';
import { cardOf, peopleOf, textsOf } from './card';
import type { ImagePlan } from './draw';
import { nightCardOf, nightPeopleOf, nightTextsOf } from './nightCard';
import { postcardOf } from './postcard';
import { imageSizeOf } from './sizes';
import { storyOf } from './story';

/** The app's words an image draws, in the language on screen. */
export interface ImageWords {
	/** The game's name. */
	readonly game: string;
	/** The app's line, which says where to play. */
	readonly line: string;
	/** The app's name, where its logo can't show. */
	readonly app: string;
	/** The language on screen, which dates the night. */
	readonly locale: string;
}

/** The image of `result`, with the app's words. */
export function planOf(result: SharedResult, words: ImageWords): ImagePlan {
	if (result.night !== undefined) {
		const card = nightCardOf(result.night, result.podium, words);
		return {
			size: imageSizeOf(result),
			people: nightPeopleOf(card),
			texts: nightTextsOf(card),
			lay: (look) => postcardOf(card, look),
		};
	}
	const card = cardOf(result, words);
	return {
		size: imageSizeOf(result),
		people: peopleOf(card),
		texts: textsOf(card),
		lay: (look) => storyOf(card, look),
	};
}
