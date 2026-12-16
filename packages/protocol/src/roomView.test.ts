import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import { roomView } from './roomView';

const luna = {
	id: '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11',
	name: 'Luna',
	role: 'player',
	platform: 'web',
	avatar: 'c:mint.cap.dark',
	character: 'mint.cap.dark',
	level: 4,
};
const pixel = {
	id: '@bot:1',
	name: 'Pixel',
	role: 'player',
	platform: 'bot',
	avatar: 'p:gamepad',
	character: null,
	level: null,
};
const bots = { max: 3, seats: 1, humansOnly: ['quiz'] };
const audience = {
	top: [],
	last: null,
	invite: null,
	first: false,
	count: 0,
	hands: [],
	seats: 9,
	hostPicks: false,
};
const lobby = {
	id: 'a3f9'.repeat(16),
	code: 'KMRT',
	seq: 12,
	step: 4,
	hostId: luna.id,
	contentLocale: 'es',
	players: [luna, pixel],
	selectedGame: { id: 'shuffle', options: { rounds: 5 } },
	lastResult: { gameId: 'impostor', scores: { [luna.id]: 3, '@publico': 1 }, at: 1793551000000 },
	session: { played: 2, since: 1793549000000, awardsFrom: 5 },
	game: null,
	audience,
};

const read = (value: unknown) => roomView(value, 'view');

