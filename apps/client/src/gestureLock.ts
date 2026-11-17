// Whether the player may make a gesture, as the account's shop says: one it sells that they don't
// own is locked, with its price where it has one. Prices are the shop's: nothing here decides one.
import { shopItem, type PlazaGesture, type Shop } from '@partydita/protocol';

/** Why a gesture can't go out: the shop sells it, the player doesn't own it, and it costs `price`. */
export interface GestureLock {
	/** The coins it costs, where the shop says. */
	readonly price?: number;
}

/** The lock on `gesture`, or none where it's the player's to make: free, bought, or no shop. */
export function gestureLock(
	shop: Shop | undefined,
	gesture: PlazaGesture,
): GestureLock | undefined {
	const line = shopItem(shop, `gesture:${gesture}`);
	if (line === undefined || line.wearable) return undefined;
	return line.price === undefined ? {} : { price: line.price };
}
