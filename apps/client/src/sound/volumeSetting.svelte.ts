// The player's volume as Svelte state: a pick redraws whatever reads it, and the device keeps it.
import type { Platform } from '@partydita/core';
import { saveVolume, savedVolume, type Volume } from './volume';

export interface VolumeSetting {
	readonly current: Volume;
	/** Switches to `volume` and remembers it on the device. */
	set(volume: Volume): void;
}

/** The setting, starting in the player's pick on this device, else the default. */
export function createVolumeSetting(storage: Platform['storage']): VolumeSetting {
	let current = $state(savedVolume(storage));
	return {
		get current() {
			return current;
		},
		set(next) {
			current = next;
			saveVolume(storage, next);
		},
	};
}
