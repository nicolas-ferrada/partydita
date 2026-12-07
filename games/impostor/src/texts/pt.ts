// The Impostor's Portuguese texts, Brazilian: exactly the English keys. Until they are translated,
// each is the English one, the categories' names game-kit's.
import { CATEGORY_NAMES, type GameTranslation } from '@partydita/game-kit';
import { en } from './en';

export const pt: GameTranslation<typeof en> = {
	...en,
	...CATEGORY_NAMES.pt,
	'region.neutralPt': 'Brasil',
};
