// A game's pace, as the production client's lobby offers it: quick, normal or long, each about so
// many minutes, and "Custom" once the host changed an option a pace sets.
import type { KitTranslate } from './texts';

/** The paces a lobby offers, in order. */
export const PACES = ['quick', 'normal', 'long'] as const;

export type Pace = (typeof PACES)[number];

const PACE_NAMES = {
	quick: 'kit.quick',
	normal: 'kit.normal',
	long: 'kit.long',
} as const;

/** A pace's name, in the language on screen. */
export function paceName(kit: KitTranslate, pace: Pace): string {
	return kit(PACE_NAMES[pace]);
}

/** How long a pace plays, about: "~8 min". */
export function paceLength(kit: KitTranslate, minutes: number): string {
	return kit('kit.minutes', { minutes });
}

/** What everyone but the host reads of the pace: "Normal · ~8 min", or "Custom". */
export function paceSummary(
	kit: KitTranslate,
	pace: { readonly pace: Pace; readonly minutes: number } | null,
): string {
	return pace === null
		? kit('kit.custom')
		: kit('kit.paceIs', { pace: paceName(kit, pace.pace), length: paceLength(kit, pace.minutes) });
}
