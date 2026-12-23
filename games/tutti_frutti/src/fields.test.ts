import { checkTuttiFruttiLetter } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { bastaOf, filledOf, markOf, nextEmpty } from './fields';

const ENGLISH = ['the', 'a', 'an'];
const SPANISH = ['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas'];

describe('markOf', () => {
	it('marks each answer as the protocol’s letter check tells it', () => {
		const answers = [
			['Monkey', 'M', ENGLISH, { filled: true, says: null }],
			['  monkey ', 'M', ENGLISH, { filled: true, says: null }],
			['Mónica', 'M', ENGLISH, { filled: true, says: null }],
			['the Maroon', 'M', ENGLISH, { filled: true, says: null }],
			['the Tiger', 'T', ENGLISH, { filled: true, says: null }],
			['the Apple', 'T', ENGLISH, { filled: true, says: 'article' }],
			['Dog', 'M', ENGLISH, { filled: false, says: 'wrong' }],
			['M', 'M', ENGLISH, { filled: false, says: null }],
			['', 'M', ENGLISH, { filled: false, says: null }],
			['la Llama', 'L', SPANISH, { filled: true, says: null }],
			['los Ñandúes', 'L', SPANISH, { filled: true, says: 'article' }],
			['el Ñandú', 'Ñ', SPANISH, { filled: true, says: null }],
			['Nandú', 'Ñ', SPANISH, { filled: false, says: 'wrong' }],
		] as const;
		for (const [answer, letter, articles, mark] of answers) {
			expect(markOf(answer, letter, articles), answer).toEqual(mark);
		}
	});

	it('takes an ñ written as an n and its tilde for the ñ, as the server does', () => {
		const decomposed = 'ñandú';
		expect(checkTuttiFruttiLetter(decomposed, 'Ñ', SPANISH)).toBe('ok');
		expect(markOf(decomposed, 'Ñ', SPANISH)).toEqual({ filled: true, says: null });
		expect(markOf(decomposed, 'N', SPANISH)).toEqual({ filled: false, says: 'wrong' });
		expect(markOf(`el ${decomposed}`, 'E', SPANISH)).toEqual({ filled: true, says: 'article' });
	});

	it('says a word isn’t allowed while the field holds what the server refused, and only then', () => {
		const blocked = { filled: false, says: 'blocked' };
		expect(markOf('Mean word', 'M', ENGLISH, 'Mean word')).toEqual(blocked);
		// The server takes the spaces out before it compares.
		expect(markOf('  Mean   word ', 'M', ENGLISH, 'Mean word')).toEqual(blocked);
		// Before the letter: it's the first thing to change.
		expect(markOf('Bad word', 'M', ENGLISH, 'Bad word')).toEqual(blocked);
		expect(markOf('Mean words', 'M', ENGLISH, 'Mean word')).toEqual({ filled: true, says: null });
		expect(markOf('', 'M', ENGLISH, 'Mean word')).toEqual({ filled: false, says: null });
	});

	it('agrees with the protocol’s check on every status', () => {
		for (const answer of ['Mango', 'the Moon', 'the Tower', 'Apple', 'x', '', 'Ñu', 'ñu']) {
			const status = checkTuttiFruttiLetter(answer, 'M', ENGLISH);
			const mark = markOf(answer, 'M', ENGLISH);
			expect(mark.filled, answer).toBe(status === 'ok' || status === 'article');
			expect(mark.says, answer).toBe(
				status === 'wrong_letter' ? 'wrong' : status === 'article' ? 'article' : null,
			);
		}
	});
});

describe('filledOf', () => {
	it('counts the answers that start with the letter, or only through their article', () => {
		const filled = (answers: readonly string[], letter: string): number =>
			filledOf(answers.map((answer) => markOf(answer, letter, ENGLISH)));
		expect(filled(['Monkey', 'the Tiger', 'Dog', '', 'M', 'Mauve'], 'M')).toBe(2);
		expect(filled(['Monkey', 'the Mars', 'Mauve'], 'M')).toBe(3);
		expect(filled(['the Apple', 'Tiger', 'Apple'], 'T')).toBe(2);
		expect(filled([], 'M')).toBe(0);
	});

	it('leaves out one the server didn’t let through', () => {
		const marks = [markOf('Monkey', 'M', ENGLISH), markOf('Mauve', 'M', ENGLISH, 'Mauve')];
		expect(filledOf(marks)).toBe(1);
	});
});

describe('bastaOf', () => {
	it('lets STOP! be called once every category is filled', () => {
		expect(bastaOf('full', 6, 6)).toEqual({ kind: 'ready' });
		expect(bastaOf('full', 5, 6)).toEqual({ kind: 'left', count: 1 });
		expect(bastaOf('full', 0, 6)).toEqual({ kind: 'left', count: 6 });
	});

	it('lets it be called with one left where the game says all but one', () => {
		expect(bastaOf('all_but_one', 5, 6)).toEqual({ kind: 'ready' });
		expect(bastaOf('all_but_one', 6, 6)).toEqual({ kind: 'ready' });
		expect(bastaOf('all_but_one', 3, 6)).toEqual({ kind: 'left', count: 2 });
	});

	it('never lets it be called where nobody may', () => {
		expect(bastaOf('off', 6, 6)).toEqual({ kind: 'off' });
		expect(bastaOf('off', 0, 6)).toEqual({ kind: 'off' });
	});
});

describe('nextEmpty', () => {
	const ids = ['animal', 'color', 'country', 'famous'];

	it('goes to the next empty field after the one the player leaves', () => {
		expect(nextEmpty(ids, { animal: 'Moose', color: '', country: '' }, 'animal')).toBe('color');
		expect(nextEmpty(ids, { animal: 'Moose', color: 'Mauve', country: ' ' }, 'animal')).toBe(
			'country',
		);
	});

	it('goes round to the first empty one past the last field', () => {
		expect(nextEmpty(ids, { animal: '', color: 'Mauve', famous: 'Madonna' }, 'famous')).toBe(
			'animal',
		);
		expect(nextEmpty(ids, { animal: 'Moose', color: '', famous: 'x' }, 'country')).toBe('color');
	});

	it('stays on the field the player is in where it’s the only empty one', () => {
		const texts = { animal: 'Moose', color: 'Mauve', country: '', famous: 'Madonna' };
		expect(nextEmpty(ids, texts, 'country')).toBe('country');
	});

	it('goes nowhere once every field holds something', () => {
		const texts = { animal: 'Moose', color: 'Dog', country: 'Peru', famous: 'M' };
		expect(nextEmpty(ids, texts, 'color')).toBeNull();
	});
});
