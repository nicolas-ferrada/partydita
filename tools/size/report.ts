// The size report: each budgeted group of files, such as the entry, its brotli total against its
// budget, with a line for every built file.
import { KB } from './budget.ts';
import type { MeasuredFile } from './measure.ts';

/** A group of built files with a budget of its own. */
export interface Budgeted {
	/** The group as a verdict names it, such as "The entry". */
	readonly subject: string;
	/** The group as the table heads it, saying when it loads. */
	readonly heading: string;
	readonly paths: readonly string[];
	/** Brotli bytes. */
	readonly budget: number;
}

export interface GroupReport {
	readonly subject: string;
	readonly heading: string;
	readonly files: readonly MeasuredFile[];
	/** The group's brotli bytes. */
	readonly total: number;
	readonly budget: number;
	/** Bytes over the budget: zero or less when the group fits. */
	readonly over: number;
}

export interface SizeReport {
	readonly groups: readonly GroupReport[];
	/** Every other built file, such as a game's chunk: listed, never counted. */
	readonly rest: readonly MeasuredFile[];
}

/** Sums the brotli sizes of each group's files and weighs each total against its budget. */
export function judge(files: readonly MeasuredFile[], budgeted: readonly Budgeted[]): SizeReport {
	const byPath = new Map(files.map((file) => [file.path, file]));
	const groups = budgeted.map(({ subject, heading, paths, budget }) => {
		const grouped = paths.map((path) => {
			const file = byPath.get(path);
			if (!file) throw new Error(`${subject} loads ${path}, which isn't in the build output`);
			return file;
		});
		const total = grouped.reduce((sum, { brotli }) => sum + brotli, 0);
		return { subject, heading, files: grouped, total, budget, over: total - budget };
	});
	const counted = new Set(budgeted.flatMap(({ paths }) => paths));
	return { groups, rest: files.filter(({ path }) => !counted.has(path)) };
}

/** Whether any group is over its budget. */
export const overBudget = ({ groups }: SizeReport): boolean => groups.some(({ over }) => over > 0);

/** A size in KB, as the report writes it. */
export const kb = (bytes: number): string => `${(bytes / KB).toFixed(2)} KB`;

/** One row per file, raw and brotli, under the heading of its group, and the rest apart. */
export function formatTable({ groups, rest }: SizeReport): string[] {
	const files = [...groups.flatMap((group) => group.files), ...rest];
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
		...groups.flatMap(({ heading, files: grouped }) => [`${heading} (counted):`, ...rows(grouped)]),
		'In no budget, such as lazy chunks (not counted):',
		...rows(rest),
	];
}

/** Each group's total against its budget, and by how much it fits or goes over, a line each. */
export function formatVerdict({ groups }: SizeReport): string[] {
	return groups.map(({ subject, total, budget, over }) => {
		const sizes = `${subject} is ${kb(total)} brotli, against a budget of ${kb(budget)}`;
		return over > 0
			? `${sizes}: over by ${kb(over)} (${over} bytes).`
			: `${sizes}: within it, with ${kb(-over)} to spare.`;
	});
}
