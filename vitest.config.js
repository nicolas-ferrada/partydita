import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	// Components compile as the app's do, from the root's Svelte config, so that a test can load a
	// game's module and draw a component to HTML.
	plugins: [svelte()],
	test: {
		include: ['{apps,platform,packages,games}/*/src/**/*.test.ts', 'tools/**/*.test.ts'],
		// The plaza's camera checks every seat of every table at several screens, a few seconds of work
		// each: on a machine busy with other checks they ran past vitest's 5 s and failed with nothing
		// wrong. A test that hangs still fails, later.
		testTimeout: 20_000,
	},
});
