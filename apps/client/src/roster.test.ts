import type { RoomSnapshot } from '@partydita/core';
import type { TableId, Walk } from '@partydita/plaza';
import type { RoomPlayer } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { membersOf } from './roomMembers';
import { rosterOf, sameRoster, type Roster, type RosterEntry } from './roster';

const player = (id: string, name: string): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});

const ROOM: RoomSnapshot = {
	you: 'beto',
	seq: 4,
	view: {
		id: 'room-1',
		code: 'KMRT',
		seq: 4,
		step: 0,
		hostId: 'ana',
		players: [
			player('ana', 'Ana'),
			{ ...player('beto', 'Beto'), avatar: 'p:paw' },
			player('cata', 'Cata'),
		],
		contentLocale: 'en',
		selectedGame: null,
		game: null,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: {
			top: [],
			last: null,
			invite: null,
			first: false,
			count: 0,
			hands: [],
			seats: 0,
			hostPicks: false,
		},
	},
	private: null,
	online: ['ana', 'beto'],
};

const sitting = (table: TableId): Walk => ({
	kind: 'sitting',
	at: { x: 0, z: 0 },
	seat: { table, seat: 0 },
});

describe('rosterOf', () => {
	it('lists the room’s members in its order, their avatars, who hosts and is away, the player, and where each sits', () => {
		const walks: Record<string, Walk> = {
			ana: sitting('games'),
			beto: sitting('games'),
			cata: { kind: 'standing', at: { x: 1, z: 1 } },
		};
		expect(rosterOf(ROOM, (id) => walks[id])).toEqual([
			{
				id: 'ana',
				name: 'Ana',
				avatar: null,
				host: true,
				crown: true,
				away: false,
				watching: false,
				you: false,
				team: false,
				table: 'games',
			},
			{
				id: 'beto',
				name: 'Beto',
				avatar: 'p:paw',
				host: false,
				crown: false,
				away: false,
				watching: false,
				you: true,
				team: false,
				table: 'games',
			},
			{
				id: 'cata',
				name: 'Cata',
				avatar: null,
				host: false,
				crown: false,
				away: true,
				watching: false,
				you: false,
				team: false,
				table: null,
			},
		]);
	});

	it('lists nobody in no room', () => {
		expect(rosterOf(undefined, () => undefined)).toEqual([]);
	});

	it('says who only watches the game running as the room’s panel does', () => {
		const quiz = { id: 'quiz', phase: 'question', deadline: null, view: {} };
		const cata = { ...player('cata', 'Cata'), role: 'spectator' as const };
		const players = [player('ana', 'Ana'), player('beto', 'Beto'), cata];
		const room = { ...ROOM, view: { ...ROOM.view, players, game: quiz } };
		const roster = rosterOf(room, () => undefined);
		expect(roster.map((entry) => entry.watching)).toEqual([false, false, true]);
		expect(roster.map((entry) => entry.watching)).toEqual(
			membersOf(room).map((member) => member.watching),
		);
	});

	it('says who’s away as the room’s panel does: a bot never is, since only people connect', () => {
		const bot = { ...player('@bot:1', 'Robotina'), platform: 'bot' };
		const room = { ...ROOM, view: { ...ROOM.view, players: [...ROOM.view.players, bot] } };
		const roster = rosterOf(room, () => undefined);
		const panel = membersOf(room);
		expect(roster.map((entry) => entry.away)).toEqual(panel.map((member) => member.away));
		expect(roster.at(-1)).toMatchObject({ id: '@bot:1', away: false });
	});
});

describe('rosterOf, on the team', () => {
	it('says who is on Partydita’s team as the room’s panel does', () => {
		const dev = { ...player('dani', 'Dani'), team: true as const };
		const room = { ...ROOM, view: { ...ROOM.view, players: [...ROOM.view.players, dev] } };
		const roster = rosterOf(room, () => undefined);
		expect(roster.map((entry) => entry.team)).toEqual([false, false, false, true]);
		expect(roster.map((entry) => entry.team)).toEqual(membersOf(room).map((member) => member.team));
	});
});

describe('rosterOf, the host’s crown', () => {
	it('crowns the host alone, the player too where they host', () => {
		const crowned = (room: RoomSnapshot) => rosterOf(room, () => undefined).map((e) => e.crown);
		expect(crowned(ROOM)).toEqual([true, false, false]);
		expect(crowned({ ...ROOM, view: { ...ROOM.view, hostId: 'beto' } })).toEqual([
			false,
			true,
			false,
		]);
	});

	it('crowns nobody in a public room, nor in a room with no host', () => {
		const crowned = (room: RoomSnapshot) => rosterOf(room, () => undefined).map((e) => e.crown);
		expect(crowned({ ...ROOM, view: { ...ROOM.view, public: true } })).toEqual([
			false,
			false,
			false,
		]);
		expect(crowned({ ...ROOM, view: { ...ROOM.view, hostId: null } })).toEqual([
			false,
			false,
			false,
		]);
	});
});

describe('sameRoster', () => {
	const noWalks = (): undefined => undefined;
	const roster = rosterOf(ROOM, noWalks);
	const [ana, beto, cata] = roster as [RosterEntry, RosterEntry, RosterEntry];

	it('matches a roster with the same members, in the same places', () => {
		expect(sameRoster(roster, rosterOf(ROOM, noWalks))).toBe(true);
	});

	it('tells a member who sat down, went away, watches, was renamed, changed their avatar, hosts, wears the crown, is on the team or left, and a new order', () => {
		const changes: Roster[] = [
			[{ ...ana, table: 'games' }, beto, cata],
			[ana, { ...beto, avatar: 'p:bee' }, cata],
			[ana, { ...beto, host: true }, cata],
			[{ ...ana, crown: false }, beto, cata],
			[ana, { ...beto, away: true }, cata],
			[ana, beto, { ...cata, watching: true }],
			[ana, beto, { ...cata, name: 'Caro' }],
			[ana, beto, { ...cata, team: true }],
			[ana, beto],
			[cata, beto, ana],
		];
		for (const changed of changes) expect(sameRoster(roster, changed)).toBe(false);
	});
});
