// What the strip over a lobby is for: the host's to pick from in a room that isn't public, and in a
// public room, which plays the Zapping on its own, a catalog for anyone seated, never a way to pick.
import type { RoomPlayer } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { stripUse } from './catalog';
import type { LeadRoom } from './mayLead';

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

/** Sol's room, with Luna and a bot in it, as `you` reads it; or, public, the same with no host. */
const room = (you: string, { open = false, audience = false } = {}): LeadRoom => ({
	you,
	...(audience ? { audience: { points: 0 } } : {}),
	view: {
		hostId: open ? null : SOL,
		...(open ? { public: true } : {}),
		players: [player(SOL), player(LUNA), player(BOT, { platform: 'bot' })],
	},
});

describe('what the strip over a lobby is for', () => {
	it('is the host’s to pick the room’s game from, in a room that isn’t public', () => {
		expect(stripUse(room(SOL))).toBe('pick');
	});

	it('is a catalog for anyone seated in a public room, where nobody picks', () => {
		expect(stripUse(room(SOL, { open: true }))).toBe('catalog');
		expect(stripUse(room(LUNA, { open: true }))).toBe('catalog');
	});

	it('is nothing for everyone else: the host’s guests, a bot, and the audience', () => {
		expect(stripUse(room(LUNA))).toBeNull();
		expect(stripUse(room(BOT, { open: true }))).toBeNull();
		expect(stripUse(room(ZOE, { open: true, audience: true }))).toBeNull();
		expect(stripUse(room(ZOE, { audience: true }))).toBeNull();
	});
});
