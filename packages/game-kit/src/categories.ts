// The word categories the Impostor and Hidden Word draw their words from, as the production client
// shows them: each one's icon and its name in the player's language, by its id. One this app doesn't
// know, as a newer server's, is "another category". The names are texts a game takes into its own,
// rather than the app's, so that the entry, which every player loads, doesn't carry them.
import { IMPOSTOR_CATEGORIES, type ImpostorCategoryId } from '@partydita/protocol';
import { CATEGORY_ICONS, OTHER_CATEGORY } from './categoryIcons';
import { en } from './categoryNames/en';
import { es } from './categoryNames/es';
import { pt } from './categoryNames/pt';
import type { IconShape } from './icons';
import type { GameLocales } from './texts';

/** The categories' names, in every language the app ships, for a game to take into its texts. */
export const CATEGORY_NAMES: GameLocales<typeof en> = { en, es, pt };

/** A category's name, by its key in a game's texts: none takes a parameter. */
export type CategoryKey = keyof typeof en;

const IDS: ReadonlySet<string> = new Set(Object.values(IMPOSTOR_CATEGORIES).flat());

/** Whether `id` is one of the categories this app knows. */
function isCategory(id: string): id is ImpostorCategoryId {
	return IDS.has(id);
}

/** A category's name, by its key, as the game's texts hold it. */
export function categoryName(id: string): CategoryKey {
	return isCategory(id) ? (`category.${id}` satisfies CategoryKey) : 'category.other';
}

/** A category's icon, by its id. */
export function categoryIcon(id: string): IconShape {
	return isCategory(id) ? CATEGORY_ICONS[id] : OTHER_CATEGORY;
}
