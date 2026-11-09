// How an award looks, as the production client draws it, by the id the API gives it: its icon, in
// gold for an award to be proud of, or in pink for one that teases; its title; and its line, from
// the view's number. An award this version doesn't know, as a newer server's, is a new award: the
// trophy, in gold, its number as its line. And over its title, the game it's about.
import { ICONS, type GameTranslate, type IconShape, type OtherGames } from '@partydita/game-kit';
import type { Award, AwardId } from '@partydita/protocol';
import { AWARD_ICONS } from './icons';
import type { en } from './texts/en';

type Translate = GameTranslate<typeof en>;

/** An award as the screen draws it. */
export interface AwardLook {
	readonly icon: IconShape;
	/** It teases, never meanly: in pink, where an award to be proud of is in gold. */
	readonly teases: boolean;
	readonly title: string;
	readonly line: string;
}

/** The awards that tease, as the production client's. */
const TEASING: ReadonlySet<AwardId> = new Set([
	'kamikaze',
	'dealer_hates_you',
	'random_guess',
	'framed',
	'basta_burn',
	'voided',
	'disputed',
	'no_mercy',
	'softie',
	'misread',
	'hot_air',
	'popper',
	'odd_one_out',
	'lantern',
]);

/** The awards whose line says 1 its own way, as "A 21 from the deal". */
const WITH_ONE = ['lucky', 'liar', 'basta_burn', 'called_it', 'popper', 'lantern', 'mvp'] as const;

const withOne = (id: AwardId): id is (typeof WITH_ONE)[number] =>
	(WITH_ONE as readonly string[]).includes(id);

// The awards this version knows are those it has a look for, every one the API documents. Only its
// own: an id such as `constructor` mustn't find Object's.
const known = (id: string): id is AwardId => Object.prototype.hasOwnProperty.call(AWARD_ICONS, id);

/** Whether the award `id` teases, as the production client's: never one this version doesn't know. */
export function teases(id: string): boolean {
	return known(id) && TEASING.has(id);
}

/** How many tenths of a second `ms` is, rounded half up, as the production client rounds them. */
const tenthsOf = (ms: number): number => Math.round(ms / 100);

/** The line of the award `id`, from its number `n`. */
function lineOf(t: Translate, id: AwardId, n: number): string {
	if (id === 'fastest') {
		// The fastest right answer, its number in ms.
		const tenths = tenthsOf(n);
		return t('award.fastest.line', { whole: Math.floor(tenths / 10), tenth: tenths % 10 });
	}
	if (id === 'misread') return t('award.misread.line');
	if (withOne(id)) return n === 1 ? t(`award.${id}.lineOne`) : t(`award.${id}.line`, { n });
	return t(`award.${id}.line`, { n });
}

/** How `award` looks, in the language of `t`. */
export function lookOf(t: Translate, { id, value }: Pick<Award, 'id' | 'value'>): AwardLook {
	if (!known(id)) {
		return {
			icon: ICONS.trophy,
			teases: false,
			title: t('award.new'),
			line: t('award.new.line', { n: value }),
		};
	}
	return {
		icon: AWARD_ICONS[id],
		teases: teases(id),
		title: t(`award.${id}`),
		line: lineOf(t, id, value),
	};
}

/**
 * What goes over an award's title: the game it's about, `game`, by that game's own name, as the app
 * gives it in `games`; the night, for the night's own awards; or another game, for one this version
 * doesn't have.
 */
export function gameOf(t: Translate, games: OtherGames | undefined, game: string | null): string {
	if (game === null) return t('night');
	return games?.name(game) ?? t('anotherGame');
}
