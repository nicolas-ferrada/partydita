import { describe, expect, it } from 'vitest';
import {
	classifyConsole,
	describeMessage,
	describeViolation,
	formatLoad,
	formatVerdict,
	passed,
	type LoadReport,
} from './verdict.ts';

const clean: LoadReport = {
	name: 'Desktop browser',
	plaza: '3d',
	firstScreenMs: 84.4,
	plazaMs: 912.6,
	plazaFiles: null,
	software: false,
	firstTier: null,
	noticeShown: false,
	violations: [],
	consoleErrors: [],
	uncaught: [],
};

// A load that draws the 3D plaza on the CPU: it started on the low tier and showed the notice.
const software: LoadReport = {
	...clean,
	name: 'Phone in Discord',
	software: true,
	firstTier: 'low',
	noticeShown: true,
};

// A load of the 2D plaza that requested none of the 3D plaza's files.
const flat: LoadReport = {
	...clean,
	name: 'Phone without WebGL2',
	plaza: '2d',
	plazaMs: 120.2,
	plazaFiles: [],
};

// A load of the stream page, which shows no plaza and requested none of the 3D plaza's files.
const stream: LoadReport = {
	...clean,
	name: 'Stream page in OBS',
	plaza: 'none',
	plazaMs: null,
	plazaFiles: [],
};

const inlineScript = 'script-src-elem blocked inline at http://127.0.0.1:5000/:9';

describe('describeViolation', () => {
	it('names the directive, what it blocked and where', () => {
		expect(
			describeViolation({
				effectiveDirective: 'script-src-elem',
				blockedURI: 'inline',
				sourceFile: 'http://127.0.0.1:5000/',
				lineNumber: 9,
			}),
		).toBe(inlineScript);
	});

	it('leaves out where when the event has no source file', () => {
		expect(
			describeViolation({
				effectiveDirective: 'img-src',
				blockedURI: 'https://example.com/a.png',
				sourceFile: '',
				lineNumber: 0,
			}),
		).toBe('img-src blocked https://example.com/a.png');
	});

	it('says a resource when the event names nothing blocked', () => {
		expect(
			describeViolation({
				effectiveDirective: 'connect-src',
				blockedURI: '',
				sourceFile: '',
				lineNumber: 0,
			}),
		).toBe('connect-src blocked a resource');
	});
});

describe('classifyConsole', () => {
	it("takes any message naming the policy as a CSP message, whatever Chrome's level", () => {
		const refused =
			"Executing inline script violates the following Content Security Policy directive 'script-src 'self''.";
		expect(classifyConsole('error', refused)).toBe('csp');
		expect(classifyConsole('warning', 'The Content Security Policy directive x is unknown')).toBe(
			'csp',
		);
	});

	it('takes any other error as a console error', () => {
		expect(classifyConsole('error', 'Failed to load resource: 404')).toBe('error');
	});

	it('ignores logs and warnings that are not about the policy', () => {
		expect(classifyConsole('log', 'hello')).toBe('other');
		expect(classifyConsole('warning', 'deprecated')).toBe('other');
		expect(classifyConsole('debug', '[vite] connected.')).toBe('other');
	});
});

describe('describeMessage', () => {
	it('adds the URL the message came from, which a failed load does not name', () => {
		expect(
			describeMessage(
				'Failed to load resource: the server responded with a status of 404 (Not Found)',
				'http://127.0.0.1:5000/favicon.ico',
			),
		).toBe(
			'Failed to load resource: the server responded with a status of 404 (Not Found) at http://127.0.0.1:5000/favicon.ico',
		);
	});

	it('keeps the text alone when there is no URL, or the text already names it', () => {
		expect(describeMessage('Something broke', '')).toBe('Something broke');
		expect(describeMessage('GET http://a.b/c.js failed', 'http://a.b/c.js')).toBe(
			'GET http://a.b/c.js failed',
		);
	});
});

describe('passed', () => {
	it('passes a load that showed its first screen and reported nothing', () => {
		expect(passed(clean)).toBe(true);
	});

	it('fails a load whose first screen never showed', () => {
		expect(passed({ ...clean, firstScreenMs: null })).toBe(false);
	});

	it('fails a load whose plaza never drew', () => {
		expect(passed({ ...clean, plazaMs: null })).toBe(false);
	});

	it('fails a load with a CSP violation, a console error or an uncaught exception', () => {
		expect(passed({ ...clean, violations: [inlineScript] })).toBe(false);
		expect(passed({ ...clean, consoleErrors: ['Failed to load resource: 404'] })).toBe(false);
		expect(passed({ ...clean, uncaught: ['TypeError: x is undefined'] })).toBe(false);
	});

	it("passes a load of the 2D plaza that requested none of the 3D plaza's files", () => {
		expect(passed(flat)).toBe(true);
		expect(passed({ ...flat, plazaFiles: null })).toBe(true);
	});

	it("fails a load of the 2D plaza that requested a file of the 3D plaza's", () => {
		expect(passed({ ...flat, plazaFiles: ['assets/plaza.js'] })).toBe(false);
	});

	it("passes a load with no plaza that requested none of the 3D plaza's files", () => {
		expect(passed(stream)).toBe(true);
		expect(passed({ ...stream, plazaFiles: null })).toBe(true);
	});

	it("fails a load with no plaza that requested a file of the 3D plaza's, or whose page never showed", () => {
		expect(passed({ ...stream, plazaFiles: ['assets/plaza.js'] })).toBe(false);
		expect(passed({ ...stream, firstScreenMs: null })).toBe(false);
	});

	it('passes a load that draws on the CPU, started on the low tier and showed the notice', () => {
		expect(passed(software)).toBe(true);
	});

	it('fails a load that draws on the CPU and never showed the notice', () => {
		expect(passed({ ...software, noticeShown: false })).toBe(false);
	});

	it('fails a load that showed the notice where it mustn’t', () => {
		expect(passed({ ...flat, noticeShown: true })).toBe(false);
	});

	it('fails a load that draws on the CPU and started on another tier, or didn’t say', () => {
		expect(passed({ ...software, firstTier: 'high' })).toBe(false);
		expect(passed({ ...software, firstTier: null })).toBe(false);
	});
});

