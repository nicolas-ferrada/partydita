import { describe, expect, it } from 'vitest';
import {
	PRODUCTION_BUILD,
	TEST_BUILD,
	type Checkout,
	type Machine,
	checkoutRefusals,
	localOverrides,
	localSettings,
	readCheckout,
	refusals,
	refusedHeading,
} from './checkout.ts';
import { BUILD_NUMBER_SETTING } from '../version/buildNumber.ts';

/** A git that prints what `printed` says for each command, and keeps the commands it ran. */
function fakeGit(printed: Readonly<Record<string, string>>) {
	const asked: string[] = [];
	const git = (args: readonly string[]): string => {
		const command = args.join(' ');
		asked.push(command);
		const output = printed[command];
		if (output === undefined) throw new Error(`git ${command} wasn't expected`);
		return output;
	};
	return { git, asked };
}

/** What git prints for a checkout on `branch`, clean and equal to its copy on origin. */
const upToDate = (branch: string): Record<string, string> => ({
	'branch --show-current': `${branch}\n`,
	'status --porcelain --untracked-files=all': '',
	[`rev-list --left-right --count HEAD...origin/${branch}`]: '0\t0\n',
});

/** The same, with the branch fetched first, as a deploy does. */
const fetched = (branch: string): Record<string, string> => ({
	[`fetch --quiet origin ${branch}`]: '',
	...upToDate(branch),
});

/** A machine with nothing local that would replace a build's settings. */
const machine = (git: Machine['git']): Machine => ({ git, env: {}, exists: () => false });

const READY: Checkout = { branch: 'main', uncommitted: false, ahead: 0, behind: 0, overrides: [] };
const READY_DEV: Checkout = { ...READY, branch: 'dev' };

describe('the builds', () => {
	it('deploys the test build from dev, and production from main', () => {
		expect(TEST_BUILD).toEqual({ mode: 'test', branch: 'dev' });
		expect(PRODUCTION_BUILD).toEqual({ mode: 'production', branch: 'main' });
	});

	it("names each build's local settings file, which outranks its own", () => {
		expect(localSettings('test')).toBe('apps/client/.env.test.local');
		expect(localSettings('production')).toBe('apps/client/.env.production.local');
	});
});

describe('readCheckout', () => {
	it("asks git for the branch, what is uncommitted, and the commits apart from the branch's copy on origin", () => {
		for (const branch of ['main', 'dev']) {
			const { git, asked } = fakeGit(upToDate(branch));
			expect(readCheckout(git, branch)).toEqual({
				branch,
				uncommitted: false,
				ahead: 0,
				behind: 0,
			});
			expect(asked).toEqual(Object.keys(upToDate(branch)));
		}
	});

	it("compares another branch's checkout with the branch it's asked about", () => {
		const { git } = fakeGit({ ...upToDate('dev'), 'branch --show-current': 'main\n' });
		expect(readCheckout(git, 'dev')).toMatchObject({ branch: 'main' });
	});

	it('reads the commits ahead first, then those behind', () => {
		const { git } = fakeGit({
			...upToDate('dev'),
			'rev-list --left-right --count HEAD...origin/dev': '2\t5\n',
		});
		expect(readCheckout(git, 'dev')).toMatchObject({ ahead: 2, behind: 5 });
	});

	it('says no branch on a detached HEAD', () => {
		const { git } = fakeGit({ ...upToDate('main'), 'branch --show-current': '\n' });
		expect(readCheckout(git, 'main').branch).toBe('');
	});

	it('counts a changed, a staged or an untracked file as uncommitted', () => {
		for (const status of [' M package.json\n', 'A  tools/new.ts\n', '?? notes.txt\n']) {
			const { git } = fakeGit({
				...upToDate('dev'),
				'status --porcelain --untracked-files=all': status,
			});
			expect(readCheckout(git, 'dev').uncommitted).toBe(true);
		}
	});

	it('fails when git prints no counts, rather than guess', () => {
		const { git } = fakeGit({
			...upToDate('dev'),
			'rev-list --left-right --count HEAD...origin/dev': '\n',
		});
		expect(() => readCheckout(git, 'dev')).toThrow('origin/dev');
	});

	it('fails when git does, rather than guess', () => {
		const git = (): string => {
			throw new Error('fatal: ambiguous argument');
		};
		expect(() => readCheckout(git, 'main')).toThrow('fatal: ambiguous argument');
	});
});

describe('localOverrides', () => {
	it('finds none without the local file or a VITE_ variable', () => {
		expect(
			localOverrides('production', { PATH: '/usr/bin', CLOUDFLARE_ACCOUNT_ID: 'abc' }, () => false),
		).toEqual([]);
	});

	it("names the build's local settings file when it exists, and only that one", () => {
		for (const mode of ['test', 'production'] as const) {
			const asked: string[] = [];
			const overrides = localOverrides(mode, {}, (path) => {
				asked.push(path);
				return true;
			});
			expect(asked).toEqual([localSettings(mode)]);
			expect(overrides).toEqual([localSettings(mode)]);
		}
	});

	it('names each VITE_ variable in the environment, an empty one too', () => {
		expect(
			localOverrides(
				'test',
				{ VITE_SITE_ORIGIN: 'https://example.com', VITE_PLAZA_READOUT: '', HOME: '/home' },
				() => false,
			),
		).toEqual(['VITE_PLAZA_READOUT in the environment', 'VITE_SITE_ORIGIN in the environment']);
	});

	it('leaves out a variable the environment lists without a value', () => {
		expect(localOverrides('production', { VITE_SITE_ORIGIN: undefined }, () => false)).toEqual([]);
		expect(localOverrides('test', { [BUILD_NUMBER_SETTING]: undefined }, () => false)).toEqual([]);
	});

	it('names the build’s number pinned in the environment, which only the size check pins', () => {
		for (const mode of ['test', 'production'] as const) {
			expect(
				localOverrides(
					mode,
					{ [BUILD_NUMBER_SETTING]: '1765584000000', HOME: '/home' },
					() => false,
				),
			).toEqual([`${BUILD_NUMBER_SETTING} in the environment`]);
		}
	});
});

