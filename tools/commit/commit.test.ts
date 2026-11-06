import { describe, expect, it } from 'vitest';
import { NO_COMMIT, buildCommit } from './commit.ts';

describe('buildCommit', () => {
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