describe('formatLoad', () => {
	it("gives the times to the first screen and to the plaza's first frame, in whole milliseconds", () => {
		expect(formatLoad(clean)).toEqual([
			"Desktop browser: first screen in 84 ms, the plaza's first frame in 913 ms",
		]);
	});

	it('lists each problem under the load, naming its kind', () => {
		expect(
			formatLoad({
				...clean,
				firstScreenMs: null,
				plazaMs: null,
				violations: [inlineScript],
				consoleErrors: ['Failed to load resource: 404'],
				uncaught: ['TypeError: x is undefined'],
			}),
		).toEqual([
			'Desktop browser: the first screen never showed, the plaza never drew',
			`  CSP violation: ${inlineScript}`,
			'  console error: Failed to load resource: 404',
			'  uncaught exception: TypeError: x is undefined',
		]);
	});

	it("gives the time to the 2D plaza, and whether the 3D plaza's files were checked", () => {
		expect(formatLoad(flat)).toEqual([
			"Phone without WebGL2: first screen in 84 ms, the 2D plaza in 120 ms, none of the 3D plaza's files requested",
		]);
		expect(formatLoad({ ...flat, plazaFiles: null })).toEqual([
			"Phone without WebGL2: first screen in 84 ms, the 2D plaza in 120 ms, the 3D plaza's files unknown and unchecked",
		]);
		expect(formatLoad({ ...flat, plazaMs: null, plazaFiles: ['assets/plaza.js'] })).toEqual([
			'Phone without WebGL2: first screen in 84 ms, the 2D plaza never showed',
			"  the 3D plaza's file requested: assets/plaza.js",
		]);
	});

	it("says a load has no plaza, and whether the 3D plaza's files were checked", () => {
		expect(formatLoad(stream)).toEqual([
			"Stream page in OBS: first screen in 84 ms, no plaza, none of the 3D plaza's files requested",
		]);
		expect(formatLoad({ ...stream, plazaFiles: null })).toEqual([
			"Stream page in OBS: first screen in 84 ms, no plaza, the 3D plaza's files unknown and unchecked",
		]);
		expect(formatLoad({ ...stream, plazaFiles: ['assets/plaza.js'] })).toEqual([
			'Stream page in OBS: first screen in 84 ms, no plaza',
			"  the 3D plaza's file requested: assets/plaza.js",
		]);
	});

	it('says the tier the plaza started on, and the notice where it showed as it must', () => {
		expect(formatLoad(software)).toEqual([
			"Phone in Discord: first screen in 84 ms, the plaza's first frame in 913 ms on the low tier, the software rendering notice shown",
		]);
		expect(formatLoad({ ...clean, firstTier: 'high' })).toEqual([
			"Desktop browser: first screen in 84 ms, the plaza's first frame in 913 ms on the high tier",
		]);
	});

	it('names what went wrong with the tier and the notice', () => {
		expect(formatLoad({ ...software, firstTier: 'high', noticeShown: false })).toEqual([
			"Phone in Discord: first screen in 84 ms, the plaza's first frame in 913 ms on the high tier",
			'  the plaza started on the high tier, not the low one',
			'  the software rendering notice never showed',
		]);
		expect(formatLoad({ ...software, firstTier: null })).toEqual([
			"Phone in Discord: first screen in 84 ms, the plaza's first frame in 913 ms, the software rendering notice shown",
			"  the plaza didn't say which tier it started on",
		]);
		expect(formatLoad({ ...clean, noticeShown: true })).toEqual([
			"Desktop browser: first screen in 84 ms, the plaza's first frame in 913 ms",
			"  the software rendering notice showed, though the plaza doesn't draw on the CPU",
		]);
	});

	it("indents a problem's further lines, such as a stack, below its first", () => {
		const stack = 'Error: on purpose\n    at http://127.0.0.1:5000/assets/index.js:1:200';
		expect(formatLoad({ ...clean, uncaught: [stack] })).toEqual([
			"Desktop browser: first screen in 84 ms, the plaza's first frame in 913 ms",
			'  uncaught exception: Error: on purpose',
			'    at http://127.0.0.1:5000/assets/index.js:1:200',
		]);
	});
});

describe('formatVerdict', () => {
	it('says every load passed', () => {
		expect(formatVerdict([clean, software])).toBe(
			"All 2 loads showed the first screen, their plaza where they have one and, where it draws on the CPU, the low tier and the software rendering notice under Discord's CSP, with no CSP violation, console error or uncaught exception.",
		);
	});

	it('counts the loads that failed', () => {
		expect(formatVerdict([clean, { ...clean, violations: [inlineScript] }])).toBe(
			"1 of 2 loads failed under Discord's CSP.",
		);
	});
});
