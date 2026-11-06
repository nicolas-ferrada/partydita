import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { measure } from './measure.ts';

const source = new TextEncoder().encode(
	Array.from({ length: 200 }, (_, i) => `export const value${i} = ${i} * 2;\n`).join(''),
);

const brotliAt = (quality: number): number =>
	brotliCompressSync(source, { params: { [constants.BROTLI_PARAM_QUALITY]: quality } }).byteLength;

describe('measure', () => {
	it('gives the raw size in bytes', () => {
		expect(measure('assets/index.js', source)).toMatchObject({
			path: 'assets/index.js',
			raw: source.byteLength,
		});
	});

	it('measures brotli at its maximum quality, 11, not gzip or a lower quality', () => {
		const { brotli } = measure('assets/index.js', source);
		expect(brotli).toBe(brotliAt(11));
		expect(brotli).not.toBe(gzipSync(source, { level: 9 }).byteLength);
		// A lower quality, such as one a server picks to compress on the fly, gives another size.
		expect(brotliAt(4)).toBeGreaterThan(brotli);
	});
});
