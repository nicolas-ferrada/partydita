import { describe, expect, it, vi } from 'vitest';
import { REPORTS_PER_PAGE, type Caught } from './catcher';
import type { Answer } from './pause';
import { createReporter, type RelayRequest, type ReporterOptions } from './reporter';

const SETTINGS = {
	key: 'publickey',
	project: '42',
	environment: 'dev',
	release: 'partydita@abc1234',
};

// What the page knows about the player: none of it may reach a report.
const PLAYER_ID = '5b0f8c1e-2a4d-4f6b-9c3e-7d8a1b2c3d4e';
const NICKNAME = 'Ana';
const SESSION = 'eyJhbGciOiJIUzI1NiJ9.session.signature';
const TICKET = 'ticket-7f3a';
const ROOM_CODE = 'ABCD';
const PAGE_ADDRESS = `https://123.discordsays.com/?frame_id=f1&instance_id=i1&room=${ROOM_CODE}&login=${SESSION}`;
const SECRETS = [PLAYER_ID, NICKNAME, SESSION, TICKET, ROOM_CODE, 'frame_id', 'instance_id'];

// Every field a report may carry, at each level: anything else fails.
const EVENT_FIELDS = [
	'contexts',
	'environment',
	'event_id',
	'exception',
	'level',
	'platform',
	'release',
	'request',
	'tags',
	'timestamp',
];
const EXCEPTION_FIELDS = ['mechanism', 'stacktrace', 'type', 'value'];
const FRAME_FIELDS = ['colno', 'filename', 'function', 'in_app', 'lineno'];

const sorted = (value: object): string[] => Object.keys(value).sort();

interface Sent {
	readonly url: string;
	readonly request: RelayRequest;
}

/** A reporter whose relay answers each report with `answer`, and the reports it sent. */
function reporter(
	options: Partial<ReporterOptions> = {},
	answer: () => Promise<Answer> = () => Promise.resolve(new Response(null, { status: 200 })),
) {
	const sent: Sent[] = [];
	let clock = Date.parse('2026-11-07T12:00:00Z');
	let ids = 0;
	const report = createReporter({
		settings: SETTINGS,
		platform: () => 'discord',
		page: new URL(PAGE_ADDRESS),
		device: () => ({
			screen: '390x844',
			online: true,
			userAgent: 'Mozilla/5.0 (Linux; Android 14)',
		}),
		send: (url, request) => {
			sent.push({ url, request });
			return answer();
		},
		now: () => clock,
		eventId: () => (ids += 1).toString(16).padStart(32, '0'),
		...options,
	});
	return {
		report,
		sent,
		advance: (ms: number) => {
			clock += ms;
		},
	};
}

/** The envelope's three lines: its header, its item's header and the event. */
function envelope({ request }: Sent) {
	const [header, item, event, ...rest] = request.body.split('\n').map((line) => JSON.parse(line));
	expect(rest).toEqual([]);
	return { header, item, event };
}

/** Every key in `value`, at any depth. */
function allKeys(value: unknown): string[] {
	if (Array.isArray(value)) return value.flatMap(allKeys);
	if (typeof value !== 'object' || value === null) return [];
	return Object.entries(value).flatMap(([key, inner]) => [key, ...allKeys(inner)]);
}

