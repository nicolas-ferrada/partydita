import {
	CONSENT_VERSION,
	DAILY_STATUS_ERROR_CODES,
	getDailyStatus,
	hasCard,
	myRoom,
	parseAuthResult,
	parseMe,
	parseMyProfile,
	parseProfileCard,
	parseRoomRef,
	parseRoomTicket,
	publicRoom,
	readServerMessage,
	readSessionClaims,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { GAMES } from './games.ts';
import {
	API_OFF,
	apiAnswer,
	MEMBERS,
	relayMoment,
	ROOM_PATH,
	sessionToken,
	welcome,
	type FakeToys,
} from './room.ts';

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
		// The player's own room, and a public one, as the app asks for them, are that room.
		expect(parseRoomRef(apiAnswer(myRoom('en').path, NOW))).toEqual(ref);
		expect(parseRoomRef(apiAnswer(publicRoom('en').path, NOW))).toEqual(ref);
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
		expect(apiAnswer('/api/rooms/by-code/NOPE', NOW)).toBeUndefined();
		expect(apiAnswer('/api/rooms/discord', NOW)).toBeUndefined();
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

	it('signs the other person in too, and welcomes them to the same room as themselves', () => {
		expect(readSessionClaims(sessionToken(NOW, 1))?.sub).toBe(MEMBERS[1]);
		expect(parseMe(apiAnswer('/api/me', NOW, 1)).user.id).toBe(MEMBERS[1]);
		const message = readServerMessage(JSON.stringify(welcome(null, 10, NOW, 1)));
		if (message?.t !== 'welcome') throw new Error('not a welcome');
		expect(message.you).toBe(MEMBERS[1]);
		expect(message.view.hostId).toBe(MEMBERS[0]);
		expect(message.toys?.pinata).toEqual({ hits: 0, of: expect.any(Number) });
	});

	it('passes the plaza moments on as the contract shapes them, to whom it says', () => {
		const toys: FakeToys = { hits: 0, next: null };
		const from = MEMBERS[1] ?? '';
		const relay = (sent: Readonly<Record<string, unknown>>) => {
			const relayed = relayMoment(from, sent, toys, NOW);
			return (
				relayed && { to: relayed.to, message: readServerMessage(JSON.stringify(relayed.message)) }
			);
		};
		expect(relay({ t: 'plaza', cid: 'c1', kind: 'phrase', phrase: 'hello' })).toEqual({
			to: 'others',
			message: { t: 'plaza', id: from, kind: 'phrase', phrase: 'hello' },
		});
		expect(relay({ t: 'plaza', kind: 'gesture', gesture: 'wave' })?.to).toBe('others');
		const kick = { kind: 'kick', ball: [1, 2], dir: 90, power: 0.5 };
		expect(relay({ t: 'plaza', ...kick })).toEqual({
			to: 'all',
			message: { t: 'plaza', id: from, ...kick },
		});
		expect(relay({ t: 'plaza', kind: 'chat', text: 'hi' })).toBeNull();
	});

	it('keeps the ball’s last kick, from when it took it, for whoever comes in after', () => {
		const toys: FakeToys = { hits: 0, next: null };
		const before = readServerMessage(JSON.stringify(welcome(null, 10, NOW, 1, toys)));
		if (before?.t !== 'welcome') throw new Error('not a welcome');
		expect(before.toys?.kick).toBeUndefined();
		relayMoment(
			MEMBERS[0] ?? '',
			{ t: 'plaza', kind: 'kick', ball: [1, 2], dir: 90, power: 0.5 },
			toys,
			NOW,
		);
		const after = readServerMessage(JSON.stringify(welcome(null, 10, NOW + 3_000, 1, toys)));
		if (after?.t !== 'welcome') throw new Error('not a welcome');
		expect(after.toys?.kick).toEqual({ ball: [1, 2], dir: 90, power: 0.5, at: NOW });
	});

	it('counts the piñata’s hits until one breaks it, and refuses a hit until the next hangs', () => {
		const toys: FakeToys = { hits: 0, next: null };
		const hit = (now = NOW) =>
			relayMoment(MEMBERS[0] ?? '', { t: 'plaza', cid: 'h', kind: 'hit' }, toys, now);
		const first = hit();
		expect(readServerMessage(JSON.stringify(first?.message))).toMatchObject({
			kind: 'hit',
			hits: 1,
		});
		let last = first;
		while (last?.message && (last.message as { kind?: string }).kind === 'hit') last = hit();
		const broke = readServerMessage(JSON.stringify(last?.message));
		expect(broke).toMatchObject({ t: 'plaza', kind: 'break' });
		expect(hit()).toEqual({ to: 'sender', message: { t: 'err', cid: 'h', code: 'no_pinata' } });
		const next = broke?.t === 'plaza' && broke.kind === 'break' ? broke.next : NOW;
		expect(readServerMessage(JSON.stringify(hit(next)?.message))).toMatchObject({ hits: 1 });
	});

	it('welcomes them to a game running, with their own view of it', () => {
		const game = GAMES['impostor']?.(MEMBERS, NOW);
		const message = readServerMessage(JSON.stringify(welcome(game ?? null, 11, NOW)));
		if (message?.t !== 'welcome') throw new Error('not a welcome');
		expect(message.view.game?.id).toBe('impostor');
		expect(message.private).toEqual(game?.own);
	});
});
