// What the host may pick for Tutti Frutti, as the production client's lobby offers each choice and
// names it in the player's language, within the ranges the server's API takes: the pace, where the
// categories come from and how many, the rounds, the letters, the writing's time, who may call STOP!
// and the timers. The pace the room's options match is the one whose every option they hold, the
// gamer categories aside; none is "Custom".
import { PACES, type Pace } from '@partydita/game-kit';
import {
	TUTTI_FRUTTI_BASTA_MODES,
	TUTTI_FRUTTI_CATEGORY_MODES,
	TUTTI_FRUTTI_PRESET_MINUTES,
	TUTTI_FRUTTI_RANGES,
	TUTTI_FRUTTI_TIME_SCALES,
	TUTTI_FRUTTI_WRITE_SECONDS,
	type TuttiFruttiBastaMode,
	type TuttiFruttiCategoryMode,
	type TuttiFruttiLetterSet,
	type TuttiFruttiOptions,
} from '@partydita/protocol';
import type { en } from '../texts/en';
import { holds } from './options';

/** One of the game's texts, by its key. */
type TextKey = keyof typeof en;

/** About how long each pace plays, in minutes. */
export const PACE_MINUTES: Readonly<Record<Pace, number>> = TUTTI_FRUTTI_PRESET_MINUTES;

/** The pace whose every option the room holds, the gamer categories aside, or null for "Custom". */
export function paceOf(options: TuttiFruttiOptions): Pace | null {
	return PACES.find((pace) => holds(options, { kind: 'pace', pace })) ?? null;
}

const range = ({ min, max }: { readonly min: number; readonly max: number }): readonly number[] =>
	Array.from({ length: max - min + 1 }, (_, i) => min + i);

export const MODE_CHOICES: readonly TuttiFruttiCategoryMode[] = TUTTI_FRUTTI_CATEGORY_MODES;

export const MODE_NAMES = {
	players: 'option.players',
	classic: 'option.classic',
	random: 'option.random',
	chosen: 'option.chosen',
} as const satisfies Record<TuttiFruttiCategoryMode, TextKey>;

/** How many categories a round may play, but in `chosen` mode. */
export const COUNT_CHOICES: readonly number[] = range(TUTTI_FRUTTI_RANGES.categoryCount);

export const ROUND_CHOICES: readonly number[] = range(TUTTI_FRUTTI_RANGES.rounds);

/** The letter sets the production client offers: never the host's own. */
export const LETTER_CHOICES = ['classic', 'easy', 'all'] as const satisfies readonly Exclude<
	TuttiFruttiLetterSet,
	'custom'
>[];

export const LETTER_NAMES = {
	classic: 'option.lettersClassic',
	easy: 'option.lettersEasy',
	all: 'option.lettersAll',
} as const satisfies Record<(typeof LETTER_CHOICES)[number], TextKey>;

export const WRITE_CHOICES: readonly number[] = TUTTI_FRUTTI_WRITE_SECONDS;

export const BASTA_CHOICES: readonly TuttiFruttiBastaMode[] = TUTTI_FRUTTI_BASTA_MODES;

export const BASTA_NAMES = {
	full: 'option.bastaFull',
	all_but_one: 'option.bastaAllButOne',
	off: 'option.bastaOff',
} as const satisfies Record<TuttiFruttiBastaMode, TextKey>;

export const SCALE_CHOICES: readonly number[] = TUTTI_FRUTTI_TIME_SCALES;

/** Each scale of the timers by its name: normal, half as long again, or twice as long. */
export const SCALE_NAMES: Readonly<
	Record<number, 'option.timersNormal' | 'option.timersHalf' | 'option.timersDouble'>
> = {
	1: 'option.timersNormal',
	1.5: 'option.timersHalf',
	2: 'option.timersDouble',
};
