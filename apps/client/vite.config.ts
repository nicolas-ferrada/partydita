import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { buildCommit } from '../../tools/commit/commit.ts';
import { devPolicy, formatPolicy } from '../../tools/csp/policy.ts';

// New each time the dev server starts, so no page can know it ahead.
const styleNonce = crypto.randomUUID();

export default defineConfig(({ command }) => ({
	// The Svelte config is shared by every package with components, so it lives at the repo root.
	plugins: [svelte({ configFile: '../../svelte.config.js' })],
	// Read once, when Vite starts. The dev server keeps it until it restarts.
	define: { __BUILD_COMMIT__: JSON.stringify(buildCommit()) },
	// Vite's dev client puts this nonce on the <style> elements it injects. The build links its
	// stylesheets instead, so it carries no nonce.
	...(command === 'serve' ? { html: { cspNonce: styleNonce } } : {}),
	server: {
		// Local work runs under Discord's rules. Vite's HMR websocket connects to the page's own
		// origin, which 'self' already allows.
		headers: { 'Content-Security-Policy': formatPolicy(devPolicy(styleNonce)) },
	},
	build: {
		// Safari 15 (an iPhone 7 on iOS 15) is the oldest browser the app runs on. It mishandles some
		// class fields, and naming it makes the build lower them, along with anything newer than ES2020.
		target: ['es2020', 'safari15'],
		// `npm run check:size` weighs the files, brotli, against the budgets in tools/size/budget.ts.
		// Vite's own warning judges raw sizes against a number of its own, so it's turned off.
		chunkSizeWarningLimit: Number.POSITIVE_INFINITY,
	},
}));
