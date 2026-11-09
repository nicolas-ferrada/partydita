import { TICK_UNDER_SECONDS } from '@partydita/game-kit';
import { readDilemmaGame, type DilemmaGame, type DilemmaPhase } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { CLOSES_AT, VIEWS } from './fixtures';
import { duelShows, enterOf, headerOf, wideOf } from './header';
import { layoutOf } from './layout';

const DEADLINE = 60_000;

const gameOf = (phase: DilemmaPhase, view: object = VIEWS[phase]): DilemmaGame => {
	const game = readDilemmaGame({ phase, view });
	if (game === null) throw new Error(phase);
	return game;
};

describe('the header', () => {
	it('names the dilemma by its number from 1, of the game’s, and its category, as it’s picked and revealed', () => {
		for (const phase of ['choose', 'reveal'] as const) {
			expect(headerOf(gameOf(phase), DEADLINE), phase).toMatchObject({
				count: { n: 4, total: 10 },
				category: { cat: 'food', catName: 'Food' },
			});
		}
	});

	it('has no number nor category on the game’s end, whose title is its own', () => {
		expect(headerOf(gameOf('game_over'), DEADLINE)).toMatchObject({
			count: null,
			category: null,
		});
	});

	it('counts the pick down to when it closes, as the view says, urgent in its last seconds', () => {
		expect(headerOf(gameOf('choose'), DEADLINE)).toMatchObject({
			deadline: CLOSES_AT,
			urgentUnder: TICK_UNDER_SECONDS,
		});
	});

	it('counts the reveal and the game’s end down to the phase’s deadline, never urgent', () => {
		for (const phase of ['reveal', 'game_over'] as const) {
			expect(headerOf(gameOf(phase), DEADLINE), phase).toMatchObject({
				deadline: DEADLINE,
				urgentUnder: 0,
			});
		}
		expect(headerOf(gameOf('reveal'), null).deadline).toBeNull();
	});
});

describe('what the phase comes in again on', () => {
	it('is the phase and the dilemma, as the production client’s', () => {
		expect(enterOf(gameOf('choose'))).toBe('choose:3');
		expect(enterOf(gameOf('reveal'))).toBe('reveal:3');
		expect(enterOf(gameOf('choose', { ...VIEWS.choose, index: 4 }))).toBe('choose:4');
		expect(enterOf(gameOf('game_over'))).toBe('game_over:9');
	});
});

describe('the duel', () => {
	it('shows as the dilemma is picked and revealed, which asks for the screen’s height', () => {
		expect(duelShows(gameOf('choose'))).toBe(true);
		expect(duelShows(gameOf('reveal'))).toBe(true);
	});

	it('goes on the game’s end, which lets the height go, and while there’s nothing to draw', () => {
		expect(duelShows(gameOf('game_over'))).toBe(false);
		expect(duelShows(null)).toBe(false);
	});

	it('grows wider than the column only while it shows with its options side by side', () => {
		const sideBySide = layoutOf({ width: 1109, height: 951 });
		const stacked = layoutOf({ width: 390, height: 744 });
		expect(wideOf(gameOf('choose'), sideBySide)).toBe(true);
		expect(wideOf(gameOf('reveal'), sideBySide)).toBe(true);
		expect(wideOf(gameOf('choose'), stacked)).toBe(false);
		expect(wideOf(gameOf('game_over'), sideBySide)).toBe(false);
		expect(wideOf(null, sideBySide)).toBe(false);
	});
});
