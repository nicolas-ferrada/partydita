// The CSP check's verdict: what each load of the page reported, judged and written out.

/** The fields of the page's securitypolicyviolation event that name a violation. */
export interface ViolationEvent {
	readonly effectiveDirective: string;
	/** A URL, or a keyword such as inline or eval. */
	readonly blockedURI: string;
	readonly sourceFile: string;
	readonly lineNumber: number;
}

/** What one load of the page reported. */
export interface LoadReport {
	readonly name: string;
	/** Milliseconds from the start of the navigation until the first screen was visible. */
	readonly firstScreenMs: number | null;
	/** Milliseconds from the start of the navigation until the plaza had drawn its first frame. */
	readonly plazaMs: number | null;
	/** The page's violation events and the console's CSP messages, one line each. */
	readonly violations: readonly string[];
	readonly consoleErrors: readonly string[];
	readonly uncaught: readonly string[];
}

/** A violation event as a line naming the directive, what it blocked and where. */
export function describeViolation(event: ViolationEvent): string {
	const where = event.sourceFile ? ` at ${event.sourceFile}:${event.lineNumber}` : '';
	return `${event.effectiveDirective} blocked ${event.blockedURI || 'a resource'}${where}`;
}

/**
 * Sorts a console message: Chrome writes each CSP violation, and each directive it can't apply, to
 * the console with the policy's name in it, whatever the message's level.
 */
export function classifyConsole(type: string, text: string): 'csp' | 'error' | 'other' {
	if (text.includes('Content Security Policy')) return 'csp';
	return type === 'error' ? 'error' : 'other';
}

/**
 * A console message as a line, with the URL it came from: a failed load's message, such as a 404,
 * doesn't name the resource itself.
 */
export function describeMessage(text: string, url: string): string {
	return url && !text.includes(url) ? `${text} at ${url}` : text;
}

/** Whether a load showed its first screen, drew the plaza and reported nothing wrong. */
export function passed(report: LoadReport): boolean {
	return report.firstScreenMs !== null && report.plazaMs !== null && problems(report).length === 0;
}

function problems({ violations, consoleErrors, uncaught }: LoadReport): string[] {
	return [
		...violations.map((line) => `CSP violation: ${line}`),
		...consoleErrors.map((line) => `console error: ${line}`),
		...uncaught.map((line) => `uncaught exception: ${line}`),
	];
}

/**
 * A load's time to its first screen and to the plaza's first frame, then each problem it reported,
 * with the further lines of a problem, such as an exception's stack, indented below its first.
 */
export function formatLoad(report: LoadReport): string[] {
	const screen =
		report.firstScreenMs === null
			? 'the first screen never showed'
			: `first screen in ${Math.round(report.firstScreenMs)} ms`;
	const plaza =
		report.plazaMs === null
			? 'the plaza never drew'
			: `the plaza's first frame in ${Math.round(report.plazaMs)} ms`;
	return [
		`${report.name}: ${screen}, ${plaza}`,
		...problems(report).flatMap((problem) =>
			problem.split('\n').map((line, i) => (i === 0 ? `  ${line}` : `    ${line.trim()}`)),
		),
	];
}

/** How many loads failed, or that they all passed. */
export function formatVerdict(reports: readonly LoadReport[]): string {
	const failed = reports.filter((report) => !passed(report)).length;
	return failed === 0
		? `All ${reports.length} loads showed the first screen and drew the plaza under Discord's CSP, with no CSP violation, console error or uncaught exception.`
		: `${failed} of ${reports.length} loads failed under Discord's CSP.`;
}
