// What every builder of one plaza's scene shares: its materials, textures, outline and
// re-tessellation, and the functions it calls on every frame.
import type { Materials } from './kit/materials';
import type { SharedTextures } from './kit/sharedTextures';
import type { Outline } from './outline';
import type { Retess } from './retess';

/** Called on every frame drawn, with the frame's time step and the plaza's clock, in seconds. */
export type Ticker = (dt: number, time: number) => void;

export interface SceneKit {
	readonly materials: Materials;
	readonly textures: SharedTextures;
	readonly outline: Outline;
	readonly retess: Retess;
	/** Calls `ticker` on every frame drawn from now on. */
	readonly onFrame: (ticker: Ticker) => void;
	/** Whether the player asked for less motion, so what moves only for show stays still. */
	readonly reducedMotion: boolean;
}
