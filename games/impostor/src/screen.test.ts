import { IMPOSTOR_PHASES } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, DANI, PRIVATE, SEATED_PHASES, snapshotOf, VIEWS, WORD, ZOE } from './fixtures';
import { screenOf } from './screen';

describe('screenOf', () => {
	it('reads every phase and its public view', () => {
		for (const phase of IMPOSTOR_PHASES) {
			expect(screenOf(snapshotOf(phase)).game?.phase, phase).toBe(phase);
		}
	});

	it('gives a civilian their word, from their private view, while the round hides it', () => {
		for (const phase of SEATED_PHASES) {
			const screen = screenOf(snapshotOf(phase, { own: PRIVATE.civilian() }));
			expect(screen.card, phase).toEqual({
				kind: 'civilian',
				word: WORD,
				category: expect.objectContaining({ id: 'fruits_vegetables' }),
			});
			expect(screen.watching, phase).toBe(false);
		}
	});

	it('tells the impostor they are, with the category and no word', () => {
		for (const phase of SEATED_PHASES) {
			const screen = screenOf(snapshotOf(phase, { own: PRIVATE.impostor() }));
			expect(screen.card.kind, phase).toBe('impostor');
			expect(JSON.stringify(screen.card), phase).not.toContain(WORD);
		}
	});

	it('gives one who watches no card, in every phase, and says they watch', () => {
		for (const phase of IMPOSTOR_PHASES) {
			const screen = screenOf(
				snapshotOf(phase, { you: ZOE, watching: true, own: PRIVATE.spectator() }),
			);
			expect(screen.card, phase).toEqual({ kind: 'none' });
			expect(screen.watching, phase).toBe(true);
			expect(screen.myVote, phase).toBeNull();
		}
	});

	it('takes a member the game didn’t seat, or a spectator’s private view, as watching', () => {
		const unseated = screenOf(snapshotOf('clues', { you: ZOE, own: PRIVATE.civilian() }));
		expect(unseated).toMatchObject({ watching: true, card: { kind: 'none' } });
		const told = screenOf(snapshotOf('clues', { own: PRIVATE.spectator() }));
		expect(told).toMatchObject({ watching: true, card: { kind: 'none' } });
	});

	it('gives no card once the round is over and its word public', () => {
		for (const phase of ['round_result', 'game_over']) {
			expect(screenOf(snapshotOf(phase, { own: null })).card, phase).toEqual({ kind: 'none' });
		}
	});

	it('leaves out a private view of another round, as one that lags behind the public one', () => {
		const lagging = screenOf(snapshotOf('role_reveal', { own: PRIVATE.civilian(1, DANI) }));
		expect(lagging.card).toEqual({ kind: 'none' });
		expect(lagging.myVote).toBeNull();
	});

	it('gives the player’s vote in this ballot', () => {
		expect(screenOf(snapshotOf('vote', { own: PRIVATE.impostor(2, DANI) })).myVote).toBe(DANI);
	});

	it('says who hosts, and whether the room is live', () => {
		expect(screenOf(snapshotOf('clues')).hosting).toBe(false);
		expect(screenOf(snapshotOf('clues', { host: BETO })).hosting).toBe(true);
		expect(screenOf(snapshotOf('clues', { host: null })).hosting).toBe(false);
		expect(screenOf(snapshotOf('clues', { live: false })).live).toBe(false);
	});

	it('draws nothing for a phase this app doesn’t know, or a view off the API’s shape', () => {
		expect(screenOf(snapshotOf('encore', { view: VIEWS.clues })).game).toBeNull();
		expect(
			screenOf(snapshotOf('clues', { view: { ...VIEWS.clues, currentTurn: null } })).game,
		).toBeNull();
	});

	it('gives no card from a private view off the API’s shape', () => {
		const offShape = { ...PRIVATE.impostor(), word: WORD };
		const screen = screenOf(snapshotOf('clues', { own: offShape }));
		expect(screen.card).toEqual({ kind: 'none' });
		expect(JSON.stringify(screen.card)).not.toContain(WORD);
	});

	it('knows each seat by its id', () => {
		expect(screenOf(snapshotOf('clues')).seats.get(ANA)?.name).toBe('Ana');
	});
});
