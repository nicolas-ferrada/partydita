import { describe, expect, it } from 'vitest';
import { MAX_FRAMES, parseStack } from './stack';

const APP = 'https://partydita.com/assets/index-BDC6lnND.js';

describe('parseStack', () => {
	it("reads Chrome's stack, oldest first, without its message or native frames", () => {
		const stack = [
			"TypeError: Cannot read properties of undefined (reading 'x')",
			`    at sit (${APP}:1:2345)`,
			`    at HTMLButtonElement.<anonymous> (${APP}:1:6789)`,
			'    at Array.forEach (<anonymous>)',
			`    at async load (http://localhost:5173/src/plaza.ts?t=123:12:34)`,
			`    at ${APP}:2:10`,
		].join('\n');
		expect(parseStack(stack)).toEqual([
			{ function: undefined, file: APP, line: 2, column: 10 },
			{
				function: 'async load',
				file: 'http://localhost:5173/src/plaza.ts?t=123',
				line: 12,
				column: 34,
			},
			{ function: 'HTMLButtonElement.<anonymous>', file: APP, line: 1, column: 6789 },
			{ function: 'sit', file: APP, line: 1, column: 2345 },
		]);
	});

	it("reads Safari's stack, which has no message line", () => {
		const stack = [
			`sit@${APP}:1:2345`,
			`@${APP}:1:6789`,
			'forEach@[native code]',
			'global code@https://partydita.com/?room=ABCD:1:10',
		].join('\n');
		expect(parseStack(stack)).toEqual([
			{ function: 'global code', file: 'https://partydita.com/?room=ABCD', line: 1, column: 10 },
			{ function: undefined, file: APP, line: 1, column: 6789 },
			{ function: 'sit', file: APP, line: 1, column: 2345 },
		]);
	});

	it("reads Firefox's stack", () => {
		const stack = [`sit@${APP}:1:2345`, `load/<@${APP}:12:34`, ''].join('\n');
		expect(parseStack(stack)).toEqual([
			{ function: 'load/<', file: APP, line: 12, column: 34 },
			{ function: 'sit', file: APP, line: 1, column: 2345 },
		]);
	});

	it('reads a stack this engine wrote', () => {
		const frames = parseStack(new Error('here').stack ?? '');
		expect(frames.length).toBeGreaterThan(0);
		expect(frames[frames.length - 1]?.file).toMatch(/stack\.test\.ts$/);
	});

	it('keeps only the innermost frames of a deep stack', () => {
		const lines = Array.from({ length: MAX_FRAMES + 20 }, (_, i) => `    at f${i} (${APP}:1:${i})`);
		const frames = parseStack(['RangeError: too deep', ...lines].join('\n'));
		expect(frames).toHaveLength(MAX_FRAMES);
		expect(frames[frames.length - 1]?.function).toBe('f0');
		expect(frames[0]?.function).toBe(`f${MAX_FRAMES - 1}`);
	});

	it('gives no frames for a stack it cannot read', () => {
		expect(parseStack('')).toEqual([]);
		expect(parseStack('Error: no frames\n[native code]')).toEqual([]);
	});
});
