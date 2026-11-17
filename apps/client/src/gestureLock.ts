// Whether the player may make a gesture, as the account's shop says, and what pressing one that's
// locked offers: one it sells that they don't own is bought there with their coins, or says how many
// more it takes; one gotten another way is only locked. Prices are the shop's: nothing here decides
// one.
import { shopItem, type PlazaGesture, type Shop } from '@partydita/protocol';

/** Why a gesture can't go out, and what its press offers. */
export type GestureLock =
	/**
	 * Sold for `price` coins, `missing` more than the player has, none where they pay for it: `item`
	 * is what buying it asks for.
	 */
	| {
			readonly kind: 'sold';
			readonly item: string;
			readonly price: number;
			readonly missing: number;
	  }
	/** Gotten some other way, never sold. */
	| { readonly kind: 'earned' };

/** The lock on `gesture`, or none where it's the player's to make: free, bought, or no shop. */
export function gestureLock(
	shop: Shop | undefined,
	gesture: PlazaGesture,
): GestureLock | undefined {
	const item = `gesture:${gesture}`;
	const line = shopItem(shop, item);
	if (shop === undefined || line === undefined || line.wearable) return undefined;
	const { price } = line;
	return price === undefined
		? { kind: 'earned' }
		: { kind: 'sold', item, price, missing: Math.max(0, price - shop.coins) };
}
