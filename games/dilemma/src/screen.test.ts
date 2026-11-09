import { describe, expect, it } from 'vitest';
import { ANA, BETO, snapshotOf, VIEWS, ZOE } from './fixtures';
import { screenOf } from './screen';

describe('what the screen draws from', () => {
	it('reads each phase and its view, and who the player is', () => {
		for (const phase of ['choose', 'reveal', 'game_over'] as const) {
			const screen = screenOf(snapshotOf(phase));
			expect(screen.game?.phase, phase).toBe(phase);
			expect(screen.you).toBe(BETO);
			expect(screen.watching).toBe(false);
			expect(screen.hosting).toBe(false);
		}
		expect(screenOf(snapshotOf('choose', { you: ANA })).hosting).toBe(true);
	});

	it('draws nothing of a phase it doesn’t know, or a view off the API’s shape', () => {
		expect(screenOf(snapshotOf('auction')).game).toBeNull();
		const three = { ...VIEWS.choose.dilemma, options: ['A', 'B', 'C'] };
		expect(screenOf(snapshotOf('choose', { view: { ...VIEWS.choose, dilemma: three } })).game).toBe(
			null,
		);
		expect(screenOf(snapshotOf('reveal', { view: VIEWS.choose })).game).toBeNull();
	});

	it('has the player watch where the room says so, the view’s players leave them out, or their own view does', () => {
		expect(screenOf(snapshotOf('choose', { you: ZOE })).watching).toBe(true);
		expect(screenOf(snapshotOf('choose', { watching: true })).watching).toBe(true);
		const spectator = { index: 3, role: 'spectator' };
		expect(screenOf(snapshotOf('choose', { own: spectator })).watching).toBe(true);
		expect(screenOf(snapshotOf('auction', { you: ZOE })).watching).toBe(false);
	});

	it('reads the pick the server holds, from the player’s own view of the dilemma on screen', () => {
		for (const choice of [0, 1, null]) {
			const own = { index: 3, role: 'player', choice };
			expect(screenOf(snapshotOf('choose', { own })).pick, String(choice)).toBe(choice);
		}
	});

	it('reads no pick from the player’s own view of another dilemma, as the last one’s for a moment', () => {
		const own = { index: 2, role: 'player', choice: 1 };
		expect(screenOf(snapshotOf('choose', { own })).pick).toBeNull();
	});

	it('reads no pick without one: no view of their own, one who watches, or off the API’s shape', () => {
		for (const own of [
			null,
			{ index: 3, role: 'spectator' },
			{ index: 3, role: 'player', choice: 2 },
		])
			expect(screenOf(snapshotOf('choose', { own })).pick, JSON.stringify(own)).toBeNull();
		expect(
			screenOf(snapshotOf('auction', { own: { index: 3, role: 'player', choice: 1 } })).pick,
		).toBeNull();
	});

	it('has a seated player play, whatever their own view says of their pick', () => {
		for (const own of [{ index: 3, role: 'player', choice: 1 }, null, { role: 'nonsense' }]) {
			expect(screenOf(snapshotOf('choose', { own })).watching, JSON.stringify(own)).toBe(false);
		}
	});
});
