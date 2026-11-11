// The player's volume for the games' sounds, off or one of a few levels, remembered on the device
// through the platform's storage. Off is the mute: one control, as in the production client.
import type { MessageKey, Platform } from '@partydita/core';

/** Every level, in the order the menu lists them: off first, then each louder. */
export const VOLUMES = ['off', 'veryLow', 'low', 'medium', 'high'] as const;

export type Volume = (typeof VOLUMES)[number];

/** How loud each level plays, from 0, silence, to 1, the effect as its file has it. */
export const VOLUME_GAINS = {
	off: 0,
	veryLow: 0.15,
	low: 0.35,
	medium: 0.6,
	high: 1,
} as const satisfies Record<Volume, number>;

export const VOLUME_NAMES = {
	off: 'sound.off',
	veryLow: 'sound.veryLow',
	low: 'sound.low',
	medium: 'sound.medium',
	high: 'sound.high',
} as const satisfies Record<Volume, MessageKey>;

/** Where the player hasn't picked: quiet, since the group usually talks on a call. */
export const DEFAULT_VOLUME: Volume = 'low';

/** The preference that keeps it. */
export const VOLUME_KEY = 'volume';

const isVolume = (value: string): value is Volume => (VOLUMES as readonly string[]).includes(value);

/** The player's pick on this device, or the default when there's none or it isn't one any more. */
export function savedVolume(storage: Platform['storage']): Volume {
	const saved = storage.available ? storage.get(VOLUME_KEY) : undefined;
	return saved !== undefined && isVolume(saved) ? saved : DEFAULT_VOLUME;
}

/** Remembers the player's pick. A device that can't store it forgets it, and nothing breaks. */
export function saveVolume(storage: Platform['storage'], volume: Volume): void {
	if (storage.available) storage.set(VOLUME_KEY, volume);
}
