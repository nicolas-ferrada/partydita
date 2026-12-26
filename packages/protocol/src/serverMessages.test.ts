import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import { readServerMessage, type ServerMessage } from './serverMessages';

const luna = '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11';
const beto = 'c71d2a90-1b3e-4f0a-8e55-0d9a3c4b7e21';
const view = {
	id: 'a3f9'.repeat(16),
	code: 'KMRT',
	seq: 12,
	step: 4,
	hostId: luna,
	players: [
		{
			id: luna,
			name: 'Luna',
			role: 'player',
			platform: 'web',
			avatar: 'p:rabbit',
			character: 'pink.bow.white',
			level: 4,
		},
		{
			id: beto,
			name: 'Beto',
			role: 'player',
			platform: 'discord-desktop',
			avatar: null,
			character: null,
			level: 7,
		},
	],
	contentLocale: 'en',
	selectedGame: { id: 'shuffle', options: { rounds: 5 } },
	lastResult: null,
	session: { played: 0, since: null, awardsFrom: 5 },
	game: null,
	audience: {
		top: [],
		last: null,
		invite: null,
		first: false,
		count: 0,
		hands: [],
		seats: 10,
		hostPicks: false,
	},
};
const event = { type: 'player_joined', data: { id: beto, name: 'Beto', role: 'player' } };

const read = (message: unknown) => readServerMessage(JSON.stringify(message));

/** Each message type: one as the server sends it, and one off-shape. */
const MESSAGES: { readonly [T in ServerMessage['t']]: { good: object; offShape: object } } = {
	welcome: {
		good: {
			t: 'welcome',
			you: luna,
			seq: 12,
			serverTime: 1793551000000,
			view,
			private: null,
			online: [luna, beto],
			walks: { [beto]: { pos: [2, 3], to: [5, 5], at: 1793550999000 } },
			toys: {
				pinata: { hits: 3, of: 12 },
				kick: { ball: [1, 2], dir: 90, power: 0.5, at: 1793550998000 },
			},
		},
		offShape: { t: 'welcome', you: luna, seq: 12, serverTime: 1, view, online: [luna] },
	},
	state: {
		good: { t: 'state', seq: 13, cid: 'k3j9x0aa', by: beto, events: [event], view },
		offShape: { t: 'state', seq: 13, cid: null, by: null, events: {}, view },
	},
	fx: {
		good: { t: 'fx', cid: null, by: null, events: [{ type: 'mark' }] },
		offShape: { t: 'fx', cid: null, by: null, events: [], view: { ...view, seq: '12' } },
	},
	private: {
		good: { t: 'private', seq: 13, data: { word: 'luna', role: 'civilian' } },
		offShape: { t: 'private', data: null },
	},
	presence: {
		good: { t: 'presence', online: [luna] },
		offShape: { t: 'presence', online: [luna, 7] },
	},
	ack: { good: { t: 'ack', cid: 'k3j9x0aa' }, offShape: { t: 'ack' } },
	err: { good: { t: 'err', cid: 'k3j9x0aa', code: 'not_host' }, offShape: { t: 'err', cid: 'k' } },
	pong: {
		good: { t: 'pong', cid: 'p1234567', now: 1793551000123 },
		offShape: { t: 'pong', cid: 'p1234567', now: '1793551000123' },
	},
	// A heartbeat's answer has no field to be off: only its envelope can be (below).
	hb_ack: { good: { t: 'hb_ack' }, offShape: { t: ['hb_ack'] } },
	progress: {
		good: {
			t: 'progress',
			game: 'quiz',
			xp: 120,
			levelFrom: 4,
			level: 5,
			into: 20,
			needed: 300,
			unlocked: ['first_game'],
			founder: true,
		},
		offShape: {
			t: 'progress',
			game: 'quiz',
			xp: 120,
			levelFrom: 4,
			level: 5,
			into: 20,
			needed: 300,
			unlocked: 'first_game',
		},
	},
	live: { good: { t: 'live', streamers: ['Luna'] }, offShape: { t: 'live', streamers: 'Luna' } },
	crowd: {
		good: {
			t: 'crowd',
			count: 3,
			hands: [{ id: beto, name: 'Beto', avatar: null }],
			seats: 2,
			hostPicks: true,
		},
		offShape: { t: 'crowd', count: 3, hands: [], seats: '2', hostPicks: false },
	},
	audience_me: { good: { t: 'audience_me', points: 40 }, offShape: { t: 'audience_me' } },
	view: {
		good: { t: 'view', screen: 'impostor:vote', y: 120, w: 1280, h: 720 },
		offShape: { t: 'view', screen: 'lobby', y: 0, w: 1280 },
	},
	walk: {
		good: { t: 'walk', id: beto, pos: [1.5, -2], sit: { table: 'quiz', seat: 2 } },
		offShape: { t: 'walk', id: beto, pos: [1.5, -2], to: [3, 3], dir: 90 },
	},
	moved: {
		good: { t: 'moved', room: { roomId: 'a'.repeat(64), code: 'BCDF' } },
		offShape: { t: 'moved', room: { roomId: 'a'.repeat(64) } },
	},
	blob: {
		good: { t: 'blob', cid: 'k3j9x0aa', id: '0:1', value: 'AQA=' },
		offShape: { t: 'blob', cid: 'k3j9x0aa', id: '0:1', value: null },
	},
	plaza: {
		good: { t: 'plaza', id: beto, kind: 'phrase', phrase: 'one_more' },
		offShape: { t: 'plaza', id: beto, kind: 'hit', hits: '3', of: 12 },
	},
};

