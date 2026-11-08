import type { RoomSnapshot } from '@partydita/core';
import type { RoomPlayer, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { membersOf, tagsOf, type Member } from './roomMembers';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const MAR = 'p-9e04b7d1';
const BOT = '@bot:1';

function player(id: string, name: string, extra: Partial<RoomPlayer> = {}): RoomPlayer {
	return { id, name, role: 'player', platform: 'web', avatar: null, level: 1, ...extra };
}

function view(players: readonly RoomPlayer[], hostId: string | null, seq = 1): RoomView {
	return {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq,
		step: 0,
		hostId,
		players,
		selectedGame: null,
		game: null,
		lastResult: null,
		audience: { count: 0 },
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
		expect(members).toEqual([
			{ id: SOL, name: 'Sol', avatar: 'p:bee', host: true, away: false, you: false, bot: false },
			{ id: LUNA, name: 'Luna', avatar: null, host: false, away: false, you: true, bot: false },
			{ id: MAR, name: 'Mar', avatar: null, host: false, away: true, you: false, bot: false },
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

	it('have no host in an empty room’s view', () => {
		const members = membersOf(snapshot(view([player(LUNA, 'Luna')], null), [LUNA]));
		expect(members.some((member) => member.host)).toBe(false);
	});
});

describe('a member’s tags', () => {
	it('say in words who the player is, who hosts and who’s away', () => {
		const base: Member = {
			id: LUNA,
			name: 'Luna',
			avatar: null,
			host: false,
			away: false,
			you: false,
			bot: false,
		};
		expect(tagsOf(base)).toEqual([]);
		expect(tagsOf({ ...base, you: true, host: true })).toEqual(['member.you', 'member.host']);
		expect(tagsOf({ ...base, host: true, away: true })).toEqual(['member.host', 'member.away']);
	});
});
