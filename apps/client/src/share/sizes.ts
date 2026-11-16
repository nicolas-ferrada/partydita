// The shared images' sizes, and which one a game's result is drawn at: on their own, so that the place
// that waits for the image's code holds the image's shape without taking the drawing's code along.
import type { SharedResult } from '@partydita/game-kit/share';

/** An image's size in the layout's units, and how many pixels each one is. */
export interface ImageSize {
	readonly width: number;
	readonly height: number;
	readonly scale: number;
}

/** The night's postcard: 1080 × 1350. */
export const POSTCARD = { width: 360, height: 450, scale: 3 } as const satisfies ImageSize;

/** A game's story, as a phone's: 1080 × 1920. */
export const STORY = { width: 360, height: 640, scale: 3 } as const satisfies ImageSize;

/** The size `result` is drawn at: the night's postcard where it hands over a whole night. */
export function imageSizeOf(result: SharedResult): ImageSize {
	return result.night === undefined ? STORY : POSTCARD;
}
