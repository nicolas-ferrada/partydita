import { describe, expect, it } from 'vitest';
import {
	PRODUCTION_SETTINGS_OVERRIDE,
	type Checkout,
	localOverrides,
	readCheckout,
	refusals,
} from './checkout.ts';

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

const UP_TO_DATE = {
	'branch --show-current': 'main\n',
	'status --porcelain --untracked-files=all': '',
	'rev-list --left-right --count HEAD...origin/main': '0\t0\n',
};

const READY: Checkout = { branch: 'main', uncommitted: false, ahead: 0, behind: 0, overrides: [] };

describe('readCheckout', () => {
	it('asks git for the branch, what is uncommitted, and the commits apart from origin/main', () => {
		const { git, asked } = fakeGit(UP_TO_DATE);
		expect(readCheckout(git)).toEqual({ branch: 'main', uncommitted: false, ahead: 0, behind: 0 });
		expect(asked).toEqual(Object.keys(UP_TO_DATE));
	});

	it('reads the commits ahead of origin/main first, then those behind it', () => {
		const { git } = fakeGit({
			...UP_TO_DATE,
			'rev-list --left-right --count HEAD...origin/main': '2\t5\n',
		});
		expect(readCheckout(git)).toMatchObject({ ahead: 2, behind: 5 });
	});

	it('says no branch on a detached HEAD', () => {
		const { git } = fakeGit({ ...UP_TO_DATE, 'branch --show-current': '\n' });
		expect(readCheckout(git).branch).toBe('');
	});

	it('counts a changed, a staged or an untracked file as uncommitted', () => {
		for (const status of [' M package.json\n', 'A  tools/new.ts\n', '?? notes.txt\n']) {
			const { git } = fakeGit({
				...UP_TO_DATE,
				'status --porcelain --untracked-files=all': status,
			});
			expect(readCheckout(git).uncommitted).toBe(true);
		}
	});

	it('fails when git prints no counts, rather than guess', () => {
		const { git } = fakeGit({
			...UP_TO_DATE,
			'rev-list --left-right --count HEAD...origin/main': '\n',
		});
		expect(() => readCheckout(git)).toThrow('origin/main');
	});

	it('fails when git does, rather than guess', () => {
		const git = (): string => {
			throw new Error('fatal: ambiguous argument');
		};
		expect(() => readCheckout(git)).toThrow('fatal: ambiguous argument');
	});
});

describe('localOverrides', () => {
	it('finds none without the local file or a VITE_ variable', () => {
		expect(localOverrides({ PATH: '/usr/bin', CLOUDFLARE_ACCOUNT_ID: 'abc' }, () => false)).toEqual(
			[],
		);
	});

	it('names the local production settings file when it exists', () => {
		const asked: string[] = [];
		const overrides = localOverrides({}, (path) => {
			asked.push(path);
			return true;
		});
		expect(asked).toEqual([PRODUCTION_SETTINGS_OVERRIDE]);
		expect(overrides).toEqual([PRODUCTION_SETTINGS_OVERRIDE]);
	});

	it('names each VITE_ variable in the environment, an empty one too', () => {
		expect(
			localOverrides(
				{ VITE_SITE_ORIGIN: 'https://example.com', VITE_PLAZA_READOUT: '', HOME: '/home' },
				() => false,
			),
		).toEqual(['VITE_PLAZA_READOUT in the environment', 'VITE_SITE_ORIGIN in the environment']);
	});

	it('leaves out a variable the environment lists without a value', () => {
		expect(localOverrides({ VITE_SITE_ORIGIN: undefined }, () => false)).toEqual([]);
	});
});

describe('refusals', () => {
	it('has none on main, with nothing uncommitted, equal to origin/main', () => {
		expect(refusals(READY)).toEqual([]);
	});

	it('refuses another branch, naming it', () => {
		expect(refusals({ ...READY, branch: 'feat/prod-build' })).toEqual([
			'The checkout is on feat/prod-build, not main.',
		]);
	});

	it('refuses a detached HEAD', () => {
		expect(refusals({ ...READY, branch: '' })).toEqual([
			'The checkout is on no branch (a detached HEAD), not main.',
		]);
	});

	it('refuses uncommitted changes', () => {
		expect(refusals({ ...READY, uncommitted: true })).toEqual([
			'The checkout has uncommitted changes: `git status` lists them.',
		]);
	});

	it('refuses commits not pushed, and commits not pulled, counting them', () => {
		expect(refusals({ ...READY, ahead: 1 })).toEqual([
			'The checkout is 1 commit ahead of origin/main: push it, or drop it.',
		]);
		expect(refusals({ ...READY, behind: 3 })).toEqual([
			'The checkout is 3 commits behind origin/main: pull it.',
		]);
	});

	it("refuses a local setting that would replace the production build's", () => {
		expect(refusals({ ...READY, overrides: ['VITE_SITE_ORIGIN in the environment'] })).toEqual([
			"VITE_SITE_ORIGIN in the environment would replace the production build's settings.",
		]);
	});

	it('says every reason at once', () => {
		expect(
			refusals({
				branch: 'dev',
				uncommitted: true,
				ahead: 2,
				behind: 1,
				overrides: [PRODUCTION_SETTINGS_OVERRIDE],
			}),
		).toHaveLength(5);
	});
});
