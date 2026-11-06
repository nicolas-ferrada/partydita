// The size report: the entry's brotli total against its budget, with a line for every built file.
import { KB } from './budget.ts';
import type { MeasuredFile } from './measure.ts';

export interface SizeReport {
	/** The files loaded before the app is interactive, which count toward the budget. */
	readonly entry: readonly MeasuredFile[];
	/** Every other built file, such as a lazy chunk: listed, never counted. */
	readonly rest: readonly MeasuredFile[];
	/** The entry's brotli bytes. */
	readonly total: number;
	readonly budget: number;
	/** Bytes over the budget: zero or less when the entry fits. */
	readonly over: number;
}

/** Sums the brotli sizes of the entry's files, `entryPaths`, and weighs the total against `budget`. */
export function judge(
	files: readonly MeasuredFile[],
	entryPaths: readonly string[],
	budget: number,
): SizeReport {
	const byPath = new Map(files.map((file) => [file.path, file]));
	const entry = entryPaths.map((path) => {
		const file = byPath.get(path);
		if (!file) throw new Error(`The entry loads ${path}, which isn't in the build output`);
		return file;
	});
	const counted = new Set(entryPaths);
	const rest = files.filter(({ path }) => !counted.has(path));
	const total = entry.reduce((sum, { brotli }) => sum + brotli, 0);
	return { entry, rest, total, budget, over: total - budget };
}

const kb = (bytes: number): string => `${(bytes / KB).toFixed(2)} KB`;

/** One row per file, raw and brotli, with the entry's files apart from the rest. */
export function formatTable({ entry, rest }: SizeReport): string[] {
	const files = [...entry, ...rest];
	const pathWidth = Math.max(0, ...files.map(({ path }) => path.length));
	const sizeWidth = Math.max(
		'brotli'.length,
		...files.flatMap(({ raw, brotli }) => [kb(raw).length, kb(brotli).length]),
	);
	const row = (path: string, raw: string, brotli: string): string =>
		`  ${path.padEnd(pathWidth)}  ${raw.padStart(sizeWidth)}  ${brotli.padStart(sizeWidth)}`;
	const rows = (group: readonly MeasuredFile[]): string[] =>
		group.length > 0
			? group.map(({ path, raw, brotli }) => row(path, kb(raw), kb(brotli)))
			: ['  none'];
	return [
		`The client build, in KB of ${KB} bytes, with brotli at maximum quality:`,
		row('', 'raw', 'brotli'),
		'Entry, loaded before the app is interactive (counted):',
		...rows(entry),
		'Not in the entry, such as lazy chunks (not counted):',
		...rows(rest),
	];
}

/** The entry's total against its budget, and by how much it fits or goes over. */
export function formatVerdict({ total, budget, over }: SizeReport): string {
	const sizes = `The entry is ${kb(total)} brotli, against a budget of ${kb(budget)}`;
	return over > 0
		? `${sizes}: over by ${kb(over)} (${over} bytes).`
		: `${sizes}: within it, with ${kb(-over)} to spare.`;
}
