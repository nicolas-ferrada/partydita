import { describe, expect, it } from 'vitest';
import { ANA, BETO, snapshotOf, VIEWS } from './fixtures';
import { nextAction, nextOf } from './next';
import { screenOf } from './screen';

const REVEAL = VIEWS.award.revealAt;

/** "Next" as the screen of `you` shows it in `phase`, with the server's clock at `now`. */
const next = (
	phase: string,
	{
		you = ANA,
		watching = false,
		now = REVEAL,
	}: { you?: string; watching?: boolean; now?: number | null } = {},
) => {
	const screen = screenOf(snapshotOf(phase, { you, watching }));
	return nextOf(screen.game, screen, now);
};

describe('nextOf', () => {
	it('shows only to the host who’s seated, under the title card and each award, in a room of their own', () => {
		expect(next('intro')).toBe('ready');
		expect(next('award')).toBe('ready');
		expect(next('table')).toBe('none');
		expect(next('intro', { you: BETO })).toBe('none');
		expect(next('award', { you: BETO })).toBe('none');
		expect(next('intro', { watching: true })).toBe('none');
		expect(next('award', { watching: true })).toBe('none');
	});

	it('shows to anyone seated in a public room, which has no host, but not to one who watches', () => {
		const open = (phase: string, { mayLead = true, watching = false } = {}) => {
			const screen = screenOf({
				...snapshotOf(phase, { you: BETO, host: null, watching }),
				mayLead,
			});
			return nextOf(screen.game, screen, REVEAL);
		};
		expect(open('intro')).toBe('ready');
		expect(open('award')).toBe('ready');
		expect(open('table')).toBe('none');
		expect(open('award', { mayLead: false })).toBe('none');
		expect(open('award', { watching: true })).toBe('none');
	});

	it('shows nothing for a phase this version can’t draw', () => {
		expect(next('encore')).toBe('none');
	});

	it('waits through an award’s drumroll, until the view reveals its winners', () => {
		expect(next('award', { now: VIEWS.award.shownAt })).toBe('waiting');
		expect(next('award', { now: REVEAL - 1 })).toBe('waiting');
		expect(next('award', { now: REVEAL })).toBe('ready');
		expect(next('award', { now: REVEAL + 5_000 })).toBe('ready');
		expect(next('award', { now: null })).toBe('waiting');
	});

	it('never waits on the title card, whatever the clock says', () => {
		for (const now of [null, 0, VIEWS.intro.shownAt, VIEWS.intro.revealAt + 1])
			expect(next('intro', { now }), String(now)).toBe('ready');
	});
});

describe('nextAction', () => {
	const actionIn = (phase: string, view?: object) => {
		const game = screenOf(snapshotOf(phase, view === undefined ? {} : { view })).game;
		if (game === null) throw new Error(`no ${phase} to draw`);
		return nextAction(game);
	};

	it('names the title card, or the award on screen, by the view’s own index', () => {
		expect(actionIn('intro')).toMatchObject({ type: 'game.next', payload: { index: -1 } });
		expect(actionIn('award')).toMatchObject({ type: 'game.next', payload: { index: 3 } });
		expect(actionIn('award', { ...VIEWS.award, index: 0 })).toMatchObject({
			payload: { index: 0 },
		});
	});

	it('sends nothing from the night’s table', () => {
		expect(actionIn('table')).toBeNull();
	});
});
