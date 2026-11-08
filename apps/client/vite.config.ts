import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';
import { buildCommit } from '../../tools/commit/commit.ts';
import { devPolicy, formatPolicy } from '../../tools/csp/policy.ts';
import { VERSION_FILE, versionFile } from './src/version/file.ts';

// New each time the dev server starts, so no page can know it ahead.
const styleNonce = crypto.randomUUID();

// The build's number: the time it was made, in milliseconds. It only grows from one deploy to the
// next, whichever machine builds it, which a commit's hash doesn't.
const buildNumber = Date.now();

/**
 * Writes the version file at the build's root, for an open page to compare with its own number.
 * The dev server serves it too, so that a page there reads it as a deployed one does.
 */
function writeVersionFile(build: number): Plugin {
	const contents = versionFile(build);
	return {
		name: 'partydita:version-file',
		generateBundle() {
			this.emitFile({ type: 'asset', fileName: VERSION_FILE, source: contents });
		},
		configureServer(server) {
			server.middlewares.use(`/${VERSION_FILE}`, (_request, response) => {
				response.setHeader('Content-Type', 'application/json');
				response.setHeader('Cache-Control', 'no-store');
				response.end(contents);
			});
		},
	};
}

export default defineConfig(({ command }) => ({
	// The Svelte config is shared by every package with components, so it lives at the repo root.
	plugins: [svelte({ configFile: '../../svelte.config.js' }), writeVersionFile(buildNumber)],
	// Read once, when Vite starts. The dev server keeps them until it restarts.
	define: {
		__BUILD_COMMIT__: JSON.stringify(buildCommit()),
		__BUILD_NUMBER__: JSON.stringify(buildNumber),
	},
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
