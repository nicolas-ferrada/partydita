import { TUTTI_FRUTTI_PHASES } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, PRIVATE, snapshotOf, VIEWS, ZOE } from './fixtures';
import { screenOf } from './screen';

describe('screenOf', () => {
	it('reads every phase’s view, and who the player is', () => {
		for (const phase of TUTTI_FRUTTI_PHASES) {
			const screen = screenOf(snapshotOf(phase));
			expect(screen.game?.phase, phase).toBe(phase);
			expect(screen.you).toBe(BETO);
			expect(screen.hosting).toBe(false);
			expect(screen.watching).toBe(false);
		}
		expect(screenOf(snapshotOf('writing', { you: ANA })).hosting).toBe(true);
	});

	it('draws nothing for a phase this app doesn’t know, or a view off the API’s shape', () => {
		expect(screenOf(snapshotOf('a_newer_phase')).game).toBeNull();
		expect(screenOf(snapshotOf('writing', { view: { round: 'two' } })).game).toBeNull();
		expect(screenOf(snapshotOf('writing', { view: { ...VIEWS.writing, rules: 'v2' } })).game).toBe(
			null,
		);
	});

	it('tells one who watches, as the room says or as the view leaves them out', () => {
		expect(screenOf(snapshotOf('writing', { you: ZOE })).watching).toBe(true);
		expect(screenOf(snapshotOf('writing', { watching: true })).watching).toBe(true);
		expect(screenOf(snapshotOf('writing', { own: PRIVATE.spectator() })).watching).toBe(true);
	});

	it('reads the player’s own category only while the players write theirs', () => {
		const own = PRIVATE.category();
		expect(screenOf(snapshotOf('category_write', { own })).category).toBe('Things in a fridge');
		expect(screenOf(snapshotOf('category_draw', { own })).category).toBeNull();
		expect(screenOf(snapshotOf('category_write', { own: null })).category).toBeNull();
	});

	it('reads the player’s saved answers only while writing, and only for the round on screen', () => {
		const own = PRIVATE.answers();
		expect(screenOf(snapshotOf('writing', { own })).answers).toEqual({ animal: 'Moose' });
		expect(screenOf(snapshotOf('closing', { own })).answers).toEqual({ animal: 'Moose' });
		expect(screenOf(snapshotOf('review', { own })).answers).toBeNull();
		// One of the round before lingers a moment as the next one starts.
		expect(screenOf(snapshotOf('writing', { own: PRIVATE.answers(1) })).answers).toBeNull();
	});

	it('reads what the server didn’t let through while the writing is open or closing', () => {
		const own = PRIVATE.blocked({ color: 'Mean word' });
		expect(screenOf(snapshotOf('writing', { own }))).toMatchObject({
			answers: { animal: 'Moose' },
			blocked: { color: 'Mean word' },
		});
		expect(screenOf(snapshotOf('closing', { own })).blocked).toEqual({ color: 'Mean word' });
		expect(screenOf(snapshotOf('review', { own })).blocked).toEqual({});
		expect(screenOf(snapshotOf('writing', { own: PRIVATE.answers() })).blocked).toEqual({});
	});

	it('reads nothing private of one who watches, nor a private view off the API’s shape', () => {
		const watching = snapshotOf('writing', { you: ZOE, own: PRIVATE.answers() });
		expect(screenOf(watching).answers).toBeNull();
		expect(screenOf(snapshotOf('writing', { own: { round: 2 } })).answers).toBeNull();
	});
});
