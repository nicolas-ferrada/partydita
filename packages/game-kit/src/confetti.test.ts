import { describe, expect, it } from 'vitest';
import { confettiPieces, pieceAt } from './confetti';
import { CONFETTI_COLORS } from './palette';

describe('confettiPieces', () => {
	it('are the same seventy on every screen, in the confetti’s colors', () => {
		const pieces = confettiPieces();
		expect(pieces).toHaveLength(70);
		expect(confettiPieces()).toEqual(pieces);
		expect(new Set(pieces.map(({ color }) => color))).toEqual(new Set(CONFETTI_COLORS));
	});
});

describe('pieceAt', () => {
	const piece = { x: 0.5, vx: 0.2, vy: 1, spin: 4, color: '#fff', size: 8 };

	it('starts above the area, thrown up, then falls', () => {
		const start = pieceAt(piece, 0, 400, 800);
		expect(start).toEqual({ x: 200, y: -80, angle: 0, alpha: 1 });
		expect(pieceAt(piece, 1, 400, 800).y).toBeCloseTo((-0.1 + 1 - 0.6 + 1.2) * 800);
	});

	it('fades out in its last fifth', () => {
		expect(pieceAt(piece, 0.8, 400, 800).alpha).toBe(1);
		expect(pieceAt(piece, 0.9, 400, 800).alpha).toBeCloseTo(0.5);
		expect(pieceAt(piece, 1, 400, 800).alpha).toBeCloseTo(0);
	});
});
