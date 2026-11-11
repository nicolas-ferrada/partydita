import {
	CONSENT_VERSION,
	DAILY_STATUS_ERROR_CODES,
	getDailyStatus,
	hasCard,
	parseAuthResult,
	parseMe,
	parseMyProfile,
	parseProfileCard,
	parseRoomRef,
	parseRoomTicket,
	readServerMessage,
	readSessionClaims,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { GAMES } from './games.ts';
import { API_OFF, apiAnswer, MEMBERS, ROOM_PATH, sessionToken, welcome } from './room.ts';

const NOW = 1_762_520_000_000;

describe('the faked room', () => {
	it("holds a session the app reads, with the API's current consent", () => {
		const claims = readSessionClaims(sessionToken(NOW));
		expect(claims?.sub).toBe(MEMBERS[0]);
		expect(claims?.consent).toBe(CONSENT_VERSION);
		expect(claims?.exp).toBeGreaterThan(NOW / 1000);
	});

	it("answers the API's calls the session makes as the contract shapes them", () => {
		const code = new URLSearchParams(ROOM_PATH.slice(1)).get('room') ?? '';
		const ref = parseRoomRef(apiAnswer(`/api/rooms/by-code/${code}`, NOW));
		expect(ref.code).toBe(code);
		expect(parseRoomTicket(apiAnswer(`/api/rooms/${ref.roomId}/ticket`, NOW))).toBeDefined();
		expect(parseAuthResult(apiAnswer('/api/auth/refresh', NOW))).toBeDefined();
		expect(parseMe(apiAnswer('/api/me', NOW)).user.id).toBe(MEMBERS[0]);
		expect(parseMyProfile(apiAnswer('/api/profile', NOW)).user.id).toBe(MEMBERS[0]);
	});

	it('gives the card of every person in the room but the player, as the contract shapes it', () => {
		const people = MEMBERS.slice(1).filter((id) => hasCard(id));
		expect(people.length).toBeGreaterThan(0);
		for (const id of people) {
			expect(parseProfileCard(apiAnswer(`/api/profile/${id}/card`, NOW)).user.id).toBe(id);
		}
	});

	it('answers nothing it has no answer for', () => {
		expect(apiAnswer('/api/rooms', NOW)).toBeUndefined();
	});

	it('refuses the Daily Trivia with the code that hides it', () => {
		expect(API_OFF['/api/daily']).toBeDefined();
		expect(DAILY_STATUS_ERROR_CODES).toContain(API_OFF['/api/daily']);
		expect(getDailyStatus('en').path.split('?')[0]).toBe('/api/daily');
	});

	it('welcomes the player, as its host, to a room of 12, two people and the rest bots', () => {
		const message = readServerMessage(JSON.stringify(welcome(null, 10, NOW)));
		if (message?.t !== 'welcome') throw new Error('not a welcome');
		expect(message.you).toBe(MEMBERS[0]);
		expect(message.view.hostId).toBe(MEMBERS[0]);
		expect(message.view.players.map(({ id }) => id)).toEqual(MEMBERS);
		expect(message.view.players.map(({ id }) => hasCard(id))).toEqual([
			true,
			true,
			...Array.from({ length: 10 }, () => false),
		]);
		expect(message.online).toEqual(MEMBERS);
		expect(message.view.game).toBeNull();
	});

	it('welcomes them to a game running, with their own view of it', () => {
		const game = GAMES['impostor']?.(MEMBERS, NOW);
		const message = readServerMessage(JSON.stringify(welcome(game ?? null, 11, NOW)));
		if (message?.t !== 'welcome') throw new Error('not a welcome');
		expect(message.view.game?.id).toBe('impostor');
		expect(message.private).toEqual(game?.own);
	});
});
