import { describe, expect, it } from 'vitest';
import { getObsKey, OBS_KEY_ERROR_CODES, parseObsKey, type ObsKeyErrorCode } from './obs';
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
