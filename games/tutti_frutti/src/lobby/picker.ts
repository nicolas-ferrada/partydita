// The categories the host picks for Tutti Frutti to play, as the production client's lobby offers
// them, within what the server's API documents: the deck's, picked and dropped while the count
// stays in its range, and the host's own, each a name the room takes, and none already picked, in
// either language the deck is named in. The server checks again: a word it doesn't allow, it
// refuses.
import type { GameTranslate } from '@partydita/game-kit';
import {
	isTuttiFruttiCategoryName,
	normalizeTuttiFruttiText,
	TUTTI_FRUTTI_CATEGORY_NAME,
	TUTTI_FRUTTI_RANGES,
	type TuttiFruttiOptions,
} from '@partydita/protocol';
import { en } from '../deck/en';
import { es } from '../deck/es';
import { pt } from '../deck/pt';
import type { en as texts } from '../texts/en';

/** What the picker reads of the options: the deck's categories picked and the host's own. */
export type Picked = Pick<TuttiFruttiOptions, 'chosen' | 'custom'>;

/** How many categories are picked, the deck's and the host's own. */
export function pickedOf({ chosen, custom }: Picked): number {
	return chosen.length + custom.length;
}

/** Whether the deck's category `id` may be picked, or dropped where it's picked. */
export function canPick(picked: Picked, id: string): boolean {
	const { min, max } = TUTTI_FRUTTI_RANGES.picked;
	return picked.chosen.includes(id) ? pickedOf(picked) > min : pickedOf(picked) < max;
}

/** Whether one of the host's own categories may be taken out. */
export function canRemove(picked: Picked): boolean {
	return pickedOf(picked) > TUTTI_FRUTTI_RANGES.picked.min;
}

/** A name as the room keeps it: its spaces collapsed, and trimmed. */
export function cleanName(name: string): string {
	return name.replace(/\s+/g, ' ').trim();
}

/** The deck's names in every language it's named in, by the key of its id. */
const NAMES: readonly Readonly<Record<string, string>>[] = [en, es, pt];

/**
 * Why the host's own category can't be added:
 * - `full`: as many categories as the game plays are picked;
 * - `most`: the host has as many of their own as the game takes;
 * - `name`: not a name the room takes (`isTuttiFruttiCategoryName`);
 * - `taken`: it's already picked, as the host's own or a deck category's name in either language,
 *   once both are compared as the server compares answers.
 */
export type CustomProblem = 'full' | 'most' | 'name' | 'taken';

/** Why the host's own category `name` can't be added, or null when it can. */
export function customProblem(picked: Picked, name: string): CustomProblem | null {
	if (pickedOf(picked) >= TUTTI_FRUTTI_RANGES.picked.max) return 'full';
	if (picked.custom.length >= TUTTI_FRUTTI_RANGES.custom.max) return 'most';
	if (!isTuttiFruttiCategoryName(name)) return 'name';
	const wanted = normalizeTuttiFruttiText(name);
	const taken = [
		...picked.custom,
		...picked.chosen.flatMap((id) => NAMES.flatMap((names) => names[`deck.${id}`] ?? [])),
	];
	return taken.some((each) => normalizeTuttiFruttiText(each) === wanted) ? 'taken' : null;
}

/** What the field says of a name it can't add, with the limits the server's API documents. */
export function sayProblem(t: GameTranslate<typeof texts>, problem: CustomProblem): string {
	const { picked, custom } = TUTTI_FRUTTI_RANGES;
	switch (problem) {
		case 'full':
			return t('option.customFull', { max: picked.max });
		case 'most':
			return t('option.customMost', { max: custom.max });
		case 'name':
			return t('option.customBad', TUTTI_FRUTTI_CATEGORY_NAME);
		case 'taken':
			return t('option.customTaken');
	}
}
