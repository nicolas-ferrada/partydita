// What the accessibility check makes of its audits: which findings fail it, and how each state's,
// and the whole run's, read on the console.

/** How much a finding gets in a player's way, as axe-core rates it. */
export type Impact = 'critical' | 'serious' | 'moderate' | 'minor';

/** From the worst down, as the report lists them. */
export const IMPACTS: readonly Impact[] = ['critical', 'serious', 'moderate', 'minor'];

/** The findings that fail the check. The rest are listed, for review. */
export const FAILING: readonly Impact[] = ['critical', 'serious'];

/** One rule a screen breaks, or that axe-core couldn't decide on it, and where. */
export interface Finding {
	/** The rule's id, such as color-contrast. */
	readonly rule: string;
	/** Null where axe-core doesn't rate it. */
	readonly impact: Impact | null;
	/** The rule, in a line. */
	readonly help: string;
	/** The elements, as CSS selectors. */
	readonly targets: readonly string[];
}

/** One state's audit in one look: a size and a language. */
export interface Audit {
	readonly state: string;
	/** The size and the language, such as "390x844 es". */
	readonly look: string;
	/**
	 * Why the state didn't play as its data says, if it didn't: what it shows never showed, or a step
	 * found nothing to press. It isn't audited then.
	 */
	readonly error?: string;
	/** What went wrong around it: console errors, uncaught exceptions, calls it doesn't fake. */
	readonly problems: readonly string[];
	/** The rules it breaks. */
	readonly violations: readonly Finding[];
	/** What axe-core couldn't decide, for review by hand. */
	readonly incomplete: readonly Finding[];
}

/** Whether a finding fails the check. */
export const fails = (finding: Finding): boolean =>
	finding.impact !== null && FAILING.includes(finding.impact);

/** Whether an audit fails the check, by its findings. */
export const failing = (audit: Audit): boolean => audit.violations.some(fails);

/** Whether a state didn't play as its data says, which fails the check even in report-only. */
export const broken = (audit: Audit): boolean =>
	audit.error !== undefined || audit.problems.length > 0;

/** How many elements a finding lists, past which it says how many more. */
export const SHOWN_TARGETS = 6;

/** A rule as a state breaks it, in every look it breaks it in. */
interface Merged {
	readonly finding: Finding;
	readonly looks: string[];
	readonly targets: Set<string>;
}

/** Each rule once, with the looks it's in and every element, worst first. */
function merged(audits: readonly Audit[], pick: (audit: Audit) => readonly Finding[]): Merged[] {
	const byRule = new Map<string, Merged>();
	for (const audit of audits) {
		for (const finding of pick(audit)) {
			const key = `${finding.impact} ${finding.rule}`;
			const seen = byRule.get(key) ?? { finding, looks: [], targets: new Set<string>() };
			byRule.set(key, seen);
			if (!seen.looks.includes(audit.look)) seen.looks.push(audit.look);
			for (const target of finding.targets) seen.targets.add(target);
		}
	}
	return [...byRule.values()].sort(
		(a, b) =>
			rank(a.finding.impact) - rank(b.finding.impact) ||
			a.finding.rule.localeCompare(b.finding.rule),
	);
}

const rank = (impact: Impact | null): number =>
	impact === null ? IMPACTS.length : IMPACTS.indexOf(impact);

/** One state's audits in every look, as the report lists them: nothing where all are clean. */
export function formatState(state: string, audits: readonly Audit[]): string[] {
	const lines: string[] = [];
	for (const audit of audits) {
		if (audit.error !== undefined) lines.push(`  ${audit.look}: didn't play: ${audit.error}`);
		for (const problem of audit.problems) lines.push(`  ${audit.look}: ${problem}`);
	}
	const list = (title: string, pick: (audit: Audit) => readonly Finding[]) => {
		for (const { finding, looks, targets } of merged(audits, pick)) {
			const where = looks.length === audits.length ? 'every look' : looks.join(', ');
			lines.push(
				`  ${title} ${finding.impact ?? 'unrated'} ${finding.rule} (${where}): ${finding.help}`,
			);
			const shown = [...targets].slice(0, SHOWN_TARGETS);
			for (const target of shown) lines.push(`      ${target}`);
			if (targets.size > shown.length) lines.push(`      and ${targets.size - shown.length} more`);
		}
	};
	list('FAIL', (audit) => audit.violations.filter(fails));
	list('flag', (audit) => audit.violations.filter((finding) => !fails(finding)));
	list('review', (audit) => audit.incomplete);
	return lines.length === 0 ? [] : [state, ...lines];
}

/** Each state's audits in every look, by its name, in the order they came. */
export function byState(audits: readonly Audit[]): Map<string, Audit[]> {
	const states = new Map<string, Audit[]>();
	for (const audit of audits) states.set(audit.state, [...(states.get(audit.state) ?? []), audit]);
	return states;
}

/** The rules broken or left to review, with how many states each is in, worst first. */
export function tally(
	states: ReadonlyMap<string, readonly Audit[]>,
	pick: (audit: Audit) => readonly Finding[],
): { rule: string; impact: Impact | null; states: number }[] {
	const rules = new Map<string, { rule: string; impact: Impact | null; states: number }>();
	for (const audits of states.values()) {
		for (const { finding } of merged(audits, pick)) {
			const key = `${finding.impact} ${finding.rule}`;
			const seen = rules.get(key) ?? { rule: finding.rule, impact: finding.impact, states: 0 };
			rules.set(key, { ...seen, states: seen.states + 1 });
		}
	}
	return [...rules.values()].sort(
		(a, b) =>
			rank(a.impact) - rank(b.impact) || b.states - a.states || a.rule.localeCompare(b.rule),
	);
}

const plural = (count: number, one: string): string => `${count} ${one}${count === 1 ? '' : 's'}`;

/** The run's summary, and whether it passes: in report-only, findings alone don't fail it. */
export function summarize(
	audits: readonly Audit[],
	reportOnly: boolean,
): { lines: string[]; ok: boolean } {
	const states = byState(audits);
	const names = [...states.keys()];
	const brokenStates = names.filter((name) => states.get(name)?.some(broken));
	const failingStates = names.filter((name) => states.get(name)?.some(failing));
	const rules = (title: string, pick: (audit: Audit) => readonly Finding[]) => {
		const tallied = tally(states, pick);
		return [
			`${title}:${tallied.length === 0 ? ' none' : ''}`,
			...tallied.map(
				({ rule, impact, states: count }) =>
					`  ${impact ?? 'unrated'} ${rule}: ${plural(count, 'state')}`,
			),
		];
	};
	const lines = [
		`${plural(names.length, 'state')}, ${plural(audits.length, 'audit')}.`,
		...rules('Rules broken', (audit) => audit.violations),
		...rules("To review by hand, what axe-core couldn't decide", (audit) => audit.incomplete),
	];
	if (brokenStates.length > 0) {
		lines.push(`States that didn't play as their data says: ${brokenStates.join(', ')}.`);
	}
	if (failingStates.length > 0) {
		const only = reportOnly ? ', reported only' : '';
		lines.push(`States with a serious or critical finding${only}: ${failingStates.join(', ')}.`);
	}
	const ok = brokenStates.length === 0 && (reportOnly || failingStates.length === 0);
	return { lines, ok };
}
