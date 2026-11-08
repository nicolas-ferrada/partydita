import { describe, expect, it } from 'vitest';
import { checkImports, checkWorkspace } from './check.ts';
import type { Package } from './resolve.ts';

const packages: Package[] = [
	{ name: '@partydita/protocol', dir: 'packages/protocol' },
	{ name: '@partydita/core', dir: 'packages/core' },
	{ name: '@partydita/ui', dir: 'packages/ui' },
	{ name: '@partydita/game-kit', dir: 'packages/game-kit' },
	{ name: '@partydita/plaza', dir: 'packages/plaza' },
	{ name: '@partydita/impostor', dir: 'games/impostor' },
	{ name: '@partydita/quiz', dir: 'games/quiz' },
	{ name: '@partydita/web', dir: 'platform/web' },
	{ name: '@partydita/discord', dir: 'platform/discord' },
	{ name: '@partydita/capacitor', dir: 'platform/capacitor' },
	{ name: '@partydita/client', dir: 'apps/client' },
];

/** The problems a file with these imports causes, one line each. */
function problems(path: string, ...specifiers: string[]): string[] {
	const source = specifiers.map((specifier) => `import '${specifier}';`).join('\n');
	return checkWorkspace(packages, [{ path, source }]);
}

/** The rules a single import breaks. */
function broken(path: string, specifier: string): string[] {
	return checkImports(packages, [{ path, source: `import '${specifier}';` }]).map(
		({ rule }) => rule,
	);
}

const LAYER_ORDER =
	'a package imports only from the layers below its own: packages/protocol < packages/core < packages/ui < packages/game-kit and packages/plaza < games/<id> and platform/<id> < apps/client';

describe('the layer order', () => {
	it('fails an import from a layer above', () => {
		expect(problems('packages/core/src/session.ts', '@partydita/ui')).toEqual([
			`packages/core/src/session.ts:1: '@partydita/ui' breaks a layer rule: ${LAYER_ORDER}`,
		]);
	});

	it('fails an import from the same layer', () => {
		expect(broken('packages/game-kit/src/index.ts', '@partydita/plaza')).toEqual(['layer-order']);
		expect(broken('platform/web/src/index.ts', '@partydita/discord')).toEqual(['layer-order']);
	});

	it('fails a relative path that lands in a layer above', () => {
		expect(broken('packages/core/src/index.ts', '../../ui/src/button.ts')).toEqual(['layer-order']);
	});

	it('passes imports from every layer below', () => {
		expect(
			problems(
				'apps/client/src/index.ts',
				'@partydita/protocol',
				'@partydita/core',
				'@partydita/ui',
				// A value from game-kit's barrel would bring its components into the entry.
				'@partydita/game-kit/standings',
				'@partydita/plaza',
				'@partydita/web',
				'@partydita/discord',
			),
		).toEqual([]);
		expect(problems('packages/plaza/src/index.ts', '@partydita/ui', '../../core/src/x.ts')).toEqual(
			[],
		);
		expect(problems('platform/discord/src/index.ts', '@partydita/game-kit')).toEqual([]);
	});

	it('passes a package importing its own files, by path or by name', () => {
		expect(problems('packages/core/src/index.ts', './clamp', '@partydita/core/src/x.ts')).toEqual(
			[],
		);
	});

	it('fails a workspace package on no layer', () => {
		const found = checkWorkspace(
			[...packages, { name: '@partydita/admin', dir: 'apps/admin' }],
			[],
		);
		expect(found).toEqual([
			"apps/admin: a workspace package on no layer, so the layer order can't judge it",
		]);
	});
});

describe('Three.js', () => {
	it('fails outside packages/plaza', () => {
		expect(problems('packages/core/src/index.ts', 'three')).toEqual([
			"packages/core/src/index.ts:1: 'three' breaks a layer rule: only packages/plaza imports Three.js",
		]);
	});

	it('fails through a subpath, a type import or a path into node_modules', () => {
		expect(broken('apps/client/src/index.ts', 'three/addons/controls/OrbitControls.js')).toEqual([
			'three',
		]);
		const typeImport = "import type { Mesh } from 'three';";
		expect(
			checkImports(packages, [{ path: 'packages/game-kit/src/cues.ts', source: typeImport }]),
		).toEqual([
			{ file: 'packages/game-kit/src/cues.ts', line: 1, specifier: 'three', rule: 'three' },
		]);
		expect(
			broken('packages/ui/src/x.ts', '../../../node_modules/three/build/three.module.js'),
		).toEqual(['three']);
	});

	it('passes in packages/plaza', () => {
		expect(problems('packages/plaza/src/scene.ts', 'three', 'three/addons/x.js')).toEqual([]);
	});
});

