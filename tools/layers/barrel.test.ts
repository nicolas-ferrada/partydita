import { describe, expect, it } from 'vitest';
import { kitValuesInClient } from './barrel.ts';

const file = (path: string, source: string) => ({ path, source });

describe('kitValuesInClient', () => {
	it('fails a value the client imports from game-kit’s barrel, which brings its components along', () => {
		expect(
			kitValuesInClient([
				file(
					'apps/client/src/gameHost/host.ts',
					"import type { GameContext } from '@partydita/game-kit';\nimport { FORGETFUL, type GameModule } from '@partydita/game-kit';",
				),
				file(
					'apps/client/src/Board.svelte',
					'<script lang="ts">\n\timport { Frame } from \'@partydita/game-kit\';\n</script>',
				),
				file('apps/client/src/kit.ts', "export { Frame } from '@partydita/game-kit';"),
				file('apps/client/src/side.ts', "import '@partydita/game-kit';"),
			]),
		).toEqual([
			"apps/client/src/gameHost/host.ts:2: '@partydita/game-kit' brings game-kit's components into the entry: apps/client imports only types from its barrel, and a value from a subpath of its own, as @partydita/game-kit/standings",
			"apps/client/src/Board.svelte:2: '@partydita/game-kit' brings game-kit's components into the entry: apps/client imports only types from its barrel, and a value from a subpath of its own, as @partydita/game-kit/standings",
			"apps/client/src/kit.ts:1: '@partydita/game-kit' brings game-kit's components into the entry: apps/client imports only types from its barrel, and a value from a subpath of its own, as @partydita/game-kit/standings",
			"apps/client/src/side.ts:1: '@partydita/game-kit' brings game-kit's components into the entry: apps/client imports only types from its barrel, and a value from a subpath of its own, as @partydita/game-kit/standings",
		]);
	});

	it('passes types from the barrel, values from a subpath, and anything outside the client', () => {
		expect(
			kitValuesInClient([
				file(
					'apps/client/src/a.ts',
					[
						"import type { GameContext } from '@partydita/game-kit';",
						"import { type GameModule, type GameSound } from '@partydita/game-kit';",
						"export type { GameName } from '@partydita/game-kit';",
						"import { FORGETFUL } from '@partydita/game-kit/memory';",
						"import { standingsOf } from '@partydita/game-kit/standings';",
					].join('\n'),
				),
				file(
					'games/impostor/src/Game.svelte',
					"<script>import { Frame } from '@partydita/game-kit';</script>",
				),
				file('apps/client/src/a.test.ts', "import { Frame } from '@partydita/game-kit';"),
			]),
		).toEqual([]);
	});
});
