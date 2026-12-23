// The spin's wheel as the founder's concept draws it, its card's wheel in the plaza's cozy look: a
// slice for each game it turns through, in the palette's bright colors round it, on its wooden stand
// under a pointer, and the arcs either side of it as it turns. Its middle is at 0, 0, in its card's
// units. The card draws its own for the tile: the screen mustn't load the card's module, which the
// entry keeps to itself.
import { PALETTE, type PaletteColor } from '@partydita/game-kit/palette';

/** The wheel's radius. */
export const WHEEL_RADIUS = 36;

/** The wooden stand under it. */
export const STAND = 'M-13,48 L13,48 L7,30 L-7,30 Z';

/** The pointer over its top. */
export const POINTER = `M-9,-${WHEEL_RADIUS + 15} L9,-${WHEEL_RADIUS + 15} L0,-${WHEEL_RADIUS - 5} Z`;

/** An arc on either side, as it turns. */
export const ARCS = ['M-45,-6 A46,46 0 0,1 -31,-35', 'M45,-6 A46,46 0 0,0 31,-35'] as const;

/**
 * The slices' colors, round the wheel: its card's six, then lilac for a seventh, teal for an eighth
 * and blue for a ninth, so that a wheel of every game the API lists has no two slices of a color
 * side by side.
 */
export const SLICE_COLORS: readonly PaletteColor[] = [
	'pink',
	'yellow',
	'mint',
	'sky',
	'orange',
	'coral',
	'lilac',
	'teal',
	'blue',
];

/** A slice of the wheel: its shape, as a path's `d`, and its fill. */
export interface Slice {
	readonly d: string;
	readonly fill: string;
}

/** To a tenth of a unit, and never "-0". */
const tenth = (value: number): number => Math.round(value * 10) / 10 || 0;

/** The point on the rim `degrees` clockwise from the top. */
function rim(degrees: number): string {
	const angle = (degrees * Math.PI) / 180;
	return `${tenth(WHEEL_RADIUS * Math.sin(angle))},${tenth(-WHEEL_RADIUS * Math.cos(angle))}`;
}

/**
 * The wheel's slices for `count` games: the first centered under the pointer, at the top, and each
 * next one a slice counter-clockwise from the one before, so that a clockwise turn brings them under
 * the pointer in their order. One game is the whole wheel.
 */
export function slicesOf(count: number): Slice[] {
	const r = WHEEL_RADIUS;
	if (count <= 1) {
		return [
			{ d: `M0,-${r} A${r},${r} 0 1,1 0,${r} A${r},${r} 0 1,1 0,-${r} Z`, fill: PALETTE.pink },
		];
	}
	const slice = 360 / count;
	const large = slice > 180 ? 1 : 0;
	return Array.from({ length: count }, (_, at) => {
		const middle = -at * slice;
		const color = SLICE_COLORS[at % SLICE_COLORS.length] ?? 'pink';
		return {
			d: `M0,0 L${rim(middle - slice / 2)} A${r},${r} 0 ${large},1 ${rim(middle + slice / 2)} Z`,
			fill: PALETTE[color],
		};
	});
}
