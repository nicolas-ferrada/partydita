// A burst of confetti, as the production client throws it over a game's end: the same pieces on
// every screen, from a fixed seed, thrown up from the top and falling, spinning, fading at the end.
import { seeded } from './bubbles';
import { CONFETTI_COLORS } from './palette';

/** How long the burst lasts, in milliseconds. */
export const CONFETTI_MS = 2600;

/** How many pieces a burst throws unless it says otherwise: the podium's. */
export const CONFETTI_PIECES = 70;

export interface Piece {
	/** Where it starts across, as a share of the width. */
	readonly x: number;
	/** How far across it drifts over the burst, as a share of the width. */
	readonly vx: number;
	/** How far down it's thrown over the burst, as a share of the height. */
	readonly vy: number;
	/** How far it turns over the burst, in radians. */
	readonly spin: number;
	readonly color: string;
	/** Its width, in CSS pixels: its height is half that. */
	readonly size: number;
}

/**
 * A burst's `count` pieces. Each piece comes from the seed in turn, so a bigger burst throws the
 * podium's pieces and more.
 */
export function confettiPieces(count = CONFETTI_PIECES): readonly Piece[] {
	const random = seeded(7);
	return Array.from({ length: count }, (_, i) => ({
		x: random(),
		vx: (random() - 0.5) * 0.5,
		vy: 0.6 + random() * 0.9,
		spin: (random() - 0.5) * 14,
		color: CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? CONFETTI_COLORS[0],
		size: 5 + random() * 5,
	}));
}

/** Where a piece is, `t` of the way through the burst, in an area `width` by `height`. */
export function pieceAt(
	piece: Piece,
	t: number,
	width: number,
	height: number,
): { readonly x: number; readonly y: number; readonly angle: number; readonly alpha: number } {
	return {
		x: (piece.x + piece.vx * t) * width,
		y: (-0.1 + piece.vy * t - 0.6 * t + 1.2 * t * t) * height,
		angle: piece.spin * t,
		alpha: t < 0.8 ? 1 : Math.max(0, 1 - (t - 0.8) / 0.2),
	};
}
