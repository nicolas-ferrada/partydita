// Whether this checkout may deploy production: on main, with nothing uncommitted, equal to
// origin/main, and with no local setting that would replace the production build's.
import type { Git } from '../commit/commit.ts';

/** The branch production deploys from, which must equal its copy on the remote. */
export const RELEASE_BRANCH = 'main';
export const RELEASE_REMOTE = 'origin';

const REMOTE_BRANCH = `${RELEASE_REMOTE}/${RELEASE_BRANCH}`;

/**
 * The one settings file that outranks apps/client/.env.production in a production build, and that
 * git ignores, so `git status` never shows it. A .env.local can't replace what that file sets.
 */
export const PRODUCTION_SETTINGS_OVERRIDE = 'apps/client/.env.production.local';

// The client's settings: a variable of the environment with this prefix outranks every file.
const SETTING = /^VITE_/;

export interface Checkout {
	/** The branch checked out, or '' with none, on a detached HEAD. */
	readonly branch: string;
	/** Whether a file is changed, staged or untracked. */
	readonly uncommitted: boolean;
	/** Commits the checkout has that origin/main lacks. */
	readonly ahead: number;
	/** Commits origin/main has that the checkout lacks. */
	readonly behind: number;
	/** The local settings that would replace the production build's, each by its name. */
	readonly overrides: readonly string[];
}

/** Reads the checkout from git, against origin/main as last fetched. */
export function readCheckout(git: Git): Omit<Checkout, 'overrides'> {
	const branch = git(['branch', '--show-current']).trim();
	// Untracked files counted whatever the git config says, since the build takes them too.
	const uncommitted = git(['status', '--porcelain', '--untracked-files=all']).trim() !== '';
	const counted = git(['rev-list', '--left-right', '--count', `HEAD...${REMOTE_BRANCH}`]).trim();
	const counts = /^(\d+)\s+(\d+)$/.exec(counted);
	if (!counts) {
		throw new Error(`git counted the commits apart from ${REMOTE_BRANCH} as "${counted}"`);
	}
	return { branch, uncommitted, ahead: Number(counts[1]), behind: Number(counts[2]) };
}

/**
 * The local settings that would replace the production build's: the local file, where it exists,
 * and every client setting in the environment, an empty one included.
 */
export function localOverrides(
	env: Readonly<Record<string, string | undefined>>,
	exists: (path: string) => boolean,
): string[] {
	const variables = Object.keys(env)
		.filter((name) => SETTING.test(name) && env[name] !== undefined)
		.sort()
		.map((name) => `${name} in the environment`);
	return exists(PRODUCTION_SETTINGS_OVERRIDE)
		? [PRODUCTION_SETTINGS_OVERRIDE, ...variables]
		: variables;
}

const commits = (count: number): string => `${count} commit${count === 1 ? '' : 's'}`;

/** Why the checkout may not deploy production, one line each: none when it may. */
export function refusals({ branch, uncommitted, ahead, behind, overrides }: Checkout): string[] {
	const reasons: string[] = [];
	if (branch !== RELEASE_BRANCH) {
		const where = branch === '' ? 'no branch (a detached HEAD)' : branch;
		reasons.push(`The checkout is on ${where}, not ${RELEASE_BRANCH}.`);
	}
	if (uncommitted) reasons.push('The checkout has uncommitted changes: `git status` lists them.');
	if (ahead > 0) {
		reasons.push(
			`The checkout is ${commits(ahead)} ahead of ${REMOTE_BRANCH}: push it, or drop it.`,
		);
	}
	if (behind > 0) {
		reasons.push(`The checkout is ${commits(behind)} behind ${REMOTE_BRANCH}: pull it.`);
	}
	for (const override of overrides) {
		reasons.push(`${override} would replace the production build's settings.`);
	}
	return reasons;
}