describe('readServerMessage', () => {
	it('reads each message type', () => {
		for (const { good } of Object.values(MESSAGES)) expect(read(good)).toEqual(good);
	});

	it('refuses each message type off-shape, with the protocol’s failure', () => {
		for (const [t, { offShape }] of Object.entries(MESSAGES)) {
			expect(() => read(offShape), t).toThrow(ProtocolError);
		}
	});

	it('reads a message’s optional parts, and keeps them missing when they are', () => {
		const welcome = read({
			...MESSAGES.welcome.good,
			watch: true,
			audience: { points: 10 },
			private: { hand: [1, 2] },
		});
		expect(welcome).toMatchObject({
			watch: true,
			audience: { points: 10 },
			private: { hand: [1, 2] },
		});
		const bare = read({ ...MESSAGES.welcome.good, walks: undefined, toys: undefined });
		expect(bare !== null && 'walks' in bare).toBe(false);
		expect(bare !== null && 'toys' in bare).toBe(false);
		const withView = read({ ...MESSAGES.fx.good, view });
		expect(withView).toEqual({ ...MESSAGES.fx.good, view });
		expect(read({ t: 'err', code: 'kicked' })).toEqual({ t: 'err', code: 'kicked' });
		expect(read({ ...MESSAGES.progress.offShape, unlocked: [] })).toEqual({
			...MESSAGES.progress.offShape,
			unlocked: [],
		});
	});

	it('keeps only what the contract defines of a known message, at any depth', () => {
		expect(read({ t: 'ack', cid: 'k3j9x0aa', extra: 1 })).toEqual({ t: 'ack', cid: 'k3j9x0aa' });
		const state = read({
			...MESSAGES.state.good,
			region: 'x',
			events: [{ ...event, at: 5 }],
			view: { ...view, mood: 'calm', session: { ...view.session, rounds: 2 } },
		});
		expect(state).toEqual(MESSAGES.state.good);
		expect(read({ ...MESSAGES.walk.good, speed: 2 })).toEqual(MESSAGES.walk.good);
		// What the Daily Trivia doubled, which a server from before it was removed may still send.
		expect(read({ ...MESSAGES.progress.good, daily: 20 })).toEqual(MESSAGES.progress.good);
	});

	it('reads the audience’s count, its raised hands, the seats to give and who gives them in a crowd', () => {
		const hands = [
			{ id: beto, name: 'Beto', avatar: 'p:rabbit' },
			{ id: luna, name: 'Luna', avatar: null },
		];
		const crowd = { t: 'crowd', count: 5, hands, seats: 0, hostPicks: false };
		expect(read({ ...crowd, hostPicks: true })).toEqual({ ...crowd, hostPicks: true });
		expect(read({ ...crowd, mood: 'loud', hands: hands.map((h) => ({ ...h, x: 1 })) })).toEqual(
			crowd,
		);
		const offShape = [
			{ t: 'crowd', count: 5 },
			{ ...crowd, count: undefined },
			{ ...crowd, hands: undefined },
			{ ...crowd, hands: null },
			{ ...crowd, hands: [{ id: beto, name: 'Beto' }] },
			{ ...crowd, seats: undefined },
			{ ...crowd, hostPicks: undefined },
			{ ...crowd, hostPicks: 'no' },
		];
		for (const message of offShape) expect(() => read(message)).toThrow(ProtocolError);
	});

	it('keeps a game’s own parts as they came, unread', () => {
		const data = { word: 'luna', extra: [1, 2] };
		const message = read({ t: 'private', seq: 1, data });
		expect(message).toEqual({ t: 'private', seq: 1, data });
		const gameEvent = { type: 'vote_cast', data: { by: luna, weight: 2 } };
		expect(read({ ...MESSAGES.fx.good, events: [gameEvent] })).toEqual({
			...MESSAGES.fx.good,
			events: [gameEvent],
		});
	});

	it('ignores a message of a type it doesn’t know', () => {
		expect(read({ t: 'confetti', colors: 3 })).toBeNull();
		expect(read({ t: 'hb' })).toBeNull();
		expect(read({ t: 'constructor' })).toBeNull();
		expect(read({ t: 'toString' })).toBeNull();
		expect(read({ t: 'plaza', id: beto, kind: 'swing' })).toBeNull();
	});

	it('refuses a frame that isn’t JSON, or a message with no type', () => {
		for (const frame of ['', '{"t":', 'hb_ack', '[]', 'null', '"welcome"', '{}', '{"t":3}']) {
			expect(() => readServerMessage(frame), frame).toThrow(ProtocolError);
		}
	});

	it('never names a value in its failure, which can hold a player’s data', () => {
		try {
			read({ ...MESSAGES.welcome.good, walks: { [luna]: { pos: ['secret'], at: 1 } } });
			expect.unreachable();
		} catch (error) {
			expect(error).toBeInstanceOf(ProtocolError);
			expect((error as ProtocolError).at).toBe('message.walks.*.pos');
			expect((error as ProtocolError).message).not.toContain(luna);
			expect((error as ProtocolError).message).not.toContain('secret');
		}
	});
});
