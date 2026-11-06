// The layer rules as data: the layers, and which imports break each rule.
import type { Target } from './resolve.ts';

/** The layers, from the bottom up. A package imports only from the layers below its own. */
export const LAYERS: readonly (readonly string[])[] = [
	['packages/protocol'],
	['packages/core'],
	['packages/ui'],
	['packages/game-kit', 'packages/plaza'],
	['games/*', 'platform/*'],
	['apps/client'],
];

const CLIENT = 'apps/client';
const GAMES = 'games/*';
const PLATFORMS = 'platform/*';
const PLAZA = 'packages/plaza';
const PROTOCOL = 'packages/protocol';
const THREE = 'three';

/** The platform SDKs, which only a platform imports. */
const PLATFORM_SDKS = ['@discord/embedded-app-sdk', '@capacitor/*', 'electron'];

/**
 * What a game imports besides its own files. A name takes its subpaths too, as in
 * svelte/transition.
 */
const GAME_IMPORTS = ['@partydita/game-kit', '@partydita/protocol', 'svelte'];

/** What the tests of a game or of protocol import besides. */
const TEST_IMPORTS = ['vitest'];
const TEST_FILE = /\.test\.ts$/;

export type RuleId =
	| 'layer-order'
	| 'three'
	| 'platform-sdk'
	| 'protocol-imports'
	| 'game-imports'
	| 'client-and-games';

interface Rule {
	/** The rule, as an error states it. */
	readonly text: string;
	/**
	 * Whether an import in a file, from a package's folder, breaks the rule. Imports within a
	 * package never do.
	 */
	readonly breaks: (from: string, to: Target, file: string) => boolean;
}

export const RULES: Readonly<Record<RuleId, Rule>> = {
	'layer-order': {
		text: `a package imports only from the layers below its own: ${LAYERS.map((layer) => layer.map(shown).join(' and ')).join(' < ')}`,
		breaks: (from, to) => {
			const fromLayer = layerOf(from);
			const toLayer = to.kind === 'package' ? layerOf(to.dir) : undefined;
			// A package on no layer is reported on its own, since the order can't place it.
			return fromLayer !== undefined && toLayer !== undefined && toLayer >= fromLayer;
		},
	},
	three: {
		text: `only ${PLAZA} imports Three.js`,
		breaks: (from, to) => from !== PLAZA && to.kind === 'module' && to.name === THREE,
	},
	'platform-sdk': {
		text: `only ${shown(PLATFORMS)} imports a platform SDK (${PLATFORM_SDKS.join(', ')})`,
		breaks: (from, to) =>
			!matches(from, PLATFORMS) &&
			to.kind === 'module' &&
			PLATFORM_SDKS.some((sdk) => matches(to.name, sdk)),
	},
	'protocol-imports': {
		text: `${PROTOCOL} imports only its own files, and its tests (*.test.ts) also ${TEST_IMPORTS.join(', ')}`,
		breaks: (from, to, file) => {
			if (from !== PROTOCOL) return false;
			const allowed = TEST_FILE.test(file) ? TEST_IMPORTS : [];
			return to.kind === 'outside' || !allowed.some((name) => matches(to.name, name));
		},
	},
	'game-imports': {
		text: `a game imports only ${GAME_IMPORTS.join(', ')} and its own files, and its tests (*.test.ts) also ${TEST_IMPORTS.join(', ')}`,
		breaks: (from, to, file) => {
			if (!matches(from, GAMES)) return false;
			const allowed = TEST_FILE.test(file) ? [...GAME_IMPORTS, ...TEST_IMPORTS] : GAME_IMPORTS;
			return to.kind === 'outside' || !allowed.some((name) => matches(to.name, name));
		},
	},
	'client-and-games': {
		text: `nothing imports ${CLIENT}, and only ${CLIENT} imports a game`,
		breaks: (from, to) =>
			from !== CLIENT && to.kind === 'package' && (to.dir === CLIENT || matches(to.dir, GAMES)),
	},
};

/** The layer of a package's folder, counted from 0 at the bottom, or undefined when it's on none. */
export function layerOf(dir: string): number | undefined {
	const layer = LAYERS.findIndex((folders) => folders.some((folder) => matches(dir, folder)));
	return layer === -1 ? undefined : layer;
}

/** Whether a folder or an npm name matches a pattern, where a trailing /* takes any one name. */
function matches(value: string, pattern: string): boolean {
	if (!pattern.endsWith('/*')) return value === pattern;
	const prefix = pattern.slice(0, -1);
	return (
		value.length > prefix.length &&
		value.startsWith(prefix) &&
		!value.slice(prefix.length).includes('/')
	);
}

/** A folder pattern as people write it: games/<id> rather than games/*. */
function shown(pattern: string): string {
	return pattern.replace(/\/\*$/, '/<id>');
}
