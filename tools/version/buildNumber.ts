// The build's number: the time it was made, in milliseconds, or the number a variable of the
// environment pins, which only the size check sets, so that two builds of the same files are the
// same files.

/**
 * The variable of the environment that pins the build's number. A deploy refuses to run with it
 * (`tools/deploy/checkout.ts`), so that a deployed build is always numbered by its time, and a page
 * open on an older one is told to reload.
 */
export const BUILD_NUMBER_SETTING = 'PARTYDITA_BUILD_NUMBER';

/**
 * The build's number: the one `env` pins, or else the time `now` gives, which only grows from one
 * deploy to the next, whichever machine builds it, as a commit's hash doesn't. Throws on a pin that
 * isn't a whole number of milliseconds over zero, which no page would compare as one.
 */
export function buildNumberOf(
	env: Readonly<Record<string, string | undefined>>,
	now: () => number,
): number {
	const pinned = env[BUILD_NUMBER_SETTING];
	if (pinned === undefined) return now();
	const number = /^[1-9]\d*$/.test(pinned) ? Number(pinned) : Number.NaN;
	if (!Number.isSafeInteger(number)) {
		throw new Error(
			`${BUILD_NUMBER_SETTING} isn't a build number, a whole number of ms: ${pinned}`,
		);
	}
	return number;
}
