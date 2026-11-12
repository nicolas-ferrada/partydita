// The player's graphics setting: automatic, a quality tier held fixed, or off for the 2D plaza,
// remembered on the device through the platform's storage.
import type { MessageKey, Platform } from '@partydita/core';
import type { QualitySetting } from '@partydita/plaza';

/** Every choice, in the order the menu lists them. */
export const GRAPHICS = ['auto', 'high', 'medium', 'low', 'off'] as const satisfies readonly (
	QualitySetting | 'off'
)[];

/** A quality the 3D plaza draws at, or off. */
export type Graphics = (typeof GRAPHICS)[number];

export const GRAPHICS_NAMES = {
	auto: 'graphics.auto',
	high: 'graphics.high',
	medium: 'graphics.medium',
	low: 'graphics.low',
	off: 'graphics.off',
} as const satisfies Record<Graphics, MessageKey>;

/** What each choice does, in a line under its name. */
export const GRAPHICS_LINES = {
	auto: 'graphics.autoLine',
	high: 'graphics.highLine',
	medium: 'graphics.mediumLine',
	low: 'graphics.lowLine',
	off: 'graphics.offLine',
} as const satisfies Record<Graphics, MessageKey>;

/** Where the player hasn't picked: the plaza adjusts to the device. */
export const DEFAULT_GRAPHICS: Graphics = 'auto';

const KEY = 'graphics';

const isGraphics = (value: string): value is Graphics =>
	(GRAPHICS as readonly string[]).includes(value);

/** The player's pick on this device, or automatic when there's none or it isn't one any more. */
export function savedGraphics(storage: Platform['storage']): Graphics {
	const saved = storage.available ? storage.get(KEY) : undefined;
	return saved !== undefined && isGraphics(saved) ? saved : DEFAULT_GRAPHICS;
}

/** Remembers the player's pick. A device that can't store it forgets it, and nothing breaks. */
export function saveGraphics(storage: Platform['storage'], graphics: Graphics): void {
	if (storage.available) storage.set(KEY, graphics);
}

/** The quality the 3D plaza draws at for `graphics`, or undefined when it's off. */
export const qualityOf = (graphics: Graphics): QualitySetting | undefined =>
	graphics === 'off' ? undefined : graphics;
