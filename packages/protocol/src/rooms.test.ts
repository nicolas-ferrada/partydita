import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import {
	ACTIVITY_ROOM_ERROR_CODES,
	CREATE_ROOM_ERROR_CODES,
	findRoomByCode,
	getActivityRoom,
	getRoomTicket,
	myRoom,
	parseRoomRef,
	parseRoomTicket,
	PUBLIC_ROOM_ERROR_CODES,
	publicRoom,
	ROOM_BY_CODE_ERROR_CODES,
	ROOM_CODE_LENGTH,
	roomCode,
	type ActivityRoomErrorCode,
	type CreateRoomErrorCode,
	type NewRoom,
	type PublicRoomAsk,
	type PublicRoomErrorCode,
	type RoomByCodeErrorCode,
} from './rooms';

const room = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };

describe('roomCode', () => {
	it('reads a code in any case, in capitals, without the spaces around it', () => {
		expect(roomCode('KMRT')).toBe('KMRT');
		expect(roomCode('kmrt')).toBe('KMRT');
		expect(roomCode(' kMrT \n')).toBe('KMRT');
	});

	it('has as many letters as a room’s code', () => {
		expect(roomCode('A'.repeat(ROOM_CODE_LENGTH))).toBe('A'.repeat(ROOM_CODE_LENGTH));
		expect(roomCode('A'.repeat(ROOM_CODE_LENGTH - 1))).toBeUndefined();
		expect(roomCode('A'.repeat(ROOM_CODE_LENGTH + 1))).toBeUndefined();
	});

	it('refuses anything but a code’s letters', () => {
		for (const text of ['', '    ', 'KM RT', 'KMR7', 'KMR-', 'ÑAND', 'KMRT?x=1', '../a']) {
			expect(roomCode(text)).toBeUndefined();
		}
	});
});

describe('parseRoomRef', () => {
	it('reads a room’s id and code', () => {
		expect(parseRoomRef(room)).toEqual(room);
	});

	it('ignores fields it doesn’t know', () => {
		expect(parseRoomRef({ ...room, created: true })).toEqual(room);
	});

	it('refuses an off-shape answer', () => {
		for (const body of [undefined, 'KMRT', { roomId: room.roomId }, { ...room, code: 4 }]) {
			expect(() => parseRoomRef(body)).toThrow(ProtocolError);
		}
	});
});

describe('parseRoomTicket', () => {
	it('reads the ticket, and ignores fields it doesn’t know', () => {
		expect(parseRoomTicket({ ticket: 't.k.t' })).toEqual({ ticket: 't.k.t' });
		expect(parseRoomTicket({ ticket: 't.k.t', expiresIn: 60 })).toEqual({ ticket: 't.k.t' });
	});

	it('refuses an off-shape answer', () => {
		for (const body of [undefined, 't.k.t', {}, { ticket: null }]) {
			expect(() => parseRoomTicket(body)).toThrow(ProtocolError);
		}
	});
});

