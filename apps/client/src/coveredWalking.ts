// Keeps the player from walking behind whatever covers the plaza, such as the graphics menu or the
// maintenance screen: the stick and the arrows belong to it then.
import type { Plaza } from '@partydita/plaza';

/** A store that tells whether something covers the plaza, now and on every change. */
export interface Covering {
	subscribe(run: (covered: boolean) => void): () => void;
}

/**
 * Turns `plaza`'s walking off while `covering` says something covers it, and back on once nothing
 * does. Returns the function that stops following it, for a plaza let go.
 */
export function stillWhileCovered(
	covering: Covering,
	plaza: Pick<Plaza, 'setWalking'>,
): () => void {
	return covering.subscribe((covered) => plaza.setWalking(!covered));
}
