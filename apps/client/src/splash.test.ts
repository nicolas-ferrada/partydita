import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The page links the splash's stylesheet for its whole life, so a rule of its own that isn't held to
// the splash would reach any element of the app with the same class, as a game's `.dots`.
const css = readFileSync(new URL('./splash.css', import.meta.url), 'utf8').replace(
	/\/\*[\s\S]*?\*\//g,
	'',
);

/** Every style rule's selectors, keyframes' steps left out. */
function selectors(source: string): string[] {
	const found: string[] = [];
	const keyframes = /@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g;
	const rules = /([^{}@]+)\{[^{}]*\}/g;
	for (const [, list = ''] of source.replace(keyframes, '').matchAll(rules)) {
		found.push(...list.split(',').map((one) => one.trim()));
	}
	return found.filter(Boolean);
}

describe('the splash stylesheet', () => {
	it('holds every rule to the splash', () => {
		const all = selectors(css);
		expect(all.length).toBeGreaterThan(10);
		expect(all.filter((selector) => !/^\.splash\b/.test(selector))).toEqual([]);
	});

	it('names its keyframes as the splash’s own', () => {
		const names = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map(([, name]) => name);
		expect(names.length).toBeGreaterThan(0);
		expect(names.filter((name) => !name?.startsWith('splash-'))).toEqual([]);
	});
});