describe('the rooms’ calls', () => {
	it('all send the session, and answer a room or a ticket', () => {
		const calls = [
			myRoom('en'),
			publicRoom('en'),
			findRoomByCode('kmrt'),
			getActivityRoom({ instanceId: 'i-1', locale: 'es' }),
			getRoomTicket(room.roomId),
		];
		for (const call of calls) expect(call.session).toBe('required');
		expect(calls.slice(0, 4).map((call) => call.parse)).toEqual(Array(4).fill(parseRoomRef));
		expect(getRoomTicket(room.roomId).parse).toBe(parseRoomTicket);
	});

	it('ask for the player’s own room, created in the content’s language if it must be', () => {
		expect(myRoom('en')).toMatchObject({
			method: 'POST',
			path: '/api/rooms',
			body: { locale: 'en', mine: true },
		});
		expect(myRoom('es').body).toEqual({ locale: 'es', mine: true });
		const plain: NewRoom = { locale: 'es' };
		// @ts-expect-error: the contract takes `mine` as true, or not at all.
		const notMine: NewRoom = { locale: 'es', mine: false };
		expect([plain, notMine]).toHaveLength(2);
	});

	it('answer the own room’s codes only where it creates one', () => {
		expect(myRoom('en').errors).toBe(CREATE_ROOM_ERROR_CODES);
		expect(CREATE_ROOM_ERROR_CODES).toEqual(['too_many_rooms', 'servers_full', 'banned']);
	});

	it('ask for a public room in the player’s language, never asking for their own', () => {
		expect(publicRoom('en')).toMatchObject({ method: 'POST', path: '/api/rooms' });
		expect(publicRoom('en').body).toStrictEqual({ public: true, locale: 'en' });
		expect(publicRoom('es').body).toStrictEqual({ public: true, locale: 'es' });
		expect(publicRoom('es').body).not.toHaveProperty('mine');
	});

	it('ask for a public room other than the one to skip, which goes in the body', () => {
		const call = publicRoom('es', room.roomId);
		expect(call.body).toStrictEqual({ public: true, locale: 'es', skip: room.roomId });
		expect(call.path).toBe('/api/rooms');
		expect(publicRoom('en', undefined).body).not.toHaveProperty('skip');
	});

	it('type a public room’s ask as the contract takes it', () => {
		const ask: PublicRoomAsk = { public: true, locale: 'en', skip: room.roomId };
		// @ts-expect-error: the contract takes `public` as true, never false.
		const notPublic: PublicRoomAsk = { public: false, locale: 'en' };
		// @ts-expect-error: a public room's ask always says it is one.
		const unsaid: PublicRoomAsk = { locale: 'en' };
		// @ts-expect-error: only the content's languages.
		const otherLanguage: PublicRoomAsk = { public: true, locale: 'fr' };
		expect([ask, notPublic, unsaid, otherLanguage]).toHaveLength(4);
	});

	it('list a public room’s codes: a skip that isn’t a room’s id, asking too often, servers full', () => {
		expect(publicRoom('en').errors).toBe(PUBLIC_ROOM_ERROR_CODES);
		expect(PUBLIC_ROOM_ERROR_CODES).toEqual([
			'bad_room',
			'too_many_rooms',
			'servers_full',
			'banned',
		]);
		const badSkip: PublicRoomErrorCode = 'bad_room';
		// @ts-expect-error: a public room is never looked up by a code.
		const notPublic: PublicRoomErrorCode = 'room_not_found';
		expect([badSkip, notPublic]).toHaveLength(2);
	});

	it('read a public room’s answer as any room’s, and refuse an off-shape one', () => {
		expect(publicRoom('en').parse(room)).toEqual(room);
		for (const body of [undefined, {}, { code: room.code }, { ...room, roomId: null }]) {
			expect(() => publicRoom('en').parse(body)).toThrow(ProtocolError);
		}
	});

	it('find a room by its code, in any case, kept within the path', () => {
		expect(findRoomByCode('kmrt')).toMatchObject({
			method: 'GET',
			path: '/api/rooms/by-code/kmrt',
		});
		expect(findRoomByCode('a/../b?c').path).toBe('/api/rooms/by-code/a%2F..%2Fb%3Fc');
		expect(findRoomByCode('kmrt').body).toBeUndefined();
	});

	it('ask for the Activity’s room with its instance and the content’s language', () => {
		const instance = { instanceId: 'i-1_A', locale: 'es' } as const;
		expect(getActivityRoom(instance)).toMatchObject({
			method: 'POST',
			path: '/api/rooms/discord',
			body: instance,
		});
	});

	it('ask for a ticket with no body, the room kept within the path', () => {
		expect(getRoomTicket(room.roomId)).toMatchObject({
			method: 'POST',
			path: `/api/rooms/${room.roomId}/ticket`,
		});
		expect(getRoomTicket(room.roomId).body).toBeUndefined();
		expect(getRoomTicket('../me').path).toBe('/api/rooms/..%2Fme/ticket');
	});

	it('type each one’s codes apart', () => {
		const create: CreateRoomErrorCode = 'servers_full';
		// @ts-expect-error: creating a room never answers it.
		const notCreate: CreateRoomErrorCode = 'room_not_found';
		const byCode: RoomByCodeErrorCode = 'too_many_attempts';
		expect([create, notCreate, byCode]).toHaveLength(3);
		expect(ROOM_BY_CODE_ERROR_CODES).toContain('room_not_found');
		// A suspended account still finds a room by its code: its ticket is what's refused.
		expect(ROOM_BY_CODE_ERROR_CODES).not.toContain('banned');
		expect(ACTIVITY_ROOM_ERROR_CODES).toContain('not_in_instance');
		expect(getRoomTicket(room.roomId).errors).toEqual([
			'bad_room',
			'too_many_tickets',
			'banned',
			'session_revoked',
		]);
	});

	it('list the Activity’s room’s codes, asking for it too often lately among them', () => {
		expect(getActivityRoom({ instanceId: 'i-1', locale: 'en' }).errors).toEqual([
			'bad_instance',
			'discord_login_required',
			'not_in_instance',
			'instance_check_failed',
			'instance_check_unavailable',
			'too_many_rooms',
			'banned',
		]);
		const tooOften: ActivityRoomErrorCode = 'too_many_rooms';
		// @ts-expect-error: the Activity's room never answers it.
		const notActivity: ActivityRoomErrorCode = 'servers_full';
		expect([tooOften, notActivity]).toHaveLength(2);
	});
});
