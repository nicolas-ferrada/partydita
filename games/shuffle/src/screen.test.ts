import { describe, expect, it } from 'vitest';
import { ANA, BETO, snapshotOf, VIEWS, ZOE } from './fixtures';
import { screenOf } from './screen';

describe('what the screen draws from', () => {
	it('reads each phase, a round’s by the round’s game and its own phase', () => {
		expect(screenOf(snapshotOf('spin')).game?.phase).toBe('spin');
		expect(screenOf(snapshotOf('standings')).game?.phase).toBe('standings');
		expect(screenOf(snapshotOf('game_over')).game?.phase).toBe('game_over');
		const round = screenOf(snapshotOf('round')).game;
		expect(round?.phase).toBe('round');
		expect(round?.phase === 'round' && round.view.current).toMatchObject({
			game: 'quiz',
			phase: 'question',
		});
	});

	it('has nothing to draw in a phase this app doesn’t know, or off the API’s shape', () => {
		expect(screenOf(snapshotOf('spin', { roomPhase: 'auction' })).game).toBeNull();
		expect(screenOf(snapshotOf('spin', { view: { ...VIEWS.spin, next: null } })).game).toBeNull();
		expect(screenOf(snapshotOf('round', { roomPhase: 'rate:writing' })).game).toBeNull();
	});

	it('knows who the player is, whether they host, and whether they watch', () => {
		const host = screenOf(snapshotOf('spin', { you: ANA }));
		expect(host.hosting).toBe(true);
		expect(host.watching).toBe(false);
		const player = screenOf(snapshotOf('spin'));
		expect(player.you).toBe(BETO);
		expect(player.hosting).toBe(false);
		// Zoe arrived since the last spin: the match's players leave her out, whatever the room says.
		expect(screenOf(snapshotOf('spin', { you: ZOE, watching: false })).watching).toBe(true);
		expect(screenOf(snapshotOf('spin', { watching: true })).watching).toBe(true);
	});
});
