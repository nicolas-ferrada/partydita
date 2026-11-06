// The graphics setting as Svelte state: a pick redraws whatever reads it, and the device keeps it.
import type { Platform } from '@partydita/core';
import { saveGraphics, savedGraphics, type Graphics } from './graphics';

export interface GraphicsSetting {
	readonly current: Graphics;
	/** Switches to `graphics` and remembers it on the device. */
	set(graphics: Graphics): void;
}

/** The setting, starting in the player's pick on this device, else automatic. */
export function createGraphicsSetting(storage: Platform['storage']): GraphicsSetting {
	let current = $state(savedGraphics(storage));
	return {
		get current() {
			return current;
		},
		set(next) {
			current = next;
			saveGraphics(storage, next);
		},
	};
}
