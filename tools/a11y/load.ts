// Loads the screen states the accessibility check audits, for it and for any other check that plays
// some of them. They read the games' fixtures, whose imports only a bundler resolves, so Vite does.
import { resolve } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { runnerImport } from 'vite';
import type { State } from './state.ts';

const ROOT = resolve(import.meta.dirname, '../..');
const STATES_MODULE = resolve(import.meta.dirname, 'screens/states.ts');

/** The list of states, or the ones `only` names and those under them, which name one at least. */
export async function loadStates(only?: readonly string[]): Promise<readonly State[]> {
	const { module } = await runnerImport<{ STATES: readonly State[] }>(STATES_MODULE, {
		configFile: false,
		logLevel: 'error',
		// game-kit, which the fixtures import, holds components too: they compile as the app's do,
		// their styles kept in their code, which is all a module loaded outside a page can take.
		plugins: [svelte({ configFile: resolve(ROOT, 'svelte.config.js'), emitCss: false })],
	});
	const named = (state: State, name: string) =>
		state.name === name || state.name.startsWith(`${name}/`);
	const states =
		only === undefined
			? module.STATES
			: module.STATES.filter((state) => only.some((name) => named(state, name)));
	if (states.length === 0) throw new Error(`No state is named ${only?.join(' or ')}.`);
	return states;
}
