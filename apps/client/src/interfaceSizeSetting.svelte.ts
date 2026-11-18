// The interface's size as Svelte state: a pick redraws whatever reads it, the page grows or shrinks
// to it at once, and the device keeps it.
import type { Platform } from '@partydita/core';
import { saveSize, savedSize, type InterfaceSize } from './interfaceSize';

export interface InterfaceSizeSetting {
	readonly current: InterfaceSize;
	/**
	 * Whether the browser can draw it: one that doesn't draw the page's zoom as the standard says
	 * keeps the screen's own size.
	 */
	readonly available: boolean;
	/** Switches to `size` and remembers it on the device. */
	set(size: InterfaceSize): void;
}

/**
 * The setting, starting in the player's pick on this device, else the interface's own size, which
 * `apply` makes the page draw at as it changes.
 */
export function createInterfaceSizeSetting(
	storage: Platform['storage'],
	zooms: () => boolean,
	apply: (size: InterfaceSize) => void,
): InterfaceSizeSetting {
	let current = $state(savedSize(storage));
	return {
		get current() {
			return current;
		},
		get available() {
			return zooms();
		},
		set(next) {
			current = next;
			saveSize(storage, next);
			apply(next);
		},
	};
}
