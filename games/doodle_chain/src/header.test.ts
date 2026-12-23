import { readDoodleChainGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { VIEWS, ZAPPING_VIEWS } from './fixtures';
import { headerOf } from './header';

/** The game in `phase`, from a fixture's view. */
const gameOf = (phase: string, view: object) => {
	const game = readDoodleChainGame({ phase, view });
	if (game === null) throw new Error(`No game in ${phase}.`);
	return game;
};

describe('the header', () => {
	it('counts the game’s turns from its writing, and its albums', () => {
		expect(headerOf(gameOf('write', VIEWS.write), null).count).toEqual({
			key: 'count.turn',
			n: 1,
			total: 4,
		});
		expect(headerOf(gameOf('describe', VIEWS.describe), null).count?.n).toBe(3);
		const reveal = headerOf(gameOf('reveal', VIEWS.reveal), null);
		expect(reveal.title).toBe('phase.reveal');
		expect(reveal.count).toEqual({ key: 'count.album', n: 2, total: 4 });
	});

	it('counts a Zapping’s round’s three turns as the game on its own does, writing first', () => {
		const write = headerOf(gameOf('write', ZAPPING_VIEWS.write), null);
		expect(write.title).toBe('phase.write');
		expect(write.count).toEqual({ key: 'count.turn', n: 1, total: 3 });
		expect(write.deadline).toBe(ZAPPING_VIEWS.write.endsAt);
		expect(headerOf(gameOf('draw', ZAPPING_VIEWS.draw), null).count).toEqual({
			key: 'count.turn',
			n: 2,
			total: 3,
		});
		expect(headerOf(gameOf('describe', ZAPPING_VIEWS.describe), null).count).toEqual({
			key: 'count.turn',
			n: 3,
			total: 3,
		});
	});

	it('titles a Zapping’s round’s reveal by its drawings, one card each', () => {
		const reveal = headerOf(gameOf('reveal', ZAPPING_VIEWS.reveal), null);
		expect(reveal.title).toBe('zapping.reveal');
		expect(reveal.count).toEqual({ key: 'count.drawing', n: 2, total: 4 });
		expect(reveal.deadline).toBeNull();
	});
});
