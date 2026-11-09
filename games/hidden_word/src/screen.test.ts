import { describe, expect, it } from 'vitest';
import { ANA, BETO, snapshotOf, VIEWS, ZOE } from './fixtures';
import { screenOf } from './screen';

describe('what the screen draws from', () => {
	it('reads each phase and its view, and who the player is', () => {
		for (const phase of ['turn', 'word_result', 'game_over'] as const) {
			const screen = screenOf(snapshotOf(phase));
			expect(screen.game?.phase, phase).toBe(phase);
			expect(screen.you).toBe(BETO);
			expect(screen.watching).toBe(false);
			expect(screen.hosting).toBe(false);
		}
		expect(screenOf(snapshotOf('turn', { you: ANA })).hosting).toBe(true);
	});

	it('draws nothing of a phase it doesn’t know, a view off the API’s shape or of the earlier rules', () => {
		expect(screenOf(snapshotOf('auction')).game).toBeNull();
		expect(screenOf(snapshotOf('turn', { view: { ...VIEWS.turn, board: 'POLAR' } })).game).toBe(
			null,
		);
		expect(screenOf(snapshotOf('turn', { view: { ...VIEWS.turn, rules: 'v2' } })).game).toBe(null);
	});

	it('has the player watch where the room says so, or the view’s players leave them out', () => {
		expect(screenOf(snapshotOf('turn', { you: ZOE })).watching).toBe(true);
		expect(screenOf(snapshotOf('turn', { watching: true })).watching).toBe(true);
		expect(screenOf(snapshotOf('auction', { you: ZOE })).watching).toBe(false);
	});
});
