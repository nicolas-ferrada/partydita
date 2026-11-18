// How big the player makes the interface, over the size it draws at by itself: as it is, or up to
// twice that, remembered on the device through the platform's storage. On a computer's screen
// bigger than the one it's designed at, the browser's zoom lays the page out smaller, and the
// interface's own scale shrinks by as much (`pageLayout.ts`): this grows it whatever the screen.
import type { Platform } from '@partydita/core';

/** Every choice, in the order the settings list them: how many times as big as by itself. */
export const SIZES = [1, 1.25, 1.5, 1.75, 2] as const;

export type InterfaceSize = (typeof SIZES)[number];

/** Where the player hasn't picked: the size it draws at by itself. */
export const DEFAULT_SIZE: InterfaceSize = 1;

const KEY = 'interfaceSize';

/** The player's pick on this device, or its own size when there's none or it isn't one any more. */
export function savedSize(storage: Platform['storage']): InterfaceSize {
	const saved = storage.available ? storage.get(KEY) : undefined;
	return SIZES.find((size) => saved !== undefined && String(size) === saved) ?? DEFAULT_SIZE;
}

/** Remembers the player's pick. A device that can't store it forgets it, and nothing breaks. */
export function saveSize(storage: Platform['storage'], size: InterfaceSize): void {
	if (storage.available) storage.set(KEY, String(size));
}
