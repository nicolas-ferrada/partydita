// A game's pace, as the production client's lobby offers it: quick, normal or long, each about so
// many minutes, and "Custom" once the host changed an option a pace sets. The pace the room's
// options match is the one whose every option they hold, of those it sets.
import type { KitTranslate } from './texts';

/** The paces a lobby offers, in order. */
export const PACES = ['quick', 'normal', 'long'] as const;

export type Pace = (typeof PACES)[number];

/**
 * Whether two values of an option are the same, as the room holds them: a list is, with the same
 * values in the same order.
 */
export function sameOption(a: unknown, b: unknown): boolean {
	return Array.isArray(a) && Array.isArray(b)
		? a.length === b.length && a.every((value, i) => value === b[i])
		: a === b;
}

/**
 * The pace of a game's `presets` whose every option the room's `options` hold, or null for
 * "Custom". An option no pace sets leaves the pace alone.
 */
export function matchingPace<Options extends object>(
	presets: Readonly<Record<Pace, Partial<NoInfer<Options>>>>,
	options: Options,
): Pace | null {
	return (
		PACES.find((pace) =>
			Object.entries(presets[pace]).every(([key, value]) =>
				sameOption(value, Reflect.get(options, key)),
			),
		) ?? null
	);
}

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
