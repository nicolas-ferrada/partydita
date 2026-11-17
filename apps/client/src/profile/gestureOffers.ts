// The plaza's gestures "Your character" offers: those the shop lists that this app draws, in the
// shop's order, each with how the player gets it: theirs already, bought with the coins they have,
// how many more coins it takes, or how else it's gotten. The prices are the shop's: nothing here
// decides one.
import { isPlazaGesture, type PlazaGesture, type Shop } from '@partydita/protocol';
import { lockOf, type Lock } from '../characterLocks';

export type GestureOffer = { readonly gesture: PlazaGesture; readonly item: string } & (
	| { readonly kind: 'yours' }
	| { readonly kind: 'buy'; readonly price: number }
	| { readonly kind: 'short'; readonly price: number; readonly missing: number }
	/** A rank's, an achievement's or an event's, never sold. */
	| { readonly kind: 'earned'; readonly lock: Exclude<Lock, { kind: 'price' }> }
);

const GESTURE = 'gesture:';

/** The gestures the shop lists, with how to get each: none without a shop. */
export function gestureOffers(shop: Shop | undefined): readonly GestureOffer[] {
	if (shop === undefined) return [];
	return shop.items.flatMap(({ item }): GestureOffer[] => {
		const gesture = item.startsWith(GESTURE) ? item.slice(GESTURE.length) : '';
		if (!isPlazaGesture(gesture)) return [];
		const lock = lockOf(shop, item);
		if (lock === undefined) return [{ gesture, item, kind: 'yours' }];
		if (lock.kind !== 'price') return [{ gesture, item, kind: 'earned', lock }];
		const { price } = lock;
		return [
			shop.coins >= price
				? { gesture, item, kind: 'buy', price }
				: { gesture, item, kind: 'short', price, missing: price - shop.coins },
		];
	});
}
