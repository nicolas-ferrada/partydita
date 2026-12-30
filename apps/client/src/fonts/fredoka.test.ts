// An event's page's Fredoka, as its stylesheet declares it: one face, a file beside it, never the
// device's own, which holds every letter of the page's texts in its three languages.
/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EVENT_TEXTS } from '../event/texts';

const dir = new URL('.', import.meta.url);
const css = readFileSync(new URL('fredoka.css', dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

describe('the event’s Fredoka', () => {
	it('is one face, its woff2 file and its license beside its stylesheet', () => {
		expect(css.match(/@font-face/g)).toHaveLength(1);
		expect(css).toContain('font-display: swap');
		expect(css).not.toContain('local(');
		const file = /url\('([^']+\.woff2)'\)/.exec(css)?.[1] ?? '';
		expect(existsSync(new URL(file, dir))).toBe(true);
		expect(existsSync(new URL('fredoka-OFL.txt', dir))).toBe(true);
	});

	it('holds every letter of the page’s texts', () => {
		const ranges = [...css.matchAll(/U\+([\dA-F]+)(?:-([\dA-F]+))?/g)].map(
			([, from = '', to = from]) => [parseInt(from, 16), parseInt(to, 16)] as const,
		);
		const letters = new Set(
			Object.values(EVENT_TEXTS).flatMap((texts) => [...Object.values(texts).join('')]),
		);
		const missing = [...letters].filter((letter) => {
			const code = letter.codePointAt(0) ?? 0;
			return !ranges.some(([from, to]) => code >= from && code <= to);
		});
		expect(missing).toEqual([]);
	});
});
