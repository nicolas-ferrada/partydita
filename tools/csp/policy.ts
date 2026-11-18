// Discord's Content Security Policy for Activities, the one place it lives: the CSP check serves
// the build under it, and the dev server sends it.
//
// Discord serves an Activity from its proxy, on the app's own origin (<app id>.discordsays.com),
// and a CSP keeps the Activity's requests on that proxy. An outside host is reached through a URL
// mapping, which is a path on that same origin, so 'self' covers every mapping. The only
// exceptions are Discord's API and the attachments, avatars and icons on its CDN:
// - https://docs.discord.com/developers/activities/development-guides/local-development (URL
//   Mapping, Exceptions);
// - https://docs.discord.com/developers/activities/development-guides/networking (Using External
//   Resources, Using Cookies).
//
// Those docs don't publish the policy's directives. Where they're silent, this policy takes the
// stricter value, and the app must work under it:
// - scripts only from the app's own files: no inline script and no eval;
// - styles only from the app's own files: no <style> element and no style attribute written in the
//   markup. The build needs neither: it links its stylesheets, and Svelte sets a style that holds
//   an expression through the element's style object. A fixed style="..." in a component is markup
//   and fails, where a class or a style: directive does the same job. ESLint refuses one, and a
//   setAttribute('style', ...) too (eslint.config.js);
// - Discord's API exceptions as the only other place to connect;
// - its CDN exceptions, data: and blob: as the only other image sources;
// - no workers, plugins, <base> or form submissions, which the app doesn't use.
//
// frame-ancestors is left out: who may embed the page is Discord's call, and restricting it here
// would keep a dev server opened through Discord from loading.

/** A policy as data: each directive with its sources. */
export type Directives = Readonly<Record<string, readonly string[]>>;

const DISCORD_API = [
	'https://discord.com/api/',
	'https://canary.discord.com/api/',
	'https://ptb.discord.com/api/',
];

const DISCORD_CDN = ['https://cdn.discordapp.com', 'https://media.discordapp.net'].flatMap((host) =>
	['attachments', 'avatars', 'icons'].map((folder) => `${host}/${folder}/`),
);

const STYLE_SRC = ["'self'"];

export const DISCORD_CSP: Directives = {
	'default-src': ["'self'"],
	'script-src': ["'self'"],
	'style-src': STYLE_SRC,
	'img-src': ["'self'", 'data:', 'blob:', ...DISCORD_CDN],
	'connect-src': ["'self'", ...DISCORD_API],
	'worker-src': ["'none'"],
	'object-src': ["'none'"],
	'base-uri': ["'none'"],
	'form-action': ["'none'"],
};

/**
 * The dev server's policy: Discord's, plus a nonce for the <style> elements Vite's dev client
 * injects, which stand in for the stylesheets the build links. Inline scripts and style attributes
 * still fail. Vite also puts the nonce on a <style> written in index.html, so only the CSP check,
 * which serves the build under Discord's policy alone, catches one there.
 */
export function devPolicy(styleNonce: string): Directives {
	return { ...DISCORD_CSP, 'style-src': [...STYLE_SRC, `'nonce-${styleNonce}'`] };
}

/** A policy as a Content-Security-Policy header value. */
export function formatPolicy(directives: Directives): string {
	return Object.entries(directives)
		.map(([name, sources]) => {
			if (sources.length === 0) throw new Error(`The CSP directive ${name} has no sources`);
			return [name, ...sources].join(' ');
		})
		.join('; ');
}

export const DISCORD_CSP_HEADER = formatPolicy(DISCORD_CSP);
