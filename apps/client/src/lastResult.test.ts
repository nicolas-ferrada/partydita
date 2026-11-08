import type { RoomSnapshot } from '@partydita/core';
import {
	AUDIENCE_SEAT,
	type LastResult,
	type RoomPlayer,
	type RoomView,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { lastResultOf } from './lastResult';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const PIXEL = '@bot:1';
const GONE = 'p-9e1d4b7a';

function player(id: string, name: string): RoomPlayer {
	return { id, name, role: 'player', platform: 'web', avatar: null, character: null, level: 1 };
}

const PLAYERS = [player(SOL, 'Sol'), player(LUNA, 'Luna'), player(PIXEL, 'Pixel')];

/** The room as Luna's connection keeps it, back in the lobby with `lastResult`. */
function roomWith(
	lastResult: LastResult | null,
	{ running = false, players = PLAYERS }: { running?: boolean; players?: RoomPlayer[] } = {},
): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 9,
		step: 4,
		hostId: SOL,
		players,
		contentLocale: 'en',
		selectedGame: null,
		game: running ? { id: 'impostor', phase: 'clues', deadline: null, view: {} } : null,
		lastResult,
		audience: { count: 0 },
	};
	return { you: LUNA, seq: 9, view, private: null, online: [SOL, LUNA] };
}

const result = (
	scores: Readonly<Record<string, number>>,
	names?: Readonly<Record<string, string>>,
): LastResult => ({ gameId: 'impostor', scores, at: 1_793_551_000_000, ...(names && { names }) });

describe('lastResultOf', () => {
	it('names the game and who had the most points, as the server counted them', () => {
		expect(lastResultOf(roomWith(result({ [SOL]: 3, [LUNA]: 5, [PIXEL]: 1 })))).toEqual({
			game: 'game.impostor',
			outcome: { kind: 'top', who: [{ name: 'Luna', you: true }], points: 5 },
		});
	});

	it('names everyone tied at the top, in the room’s order', () => {
		expect(lastResultOf(roomWith(result({ [PIXEL]: 4, [LUNA]: 2, [SOL]: 4 })))?.outcome).toEqual({
			kind: 'top',
			who: [
				{ name: 'Sol', you: false },
				{ name: 'Pixel', you: false },
			],
			points: 4,
		});
	});

	it('names one who left by the name the room kept, and the audience’s seat by a text', () => {
		const scores = { [GONE]: 6, [AUDIENCE_SEAT]: 6, 'p-unnamed': 6, [SOL]: 2 };
		expect(lastResultOf(roomWith(result(scores, { [GONE]: 'Ceci' })))?.outcome).toEqual({
			kind: 'top',
			who: [
				{ name: 'Ceci', you: false },
				{ text: 'scoreboard.audience' },
				{ text: 'scoreboard.gone' },
			],
			points: 6,
		});
	});

	it('names a member as the room names them now, over a name it kept', () => {
		const back = result({ [SOL]: 1 }, { [SOL]: 'Old name' });
		expect(lastResultOf(roomWith(back))?.outcome).toEqual({
			kind: 'top',
			who: [{ name: 'Sol', you: false }],
			points: 1,
		});
	});

	it('says the host ended the game, with no points kept, and when nobody scored', () => {
		expect(lastResultOf(roomWith(result({})))?.outcome).toEqual({ kind: 'ended' });
		expect(lastResultOf(roomWith(result({ [SOL]: 0, [LUNA]: 0 })))?.outcome).toEqual({
			kind: 'none',
		});
	});

	it('names a game this app doesn’t know as "a game"', () => {
		const other = { ...result({ [SOL]: 1 }), gameId: 'limbo' };
		expect(lastResultOf(roomWith(other))?.game).toBe('game.unknown');
	});

	it('says nothing while a game runs, before any game ended, and in no room', () => {
		expect(lastResultOf(roomWith(result({ [SOL]: 1 }), { running: true }))).toBeUndefined();
		expect(lastResultOf(roomWith(null))).toBeUndefined();
		expect(lastResultOf(undefined)).toBeUndefined();
	});
});
