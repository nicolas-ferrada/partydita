import type { AwardsGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { snapshotOf, VIEWS } from './fixtures';
import { needsHeight } from './height';
import { screenOf } from './screen';

type Phase = keyof typeof VIEWS;

/** The ceremony in `phase`, with its view changed by `change`. */
function gameOf(phase: Phase, change: object = {}): AwardsGame {
	const { game } = screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } }));
	if (game === null) throw new Error(`The ${phase} view is off the API’s shape`);
	return game;
}

/** How many times the screen asks for the height, and lets it go, through `games`. */
function asksThrough(games: readonly (AwardsGame | null)[]) {
	const needs = games.map(needsHeight);
	const asks = needs.filter((now, at) => now && !(needs[at - 1] ?? false)).length;
	const letGo = needs.filter((now, at) => !now && (needs[at - 1] ?? false)).length;
	return { asks, letGo };
}

describe('the screen’s height', () => {
	it('is needed from the title card through every award', () => {
		expect(needsHeight(gameOf('intro'))).toBe(true);
		expect(needsHeight(gameOf('award', { index: 0 }))).toBe(true);
		expect(needsHeight(gameOf('award'))).toBe(true);
	});

	it('is let go at the night’s table, and while there’s nothing to draw', () => {
		expect(needsHeight(gameOf('table'))).toBe(false);
		expect(needsHeight(null)).toBe(false);
	});

	it('is one ask from the title card to the night’s table, as the ceremony goes', () => {
		const awards = Array.from({ length: VIEWS.award.total }, (_, index) =>
			gameOf('award', { index }),
		);
		expect(asksThrough([gameOf('intro'), ...awards, gameOf('table')])).toEqual({
			asks: 1,
			letGo: 1,
		});
		// A ceremony with no award goes from the title card to the table.
		expect(asksThrough([gameOf('intro'), gameOf('table')])).toEqual({ asks: 1, letGo: 1 });
	});
});
