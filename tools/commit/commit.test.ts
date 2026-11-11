import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NO_COMMIT, buildCommit } from './commit.ts';

describe('buildCommit', () => {
	// As when a worktree's build or deploy is started from another checkout's folder: the commit is
	// the one of the checkout whose code is built, not the folder's.
	it('reads the checkout this file is in, whatever folder the script runs in', () => {
		const own = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
			cwd: import.meta.dirname,
			encoding: 'utf8',
		}).trim();
		const before = process.cwd();
		const elsewhere = mkdtempSync(join(tmpdir(), 'partydita-commit-'));
		try {
			process.chdir(elsewhere);
			expect(buildCommit()).toBe(own);
		} finally {
			process.chdir(before);
			rmSync(elsewhere, { recursive: true, force: true });
		}
	});

	it('asks git for the short hash of the checked-out commit', () => {
		const asked: (readonly string[])[] = [];
		const commit = buildCommit((args) => {
			asked.push(args);
			return 'a1b2c3d\n';
		});
		expect(asked).toEqual([['rev-parse', '--short', 'HEAD']]);
		expect(commit).toBe('a1b2c3d');
	});

	it('says dev when git fails, as without git or outside a repo', () => {
		expect(
			buildCommit(() => {
				throw new Error('spawn git ENOENT');
			}),
		).toBe(NO_COMMIT);
		expect(NO_COMMIT).toBe('dev');
	});

	it('says dev when git prints anything but a short hash', () => {
		expect(buildCommit(() => '')).toBe(NO_COMMIT);
		expect(buildCommit(() => 'HEAD')).toBe(NO_COMMIT);
		expect(buildCommit(() => 'fatal: not a git repository')).toBe(NO_COMMIT);
	});
});
