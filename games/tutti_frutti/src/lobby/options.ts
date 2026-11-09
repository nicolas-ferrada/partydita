// Tutti Frutti's options as the room's lobby holds them, and what a change of the host's sends. A
// change goes out whole, built from the options the room holds, since one left out would take its
// default; a pace sets every option but the gamer categories.
import type { LobbySnapshot, Pace } from '@partydita/game-kit';
import {
	readTuttiFruttiOptions,
	TUTTI_FRUTTI_CLASSIC,
	TUTTI_FRUTTI_PRESETS,
	TUTTI_FRUTTI_RANGES,
	type GameId,
	type TuttiFruttiCategoryMode,
	type TuttiFruttiOptions,
} from '@partydita/protocol';
import { pickedOf } from './picker';

/** The id the room names Tutti Frutti by. */
export const TUTTI_FRUTTI: GameId = 'tutti_frutti';

/**
 * Tutti Frutti's options as the room holds them: none while it holds another game, or none at all,
 * and none when they're off the API's shape.
 */
export function tuttiFruttiOptionsOf(lobby: LobbySnapshot): TuttiFruttiOptions | undefined {
	const { selected } = lobby;
	if (selected?.id !== TUTTI_FRUTTI) return undefined;
	try {
		return readTuttiFruttiOptions(selected.options);
	} catch {
		return undefined;
	}
}

/** A change the host makes to the options, by what they pressed. */
export type Edit =
	/** A pace, which sets every option but the gamer categories. */
	| { readonly kind: 'pace'; readonly pace: Pace }
	/** Options by their values. */
	| { readonly kind: 'set'; readonly options: Partial<TuttiFruttiOptions> }
	/** Where the categories come from. */
	| { readonly kind: 'mode'; readonly mode: TuttiFruttiCategoryMode }
	/** One of the deck's categories, picked or dropped. */
	| { readonly kind: 'pick'; readonly id: string; readonly on: boolean }
	/** One of the host's own categories, added or taken out, by its name. */
	| { readonly kind: 'add' | 'remove'; readonly name: string };

const without = (values: readonly string[], value: string): readonly string[] =>
	values.filter((each) => each !== value);

const withOne = (values: readonly string[], value: string): readonly string[] =>
	values.includes(value) ? values : [...values, value];

/**
 * The options `edit` sends, over those the room holds, or over the defaults while it holds none:
 * every option, so that none falls back to its default. Each says what to change rather than what to
 * flip, so that it lands right on whatever the room holds by its turn.
 */
export function edited(
	held: TuttiFruttiOptions | undefined,
	edit: Edit,
): Partial<TuttiFruttiOptions> {
	const chosen = held?.chosen ?? [];
	const custom = held?.custom ?? [];
	switch (edit.kind) {
		case 'pace':
			return { ...TUTTI_FRUTTI_PRESETS[edit.pace], ...(held ? { gamer: held.gamer } : {}) };
		case 'set':
			return { ...held, ...edit.options };
		case 'mode': {
			// Picking starts from the classic categories, so that what it plays is valid at once.
			const few =
				edit.mode === 'chosen' && pickedOf({ chosen, custom }) < TUTTI_FRUTTI_RANGES.picked.min;
			return { ...held, categoryMode: edit.mode, ...(few ? { chosen: TUTTI_FRUTTI_CLASSIC } : {}) };
		}
		case 'pick':
			return { ...held, chosen: edit.on ? withOne(chosen, edit.id) : without(chosen, edit.id) };
		case 'add':
			return { ...held, custom: withOne(custom, edit.name) };
		case 'remove':
			return { ...held, custom: without(custom, edit.name) };
	}
}

const same = (a: unknown, b: unknown): boolean =>
	Array.isArray(a) && Array.isArray(b)
		? a.length === b.length && a.every((value, i) => value === b[i])
		: a === b;

/** Whether the room already holds every option `edit` sends, so that it would go nowhere. */
export function holds(held: TuttiFruttiOptions | undefined, edit: Edit): boolean {
	if (held === undefined) return false;
	const sent = edited(held, edit);
	return (Object.keys(sent) as (keyof TuttiFruttiOptions)[]).every((key) =>
		same(sent[key], held[key]),
	);
}
