// What a deploy does with the build's source maps, which it uploads to the error tracker for its
// reports' stacks to name the app's own files and lines, and which are never served.

/**
 * The upload's settings, which only the environment gives, and sentry-cli reads from it as they
 * are: the token, the organization and the project.
 */
export const UPLOAD_SETTINGS = ['SENTRY_AUTH_TOKEN', 'SENTRY_ORG', 'SENTRY_PROJECT'] as const;

type Environment = Readonly<Record<string, string | undefined>>;

// Where a built file is served from: its path from the build's root, on any origin, which the
// tracker writes as ~. The same build runs at its own origin and inside Discord's.
const URL_PREFIX = '~/';

// The comment that points a browser's tools at a file's source map, in a script or a stylesheet.
const MAP_COMMENT = /(?:\/\/|\/\*)\s*[#@]\s*sourceMappingURL=/;

/** The upload's settings that the environment lacks, a blank one included, by name. */
export function missingSettings(env: Environment): string[] {
	return UPLOAD_SETTINGS.filter((name) => !env[name]?.trim());
}

/** Says that the upload was skipped, for want of the `missing` settings. */
export function skippedNote(missing: readonly string[]): string {
	const names =
		missing.length === 1 ? missing[0] : `${missing.slice(0, -1).join(', ')} and ${missing.at(-1)}`;
	const verb = missing.length === 1 ? "isn't" : "aren't";
	return `The source maps' upload was skipped: ${names} ${verb} set in the environment.`;
}

/** sentry-cli's arguments to upload the source maps of the build in `folder`, for `release`. */
export function uploadArgs(release: string, folder: string): string[] {
	return ['sourcemaps', 'upload', '--release', release, '--url-prefix', URL_PREFIX, folder];
}

/**
 * `text`, as sentry-cli prints it, with the upload's settings hidden, each by its name: it names
 * the organization and the project, which stay out of the deploy's log.
 */
export function redact(text: string, env: Environment): string {
	const hidden = UPLOAD_SETTINGS.map((name) => ({ name, value: env[name]?.trim() ?? '' }))
		.filter(({ value }) => value !== '')
		// A value that holds another is hidden first, whole.
		.sort((a, b) => b.value.length - a.value.length);
	return hidden.reduce((shown, { name, value }) => shown.replaceAll(value, `<${name}>`), text);
}

/** Whether a built file is a source map. */
export const isSourceMap = (path: string): boolean => path.endsWith('.map');

/** Whether a built file's text points at a source map. */
export const namesSourceMap = (text: string): boolean => MAP_COMMENT.test(text);
