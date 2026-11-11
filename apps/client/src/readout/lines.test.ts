import { describe, expect, it } from 'vitest';
import { textProblems } from '../gameHost/texts';
import { loadLines } from './lines';
import type { LoadReading } from './loads';
import { READOUT_TEXTS, readoutTranslator } from './say';

const english = readoutTranslator('en');

const reading: LoadReading = {
	firstScreen: 1234.4,
	plaza: 3401,
	longTasks: { count: 4, longest: 819.6 },
	heap: 23_456_789,
};

describe('the readout’s texts', () => {
	it('have the same keys and parameters in every language, none empty', () => {
		expect(textProblems(READOUT_TEXTS)).toEqual([]);
	});
});

describe('loadLines', () => {
	it('gives the times from the navigation, the long tasks and the heap, a line each', () => {
		expect(loadLines(reading, english)).toEqual([
			'first screen: 1.23 s',
			'plaza’s first frame: 3.4 s',
			'long tasks: 4, the longest 820 ms',
			'JS heap: 23.5 MB',
		]);
	});

	it('says there were no long tasks, with no longest', () => {
		expect(loadLines({ ...reading, longTasks: { count: 0, longest: 0 } }, english)[2]).toBe(
			'long tasks: 0',
		);
	});

	it('shows a dash for what the browser doesn’t report, or hasn’t come yet', () => {
		expect(
			loadLines({ firstScreen: null, plaza: null, longTasks: null, heap: null }, english),
		).toEqual(['first screen: —', 'plaza’s first frame: —', 'long tasks: —', 'JS heap: —']);
	});

	it('writes the numbers the language’s way', () => {
		const lines = loadLines(reading, readoutTranslator('es'));
		expect(lines[0]).toContain('1,23 s');
		expect(lines[3]).toContain('23,5 MB');
	});
});