describe('roomView', () => {
	it('reads a lobby, with its bots', () => {
		expect(read({ ...lobby, bots })).toEqual({ ...lobby, bots });
	});

	it('reads a running game, keeping its own view as it came, and a stream screen’s view', () => {
		const view = { round: 2, votes: { [luna.id]: pixel.id } };
		const running = {
			...lobby,
			players: [
				{ ...luna, live: true },
				{ ...pixel, role: 'spectator' },
			],
			selectedGame: null,
			game: { id: 'impostor', phase: 'vote', deadline: 1793551030000, view },
			lastResult: null,
		};
		expect(read(running)).toEqual(running);
		expect('bots' in read(running)).toBe(false);
		expect(read(running).game?.view).toBe(view);
		expect(read({ ...running, code: null, hostId: null }).code).toBeNull();
	});

	it('reads who is on Partydita’s team, and leaves it missing for everyone else', () => {
		const view = read({ ...lobby, players: [{ ...luna, team: true }, pixel] });
		expect(view.players).toEqual([{ ...luna, team: true }, pixel]);
		expect('team' in (view.players[1] ?? {})).toBe(false);
		expect(() => read({ ...lobby, players: [{ ...luna, team: false }] })).toThrow(ProtocolError);
		expect(() => read({ ...lobby, players: [{ ...luna, team: 'dev' }] })).toThrow(ProtocolError);
	});

	it('reads who is at a public room’s table, and leaves it missing for everyone else', () => {
		const view = read({ ...lobby, public: true, players: [{ ...luna, atTable: true }, pixel] });
		expect(view.players).toEqual([{ ...luna, atTable: true }, pixel]);
		expect('atTable' in (view.players[1] ?? {})).toBe(false);
		for (const off of [false, 'yes', 1, null]) {
			const players = [{ ...luna, atTable: off }];
			expect(() => read({ ...lobby, players }), String(off)).toThrow(ProtocolError);
		}
	});

	it('reads a public room as one, and a view that doesn’t say so as a private room’s', () => {
		expect(read({ ...lobby, public: true })).toEqual({ ...lobby, public: true });
		expect(read({ ...lobby, public: true }).public).toBe(true);
		expect(read(lobby)).not.toHaveProperty('public');
		expect(read(lobby).public).toBeUndefined();
		for (const off of [false, 'yes', 1, null]) {
			expect(() => read({ ...lobby, public: off }), String(off)).toThrow(ProtocolError);
		}
	});

	it('reads a public room’s move while its notice runs, and leaves it missing otherwise', () => {
		const move = { people: 6, until: 1793551010000, stay: [luna.id] };
		expect(read({ ...lobby, public: true, move }).move).toEqual(move);
		expect(read({ ...lobby, public: true })).not.toHaveProperty('move');
		for (const off of [
			{ ...move, people: '6' },
			{ ...move, stay: luna.id },
			{ people: 6, until: 1 },
		]) {
			expect(() => read({ ...lobby, public: true, move: off })).toThrow(ProtocolError);
		}
	});

	it('reads when a public room’s lobby starts its game by itself, and leaves it missing otherwise', () => {
		const counting = { ...lobby, public: true, startAt: 1793551010000 };
		expect(read(counting)).toEqual(counting);
		expect(read(counting).startAt).toBe(1793551010000);
		expect(read({ ...lobby, public: true })).not.toHaveProperty('startAt');
		for (const off of ['1793551010000', null, true]) {
			expect(() => read({ ...counting, startAt: off }), String(off)).toThrow(ProtocolError);
		}
	});

	it('reads the community’s game night in any room, and leaves it missing otherwise', () => {
		const communityNight = { at: 1797634800000, ends: 1797645600000 };
		expect(read({ ...lobby, communityNight })).toEqual({ ...lobby, communityNight });
		expect(read({ ...lobby, public: true, communityNight }).communityNight).toEqual(communityNight);
		expect(read(lobby)).not.toHaveProperty('communityNight');
		for (const off of [
			null,
			true,
			1797634800000,
			{ at: 1797634800000 },
			{ ends: 1797645600000 },
			{ ...communityNight, at: '1797634800000' },
			{ ...communityNight, ends: null },
		]) {
			expect(() => read({ ...lobby, communityNight: off }), JSON.stringify(off)).toThrow(
				ProtocolError,
			);
		}
	});

	it('reads the names of those who left, with the last result', () => {
		const lastResult = { ...lobby.lastResult, names: { gone: 'Beto' } };
		expect(read({ ...lobby, lastResult }).lastResult).toEqual(lastResult);
	});

	it('reads the last game’s winners as they came, none, or a result that names no winners', () => {
		const winners = ['gone', '@publico', luna.id];
		const named = { ...lobby.lastResult, winners, names: { gone: 'Beto' } };
		expect(read({ ...lobby, lastResult: named }).lastResult).toEqual(named);
		const nobody = { ...lobby.lastResult, winners: [] };
		expect(read({ ...lobby, lastResult: nobody }).lastResult?.winners).toEqual([]);
		expect(read(lobby).lastResult).not.toHaveProperty('winners');
	});

	it('reads a room’s content in any of the contract’s languages, Portuguese included', () => {
		for (const contentLocale of ['es', 'en', 'pt'] as const) {
			expect(read({ ...lobby, contentLocale }).contentLocale).toBe(contentLocale);
		}
	});

	it('reads the night so far, from the room’s start or the last awards on', () => {
		expect(read(lobby).session).toEqual({ played: 2, since: 1793549000000, awardsFrom: 5 });
		const fresh = { played: 0, since: null, awardsFrom: 5 };
		expect(read({ ...lobby, session: fresh }).session).toEqual(fresh);
		const ready = { played: 6, since: 1793549000000, awardsFrom: 3 };
		expect(read({ ...lobby, session: ready }).session).toEqual(ready);
	});

	it('reads the night’s points, who leads them and its final, those who left named', () => {
		const night = {
			played: 5,
			since: 1793549000000,
			awardsFrom: 5,
			points: { [luna.id]: 38, 'c71d2a90-…': 31, '9e4a7b10-…': 24, '@publico': 7 },
			leaders: [luna.id],
			finalIn: 0,
			final: true,
			names: { '9e4a7b10-…': 'Caro' },
		};
		expect(read({ ...lobby, session: night }).session).toEqual(night);
		const first = { ...lobby.session, points: {}, leaders: [], finalIn: 5, final: false };
		expect(read({ ...lobby, session: first }).session).toEqual(first);
	});

	it('reads the audience whole, as everyone in the room sees it', () => {
		const busy = {
			top: [{ id: luna.id, name: 'Luna', points: 40 }],
			last: { game: 'quiz', key: '3', counts: [2, 1], value: 0 },
			invite: { id: luna.id, name: 'Luna', at: 1793551000000 },
			first: true,
			count: 2,
			hands: [{ id: luna.id, name: 'Luna', avatar: null }],
			seats: 0,
			hostPicks: true,
		};
		expect(read({ ...lobby, audience: busy }).audience).toEqual(busy);
	});

	it('leaves out what no screen reads yet, and fields it doesn’t know', () => {
		const full = {
			...lobby,
			session: { ...lobby.session, rounds: 1 },
			audience: { ...audience, mood: 'loud' },
			players: [{ ...luna, badge: 'founder' }, pixel],
			bots: { ...bots, next: '@bot:2' },
		};
		expect(read(full)).toEqual({ ...lobby, bots });
	});

	it('refuses an off-shape view', () => {
		const offShape = [
			undefined,
			[],
			{ ...lobby, seq: '12' },
			{ ...lobby, code: undefined },
			{ ...lobby, contentLocale: undefined },
			{ ...lobby, contentLocale: 'fr' },
			{ ...lobby, players: [{ ...luna, role: 'host' }] },
			{ ...lobby, players: [{ ...luna, level: undefined }] },
			{ ...lobby, players: [{ ...luna, character: undefined }] },
			{ ...lobby, players: [{ ...luna, live: false }] },
			{ ...lobby, selectedGame: { id: 'shuffle' } },
			{ ...lobby, game: { id: 'impostor', phase: 'vote', deadline: null } },
			{ ...lobby, game: { id: 'impostor', phase: 'vote', view: {} } },
			{ ...lobby, lastResult: { ...lobby.lastResult, scores: { [luna.id]: '3' } } },
			{ ...lobby, lastResult: { ...lobby.lastResult, winners: null } },
			{ ...lobby, lastResult: { ...lobby.lastResult, winners: luna.id } },
			{ ...lobby, lastResult: { ...lobby.lastResult, winners: { [luna.id]: true } } },
			{ ...lobby, lastResult: { ...lobby.lastResult, winners: [luna.id, 3] } },
			{ ...lobby, audience: {} },
			{ ...lobby, audience: { count: 2 } },
			{ ...lobby, audience: { ...audience, hands: undefined } },
			{ ...lobby, bots: { max: 3, seats: 1 } },
			{ ...lobby, bots: { ...bots, seats: '1' } },
			{ ...lobby, session: undefined },
			{ ...lobby, session: null },
			{ ...lobby, session: { played: 2, since: 1793549000000 } },
			{ ...lobby, session: { ...lobby.session, played: '2' } },
			{ ...lobby, session: { ...lobby.session, since: undefined } },
			{ ...lobby, session: { ...lobby.session, since: '1793549000000' } },
			{ ...lobby, session: { ...lobby.session, awardsFrom: null } },
			{ ...lobby, session: { ...lobby.session, points: { [luna.id]: '38' } } },
			{ ...lobby, session: { ...lobby.session, points: [38] } },
			{ ...lobby, session: { ...lobby.session, leaders: luna.id } },
			{ ...lobby, session: { ...lobby.session, finalIn: '3' } },
			{ ...lobby, session: { ...lobby.session, final: 'yes' } },
			{ ...lobby, session: { ...lobby.session, names: { [luna.id]: 3 } } },
		];
		for (const value of offShape) expect(() => read(value)).toThrow(ProtocolError);
	});
});
