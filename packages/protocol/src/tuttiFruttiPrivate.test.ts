import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import { readTuttiFruttiPrivate } from './tuttiFruttiPrivate';

const spectator = { round: 2, role: 'spectator' };
const category = { round: 0, role: 'player', category: 'A Simpsons character' };
const sheet = {
	round: 2,
	role: 'player',
	answers: { animal: 'Monkey', color: 'Magenta', country: 'Mexico' },
};

describe('readTuttiFruttiPrivate', () => {
	it('reads each private view the contract lists', () => {
		const views = [
			spectator,
			{ round: 0, role: 'spectator' },
			category,
			{ ...category, category: null },
			sheet,
			{ ...sheet, answers: {} },
			{ ...sheet, blocked: { famous: 'M…' } },
			null,
		];
		for (const view of views) expect(readTuttiFruttiPrivate(view)).toEqual(view);
	});

	it('tells the player’s category from their answers', () => {
		const written = readTuttiFruttiPrivate(category);
		if (written?.role !== 'player' || !('category' in written)) {
			throw new Error('a category should read as one');
		}
		const name: string | null = written.category;
		expect(name).toBe('A Simpsons character');

		const saved = readTuttiFruttiPrivate(sheet);
		if (saved?.role !== 'player' || !('answers' in saved)) {
			throw new Error('a sheet should read as one');
		}
		const answers: Readonly<Record<string, string>> = saved.answers;
		expect(answers.animal).toBe('Monkey');
	});

	it('leaves out fields it doesn’t know', () => {
		expect(readTuttiFruttiPrivate({ ...spectator, answers: { animal: 'Monkey' } })).toEqual(
			spectator,
		);
		expect(readTuttiFruttiPrivate({ ...sheet, draft: 'Mo' })).toEqual(sheet);
	});

	it('refuses an off-shape private view', () => {
		const offShape = [
			undefined,
			'Monkey',
			{ role: 'spectator' },
			{ round: 2, role: 'audience' },
			{ round: 2, role: 'player' },
			{ ...category, category: 3 },
			{ ...sheet, answers: { animal: 3 } },
			{ ...sheet, answers: ['Monkey'] },
			{ ...sheet, blocked: { animal: 3 } },
		];
		for (const view of offShape) expect(() => readTuttiFruttiPrivate(view)).toThrow(ProtocolError);
	});

	it('never names an answer in a failure', () => {
		expect(() => readTuttiFruttiPrivate({ ...sheet, answers: { Monkey: 3 } })).toThrow(
			/^private\.answers\.\*: expected a string$/,
		);
	});
});
