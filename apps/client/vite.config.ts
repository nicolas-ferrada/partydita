import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

export default defineConfig({
	// The Svelte config is shared by every package with components, so it lives at the repo root.
	plugins: [svelte({ configFile: '../../svelte.config.js' })],
	build: {
		// Safari 15 (an iPhone 7 on iOS 15) is the oldest browser the app runs on. It mishandles some
		// class fields, and naming it makes the build lower them, along with anything newer than ES2020.
		target: ['es2020', 'safari15'],
	},
});
