// The stream page's stage: a 16:9 area laid out once, at one size, and scaled evenly to fit the
// source OBS shows it in, whatever its size, so that the stream draws the same at any.

/**
 * The size the stage is laid out at, in CSS pixels: half a 1080p canvas, so that the app's pieces,
 * drawn at a phone's sizes, read on stream as they read on a screen, and a game has a tablet's
 * width beside the players.
 */
export const STAGE = { width: 960, height: 540 } as const;

/** Where the stage goes on the page: scaled by `scale` from its top left, then moved by `x`, `y`. */
export interface StageFit {
	readonly scale: number;
	readonly x: number;
	readonly y: number;
}

/**
 * How the stage fits a page `width` by `height` CSS pixels: as big as it goes whole, centered, the
 * rest left to the scene around it. A page with no size draws nothing.
 */
export function fitStage(width: number, height: number): StageFit {
	const scale = Math.max(0, Math.min(width / STAGE.width, height / STAGE.height));
	return {
		scale,
		x: (width - STAGE.width * scale) / 2,
		y: (height - STAGE.height * scale) / 2,
	};
}
