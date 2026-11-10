import { describe, expect, it } from 'vitest';
import {
	getObsKey,
	getObsTicket,
	OBS_ASK_SHOWING_MS,
	OBS_ASK_WAITING_MS,
	OBS_KEY_ERROR_CODES,
	OBS_TICKET_ERROR_CODES,
	parseObsKey,
	parseObsTicket,
	type ObsKeyErrorCode,
	type ObsTicketErrorCode,
} from './obs';
import { ProtocolError } from './parse';

const KEY = 'stream-screen-test-key';
const ROOM_ID = 'a3f9'.repeat(16);

describe('parseObsKey', () => {
	it('reads the key, and ignores fields it doesn’t know', () => {
		expect(parseObsKey({ key: KEY })).toEqual({ key: KEY });
		expect(parseObsKey({ key: KEY, connected: true })).toEqual({ key: KEY });
	});

	it('refuses an answer whose key isn’t a string', () => {
		for (const body of [undefined, KEY, {}, { key: null }, { key: 22 }, [KEY]]) {
			expect(() => parseObsKey(body)).toThrow(ProtocolError);
		}
	});
});

describe('parseObsTicket', () => {
	it('reads each of the three answers', () => {
		expect(parseObsTicket({ room: null })).toEqual({ room: null });
		expect(parseObsTicket({ room: ROOM_ID })).toEqual({ room: ROOM_ID });
		expect(parseObsTicket({ room: ROOM_ID, ticket: 'w.t-1' })).toEqual({
			room: ROOM_ID,
			ticket: 'w.t-1',
		});
	});

	it('ignores fields it doesn’t know', () => {
		expect(parseObsTicket({ room: ROOM_ID, ticket: 'w.t-1', expiresIn: 60 })).toEqual({
			room: ROOM_ID,
			ticket: 'w.t-1',
		});
	});

	it('refuses a ticket without its room', () => {
		expect(() => parseObsTicket({ room: null, ticket: 'w.t-1' })).toThrow(ProtocolError);
	});

	it('refuses an off-shape answer', () => {
		const bodies = [
			undefined,
			null,
			ROOM_ID,
			{},
			{ ticket: 'w.t-1' },
			{ room: 7 },
			{ room: ROOM_ID, ticket: null },
			{ room: ROOM_ID, ticket: 7 },
		];
		for (const body of bodies) expect(() => parseObsTicket(body)).toThrow(ProtocolError);
	});

	it('names where it failed, never the ticket', () => {
		try {
			parseObsTicket({ room: null, ticket: 'secret-ticket' });
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(ProtocolError);
			expect((error as ProtocolError).at).toBe('body.ticket');
			expect((error as Error).message).not.toContain('secret-ticket');
		}
	});
});

describe('getObsKey', () => {
	it('sends the session, and nothing else when nothing is asked', () => {
		const call = getObsKey();
		expect(call).toMatchObject({ method: 'POST', path: '/api/obs/link', session: 'required' });
		expect(call.body).toEqual({});
		expect(call.parse).toBe(parseObsKey);
	});

	it('sends the room the player is in, and asks for a new key with reset', () => {
		expect(getObsKey({ room: ROOM_ID }).body).toEqual({ room: ROOM_ID });
		expect(getObsKey({ reset: true }).body).toEqual({ reset: true });
		expect(getObsKey({ room: ROOM_ID, reset: true }).body).toEqual({ room: ROOM_ID, reset: true });
	});

	it('answers its own codes', () => {
		expect(getObsKey().errors).toEqual(OBS_KEY_ERROR_CODES);
		expect(OBS_KEY_ERROR_CODES).toEqual(['no_profile', 'too_many_changes']);
		const code: ObsKeyErrorCode = 'too_many_changes';
		// @ts-expect-error: the stream screen's, not the link's.
		const other: ObsKeyErrorCode = 'bad_link';
		expect(OBS_KEY_ERROR_CODES).toContain(code);
		expect(OBS_KEY_ERROR_CODES).not.toContain(other);
	});
});

describe('getObsTicket', () => {
	it('sends the key in the body, never in its path, and no session', () => {
		const call = getObsTicket(KEY);
		expect(call).toMatchObject({ method: 'POST', path: '/api/obs/ticket', session: 'none' });
		expect(call.path).not.toContain(KEY);
		expect(call.body).toEqual({ key: KEY });
		expect(call.parse).toBe(parseObsTicket);
	});

	it('names the room it shows now, when it shows one', () => {
		expect(getObsTicket(KEY, ROOM_ID).body).toEqual({ key: KEY, room: ROOM_ID });
	});

	it('answers its own codes', () => {
		expect(getObsTicket(KEY).errors).toEqual(OBS_TICKET_ERROR_CODES);
		expect(OBS_TICKET_ERROR_CODES).toEqual(['bad_link', 'too_many_tickets']);
		const code: ObsTicketErrorCode = 'bad_link';
		// @ts-expect-error: the link's, not the stream screen's.
		const other: ObsTicketErrorCode = 'no_profile';
		expect(OBS_TICKET_ERROR_CODES).toContain(code);
		expect(OBS_TICKET_ERROR_CODES).not.toContain(other);
	});
});

describe('how often the stream screen asks', () => {
	it('asks again sooner while it waits than while it shows a room, as the API asks', () => {
		expect(OBS_ASK_WAITING_MS).toBe(10_000);
		expect(OBS_ASK_SHOWING_MS).toBe(20_000);
	});
});
