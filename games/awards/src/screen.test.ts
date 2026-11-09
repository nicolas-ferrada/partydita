import { describe, expect, it } from 'vitest';
import { ANA, BETO, snapshotOf, VIEWS } from './fixtures';
import { enterOf, screenOf } from './screen';

describe('screenOf', () => {
	it('reads each phase’s view, as the server sends it, and who’s who', () => {
		for (const phase of ['intro', 'award', 'table'] as const) {
			const screen = screenOf(snapshotOf(phase));
			expect(screen.game?.phase, phase).toBe(phase);
			expect(screen.game?.view.index, phase).toBe(VIEWS[phase].index);
			expect(screen.you).toBe(BETO);
			expect(screen.hosting).toBe(false);
		}
		expect(screenOf(snapshotOf('intro', { you: ANA })).hosting).toBe(true);
	});

	it('says whether the player only watches the ceremony, as the room says', () => {
		expect(screenOf(snapshotOf('intro')).watching).toBe(false);
		expect(screenOf(snapshotOf('intro', { watching: true })).watching).toBe(true);
		expect(screenOf(snapshotOf('encore', { you: ANA, watching: true })).watching).toBe(true);
	});

	it('has nothing to draw for a phase this app doesn’t know, or a view off the API’s shape', () => {
		expect(screenOf(snapshotOf('encore')).game).toBeNull();
		expect(screenOf(snapshotOf('award', { view: VIEWS.intro })).game).toBeNull();
		expect(screenOf(snapshotOf('table', { view: {} })).game).toBeNull();
	});
});

describe('enterOf', () => {
	it('comes in again on each phase and each award', () => {
		const at = (phase: 'intro' | 'award' | 'table', index?: number) =>
			enterOf(
				screenOf(
					snapshotOf(phase, {
						view: index === undefined ? VIEWS[phase] : { ...VIEWS[phase], index },
					}),
				).game,
			);
		const seen = [at('intro'), at('award', 0), at('award', 1), at('award', 3), at('table')];
		expect(new Set(seen).size).toBe(seen.length);
		expect(at('award', 3)).toBe(at('award', 3));
		expect(enterOf(null)).toBe('');
	});
});
