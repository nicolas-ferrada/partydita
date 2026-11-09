import { AUDIENCE_SEAT, type RatedBut } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, VIEWS } from './fixtures';
import { guessesOf, revealedOf } from './reveal';

const ROOM = [ANA, BETO, CARO, DANI];

/** A revealed but whose number is `target`, guessed as `guesses`, each scoring as `points`. */
const but = (
	target: number,
	guesses: Readonly<Record<string, number>>,
	points: Readonly<Record<string, number>> = {},
): RatedBut => ({
	id: 0,
	text: 'snores like a tractor',
	by: ANA,
	target,
	guesses,
	average: null,
	miss: null,
	points,
	writer: 0,
});

describe('revealedOf', () => {
	it('is the but on screen, the round’s last revealed', () => {
		const view = { ...VIEWS.reveal, rated: [...VIEWS.reveal.rated] };
		expect(revealedOf(view)).toBe(view.rated[1]);
	});

	it('is none where the view holds no revealed but for the one on screen', () => {
		expect(revealedOf({ current: { id: 1, text: 'claps' }, rated: [] })).toBeNull();
	});
});

describe('guessesOf', () => {
	it('puts the closest guesses first, above or under the number alike', () => {
		const ids = guessesOf(but(5, { [ANA]: 9, [BETO]: 3, [CARO]: 5, [DANI]: 6 }), ROOM).map(
			({ id }) => id,
		);
		expect(ids).toEqual([CARO, DANI, BETO, ANA]);
	});

	it('keeps tied guesses in the room’s order, whatever the view’s order', () => {
		const tied = but(5, { [DANI]: 4, [BETO]: 6, [CARO]: 5, [ANA]: 4 });
		expect(guessesOf(tied, ROOM).map(({ id }) => id)).toEqual([CARO, ANA, BETO, DANI]);
	});

	it('puts tied guesses of anyone no longer seated after the room’s, as the view has them', () => {
		const tied = but(5, { gone: 4, [AUDIENCE_SEAT]: 6, [CARO]: 4, [BETO]: 9 });
		expect(guessesOf(tied, ROOM).map(({ id }) => id)).toEqual([CARO, 'gone', AUDIENCE_SEAT, BETO]);
	});

	it('gives each guess and its points as the view has them, none where it has none', () => {
		expect(guessesOf(but(9, { [BETO]: 8, [CARO]: 1 }, { [BETO]: 5 }), ROOM)).toEqual([
			{ id: BETO, guess: 8, points: 5 },
			{ id: CARO, guess: 1, points: 0 },
		]);
	});

	it('is none when nobody guessed', () => {
		expect(guessesOf(but(9, {}), ROOM)).toEqual([]);
	});
});
