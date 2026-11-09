import type { GameSnapshot } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, snapshotOf, VIEWS, ZOE } from './fixtures';
import { screenOf } from './screen';

const withPrivate = (room: GameSnapshot, own: unknown): GameSnapshot => ({ ...room, private: own });

describe('screenOf', () => {
	it('reads each phase’s public view', () => {
		for (const phase of ['question', 'reveal', 'game_over'] as const) {
			expect(screenOf(snapshotOf(phase)).game?.phase, phase).toBe(phase);
		}
	});

	it('draws nothing for a phase it doesn’t know, or a view off the API’s shape', () => {
		expect(screenOf(snapshotOf('auction')).game).toBeNull();
		expect(
			screenOf(snapshotOf('reveal', { view: { ...VIEWS.reveal, correct: 7 } })).game,
		).toBeNull();
	});

	it('reads the player’s own private view, or none off the API’s shape', () => {
		const answered = { index: 3, role: 'player', choice: 2 };
		expect(screenOf(withPrivate(snapshotOf('question'), answered)).own).toEqual(answered);
		expect(screenOf(snapshotOf('question')).own).toBeNull();
		expect(screenOf(withPrivate(snapshotOf('question'), { role: 'judge' })).own).toBeNull();
	});

	it('has the player watch where the room says so, the view seats them not, or their view says so', () => {
		expect(screenOf(snapshotOf('question')).watching).toBe(false);
		expect(screenOf(snapshotOf('question', { watching: true })).watching).toBe(true);
		expect(screenOf(snapshotOf('question', { you: ZOE })).watching).toBe(true);
		const spectator = withPrivate(snapshotOf('question'), { index: 3, role: 'spectator' });
		expect(screenOf(spectator).watching).toBe(true);
	});

	it('leaves a private view of the question before out, which may linger a moment', () => {
		const before = withPrivate(snapshotOf('question'), { index: 2, role: 'spectator' });
		expect(screenOf(before).watching).toBe(false);
	});

	it('knows who hosts and who plays', () => {
		expect(screenOf(snapshotOf('question', { you: ANA })).hosting).toBe(true);
		expect(screenOf(snapshotOf('question')).hosting).toBe(false);
		expect(screenOf(snapshotOf('question')).seats.get(BETO)?.name).toBe('Beto');
	});
});
