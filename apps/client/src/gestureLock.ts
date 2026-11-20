// Whether the player may make a gesture, as the account's shop says, and how the gestures' sheet
// marks one that's locked: one it sells that they don't own by its price, one gotten another way by
// a padlock. Either opens the Shop, where it's bought or said how it's had. Prices are the shop's:
// nothing here decides one.
import { shopItem, type PlazaGesture, type Shop } from '@partydita/protocol';

/** Why a gesture can't go out. */
export type GestureLock =
	/** Sold for `price` coins. */
	| { readonly kind: 'sold'; readonly price: number }
	/** Gotten some other way, never sold. */
	| { readonly kind: 'earned' };

/** The lock on `gesture`, or none where it's the player's to make: free, bought, or no shop. */
export function gestureLock(
	shop: Shop | undefined,
	gesture: PlazaGesture,
): GestureLock | undefined {
	const line = shopItem(shop, `gesture:${gesture}`);
	if (shop === undefined || line === undefined || line.wearable) return undefined;
	const { price } = line;
	return price === undefined ? { kind: 'earned' } : { kind: 'sold', price };
}
