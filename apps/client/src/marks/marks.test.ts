// The marks' files as marks.ts records them: Google's G a lossless WebP of 80 × 80, so that it
// keeps Google's pixels, as a lossy one wouldn't, and Discord's symbol at its own 1.32:1.
/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const file = (name: string) => readFileSync(new URL(name, import.meta.url));

describe("the providers' marks", () => {
	it('keep Google’s G as lossless WebP, 80 × 80', () => {
		const webp = file('google-g.webp');
		expect(webp.subarray(0, 4).toString('latin1')).toBe('RIFF');
		expect(webp.subarray(8, 12).toString('latin1')).toBe('WEBP');
		// VP8L is WebP's lossless format; VP8 would be its lossy one.
		expect(webp.subarray(12, 16).toString('latin1')).toBe('VP8L');
		expect(webp[20]).toBe(0x2f);
		const size = webp.readUInt32LE(21);
		expect([(size & 0x3fff) + 1, ((size >> 14) & 0x3fff) + 1]).toEqual([80, 80]);
	});

	it('keep Discord’s white symbol at its own proportions', () => {
		const svg = file('discord-symbol-white.svg').toString('utf8');
		expect(svg).toContain('viewBox="0 0 126.644 96"');
		expect(svg).toContain('fill:#fff;');
	});
});
