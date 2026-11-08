import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	// Components compile as the app's do, from the root's Svelte config, so that a test can load a
	// game's module and draw a component to HTML.
	plugins: [svelte()],
	test: {
		include: ['{apps,platform,packages,games}/*/src/**/*.test.ts', 'tools/**/*.test.ts'],
	},
});
