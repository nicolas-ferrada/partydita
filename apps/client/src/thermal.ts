// Holds the plaza on its low tier while the platform reports that the device runs hot.
import { runsHot, type Platform } from '@partydita/core';
import type { Plaza } from '@partydita/plaza';

/**
 * Caps `plaza` at the low tier now and whenever `thermal` reports a device running hot, and lifts
 * the cap once it cools down, after which the plaza climbs back only as it has headroom. Returns
 * the function that stops following the state, for a plaza let go.
 */
export function capWhileHot(
	thermal: Platform['thermal'],
	plaza: Pick<Plaza, 'capTier'>,
): () => void {
	if (!thermal.available) return () => {};
	let hot: boolean | undefined;
	return thermal.subscribe((state) => {
		const next = runsHot(state);
		// From serious to critical, or back, the cap stays as it is.
		if (next === hot) return;
		hot = next;
		plaza.capTier(next ? 'low' : null);
	});
}
