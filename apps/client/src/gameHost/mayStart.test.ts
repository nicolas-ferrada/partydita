// Who may pick the room's game, change its options and start it: the host, and in a public room any
// seated member too, never the audience; and whether the player reads that the host picks.
import type { RoomPlayer } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { mayStart, waitsForHost, type StartRoom } from './mayStart';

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

/** Sol's room, with Luna and a bot in it, as `you` reads it, public or not. */
const room = (you: string, { open = false, audience = false } = {}): StartRoom => ({
	you,
	...(audience ? { audience: { points: 0 } } : {}),
	view: {
		hostId: SOL,
		...(open ? { public: true } : {}),
		players: [player(SOL), player(LUNA), player(BOT, { platform: 'bot' })],
	},
});

describe('who may pick the game and start it', () => {
	it('is the host alone in a room that isn’t public', () => {
		expect(mayStart(room(SOL))).toBe(true);
		expect(mayStart(room(LUNA))).toBe(false);
	});

	it('is any member seated in a public room, the host too', () => {
		expect(mayStart(room(SOL, { open: true }))).toBe(true);
		expect(mayStart(room(LUNA, { open: true }))).toBe(true);
	});

	it('is never a bot, someone in the audience, nor someone the room doesn’t list', () => {
		expect(mayStart(room(BOT, { open: true }))).toBe(false);
		expect(mayStart(room(ZOE, { open: true, audience: true }))).toBe(false);
		expect(mayStart(room(ZOE, { open: true }))).toBe(false);
		expect(mayStart(room(ZOE, { audience: true }))).toBe(false);
	});

	it('is never a spectator, who watches the game running until it lets them in', () => {
		const watching: StartRoom = {
			you: LUNA,
			view: {
				hostId: SOL,
				public: true,
				players: [player(SOL), player(LUNA, { role: 'spectator' })],
			},
		};
		expect(mayStart(watching)).toBe(false);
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
