// The wheel a public room's lobby shows, the spin's wheel (wheelArt.ts) without its stand: a slice
// for each game a match may bring, in its card's color, with its card's scene on it, upright from the
// wheel's middle and as big as its slice holds, under the pointer; and how big it's drawn in the
// place the lobby gives it, in that place's CSS pixels.
import type { RoundGame } from '@partydita/game-kit';
import { SCENE } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';
import { slicesOf, WHEEL_RADIUS } from '../wheelArt';

/**
 * Its box, around the wheel's middle, in the spin's wheel's units: the wheel and its rim, and the
 * pointer over its top.
 */
export const VIEW = { x: -40, y: -54, width: 80, height: 94 } as const;

/** The box as an SVG's `viewBox` writes it. */
export const VIEW_BOX = `${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`;

/** Where the wheel turns around in its box, as CSS writes a `transform-origin`: its middle. */
export const TURN_ORIGIN = `50% ${round((-VIEW.y / VIEW.height) * 100, 2)}%`;

/** How far from the wheel's middle each game's picture sits, as a share of its radius. */
const PICTURE_AT = 0.64;

/** The widest a game's picture is drawn, as a share of the wheel's radius, for a wheel of few. */
const PICTURE_MOST = 0.5;

/** A game on the wheel: its id and its card's picture. */
export type WheelGame = Pick<RoundGame, 'id' | 'card'>;

/** A game's slice of the wheel. */
export interface GameSlice {
	/** The game's id. */
	readonly id: string;
	/** Its shape, as a path's `d`. */
	readonly d: string;
	/** Its fill: its card's color. */
	readonly fill: string;
	/** Its card's scene, on a square `SCENE` units wide. */
	readonly scene: string;
	/** Where its scene is drawn on the slice, as a group's `transform`, from the scene's square. */
	readonly place: string;
}

/** `value` to `places` decimals, and never "-0". */
function round(value: number, places: number): number {
	const step = 10 ** places;
	return Math.round(value * step) / step || 0;
}

/**
 * The side a game's picture is drawn at on a wheel of `count`, in the wheel's units: as wide as its
 * slice is where the picture's inner edge sits, so that it stays inside it, and never more than
 * `PICTURE_MOST` of the radius. One game's is the radius, in the middle.
 */
export function pictureSide(count: number): number {
	if (count <= 1) return WHEEL_RADIUS;
	const half = Math.tan(Math.PI / count);
	const fits = (2 * WHEEL_RADIUS * PICTURE_AT * half) / (1 + half);
	return round(Math.min(WHEEL_RADIUS * PICTURE_MOST, fits), 2);
}

/**
 * The wheel's slices for `games`, in their order: the first under the pointer, and each next one a
 * slice counter-clockwise from the one before, as the spin's are, so that a clockwise turn brings
 * them under the pointer in their order. Each game's scene sits on its slice's middle, its top
 * toward the rim.
 */
export function gameSlices(games: readonly WheelGame[]): GameSlice[] {
	const count = games.length;
	const shapes = slicesOf(count);
	const side = pictureSide(count);
	const from = count <= 1 ? 0 : round(WHEEL_RADIUS * PICTURE_AT, 2);
	const scale = round(side / SCENE, 4);
	return games.map(({ id, card }, at) => ({
		id,
		d: shapes[at]?.d ?? '',
		fill: PALETTE[card.color],
		scene: card.scene,
		place: `rotate(${round((-at * 360) / count, 2)}) translate(0 ${-from}) scale(${scale}) translate(${-SCENE / 2} ${-SCENE / 2})`,
	}));
}

/**
 * The wheel's box as big as fits in a place `width` by `height`, its shape the view's, in CSS
 * pixels: nothing while the place has no size.
 */
export function wheelBox(width: number, height: number): { width: number; height: number } {
	const scale = Math.max(0, Math.min(width / VIEW.width, height / VIEW.height));
	return { width: round(VIEW.width * scale, 2), height: round(VIEW.height * scale, 2) };
}
