import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, VIEWS } from './fixtures';
import { totalsBefore } from './result';

describe('a word’s result', () => {
	it('ranks each player from their total before the word, the server’s less what it gave them', () => {
		expect(totalsBefore(VIEWS.word_result, VIEWS.word_result.result)).toEqual({
			[ANA]: 1,
			[BETO]: 3,
			[CARO]: 0,
			[DANI]: 0,
		});
	});

	it('takes one the word gave nothing as they were, and leaves out who left the table', () => {
		const view = { ...VIEWS.word_result, players: [ANA, BETO, DANI] };
		const result = { ...VIEWS.word_result.result, points: { [BETO]: 6 } };
		expect(totalsBefore(view, result)).toEqual({ [ANA]: 4, [BETO]: 3, [DANI]: 1 });
	});
});
