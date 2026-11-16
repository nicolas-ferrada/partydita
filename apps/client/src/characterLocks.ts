// What "Your character" says of what the player can't wear yet, as the server's shop has it: each
// choice's lock, and how to get the first locked part the character wears, which "Save" gives way
// to. The prices and the ranks are the shop's: nothing here decides one.
import {
	characterItems,
	RANKS,
	shopItem,
	type Character,
	type Rank,
	type Shop,
} from '@partydita/protocol';

/** Why a choice can't be worn yet. */
export type Lock =
	/** Sold for this many coins. */
	| { readonly kind: 'price'; readonly price: number }
	/** Worn from this rank up, never sold. */
	| { readonly kind: 'rank'; readonly rank: Rank }
	/** Gotten some way this app doesn't know, as a newer server's. */
	| { readonly kind: 'closed' };

const isRank = (value: string | undefined): value is Rank =>
	RANKS.some(({ rank }) => rank === value);

/** The lock on `item`, or none where the player may wear it: free, bought, or their rank's. */
export function lockOf(shop: Shop | undefined, item: string): Lock | undefined {
	const line = shopItem(shop, item);
	if (line === undefined || line.wearable) return undefined;
	if (line.price !== undefined) return { kind: 'price', price: line.price };
	if (isRank(line.rank)) return { kind: 'rank', rank: line.rank };
	return { kind: 'closed' };
}

/** How the player gets the part "Save" waits for. */
export type Way =
	/** Buying `item` with the coins they have. */
	| { readonly kind: 'buy'; readonly item: string; readonly price: number }
	/** Playing for `missing` more coins first. */
	| { readonly kind: 'short'; readonly missing: number }
	/** Reaching the rank. */
	| { readonly kind: 'rank'; readonly rank: Rank }
	| { readonly kind: 'closed' };

/**
 * How to get the first part `character` wears that the player can't, in its body, accessory and
 * accent order, or none where they may wear all of it and save it.
 */
export function wayTo(shop: Shop | undefined, character: Character): Way | undefined {
	for (const item of characterItems(character)) {
		const lock = lockOf(shop, item);
		if (lock === undefined) continue;
		if (lock.kind !== 'price') return lock;
		const coins = shop?.coins ?? 0;
		return coins >= lock.price
			? { kind: 'buy', item, price: lock.price }
			: { kind: 'short', missing: lock.price - coins };
	}
	return undefined;
}
