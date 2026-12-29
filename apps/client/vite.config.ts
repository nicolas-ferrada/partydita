import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, loadEnv, type Plugin, type ProxyOptions } from 'vite';
import { ASSET_LINKS_FILE, assetLinks } from '../../tools/android/assetLinks.ts';
import { buildCommit } from '../../tools/commit/commit.ts';
import { devPolicy, formatPolicy } from '../../tools/csp/policy.ts';
import { buildNumberOf } from '../../tools/version/buildNumber.ts';
import { readVersion } from '../../tools/version/version.ts';
import { writePageTexts } from '../../tools/head/texts.ts';
import { writePageTheme, writeStyleTheme } from '../../tools/head/theme.ts';
// By its path, not through @partydita/core: Vite bundles a file it's given by its path into the
// config, but leaves a package to Node, which can't load core's other files as they're written.
// This one imports nothing.
import { VERSION_FILE, versionFile } from '../../packages/core/src/version.ts';

// New each time the dev server starts, so no page can know it ahead.
const styleNonce = crypto.randomUUID();

// The build's number: the time it was made, in milliseconds, unless the size check pins it.
const buildNumber = buildNumberOf(process.env, Date.now);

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

/**
 * Writes the Digital Asset Links file of the build's mode, which vouches for the Android app that
 * opens the build's site, at the build's root. A mode with no app, as the dev server's, has none.
 */
function writeAssetLinks(mode: string): Plugin {
	const contents = assetLinks(mode);
	return {
		name: 'partydita:asset-links',
		generateBundle() {
			if (contents) this.emitFile({ type: 'asset', fileName: ASSET_LINKS_FILE, source: contents });
		},
	};
}

/** Svelte, by the config every package with components shares, at the repo's root. */
export const sveltePlugin = (): ReturnType<typeof svelte> =>
	svelte({ configFile: '../../svelte.config.js' });

// An event's address, whose page is one of its own (`event/index.html`).
const EVENT_ADDRESS = /^\/e\/[A-Za-z]{5}\/?(\?.*)?$/;

/** Has the dev server answer an event's address with its page, as the site does. */
function eventPage(): Plugin {
	return {
		name: 'partydita:event-page',
		configureServer(server) {
			server.middlewares.use((request, _response, next) => {
				if (request.url && EVENT_ADDRESS.test(request.url)) request.url = '/event/index.html';
				next();
			});
		},
	};
}

// The splash's stylesheet, which the page links: the one that draws before the script writes the
// theme on the page's root. The dev server asks for it with a query (`?direct`), the build without.
const SPLASH_STYLE = /\/apps\/client\/src\/splash\.css(\?.*)?$/;

// Svelte's reactive classes, `svelte/reactivity`'s modules, by their path in either separator.
const SVELTE_REACTIVITY = /[\\/]node_modules[\\/]svelte[\\/]src[\\/]reactivity[\\/]/;

// The games' options in the API's contract, by their path in either separator.
const GAME_OPTIONS = /[\\/]packages[\\/]protocol[\\/]src[\\/]\w+Options\.ts$/;

/**
 * Writes the texts the page names by their keys, from the locale files, so that its Spanish stays
 * in the Spanish one, and the colors it names by their roles, from the theme, and the theme's values
 * into the splash's stylesheet. The dev server's page gets them too.
 */
export function pageHead(): Plugin {
	return {
		name: 'partydita:page-head',
		transformIndexHtml: (html) => writePageTheme(writePageTexts(html)),
		transform: (code, id) => (SPLASH_STYLE.test(id) ? writeStyleTheme(code) : undefined),
	};
}

/**
 * The client calls the server's API on the page's own origin, as relative /api/… paths, and links
 * to the terms and the privacy policy there. The dev server forwards them, the room socket
 * included, to the API's origin in .env.development. The setting has no VITE_ prefix, so it's
 * never bundled into the client.
 */
function apiProxy(mode: string): Record<string, ProxyOptions> {
	const target = loadEnv(mode, import.meta.dirname, '').API_PROXY_TARGET;
	if (!target) return {};
	// changeOrigin names the API's host in the forwarded request: the API refuses one that names
	// the dev server's.
	return {
		'/api/': { target, changeOrigin: true, ws: true },
		'^/(terms|privacy)(\\?|$)': { target, changeOrigin: true },
	};
}

export default defineConfig(({ command, mode }) => ({
	plugins: [
		sveltePlugin(),
		writeVersionFile(buildNumber),
		writeAssetLinks(mode),
		pageHead(),
		eventPage(),
	],
	// Read once, when Vite starts. The dev server keeps them until it restarts.
	define: {
		__BUILD_VERSION__: JSON.stringify(readVersion()),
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
		proxy: apiProxy(mode),
	},
	build: {
		// Safari 15 (an iPhone 7 on iOS 15) is the oldest browser the app runs on. It mishandles some
		// class fields, and naming it makes the build lower them, along with anything newer than ES2020.
		target: ['es2020', 'safari15'],
		// `npm run check:size` weighs the files, brotli, against the budgets in tools/size/budget.ts.
		// Vite's own warning judges raw sizes against a number of its own, so it's turned off.
		chunkSizeWarningLimit: Number.POSITIVE_INFINITY,
		// A sound is fetched for Web Audio, and a font for the page's text, which Discord's CSP lets
		// reach the page's own origin and never a data: URL, so neither is inlined into the code or
		// the stylesheet, however small. A file of its own also keeps its bytes out of the chunk that
		// names it, and a font's subset is fetched only for a character in its range.
		assetsInlineLimit: (file) => (/\.(mp3|woff2)$/.test(file) ? false : undefined),
		rolldownOptions: {
			treeshake: {
				// Svelte's reactive classes define nothing outside themselves, but lowered for Safari 15
				// their private fields become WeakMaps made as their module loads, which reads as a side
				// effect and would keep every class `svelte/reactivity` names, the ones no file uses
				// (SvelteDate, SvelteURL, SvelteURLSearchParams) too. Any other module keeps the default.
				moduleSideEffects: (id) => (SVELTE_REACTIVITY.test(id) ? false : undefined),
			},
			output: {
				codeSplitting: {
					// Every game's options come with the table, and each game's with its own code: in one chunk,
					// which the table asks for once, rather than one for each. Without what they import, which
					// the entry has already.
					groups: [
						{ name: 'gameOptions', test: GAME_OPTIONS, includeDependenciesRecursively: false },
					],
				},
			},
		},
	},
}));
