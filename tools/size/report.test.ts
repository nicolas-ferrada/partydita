import { describe, expect, it } from 'vitest';
import type { MeasuredFile } from './measure.ts';
import { formatTable, formatVerdict, judge } from './report.ts';

const files: MeasuredFile[] = [
	{ path: 'assets/index.css', raw: 8_000, brotli: 2_000 },
	{ path: 'assets/index.js', raw: 300_000, brotli: 90_000 },
	{ path: 'assets/plaza.js', raw: 2_000_000, brotli: 600_000 },
	{ path: 'assets/quiz.js', raw: 40_000, brotli: 12_000 },
	{ path: 'index.html', raw: 600, brotli: 300 },
];
const entry = ['index.html', 'assets/index.js', 'assets/index.css'];

describe('judge', () => {
	it("sums the brotli sizes of the entry's files only", () => {
		const report = judge(files, entry, 250_000);
		expect(report.total).toBe(92_300);
		expect(report.entry.map(({ path }) => path)).toEqual(entry);
	});

	it('keeps the lazy chunks out of the total, each listed on its own', () => {
		const report = judge(files, entry, 250_000);
		expect(report.rest.map(({ path }) => path)).toEqual(['assets/plaza.js', 'assets/quiz.js']);
		expect(report.over).toBe(92_300 - 250_000);
	});

	it('is over the budget by the bytes past it', () => {
		expect(judge(files, entry, 90_000).over).toBe(2_300);
	});

	it('fits a total exactly at the budget', () => {
		expect(judge(files, entry, 92_300).over).toBe(0);
	});

	it('fails on an entry file the build did not output', () => {
		expect(() => judge(files, [...entry, 'assets/gone.js'], 250_000)).toThrow(
			"The entry loads assets/gone.js, which isn't in the build output",
		);
	});
});

describe('formatTable', () => {
	it('lists every file with its raw and brotli sizes, the entry apart from the rest', () => {
		expect(formatTable(judge(files, entry, 250_000))).toEqual([
			'The client build, in KB of 1000 bytes, with brotli at maximum quality:',
			'                           raw      brotli',
			'Entry, loaded before the app is interactive (counted):',
			'  index.html           0.60 KB     0.30 KB',
			'  assets/index.js    300.00 KB    90.00 KB',
			'  assets/index.css     8.00 KB     2.00 KB',
			'Not in the entry, such as lazy chunks (not counted):',
			'  assets/plaza.js   2000.00 KB   600.00 KB',
			'  assets/quiz.js      40.00 KB    12.00 KB',
		]);
	});

	it('says none when every file is in the entry', () => {
		const all = files.map(({ path }) => path);
		expect(formatTable(judge(files, all, 250_000)).slice(-2)).toEqual([
			'Not in the entry, such as lazy chunks (not counted):',
			'  none',
		]);
	});
});

describe('formatVerdict', () => {
	it('says by how much the entry is over the budget', () => {
		expect(formatVerdict(judge(files, entry, 90_000))).toBe(
			'The entry is 92.30 KB brotli, against a budget of 90.00 KB: over by 2.30 KB (2300 bytes).',
		);
	});

	it('says how much is left when the entry fits', () => {
		expect(formatVerdict(judge(files, entry, 250_000))).toBe(
			'The entry is 92.30 KB brotli, against a budget of 250.00 KB: within it, with 157.70 KB to spare.',
		);
		expect(formatVerdict(judge(files, entry, 92_300))).toBe(
			'The entry is 92.30 KB brotli, against a budget of 92.30 KB: within it, with 0.00 KB to spare.',
		);
	});
});
