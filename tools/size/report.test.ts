import { describe, expect, it } from 'vitest';
import type { MeasuredFile } from './measure.ts';
import { formatTable, formatVerdict, judge, overBudget, type Budgeted } from './report.ts';

const files: MeasuredFile[] = [
	{ path: 'assets/facades.webp', raw: 93_000, brotli: 92_000 },
	{ path: 'assets/index.css', raw: 8_000, brotli: 2_000 },
	{ path: 'assets/index.js', raw: 300_000, brotli: 90_000 },
	{ path: 'assets/plaza.js', raw: 2_000_000, brotli: 600_000 },
	{ path: 'assets/quiz.js', raw: 40_000, brotli: 12_000 },
	{ path: 'index.html', raw: 600, brotli: 300 },
];

const entry = (budget: number): Budgeted => ({
	subject: 'The entry',
	heading: 'Entry, loaded before the app is interactive',
	paths: ['index.html', 'assets/index.js', 'assets/index.css'],
	budget,
});

const plaza = (budget: number): Budgeted => ({
	subject: 'The plaza',
	heading: 'Plaza, loaded after the first screen',
	paths: ['assets/plaza.js', 'assets/facades.webp'],
	budget,
});

describe('judge', () => {
	it("sums the brotli sizes of each group's files only", () => {
		const [first, second] = judge(files, [entry(250_000), plaza(1_500_000)]).groups;
		expect(first?.total).toBe(92_300);
		expect(first?.files.map(({ path }) => path)).toEqual(entry(0).paths);
		expect(second?.total).toBe(692_000);
	});

	it('keeps the files of no group out of every total, each listed on its own', () => {
		const report = judge(files, [entry(250_000), plaza(1_500_000)]);
		expect(report.rest.map(({ path }) => path)).toEqual(['assets/quiz.js']);
		expect(report.groups[0]?.over).toBe(92_300 - 250_000);
	});

	it('is over the budget by the bytes past it, group by group', () => {
		const report = judge(files, [entry(250_000), plaza(690_000)]);
		expect(report.groups.map(({ over }) => over)).toEqual([92_300 - 250_000, 2_000]);
		expect(overBudget(report)).toBe(true);
	});

	it('fits a total exactly at the budget', () => {
		const report = judge(files, [entry(92_300), plaza(692_000)]);
		expect(report.groups.map(({ over }) => over)).toEqual([0, 0]);
		expect(overBudget(report)).toBe(false);
	});

	it('fails on a file the build did not output, naming the group', () => {
		const broken: Budgeted = { ...plaza(1_500_000), paths: ['assets/gone.js'] };
		expect(() => judge(files, [entry(250_000), broken])).toThrow(
			"The plaza loads assets/gone.js, which isn't in the build output",
		);
	});
});

describe('formatTable', () => {
	it('lists every file with its raw and brotli sizes, under its group, the rest apart', () => {
		expect(formatTable(judge(files, [entry(250_000), plaza(1_500_000)]))).toEqual([
			'The client build, in KB of 1000 bytes, with brotli at maximum quality:',
			'                              raw      brotli',
			'Entry, loaded before the app is interactive (counted):',
			'  index.html              0.60 KB     0.30 KB',
			'  assets/index.js       300.00 KB    90.00 KB',
			'  assets/index.css        8.00 KB     2.00 KB',
			'Plaza, loaded after the first screen (counted):',
			'  assets/plaza.js      2000.00 KB   600.00 KB',
			'  assets/facades.webp    93.00 KB    92.00 KB',
			'In no budget, such as lazy chunks (not counted):',
			'  assets/quiz.js         40.00 KB    12.00 KB',
		]);
	});

	it('says none when every file is in a group', () => {
		const all: Budgeted = { ...entry(250_000), paths: files.map(({ path }) => path) };
		expect(formatTable(judge(files, [all])).slice(-2)).toEqual([
			'In no budget, such as lazy chunks (not counted):',
			'  none',
		]);
	});
});

describe('formatVerdict', () => {
	it('says by how much a group is over its budget', () => {
		expect(formatVerdict(judge(files, [entry(90_000)]))).toEqual([
			'The entry is 92.30 KB brotli, against a budget of 90.00 KB: over by 2.30 KB (2300 bytes).',
		]);
	});

	it('says how much is left when a group fits, a line per group', () => {
		expect(formatVerdict(judge(files, [entry(250_000), plaza(692_000)]))).toEqual([
			'The entry is 92.30 KB brotli, against a budget of 250.00 KB: within it, with 157.70 KB to spare.',
			'The plaza is 692.00 KB brotli, against a budget of 692.00 KB: within it, with 0.00 KB to spare.',
		]);
	});
});
