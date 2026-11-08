import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkWorkspace } from './check.ts';
import { readWorkspace } from './workspace.ts';

// A workspace on disk whose Impostor imports what a game may, and what it may not: another
// package, the plaza, Three.js, another game, and another package's file by its path.
const FIXTURE = join(import.meta.dirname, 'fixtures', 'forbidden-game');
const GAME = 'games/impostor/src/index.js';

const GAME_IMPORTS =
	'a game imports only @partydita/game-kit, @partydita/protocol, svelte and its own files, and its tests (*.test.ts) also vitest';

describe('the layer check on a game that imports what it may not', () => {
	it('names each import a game may not make, and none of those it may', () => {
		const { packages, files } = readWorkspace(FIXTURE);
		const problems = checkWorkspace(packages, files).filter((problem) =>
			problem.includes(GAME_IMPORTS),
		);
		expect(problems).toEqual([
			`${GAME}:5: '@partydita/core' breaks a layer rule: ${GAME_IMPORTS}`,
			`${GAME}:6: '@partydita/plaza' breaks a layer rule: ${GAME_IMPORTS}`,
			`${GAME}:7: 'three' breaks a layer rule: ${GAME_IMPORTS}`,
			`${GAME}:8: '@partydita/quiz' breaks a layer rule: ${GAME_IMPORTS}`,
			`${GAME}:9: '../../../packages/core/src/index.js' breaks a layer rule: ${GAME_IMPORTS}`,
		]);
	});

	it('fails, as the command every pull request runs', () => {
		const run = spawnSync(
			process.execPath,
			[join(import.meta.dirname, '..', 'check-layers.ts'), FIXTURE],
			{ encoding: 'utf8' },
		);
		expect(run.status).toBe(1);
		expect(run.stderr).toContain(`${GAME}:5: '@partydita/core' breaks a layer rule`);
		expect(run.stderr).toContain('The layer check failed');
	});
});
