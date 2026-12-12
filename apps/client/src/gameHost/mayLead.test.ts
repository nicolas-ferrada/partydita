// Who may lead the room's flow: the host, and in a public room, which has none, any seated member,
// never a bot nor the audience; and whether the player reads that the host picks.
import type { RoomPlayer } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { mayLead, waitsForHost, type LeadRoom } from './mayLead';

const SOL = 'p-sol';
const LUNA = 'p-luna';
const BOT = '@bot:1';
const ZOE = 'p-zoe';

const player = (id: string, extra: Partial<RoomPlayer> = {}): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
	...extra,
});

/**
 * Sol's room, with Luna and a bot in it, as `you` reads it; or, public, the same room with no host,
 * as the contract has every public room.
 */
const room = (you: string, { open = false, audience = false } = {}): LeadRoom => ({
	you,
	...(audience ? { audience: { points: 0 } } : {}),
	view: {
		hostId: open ? null : SOL,
		...(open ? { public: true } : {}),
		players: [player(SOL), player(LUNA), player(BOT, { platform: 'bot' })],
	},
});

describe('who may lead the room’s flow', () => {
	it('is the host alone in a room that isn’t public', () => {
		expect(mayLead(room(SOL))).toBe(true);
		expect(mayLead(room(LUNA))).toBe(false);
	});

	it('is any member seated in a public room, which has no host', () => {
		expect(mayLead(room(SOL, { open: true }))).toBe(true);
		expect(mayLead(room(LUNA, { open: true }))).toBe(true);
	});

	it('is never a bot, someone in the audience, nor someone the room doesn’t list', () => {
		expect(mayLead(room(BOT, { open: true }))).toBe(false);
		expect(mayLead(room(ZOE, { open: true, audience: true }))).toBe(false);
		expect(mayLead(room(ZOE, { open: true }))).toBe(false);
		expect(mayLead(room(ZOE, { audience: true }))).toBe(false);
	});

	it('is, during a public room’s game, those who play it, never a spectator, who only watches it', () => {
		const midGame: LeadRoom['view'] = {
			hostId: null,
			public: true,
			players: [player(SOL), player(LUNA, { role: 'spectator' })],
		};
		expect(mayLead({ you: SOL, view: midGame })).toBe(true);
		expect(mayLead({ you: LUNA, view: midGame })).toBe(false);
	});

	it('is the host who watches a game in a room that isn’t public, whose way off the podium the game keeps from them', () => {
		const watching: LeadRoom = {
			you: SOL,
			view: { hostId: SOL, players: [player(SOL, { role: 'spectator' }), player(LUNA)] },
		};
		expect(mayLead(watching)).toBe(true);
	});
});

describe('whether the player reads that the host picks', () => {
	it('is so for everyone but the host where the host alone picks', () => {
		expect(waitsForHost(room(SOL))).toBe(false);
		expect(waitsForHost(room(LUNA))).toBe(true);
		expect(waitsForHost(room(ZOE, { audience: true }))).toBe(true);
	});

	it('is never so in a public room, where anyone seated may have picked, the audience’s too', () => {
		expect(waitsForHost(room(LUNA, { open: true }))).toBe(false);
		expect(waitsForHost(room(ZOE, { open: true, audience: true }))).toBe(false);
	});
});