describe('platform SDKs', () => {
	it('fail outside platform/<id>', () => {
		expect(problems('packages/core/src/platform.ts', '@discord/embedded-app-sdk')).toEqual([
			"packages/core/src/platform.ts:1: '@discord/embedded-app-sdk' breaks a layer rule: only platform/<id> imports a platform SDK (@discord/embedded-app-sdk, @capacitor/*, electron)",
		]);
	});

	it('fail in apps/client and the packages, for every SDK', () => {
		expect(broken('apps/client/src/index.ts', '@capacitor/app')).toEqual(['platform-sdk']);
		expect(broken('packages/ui/src/x.ts', 'electron')).toEqual(['platform-sdk']);
		expect(broken('packages/plaza/src/x.ts', '@discord/embedded-app-sdk/output/x.js')).toEqual([
			'platform-sdk',
		]);
	});

	it('pass in platform/<id>', () => {
		expect(problems('platform/discord/src/index.ts', '@discord/embedded-app-sdk')).toEqual([]);
		expect(
			problems('platform/capacitor/src/index.ts', '@capacitor/core', '@capacitor/app'),
		).toEqual([]);
	});

	it("don't take other packages of similar names", () => {
		expect(problems('packages/core/src/x.ts', '@capacitor-community/x', 'electron-store')).toEqual(
			[],
		);
	});
});

const PROTOCOL_IMPORTS =
	'packages/protocol imports only its own files, and its tests (*.test.ts) also vitest';

describe('protocol', () => {
	it('fails importing an npm module', () => {
		expect(problems('packages/protocol/src/index.ts', 'zod')).toEqual([
			`packages/protocol/src/index.ts:1: 'zod' breaks a layer rule: ${PROTOCOL_IMPORTS}`,
		]);
		expect(broken('packages/protocol/src/messages.ts', 'svelte/store')).toEqual([
			'protocol-imports',
		]);
		expect(broken('packages/protocol/src/messages.ts', 'node:util')).toEqual(['protocol-imports']);
		expect(broken('packages/protocol/src/messages.ts', 'three')).toEqual([
			'three',
			'protocol-imports',
		]);
	});

	it('fails importing a workspace package, by name or by path', () => {
		expect(problems('packages/protocol/src/index.ts', '@partydita/core')).toEqual([
			`packages/protocol/src/index.ts:1: '@partydita/core' breaks a layer rule: ${LAYER_ORDER}`,
			`packages/protocol/src/index.ts:1: '@partydita/core' breaks a layer rule: ${PROTOCOL_IMPORTS}`,
		]);
		expect(broken('packages/protocol/src/index.ts', '../../core/src/clamp.ts')).toEqual([
			'layer-order',
			'protocol-imports',
		]);
	});

	it('fails importing a path outside every package', () => {
		expect(broken('packages/protocol/src/index.ts', '../../../tools/x.ts')).toEqual([
			'protocol-imports',
		]);
		expect(broken('packages/protocol/src/index.ts', '/src/x.ts')).toEqual(['protocol-imports']);
	});

	it('fails importing vitest outside a test file', () => {
		expect(problems('packages/protocol/src/index.ts', 'vitest')).toEqual([
			`packages/protocol/src/index.ts:1: 'vitest' breaks a layer rule: ${PROTOCOL_IMPORTS}`,
		]);
		expect(broken('packages/protocol/src/test-helpers.ts', 'vitest')).toEqual(['protocol-imports']);
	});

	it('fails in a test file importing anything but vitest and its own files', () => {
		expect(broken('packages/protocol/src/x.test.ts', 'zod')).toEqual(['protocol-imports']);
		expect(broken('packages/protocol/src/x.test.ts', 'vitest-canvas-mock')).toEqual([
			'protocol-imports',
		]);
		expect(broken('packages/protocol/src/x.test.ts', '@partydita/core')).toEqual([
			'layer-order',
			'protocol-imports',
		]);
	});

	it('passes importing vitest and its own files in a test file', () => {
		expect(problems('packages/protocol/src/messages.test.ts', 'vitest', './messages.ts')).toEqual(
			[],
		);
	});

	it('passes importing its own files, by path or by name', () => {
		expect(
			problems(
				'packages/protocol/src/index.ts',
				'./messages.ts',
				'../src/errors/codes.ts',
				'@partydita/protocol/src/x.ts',
			),
		).toEqual([]);
	});

	it("doesn't hold the other packages to it", () => {
		expect(problems('packages/core/src/x.ts', 'zod', '@partydita/protocol')).toEqual([]);
	});
});

const GAME_IMPORTS =
	'a game imports only @partydita/game-kit, @partydita/protocol, svelte and its own files, and its tests (*.test.ts) also vitest';

