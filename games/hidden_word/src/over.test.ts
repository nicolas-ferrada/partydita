import { describe, expect, it } from 'vitest';
import { ANA, BETO, VIEWS } from './fixtures';
import { podiumShows } from './over';

describe('the game’s end', () => {
	it('stands the best on a podium where the server names winners among more than one', () => {
		expect(podiumShows(VIEWS.game_over)).toBe(true);
		expect(podiumShows({ ...VIEWS.game_over, winners: [ANA, BETO] })).toBe(true);
	});

	it('has no podium of zeros, where nobody scored', () => {
		expect(podiumShows({ ...VIEWS.game_over, winners: [] })).toBe(false);
	});

	it('has no podium for one alone at the table', () => {
		expect(podiumShows({ ...VIEWS.game_over, players: [BETO], winners: [BETO] })).toBe(false);
	});

	it('has no podium where the game ended for too few players', () => {
		expect(podiumShows({ ...VIEWS.game_over, endReason: 'not_enough_players' })).toBe(false);
	});
});
