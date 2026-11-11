// The CSP check's verdict: what each load of the page reported, judged and written out.

/** The fields of the page's securitypolicyviolation event that name a violation. */
export interface ViolationEvent {
	readonly effectiveDirective: string;
	/** A URL, or a keyword such as inline or eval. */
	readonly blockedURI: string;
	readonly sourceFile: string;
	readonly lineNumber: number;
}

/** The plaza a load must show: the 3D one, drawn, or the 2D one, where WebGL2 is off. */
export type PlazaKind = '3d' | '2d';

/** The tier a plaza that draws on the CPU starts on. */
const LOW_TIER = 'low';

/** What one load of the page reported. */
export interface LoadReport {
	readonly name: string;
	/** The plaza the load must show. */
	readonly plaza: PlazaKind;
	/** Milliseconds from the start of the navigation until the first screen was visible. */
	readonly firstScreenMs: number | null;
	/**
	 * Milliseconds from the start of the navigation until the load's plaza showed: the 3D plaza's
	 * first frame, or the 2D plaza.
	 */
	readonly plazaMs: number | null;
	/**
	 * For a load of the 2D plaza, the 3D plaza's files it requested, which must be none. Null where
	 * they aren't checked: for a load of the 3D plaza, or where they aren't known, as for a deployed
	 * build.
	 */
	readonly plazaFiles: readonly string[] | null;
	/**
	 * Whether the load draws the 3D plaza on the CPU: the plaza must then start on the low tier and
	 * show the notice on drawing without the graphics card. Where it doesn't, the notice mustn't
	 * show. Null where the browser can't be told which, and neither is judged.
	 */
	readonly software: boolean | null;
	/** The tier the 3D plaza drew its first frame at, or null where it never drew or didn't say. */
	readonly firstTier: string | null;
	/** Whether the notice on drawing without the graphics card showed. */
	readonly noticeShown: boolean;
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

/**
 * Whether a load showed its first screen and its plaza, and where it draws on the CPU, the low tier
 * and the notice on drawing without the graphics card, and reported nothing wrong.
 */
export function passed(report: LoadReport): boolean {
	return report.firstScreenMs !== null && report.plazaMs !== null && problems(report).length === 0;
}

function problems(report: LoadReport): string[] {
	const { violations, consoleErrors, uncaught, plazaFiles, software, firstTier, noticeShown } =
		report;
	return [
		...violations.map((line) => `CSP violation: ${line}`),
		...consoleErrors.map((line) => `console error: ${line}`),
		...uncaught.map((line) => `uncaught exception: ${line}`),
		...(plazaFiles ?? []).map((file) => `the 3D plaza's file requested: ${file}`),
		...(software === true && firstTier !== LOW_TIER
			? [
					firstTier === null
						? "the plaza didn't say which tier it started on"
						: `the plaza started on the ${firstTier} tier, not the ${LOW_TIER} one`,
				]
			: []),
		...(software === true && !noticeShown ? ['the software rendering notice never showed'] : []),
		...(software === false && noticeShown
			? ["the software rendering notice showed, though the plaza doesn't draw on the CPU"]
			: []),
	];
}

/** How long the load took to show its plaza, and for the 2D one, whether the 3D one's files were checked. */
function describePlaza({ plaza, plazaMs, plazaFiles, firstTier }: LoadReport): string {
	const ms = plazaMs === null ? null : Math.round(plazaMs);
	if (plaza === '3d') {
		if (ms === null) return 'the plaza never drew';
		const tier = firstTier === null ? '' : ` on the ${firstTier} tier`;
		return `the plaza's first frame in ${ms} ms${tier}`;
	}
	const shown = ms === null ? 'the 2D plaza never showed' : `the 2D plaza in ${ms} ms`;
	if (plazaFiles === null) return `${shown}, the 3D plaza's files unknown and unchecked`;
	return plazaFiles.length === 0 ? `${shown}, none of the 3D plaza's files requested` : shown;
}

/**
 * A load's time to its first screen and to its plaza, with the tier the 3D plaza started on, and
 * the notice on drawing without the graphics card where it showed as it must, or where it isn't
 * judged, then each problem it reported, with the further lines of a problem, such as an
 * exception's stack, indented below its first.
 */
export function formatLoad(report: LoadReport): string[] {
	const screen =
		report.firstScreenMs === null
			? 'the first screen never showed'
			: `first screen in ${Math.round(report.firstScreenMs)} ms`;
	const notice =
		report.software !== false && report.noticeShown ? ', the software rendering notice shown' : '';
	return [
		`${report.name}: ${screen}, ${describePlaza(report)}${notice}`,
		...problems(report).flatMap((problem) =>
			problem.split('\n').map((line, i) => (i === 0 ? `  ${line}` : `    ${line.trim()}`)),
		),
	];
}

/** How many loads failed, or that they all passed, naming the tier and the notice where judged. */
export function formatVerdict(reports: readonly LoadReport[]): string {
	const failed = reports.filter((report) => !passed(report)).length;
	const shown = reports.some(({ software }) => software === true)
		? 'the first screen, their plaza and, where it draws on the CPU, the low tier and the software rendering notice'
		: 'the first screen and their plaza';
	return failed === 0
		? `All ${reports.length} loads showed ${shown} under Discord's CSP, with no CSP violation, console error or uncaught exception.`
		: `${failed} of ${reports.length} loads failed under Discord's CSP.`;
}
