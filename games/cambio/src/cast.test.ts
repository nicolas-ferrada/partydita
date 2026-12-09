import { describe, expect, it } from 'vitest';
import { castOf } from './cast';

const everyone = (): boolean => true;
const FOUR = { players: ['ana', 'beto', 'caro', 'dani'], in: ['ana', 'beto', 'caro', 'dani'] };

describe('castOf', () => {
	it('makes the player the star where they play, with two others turning the rope', () => {
		expect(castOf(FOUR, 'beto', 'play', everyone)).toEqual({
			star: 'beto',
			out: false,
			turners: ['ana', 'caro'],
		});
	});

	it('draws the player out of the game as the star still, watching', () => {
		const view = { players: FOUR.players, in: ['ana', 'caro'] };
		expect(castOf(view, 'beto', 'watch', everyone)).toEqual({
			star: 'beto',
			out: true,
			turners: ['ana', 'caro'],
		});
	});

	it('shows the audience one who still plays', () => {
		const view = { players: FOUR.players, in: ['caro', 'dani'] };
		expect(castOf(view, 'zoe', 'watch', everyone)).toMatchObject({ star: 'caro', out: false });
	});

	it('shows a player who can’t play this version another who still plays, or else themselves', () => {
		expect(castOf(FOUR, 'ana', 'outdated', everyone).star).toBe('beto');
		const alone = { players: ['ana', 'beto'], in: ['ana'] };
		expect(castOf(alone, 'ana', 'unsupported', everyone)).toMatchObject({
			star: 'ana',
			out: false,
		});
	});

	it('turns the rope with those still in first, then those out', () => {
		const view = { players: FOUR.players, in: ['dani', 'ana'] };
		expect(castOf(view, 'ana', 'play', everyone).turners).toEqual(['dani', 'beto']);
	});

	it('holds the rope’s end on a post where fewer than two others are in the game', () => {
		const pair = { players: ['ana', 'beto'], in: ['ana', 'beto'] };
		expect(castOf(pair, 'ana', 'play', everyone).turners).toEqual(['beto', null]);
		const solo = { players: ['ana'], in: ['ana'] };
		expect(castOf(solo, 'ana', 'play', everyone).turners).toEqual([null, null]);
	});

	it('draws only those with a seat, as the seat says what they wear', () => {
		const seated = (id: string): boolean => id !== 'beto' && id !== 'zoe';
		expect(castOf(FOUR, 'zoe', 'watch', seated)).toEqual({
			star: 'ana',
			out: false,
			turners: ['caro', 'dani'],
		});
		expect(castOf(FOUR, 'beto', 'play', seated)).toEqual({
			star: null,
			out: false,
			turners: ['ana', 'caro'],
		});
	});
});