describe('refusals', () => {
	it("has none on the build's branch, with nothing uncommitted, equal to its copy on origin", () => {
		expect(refusals(READY, PRODUCTION_BUILD)).toEqual([]);
		expect(refusals(READY_DEV, TEST_BUILD)).toEqual([]);
	});

	it("refuses another branch than the build's, naming both", () => {
		expect(refusals({ ...READY, branch: 'feat/prod-build' }, PRODUCTION_BUILD)).toEqual([
			'The checkout is on feat/prod-build, not main.',
		]);
		expect(refusals(READY, TEST_BUILD)).toEqual(['The checkout is on main, not dev.']);
		expect(refusals(READY_DEV, PRODUCTION_BUILD)).toEqual(['The checkout is on dev, not main.']);
		expect(refusals({ ...READY, branch: 'ci/dev-branch' }, TEST_BUILD)).toEqual([
			'The checkout is on ci/dev-branch, not dev.',
		]);
	});

	it('refuses a detached HEAD', () => {
		expect(refusals({ ...READY_DEV, branch: '' }, TEST_BUILD)).toEqual([
			'The checkout is on no branch (a detached HEAD), not dev.',
		]);
	});

	it('refuses uncommitted changes', () => {
		expect(refusals({ ...READY_DEV, uncommitted: true }, TEST_BUILD)).toEqual([
			'The checkout has uncommitted changes: `git status` lists them.',
		]);
	});

	it('refuses commits not merged through a PR, and commits not pulled, counting them', () => {
		expect(refusals({ ...READY_DEV, ahead: 1 }, TEST_BUILD)).toEqual([
			'The checkout is 1 commit ahead of origin/dev, which takes commits only through a PR.',
		]);
		expect(refusals({ ...READY, ahead: 2 }, PRODUCTION_BUILD)).toEqual([
			'The checkout is 2 commits ahead of origin/main, which takes commits only through a PR.',
		]);
		expect(refusals({ ...READY_DEV, behind: 3 }, TEST_BUILD)).toEqual([
			'The checkout is 3 commits behind origin/dev: pull it.',
		]);
	});

	it("refuses a local setting that would replace the build's own, naming the build", () => {
		const overrides = ['VITE_SITE_ORIGIN in the environment'];
		expect(refusals({ ...READY, overrides }, PRODUCTION_BUILD)).toEqual([
			"VITE_SITE_ORIGIN in the environment would replace the production build's settings.",
		]);
		expect(refusals({ ...READY_DEV, overrides }, TEST_BUILD)).toEqual([
			"VITE_SITE_ORIGIN in the environment would replace the test build's settings.",
		]);
	});

	it('says every reason at once', () => {
		expect(
			refusals(
				{
					branch: 'main',
					uncommitted: true,
					ahead: 2,
					behind: 1,
					overrides: [localSettings('test')],
				},
				TEST_BUILD,
			),
		).toHaveLength(5);
	});
});

describe('checkoutRefusals', () => {
	it("fetches the build's branch, then reads the checkout against it", () => {
		for (const build of [TEST_BUILD, PRODUCTION_BUILD]) {
			const { git, asked } = fakeGit(fetched(build.branch));
			expect(checkoutRefusals(build, machine(git))).toEqual([]);
			expect(asked).toEqual(Object.keys(fetched(build.branch)));
		}
	});

	it("refuses when the build's branch can't be fetched, as before origin has it, and reads nothing", () => {
		const { git, asked } = fakeGit({});
		expect(checkoutRefusals(TEST_BUILD, machine(git))).toEqual([
			"origin/dev couldn't be fetched: origin may not have the branch, or be out of reach.",
		]);
		expect(asked).toEqual(['fetch --quiet origin dev']);
	});

	it('refuses the test build from main, and production from dev', () => {
		const onMain = fakeGit({
			...fetched('dev'),
			'branch --show-current': 'main\n',
		});
		expect(checkoutRefusals(TEST_BUILD, machine(onMain.git))).toEqual([
			'The checkout is on main, not dev.',
		]);
		const onDev = fakeGit({
			...fetched('main'),
			'branch --show-current': 'dev\n',
		});
		expect(checkoutRefusals(PRODUCTION_BUILD, machine(onDev.git))).toEqual([
			'The checkout is on dev, not main.',
		]);
	});

	it("refuses the build's own local settings file, read from the machine", () => {
		const { git } = fakeGit(fetched('dev'));
		const asked: string[] = [];
		const reasons = checkoutRefusals(TEST_BUILD, {
			git,
			env: { VITE_PLAZA_WALKERS: '0' },
			exists: (path) => {
				asked.push(path);
				return true;
			},
		});
		expect(asked).toEqual([localSettings('test')]);
		expect(reasons).toEqual([
			"apps/client/.env.test.local would replace the test build's settings.",
			"VITE_PLAZA_WALKERS in the environment would replace the test build's settings.",
		]);
	});
});

describe('refusedHeading', () => {
	it('says where each build deploys from', () => {
		expect(refusedHeading(TEST_BUILD)).toBe(
			'The deploy refused. The test build deploys only from dev, with nothing uncommitted, equal to origin/dev, and with its own settings.',
		);
		expect(refusedHeading(PRODUCTION_BUILD)).toBe(
			'The deploy refused. The production build deploys only from main, with nothing uncommitted, equal to origin/main, and with its own settings.',
		);
	});
});