describe('games', () => {
	it('fail importing anything but game-kit, protocol, Svelte and their own files', () => {
		expect(problems('games/impostor/src/index.ts', '@partydita/core')).toEqual([
			`games/impostor/src/index.ts:1: '@partydita/core' breaks a layer rule: ${GAME_IMPORTS}`,
		]);
	});

	it('fail importing another workspace package, or Three.js', () => {
		expect(broken('games/impostor/src/index.ts', '@partydita/ui')).toEqual(['game-imports']);
		expect(broken('games/impostor/src/index.ts', '@partydita/plaza')).toEqual(['game-imports']);
		expect(broken('games/impostor/src/index.ts', 'three')).toEqual(['three', 'game-imports']);
	});

	it('fail importing an npm module or a path outside every package', () => {
		expect(broken('games/impostor/src/index.ts', 'canvas-confetti')).toEqual(['game-imports']);
		expect(broken('games/impostor/src/index.ts', '../../../tools/x.ts')).toEqual(['game-imports']);
		expect(broken('games/impostor/src/index.ts', '/src/x.ts')).toEqual(['game-imports']);
	});

	it("don't take other packages of names like Svelte's or Vitest's", () => {
		expect(broken('games/impostor/src/index.ts', 'svelte-confetti')).toEqual(['game-imports']);
		expect(broken('games/impostor/src/index.ts', '@sveltejs/kit')).toEqual(['game-imports']);
		expect(broken('games/impostor/src/x.test.ts', 'vitest-canvas-mock')).toEqual(['game-imports']);
	});

	it('fail importing vitest outside a test file', () => {
		expect(problems('games/impostor/src/index.ts', 'vitest')).toEqual([
			`games/impostor/src/index.ts:1: 'vitest' breaks a layer rule: ${GAME_IMPORTS}`,
		]);
		expect(broken('games/impostor/src/test-helpers.ts', 'vitest')).toEqual(['game-imports']);
		expect(broken('games/impostor/src/x.test.js', 'vitest')).toEqual(['game-imports']);
	});

	it('fail in a test file importing anything else', () => {
		expect(broken('games/impostor/src/x.test.ts', '@partydita/core')).toEqual(['game-imports']);
		expect(broken('games/impostor/src/x.test.ts', 'three')).toEqual(['three', 'game-imports']);
		expect(broken('games/quiz/src/x.test.ts', '@partydita/impostor')).toEqual([
			'layer-order',
			'game-imports',
			'client-and-games',
		]);
	});

	it('pass importing svelte', () => {
		expect(problems('games/impostor/src/index.ts', 'svelte')).toEqual([]);
	});

	it('pass importing the subpaths of svelte, from a script or a component', () => {
		expect(
			problems(
				'games/impostor/src/index.ts',
				'svelte/transition',
				'svelte/animate',
				'svelte/easing',
			),
		).toEqual([]);
		const component = [
			'<script lang="ts">',
			"\timport { fade } from 'svelte/transition';",
			'</script>',
		].join('\n');
		expect(
			checkWorkspace(packages, [{ path: 'games/impostor/src/Board.svelte', source: component }]),
		).toEqual([]);
	});

	it('pass importing vitest in a test file', () => {
		expect(problems('games/impostor/src/score.test.ts', 'vitest')).toEqual([]);
		expect(problems('games/impostor/src/Board.svelte.test.ts', 'vitest')).toEqual([]);
	});

	it('pass importing game-kit, protocol, svelte and their own files in a test file', () => {
		expect(
			problems(
				'games/impostor/src/score.test.ts',
				'@partydita/game-kit',
				'@partydita/protocol',
				'svelte',
				'./score.ts',
			),
		).toEqual([]);
	});

	it('pass importing game-kit, protocol and their own files', () => {
		expect(
			problems(
				'games/impostor/src/index.ts',
				'@partydita/game-kit',
				'@partydita/protocol',
				'./Board.svelte',
				'../assets/x.ts',
				'@partydita/impostor/src/x.ts',
			),
		).toEqual([]);
	});
});

describe('apps/client and the games', () => {
	it('fail when anything imports apps/client', () => {
		expect(problems('packages/ui/src/x.ts', '@partydita/client')).toEqual([
			`packages/ui/src/x.ts:1: '@partydita/client' breaks a layer rule: ${LAYER_ORDER}`,
			"packages/ui/src/x.ts:1: '@partydita/client' breaks a layer rule: nothing imports apps/client, and only apps/client imports a game",
		]);
	});

	it('fail when a package, a platform or another game imports a game', () => {
		expect(broken('platform/web/src/index.ts', '@partydita/impostor')).toEqual([
			'layer-order',
			'client-and-games',
		]);
		expect(broken('packages/game-kit/src/x.ts', '../../../games/impostor/src/index.ts')).toEqual([
			'layer-order',
			'client-and-games',
		]);
		expect(broken('games/quiz/src/index.ts', '@partydita/impostor')).toEqual([
			'layer-order',
			'game-imports',
			'client-and-games',
		]);
	});

	it('pass when apps/client imports a game, by name or by path', () => {
		expect(
			problems(
				'apps/client/src/games.ts',
				'@partydita/impostor',
				'../../../games/quiz/src/index.ts',
			),
		).toEqual([]);
	});
});
