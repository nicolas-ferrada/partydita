// The settings error reports need, from the build's configuration: without all of them, the page
// reports nothing.

/** The app's name in each report's release, `<app>@<build>`. */
const APP = 'partydita';

/**
 * The release of a build made from `commit`, as its reports name it. The deploys upload the build's
 * source maps for it, so this file imports nothing: Node runs it in the deploy as it's written.
 */
export const releaseOf = (commit: string): string => `${APP}@${commit}`;

export interface ReportSettings {
	/** The error tracker project's public key. */
	readonly key: string;
	/** The project's number. */
	readonly project: string;
	/** The environment the build is for, such as `dev` or `prod`. */
	readonly environment: string;
	/** `<app>@<build>`, the build being the commit the first screen shows. */
	readonly release: string;
}

/** The build's configuration, as the env files give it. */
export interface ReportConfig {
	readonly key: string | undefined;
	readonly project: string | undefined;
	readonly environment: string | undefined;
}

// Each one goes into the relay's address or a report as it is, so only plain values pass.
const KEY = /^[0-9a-z]+$/i;
const PROJECT = /^\d+$/;
const ENVIRONMENT = /^[\w-]{1,64}$/;

/**
 * The settings for a build made from `commit`, or none when the configuration is missing or
 * malformed: then nothing loads and nothing is sent.
 */
export function reportSettings(config: ReportConfig, commit: string): ReportSettings | undefined {
	const key = config.key?.trim() ?? '';
	const project = config.project?.trim() ?? '';
	const environment = config.environment?.trim() ?? '';
	if (!KEY.test(key) || !PROJECT.test(project) || !ENVIRONMENT.test(environment)) return undefined;
	return { key, project, environment, release: releaseOf(commit) };
}