/** A real error, thrown by this engine from code that reads the player's data. */
function realError(): unknown {
	const player = {
		id: PLAYER_ID,
		nickname: NICKNAME,
		room: undefined as unknown as { code: string },
	};
	try {
		return player.room.code;
	} catch (error) {
		return error;
	}
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('createReporter', () => {
	it('sends a thrown error to the relay as an envelope with only the fields a report may carry', async () => {
		const { report, sent } = reporter();
		const error = realError();
		expect(error).toBeInstanceOf(TypeError);
		report({
			kind: 'error',
			error,
			message: 'Uncaught TypeError',
			file: PAGE_ADDRESS,
			line: 1,
			column: 1,
		});
		await flush();

		expect(sent).toHaveLength(1);
		const [request] = sent;
		if (!request) throw new Error('No report was sent');
		// On the page's own origin, with no cookies and no referrer, which is the page's address.
		expect(request.url).toBe(
			`/api/errors/api/42/envelope/?sentry_version=7&sentry_key=${SETTINGS.key}`,
		);
		expect(request.request).toMatchObject({
			method: 'POST',
			credentials: 'omit',
			referrerPolicy: 'no-referrer',
			headers: { 'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${SETTINGS.key}` },
		});

		const { header, item, event } = envelope(request);
		expect(sorted(header)).toEqual(['event_id', 'sent_at']);
		expect(item).toEqual({ type: 'event' });
		expect(sorted(event)).toEqual(EVENT_FIELDS);
		expect(event).toMatchObject({
			event_id: header.event_id,
			platform: 'javascript',
			level: 'error',
			release: 'partydita@abc1234',
			environment: 'dev',
			tags: { platform: 'discord' },
			contexts: { device: { screen_resolution: '390x844', online: true } },
			request: { headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14)' } },
		});
		expect(sorted(event.tags)).toEqual(['platform']);
		expect(sorted(event.contexts)).toEqual(['device']);
		expect(sorted(event.contexts.device)).toEqual(['online', 'screen_resolution']);
		expect(sorted(event.request)).toEqual(['headers']);
		expect(sorted(event.request.headers)).toEqual(['User-Agent']);

		const [exception] = event.exception.values;
		expect(event.exception.values).toHaveLength(1);
		expect(exception).toMatchObject({
			type: 'TypeError',
			mechanism: { type: 'onerror', handled: false },
		});
		expect(EXCEPTION_FIELDS).toEqual(expect.arrayContaining(sorted(exception)));
		expect(exception.stacktrace.frames.length).toBeGreaterThan(0);
		for (const frame of exception.stacktrace.frames) {
			expect(FRAME_FIELDS).toEqual(expect.arrayContaining(sorted(frame)));
		}

		const keys = allKeys([header, item, event]);
		for (const field of [
			'user',
			'breadcrumbs',
			'trace',
			'url',
			'query_string',
			'cookies',
			'extra',
		]) {
			expect(keys).not.toContain(field);
		}
		for (const secret of SECRETS) expect(request.request.body).not.toContain(secret);
	});

	it("keeps the page's address, a socket's and the player's data out of what a browser threw", async () => {
		const { report, sent } = reporter();
		const stack = [
			`connect@wss://partydita.com/api/rooms/abc/ws?ticket=${TICKET}:1:2`,
			`global code@${PAGE_ADDRESS}:3:4`,
		].join('\n');
		const error = Object.assign(
			new Error(`Lost wss://partydita.com/api/rooms/abc/ws?ticket=${TICKET}`),
			{
				stack,
			},
		);
		report({ kind: 'rejection', reason: error });
		report({ kind: 'rejection', reason: { playerId: PLAYER_ID, nickname: NICKNAME } });
		report({
			kind: 'error',
			error: `${NICKNAME} left`,
			message: `Uncaught ${NICKNAME} left`,
			file: PAGE_ADDRESS,
			line: 1,
			column: 1,
		});
		await flush();

		expect(sent).toHaveLength(3);
		for (const request of sent) {
			expect(sorted(envelope(request).event)).toEqual(EVENT_FIELDS);
			expect(request.url).not.toContain('discordsays');
			for (const secret of SECRETS) expect(request.request.body).not.toContain(secret);
		}
	});

	it('sends each error once', async () => {
		const { report, sent } = reporter();
		const caught: Caught = { kind: 'rejection', reason: new Error('again') };
		report(caught);
		report(caught);
		report({ kind: 'rejection', reason: new Error('other') });
		await flush();
		expect(sent).toHaveLength(2);
	});

	it('sends nothing from a script injected into the page, and counts none against the page', async () => {
		const { report, sent } = reporter();
		const app = 'https://123.discordsays.com/assets/index-abc123.js';
		// An error whose stack is these frames, innermost first, as V8 writes them.
		const thrown = (message: string, ...frames: string[]): Error =>
			Object.assign(new ReferenceError(message), {
				stack: [`ReferenceError: ${message}`, ...frames.map((frame) => `    at ${frame}`)].join(
					'\n',
				),
			});
		const uncaught = (error: Error): Caught => ({
			kind: 'error',
			error,
			message: `Uncaught ${error.message}`,
			file: '',
			line: 1,
			column: 1,
		});
		// As in-app browsers' scripts throw in Android's WebView.
		for (let i = 0; i < REPORTS_PER_PAGE; i += 1) {
			report(uncaught(thrown(`bridge${i} is not defined`, '<anonymous>:1:5803')));
		}
		report(
			uncaught(
				thrown(
					'xbrowser is not defined',
					'execute_auto_fill (<anonymous>:1:226)',
					'<anonymous>:1:9',
				),
			),
		);
		report({ kind: 'rejection', reason: thrown('swbrowser is not defined', '<anonymous>:1:1410') });
		// The app's own, through a native function, and called by an injected script.
		report(uncaught(thrown('parse failed', 'JSON.parse (<anonymous>)', `read (${app}:1:2)`)));
		report(uncaught(thrown('tap failed', `onTap (${app}:3:4)`, '<anonymous>:1:9')));
		await flush();

		expect(sent.map((request) => envelope(request).event.exception.values[0].value)).toEqual([
			'parse failed',
			'tap failed',
		]);
	});

	it('sends a few a page at most', async () => {
		const { report, sent } = reporter();
		for (let i = 0; i < REPORTS_PER_PAGE + 5; i += 1) {
			report({ kind: 'rejection', reason: new Error(`error ${i}`) });
		}
		await flush();
		expect(sent).toHaveLength(REPORTS_PER_PAGE);
	});

	it('drops a report the relay refuses, and sends nothing more while it says to wait', async () => {
		const tooMany = () =>
			Promise.resolve(
				new Response('{"error":"too_many_reports"}', {
					status: 429,
					headers: { 'Retry-After': '30' },
				}),
			);
		const { report, sent, advance } = reporter({}, tooMany);
		report({ kind: 'rejection', reason: new Error('first') });
		await flush();
		report({ kind: 'rejection', reason: new Error('second') });
		advance(29_000);
		report({ kind: 'rejection', reason: new Error('third') });
		await flush();
		expect(sent).toHaveLength(1);

		advance(1_000);
		report({ kind: 'rejection', reason: new Error('fourth') });
		await flush();
		expect(sent).toHaveLength(2);
		expect(envelope(sent[1] as Sent).event.exception.values[0].value).toBe('fourth');
	});

	it("drops a report the tracker didn't take, without waiting", async () => {
		const unreachable = () =>
			Promise.resolve(new Response('{"error":"errors_unreachable"}', { status: 502 }));
		const { report, sent } = reporter({}, unreachable);
		report({ kind: 'rejection', reason: new Error('first') });
		await flush();
		report({ kind: 'rejection', reason: new Error('second') });
		await flush();
		expect(sent).toHaveLength(2);
	});

	it("drops a report that couldn't be sent, and throws nothing", async () => {
		const offline = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));
		const { report } = reporter({}, offline);
		expect(() => report({ kind: 'rejection', reason: new Error('x') })).not.toThrow();
		await flush();
		expect(offline).toHaveBeenCalledOnce();
	});

	it('throws nothing when a report cannot be made, so that it never reports itself', () => {
		const { report, sent } = reporter({
			device: () => {
				throw new Error('no screen');
			},
		});
		expect(() => report({ kind: 'rejection', reason: new Error('x') })).not.toThrow();
		expect(sent).toHaveLength(0);
	});

	it('names the platform as it is when each report is sent', async () => {
		const known: { platform?: string } = {};
		const { report, sent } = reporter({ platform: () => known.platform });
		report({ kind: 'rejection', reason: new Error('before') });
		known.platform = 'web';
		report({ kind: 'rejection', reason: new Error('after') });
		await flush();
		expect(sent.map((request) => envelope(request).event.tags)).toEqual([{}, { platform: 'web' }]);
	});
});
