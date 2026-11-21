import type { RoomSnapshot } from '@partydita/core';
import type { RoomPlayer, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { isMember, membersOf, statusOf, tagsOf, whereOf, type Member } from './roomMembers';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const MAR = 'p-9e04b7d1';
const BOT = '@bot:1';

function player(id: string, name: string, extra: Partial<RoomPlayer> = {}): RoomPlayer {
	return {
		id,
		name,
		role: 'player',
		platform: 'web',
		avatar: null,
		character: null,
		level: 1,
		...extra,
	};
}

function view(players: readonly RoomPlayer[], hostId: string | null, seq = 1): RoomView {
	return {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq,
		step: 0,
		hostId,
		players,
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
	};
}

/** The room as Luna's connection keeps it. */
function snapshot(roomView: RoomView, online: readonly string[]): RoomSnapshot {
	return { you: LUNA, seq: roomView.seq, view: roomView, private: null, online };
}

const names = (members: readonly Member[]) => members.map((member) => member.name);

describe('the room’s members', () => {
	it('are listed in the room’s order, with the host marked, the player themselves, and who’s away', () => {
		const players = [
			player(SOL, 'Sol', { avatar: 'p:bee' }),
			player(LUNA, 'Luna'),
			player(MAR, 'Mar'),
		];
		const members = membersOf(snapshot(view(players, SOL), [SOL, LUNA]));
		const plain = { watching: false, bot: false, level: 1, live: false, team: false };
		expect(members).toEqual([
			{ id: SOL, name: 'Sol', avatar: 'p:bee', host: true, away: false, you: false, ...plain },
			{ id: LUNA, name: 'Luna', avatar: null, host: false, away: false, you: true, ...plain },
			{ id: MAR, name: 'Mar', avatar: null, host: false, away: true, you: false, ...plain },
		]);
	});

	it('follow each state and presence the room sends', () => {
		// The welcome: Luna hosts, alone.
		const welcome = snapshot(view([player(LUNA, 'Luna')], LUNA), [LUNA]);
		expect(names(membersOf(welcome))).toEqual(['Luna']);

		// A state: Sol came, and Luna handed Sol the host's role.
		const joined = {
			...welcome,
			seq: 3,
			view: view([player(LUNA, 'Luna'), player(SOL, 'Sol')], SOL, 3),
			online: [LUNA, SOL],
		};
		const afterState = membersOf(joined);
		expect(names(afterState)).toEqual(['Luna', 'Sol']);
		expect(afterState.map((member) => member.host)).toEqual([false, true]);

		// A presence: Sol went away, and stays in the room.
		const afterPresence = membersOf({ ...joined, online: [LUNA] });
		expect(afterPresence.map((member) => member.away)).toEqual([false, true]);

		// A state: Sol was away too long, the role came back to Luna, and Sol renamed.
		const renamed = membersOf({
			...joined,
			seq: 5,
			view: view([player(LUNA, 'Luna'), player(SOL, 'Solcito')], LUNA, 5),
			online: [LUNA],
		});
		expect(renamed.map((member) => [member.name, member.host, member.away])).toEqual([
			['Luna', true, false],
			['Solcito', false, true],
		]);
	});

	it('count a bot as here, though only people connect', () => {
		const players = [player(LUNA, 'Luna'), player(BOT, 'Robotina', { platform: 'bot' })];
		const [, bot] = membersOf(snapshot(view(players, LUNA), [LUNA]));
		expect(bot).toMatchObject({ bot: true, away: false });
	});

	it('carry each person’s level as the room tells it, and none for a bot or one it doesn’t know', () => {
		const players = [
			player(LUNA, 'Luna', { level: 7 }),
			player(SOL, 'Sol', { level: null }),
			// A bot has none, even if a room ever said one.
			player(BOT, 'Robotina', { platform: 'bot', level: 3 }),
		];
		const members = membersOf(snapshot(view(players, LUNA), [LUNA, SOL]));
		expect(members.map((member) => member.level)).toEqual([7, null, null]);
	});

	it('mark who streams, as the room’s view says, and nobody else', () => {
		const players = [
			player(LUNA, 'Luna'),
			player(SOL, 'Sol', { live: true }),
			player(BOT, 'Robotina', { platform: 'bot' }),
		];
		const members = membersOf(snapshot(view(players, LUNA), [LUNA, SOL]));
		expect(members.map((member) => member.live)).toEqual([false, true, false]);

		// Sol stopped: the next view leaves it out.
		const after = membersOf(
			snapshot(view([player(LUNA, 'Luna'), player(SOL, 'Sol')], LUNA, 2), [LUNA, SOL]),
		);
		expect(after.map((member) => member.live)).toEqual([false, false]);
	});

	it('mark who is on Partydita’s team, as the room’s view says, and nobody else', () => {
		const players = [
			player(LUNA, 'Luna'),
			player(SOL, 'Sol', { team: true }),
			player(BOT, 'Robotina', { platform: 'bot' }),
		];
		const members = membersOf(snapshot(view(players, LUNA), [LUNA]));
		expect(members.map((member) => member.team)).toEqual([false, true, false]);
	});

	it('have no host in an empty room’s view', () => {
		const members = membersOf(snapshot(view([player(LUNA, 'Luna')], null), [LUNA]));
		expect(members.some((member) => member.host)).toBe(false);
	});

	it('mark who only watches the game running, as the room says, until it lets them in', () => {
		const quiz = { id: 'quiz', phase: 'question', deadline: null, view: {} };
		const playing = [player(SOL, 'Sol'), player(LUNA, 'Luna', { role: 'spectator' })];
		const during = { ...view(playing, SOL, 4), game: quiz };
		const watching = (roomView: RoomView) =>
			membersOf(snapshot(roomView, [SOL, LUNA])).map((member) => member.watching);
		expect(watching(during)).toEqual([false, true]);

		// The next question seats Luna: the room says so, and the panel shows it at once.
		const seated = [player(SOL, 'Sol'), player(LUNA, 'Luna')];
		expect(watching({ ...view(seated, SOL, 5), game: quiz })).toEqual([false, false]);

		// The game ended: everyone is a player in the lobby.
		expect(watching(view(seated, SOL, 6))).toEqual([false, false]);
	});
});

describe('whether the player is a member', () => {
	const room = snapshot(view([player(SOL, 'Sol')], SOL), [SOL]);

	it('is so for a socket the room welcomed as one', () => {
		expect(isMember(room)).toBe(true);
	});

	it('isn’t so for a socket the room put in its audience', () => {
		expect(isMember({ ...room, audience: { points: 0 } })).toBe(false);
	});
});

describe('a member’s tags', () => {
	it('say in words who the player is, who hosts, who’s a bot, who only watches and who’s away', () => {
		const base: Member = {
			id: LUNA,
			name: 'Luna',
			avatar: null,
			host: false,
			away: false,
			watching: false,
			you: false,
			bot: false,
			level: 1,
			live: false,
			team: false,
		};
		expect(tagsOf(base)).toEqual([]);
		expect(tagsOf({ ...base, you: true, host: true })).toEqual(['member.you', 'member.host']);
		expect(tagsOf({ ...base, host: true, away: true })).toEqual(['member.host', 'member.away']);
		expect(tagsOf({ ...base, you: true, watching: true, away: true })).toEqual([
			'member.you',
			'member.watching',
			'member.away',
		]);
		expect(tagsOf({ ...base, bot: true })).toEqual(['member.bot']);
	});
});

describe('where a member is', () => {
	const base: Member = {
		id: LUNA,
		name: 'Luna',
		avatar: null,
		host: false,
		away: false,
		watching: false,
		you: false,
		bot: false,
		level: 1,
		live: false,
		team: false,
	};

	it('is at the table or about the plaza, as the plaza has them', () => {
		expect(whereOf(base, true)).toBe('plaza.atTable');
		expect(whereOf(base, false)).toBe('plaza.about');
		expect(whereOf({ ...base, bot: true }, true)).toBe('plaza.atTable');
	});

	it('is left to the tags for one who’s away or only watches, and unsaid where the plaza doesn’t know', () => {
		expect(whereOf({ ...base, away: true }, true)).toBeUndefined();
		expect(whereOf({ ...base, watching: true }, false)).toBeUndefined();
		expect(whereOf(base, undefined)).toBeUndefined();
	});

	it('follows the tags on the row, so that each says how they are once', () => {
		expect(statusOf({ ...base, you: true, host: true }, false)).toEqual([
			'member.you',
			'member.host',
			'plaza.about',
		]);
		expect(statusOf({ ...base, bot: true }, true)).toEqual(['member.bot', 'plaza.atTable']);
		expect(statusOf({ ...base, away: true }, true)).toEqual(['member.away']);
		expect(statusOf({ ...base, watching: true }, true)).toEqual(['member.watching']);
		expect(statusOf({ ...base, host: true }, undefined)).toEqual(['member.host']);
	});
});
