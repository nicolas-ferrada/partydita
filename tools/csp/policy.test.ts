import { describe, expect, it } from 'vitest';
import { DISCORD_CSP, DISCORD_CSP_HEADER, devPolicy, formatPolicy } from './policy.ts';

// The exceptions to the sandbox that Discord's docs list: the only hosts outside the app's own
// origin that an Activity may reach.
const DISCORD_EXCEPTIONS = [
	'https://discord.com/api/',
	'https://canary.discord.com/api/',
	'https://ptb.discord.com/api/',
	'https://cdn.discordapp.com/attachments/',
	'https://cdn.discordapp.com/avatars/',
	'https://cdn.discordapp.com/icons/',
	'https://media.discordapp.net/attachments/',
	'https://media.discordapp.net/avatars/',
	'https://media.discordapp.net/icons/',
];

const allSources = Object.values(DISCORD_CSP).flat();

describe('formatPolicy', () => {
	it('writes each directive with its sources, separated by semicolons', () => {
		expect(
			formatPolicy({ 'default-src': ["'self'"], 'img-src': ["'self'", 'data:', 'https://a.b/c/'] }),
		).toBe("default-src 'self'; img-src 'self' data: https://a.b/c/");
	});

	it('fails on a directive with no sources, which must say none', () => {
		expect(() => formatPolicy({ 'script-src': [] })).toThrow(
			'The CSP directive script-src has no sources',
		);
	});

	it("gives Discord's policy as its header", () => {
		expect(DISCORD_CSP_HEADER).toBe(formatPolicy(DISCORD_CSP));
	});
});

describe("Discord's policy", () => {
	it('runs scripts only from the app’s own files: no inline script and no eval', () => {
		expect(DISCORD_CSP['script-src']).toEqual(["'self'"]);
		expect(allSources).not.toContain("'unsafe-inline'");
		expect(allSources).not.toContain("'unsafe-eval'");
		expect(allSources).not.toContain("'wasm-unsafe-eval'");
	});

	it('falls back to the app’s own origin, its proxy, for anything not listed', () => {
		expect(DISCORD_CSP['default-src']).toEqual(["'self'"]);
	});

	it('connects only to its own origin and to the API exceptions on discord.com', () => {
		const [self, ...others] = DISCORD_CSP['connect-src'] ?? [];
		expect(self).toBe("'self'");
		expect(others.length).toBeGreaterThan(0);
		for (const source of others) {
			expect(source).toMatch(/^https:\/\/([a-z]+\.)?discord\.com\/api\/$/);
		}
	});

	it("loads images only from its own origin, data:, blob: and Discord's CDN exceptions", () => {
		const others = (DISCORD_CSP['img-src'] ?? []).filter(
			(source) => !["'self'", 'data:', 'blob:'].includes(source),
		);
		expect(others.length).toBeGreaterThan(0);
		for (const source of others) {
			expect(source).toMatch(/^https:\/\/(cdn\.discordapp\.com|media\.discordapp\.net)\//);
		}
	});

	it('names no host outside the exceptions Discord documents', () => {
		const hosts = allSources.filter((source) => /^[a-z]+:\/\//.test(source));
		for (const host of hosts) expect(DISCORD_EXCEPTIONS).toContain(host);
		expect(allSources.filter((source) => source.includes('*'))).toEqual([]);
	});

	it('allows no service worker or other worker', () => {
		expect(DISCORD_CSP['worker-src']).toEqual(["'none'"]);
	});

	it('leaves frame-ancestors to Discord, which embeds the page', () => {
		expect(DISCORD_CSP).not.toHaveProperty('frame-ancestors');
	});
});

describe('devPolicy', () => {
	it("is Discord's policy with only a nonce added to style-src", () => {
		const dev = devPolicy('abc123');
		expect(dev['style-src']).toEqual([...(DISCORD_CSP['style-src'] ?? []), "'nonce-abc123'"]);
		expect({ ...dev, 'style-src': DISCORD_CSP['style-src'] }).toEqual(DISCORD_CSP);
	});

	it('keeps inline scripts blocked', () => {
		expect(devPolicy('abc123')['script-src']).toEqual(["'self'"]);
	});
});
