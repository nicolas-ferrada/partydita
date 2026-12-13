// Whether this checkout may deploy a build: on the build's branch, with nothing uncommitted, equal to
// that branch on origin, and with no local setting that would replace the build's own.
import type { Git } from '../commit/commit.ts';
import { BUILD_NUMBER_SETTING } from '../version/buildNumber.ts';

/** The remote whose copy of a build's branch the checkout must equal. */
export const REMOTE = 'origin';

/** A build a deploy publishes, and the one branch it's published from. */
export interface Build {
	/** Its mode, which picks its settings file in apps/client. */
	readonly mode: 'test' | 'production';
	/** The branch it deploys from, which must equal its copy on the remote. */
	readonly branch: string;
}

/** The test build: from dev, where the work gathers. */
export const TEST_BUILD: Build = { mode: 'test', branch: 'dev' };
/** Production's: from main, which only a release moves. */
export const PRODUCTION_BUILD: Build = { mode: 'production', branch: 'main' };

/**
 * The one settings file that outranks a build's own, apps/client/.env.<mode>, and that git ignores,
 * so `git status` never shows it. A .env.local can't replace what the mode's file sets.
 */
export const localSettings = (mode: Build['mode']): string => `apps/client/.env.${mode}.local`;

// The client's settings: a variable of the environment with this prefix outranks every file.
const SETTING = /^VITE_/;

/** Whether a variable of the environment replaces the build's own: a client setting, or its number. */
const replacesBuild = (name: string): boolean =>
	SETTING.test(name) || name === BUILD_NUMBER_SETTING;

const onRemote = (branch: string): string => `${REMOTE}/${branch}`;

export interface Checkout {
	/** The branch checked out, or '' with none, on a detached HEAD. */
	readonly branch: string;
	/** Whether a file is changed, staged or untracked. */
	readonly uncommitted: boolean;
	/** Commits the checkout has that the build's branch on origin lacks. */
	readonly ahead: number;
	/** Commits the build's branch on origin has that the checkout lacks. */
	readonly behind: number;
	/** The local settings that would replace the build's own, each by its name. */
	readonly overrides: readonly string[];
}

/** What a deploy looks at on the machine it runs on. */
export interface Machine {
	/** Git, in this checkout. */
	readonly git: Git;
	readonly env: Readonly<Record<string, string | undefined>>;
	/** Whether a file exists, by its path from the repo's root. */
	readonly exists: (path: string) => boolean;
}

/** Reads the checkout from git, against `branch` on origin as last fetched. */
export function readCheckout(git: Git, branch: string): Omit<Checkout, 'overrides'> {
	const checkedOut = git(['branch', '--show-current']).trim();
	// Untracked files counted whatever the git config says, since the build takes them too.
	const uncommitted = git(['status', '--porcelain', '--untracked-files=all']).trim() !== '';
	const remote = onRemote(branch);
	const counted = git(['rev-list', '--left-right', '--count', `HEAD...${remote}`]).trim();
	const counts = /^(\d+)\s+(\d+)$/.exec(counted);
	if (!counts) {
		throw new Error(`git counted the commits apart from ${remote} as "${counted}"`);
	}
	return {
		branch: checkedOut,
		uncommitted,
		ahead: Number(counts[1]),
		behind: Number(counts[2]),
	};
}

/**
 * The local settings that would replace the build's own: its local file, where it exists, and every
 * client setting in the environment, an empty one included, and the build's number pinned there,
 * which only the size check pins: a deployed build is numbered by its time, so that a page open on
 * an older one is told to reload.
 */
export function localOverrides(
	mode: Build['mode'],
	env: Machine['env'],
	exists: Machine['exists'],
): string[] {
	const variables = Object.keys(env)
		.filter((name) => replacesBuild(name) && env[name] !== undefined)
		.sort()
		.map((name) => `${name} in the environment`);
	const file = localSettings(mode);
	return exists(file) ? [file, ...variables] : variables;
}

const commits = (count: number): string => `${count} commit${count === 1 ? '' : 's'}`;

/** Why the checkout may not deploy the build, one line each: none when it may. */
export function refusals(
	{ branch, uncommitted, ahead, behind, overrides }: Checkout,
	build: Build,
): string[] {
	const remote = onRemote(build.branch);
	const reasons: string[] = [];
	if (branch !== build.branch) {
		const where = branch === '' ? 'no branch (a detached HEAD)' : branch;
		reasons.push(`The checkout is on ${where}, not ${build.branch}.`);
	}
	if (uncommitted) reasons.push('The checkout has uncommitted changes: `git status` lists them.');
	// Not "push it": neither branch takes a push, only a PR's merge.
	if (ahead > 0) {
		reasons.push(
			`The checkout is ${commits(ahead)} ahead of ${remote}, which takes commits only through a PR.`,
		);
	}
	if (behind > 0) reasons.push(`The checkout is ${commits(behind)} behind ${remote}: pull it.`);
	for (const override of overrides) {
		reasons.push(`${override} would replace the ${build.mode} build's settings.`);
	}
	return reasons;
}

/** Why this checkout may not deploy the build, once its branch is fetched: none when it may. */
export function checkoutRefusals(build: Build, { git, env, exists }: Machine): string[] {
	try {
		git(['fetch', '--quiet', REMOTE, build.branch]);
	} catch {
		return [
			`${onRemote(build.branch)} couldn't be fetched: ${REMOTE} may not have the branch, or be out of reach.`,
		];
	}
	return refusals(
		{ ...readCheckout(git, build.branch), overrides: localOverrides(build.mode, env, exists) },
		build,
	);
}

/** The line a refused deploy starts with: where the build deploys from. */
export function refusedHeading({ mode, branch }: Build): string {
	return `The deploy refused. The ${mode} build deploys only from ${branch}, with nothing uncommitted, equal to ${onRemote(branch)}, and with its own settings.`;
}
