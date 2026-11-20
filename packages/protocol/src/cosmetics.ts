// What a player's 3D character may wear, as the server says it: the shop of every item that isn't
// free, with what each takes and whether the player may wear it already, and buying one with coins.
// Prices and ranks are the server's: the app shows them and never decides them.
import type { Character } from './characters';
import { arrayOf, number, object, oneOf, parser, string, type Parse, type Reader } from './parse';
import type { ApiRequest } from './request';

/** One item of the shop: one part of a character, or a plaza gesture, that isn't free. */
export interface ShopItem {
	/** `<part>:<name>`, as `characterItems` names a character's parts, or `gesture:<id>`. */
	readonly item: string;
	/** The player may wear it, or make it, now: they bought it, or it's their rank's. */
	readonly wearable: boolean;
	/** The coins it costs, where it's sold. */
	readonly price?: number;
	/** The rank from which it's worn, where a rank earns it, never sold. */
	readonly rank?: string;
	/** The achievement whose holders wear it, where one earns it, never sold. */
	readonly achievement?: string;
	/** What gives it, where an event does, never sold: `night_winner` or `holiday_night`. */
	readonly event?: string;
}

/** The player's coins, and every item that isn't free, in the order to list them. */
export interface Shop {
	readonly coins: number;
	readonly items: readonly ShopItem[];
}

export const shop: Reader<Shop> = object((s) => ({
	coins: s.required('coins', number),
	items: s.required(
		'items',
		arrayOf(
			object((item) => ({
				item: item.required('item', string),
				wearable: item.required('wearable', oneOf([true, false])),
				...item.optional('price', number),
				...item.optional('rank', string),
				...item.optional('achievement', string),
				...item.optional('event', string),
			})),
		),
	),
}));

export const parseShop: Parse<Shop> = parser(shop);

/** A character's parts as the shop names them: its body, accessory and accent, and the slots it wears. */
export function characterItems(character: Character): readonly string[] {
	const slots = (['face', 'neck', 'pattern'] as const).flatMap((slot) => {
		const name = character[slot] ?? 'none';
		return name === 'none' ? [] : [`${slot}:${name}`];
	});
	return [
		`body:${character.body}`,
		`accessory:${character.accessory}`,
		`accent:${character.accent}`,
		...slots,
	];
}

/**
 * The shop's line for `item`, or none where it's free: an item the app knows that the shop
 * doesn't list. Without a shop, as from a server that sells nothing, every item is free.
 */
export function shopItem(shop: Shop | undefined, item: string): ShopItem | undefined {
	return shop?.items.find((line) => line.item === item);
}

/** Whether the player may wear `item`: a free one, or one the shop says they may. */
export function canWear(shop: Shop | undefined, item: string): boolean {
	return shopItem(shop, item)?.wearable ?? true;
}

/**
 * - `bad_item`: not an item sold for coins: unknown, free, or a rank's.
 * - `owned`: the player has it already.
 * - `not_enough_coins`: it costs more than the coins the player has.
 * - `try_again`: other changes to the profile kept coming in.
 * - `session_revoked`: the account no longer exists.
 * - `too_many_changes`: too many account changes for now.
 */
export const BUY_ERROR_CODES = [
	'bad_item',
	'owned',
	'not_enough_coins',
	'try_again',
	'session_revoked',
	'too_many_changes',
] as const;

export type BuyErrorCode = (typeof BUY_ERROR_CODES)[number];

/** Buys `item` with coins, once and for good. Wearing it is a profile change of its own. */
export function buyItem(item: string): ApiRequest<Shop, BuyErrorCode> {
	return {
		method: 'POST',
		path: '/api/profile',
		session: 'required',
		body: { buy: item },
		parse: parseShop,
		errors: BUY_ERROR_CODES,
	};
}
