import { describe, expect, it } from 'vitest';
import type { Caught } from './catcher';
import { MAX_MESSAGE, toEvent, toException } from './event';

const PAGE = { origin: 'https://partydita.com', pathname: '/' };
const APP = 'https://partydita.com/assets/index-BDC6lnND.js';

/** An error thrown with `stack`, as a browser would have written it. */
function thrown(name: string, message: string, stack: string): Error {
	return Object.assign(new Error(message), { name, stack });
}

const uncaught = (error: unknown, message = 'Uncaught'): Caught => ({
	kind: 'error',
	error,
	message,
	file: `${APP}?v=1`,
	line: 7,
	column: 8,
});

describe('toException', () => {
	it("is an uncaught error's type, message and frames, oldest first", () => {
		const error = thrown(
			'TypeError',
			'x is undefined',
			`sit@${APP}:1:2\n@https://cdn.test/a.js:3:4`,
		);
		expect(toException(uncaught(error), PAGE)).toEqual({
			type: 'TypeError',
			value: 'x is undefined',
			mechanism: { type: 'onerror', handled: false },
			stacktrace: {
				frames: [
					{ filename: 'https://cdn.test/a.js', lineno: 3, colno: 4, in_app: false },
					{ filename: APP, function: 'sit', lineno: 1, colno: 2, in_app: true },
				],
			},
		});
	});

	it('is a rejection with an error, as one nothing handled', () => {
		const error = thrown('AbortError', 'aborted', `load@${APP}:5:6`);
		expect(toException({ kind: 'rejection', reason: error }, PAGE)).toEqual({
			type: 'AbortError',
			value: 'aborted',
			mechanism: { type: 'onunhandledrejection', handled: false },
			stacktrace: {
				frames: [{ filename: APP, function: 'load', lineno: 5, colno: 6, in_app: true }],
			},
		});
	});

	it('takes the place the browser gives when the error has no stack', () => {
		const error = thrown('NotAllowedError', 'denied', '');
		expect(toException(uncaught(error), PAGE).stacktrace).toEqual({
			frames: [{ filename: APP, lineno: 7, colno: 8, in_app: true }],
		});
	});

	it("scrubs the message's addresses and the frames' queries", () => {
		const error = thrown(
			'Error',
			'Lost wss://partydita.com/api/rooms/abc/ws?ticket=secret from https://partydita.com/?room=ABCD',
			`f@${APP}?import#x:1:2`,
		);
		const exception = toException(uncaught(error), PAGE);
		expect(exception.value).toBe('Lost wss://partydita.com from https://partydita.com');
		expect(exception.stacktrace?.frames[0]?.filename).toBe(APP);
	});

	it('cuts a long message', () => {
		const error = thrown('Error', 'x'.repeat(MAX_MESSAGE * 2), '');
		expect(toException(uncaught(error), PAGE).value).toHaveLength(MAX_MESSAGE);
	});

	it("tells only the kind of what was thrown or rejected that isn't an error", () => {
		const secret = 'nickname: Ana';
		const thrownString = toException(uncaught(secret, `Uncaught ${secret}`), PAGE);
		expect(thrownString).toMatchObject({ type: 'Error', value: 'A non-Error was thrown (string)' });
		const rejected = toException({ kind: 'rejection', reason: { nickname: 'Ana' } }, PAGE);
		expect(rejected).toEqual({
			type: 'UnhandledRejection',
			value: 'A promise was rejected with a non-Error (object)',
			mechanism: { type: 'onunhandledrejection', handled: false },
		});
		expect(JSON.stringify([thrownString, rejected])).not.toContain('Ana');
	});

	it('tells only the kind of an object shaped like an error that is not one', () => {
		const answer = { name: 'Ana', message: 'my private answer', stack: `f@${APP}:1:2` };
		const rejected = toException({ kind: 'rejection', reason: answer }, PAGE);
		expect(rejected).toEqual({
			type: 'UnhandledRejection',
			value: 'A promise was rejected with a non-Error (object)',
			mechanism: { type: 'onunhandledrejection', handled: false },
		});
		const thrownAnswer = toException(uncaught(answer, 'Uncaught [object Object]'), PAGE);
		expect(thrownAnswer).toMatchObject({ type: 'Error', value: 'A non-Error was thrown (object)' });
		expect(JSON.stringify([rejected, thrownAnswer])).not.toMatch(/Ana|private/);
	});

	it("reports a DOMException's name and message", () => {
		const exception = toException(
			{
				kind: 'rejection',
				reason: new DOMException('The request is not allowed', 'NotAllowedError'),
			},
			PAGE,
		);
		expect(exception).toMatchObject({
			type: 'NotAllowedError',
			value: 'The request is not allowed',
		});
	});

	it("takes the browser's message when it gives no error, as for another origin's script", () => {
		const exception = toException(uncaught(null, 'Script error.'), PAGE);
		expect(exception).toMatchObject({ type: 'Error', value: 'Script error.' });
	});
});

describe('toEvent', () => {
	const settings = { key: 'abc', project: '42', environment: 'dev', release: 'partydita@abc1234' };
	const device = { screen: '390x844', online: true, userAgent: 'Mozilla/5.0' };
	const exception = toException({ kind: 'rejection', reason: new Error('x') }, PAGE);

	it('carries the release, the environment, the platform, the screen, the connection and the user agent', () => {
		expect(
			toEvent(exception, {
				settings,
				platform: 'discord',
				device,
				eventId: '0123456789abcdef0123456789abcdef',
				now: 1_700_000_000_500,
			}),
		).toEqual({
			event_id: '0123456789abcdef0123456789abcdef',
			timestamp: 1_700_000_000.5,
			platform: 'javascript',
			level: 'error',
			release: 'partydita@abc1234',
			environment: 'dev',
			tags: { platform: 'discord' },
			contexts: { device: { screen_resolution: '390x844', online: true } },
			request: { headers: { 'User-Agent': 'Mozilla/5.0' } },
			exception: { values: [exception] },
		});
	});

	it('names no platform before the app knows it', () => {
		const event = toEvent(exception, {
			settings,
			platform: undefined,
			device,
			eventId: 'a',
			now: 0,
		});
		expect(event.tags).toEqual({});
	});
});
