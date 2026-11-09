import type { RoomSnapshot } from '@partydita/core';
import {
	AUDIENCE_SEAT,
	type LastResult,
	type RoomPlayer,
	type RoomView,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { fakeCard } from './gameHost/fakeCard';
import type { GameRegistry } from './gameHost/registry';
import { lastResultOf } from './lastResult';

/** The game the room played last, by the name it ships. */
const QUIZ = { en: 'Trivia night', es: '[es] Trivia night' };

const GAMES: GameRegistry = {
	quiz: { name: QUIZ, card: fakeCard(), load: () => new Promise(() => {}), available: true },
};

/** The last result, as the room's panel tells it with this app's games. */
const lastResultIn = (room: RoomSnapshot | undefined) => lastResultOf(room, GAMES);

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
		game: running ? { id: 'quiz', phase: 'question', deadline: null, view: {} } : null,
		lastResult,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: { count: 0 },
	};
	return { you: LUNA, seq: 9, view, private: null, online: [SOL, LUNA] };
}

const result = (
	scores: Readonly<Record<string, number>>,
	names?: Readonly<Record<string, string>>,
): LastResult => ({ gameId: 'quiz', scores, at: 1_793_551_000_000, ...(names && { names }) });

describe('lastResultOf', () => {
	it('names the game and who had the most points, as the server counted them', () => {
		expect(lastResultIn(roomWith(result({ [SOL]: 3, [LUNA]: 5, [PIXEL]: 1 })))).toEqual({
			game: QUIZ,
			outcome: { kind: 'top', who: [{ name: 'Luna', you: true }], points: 5 },
		});
	});

	it('names everyone tied at the top, in the room’s order', () => {
		expect(lastResultIn(roomWith(result({ [PIXEL]: 4, [LUNA]: 2, [SOL]: 4 })))?.outcome).toEqual({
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
		expect(lastResultIn(roomWith(result(scores, { [GONE]: 'Ceci' })))?.outcome).toEqual({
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
		expect(lastResultIn(roomWith(back))?.outcome).toEqual({
			kind: 'top',
			who: [{ name: 'Sol', you: false }],
			points: 1,
		});
	});

	it('says the host ended the game, with no points kept, and when nobody scored', () => {
		expect(lastResultIn(roomWith(result({})))?.outcome).toEqual({ kind: 'ended' });
		expect(lastResultIn(roomWith(result({ [SOL]: 0, [LUNA]: 0 })))?.outcome).toEqual({
			kind: 'none',
		});
	});

	it('names no game this app doesn’t have, for the screens to say "a game"', () => {
		const other = { ...result({ [SOL]: 1 }), gameId: 'limbo' };
		expect(lastResultIn(roomWith(other))?.game).toBeNull();
	});

	it('says nothing while a game runs, before any game ended, and in no room', () => {
		expect(lastResultIn(roomWith(result({ [SOL]: 1 }), { running: true }))).toBeUndefined();
		expect(lastResultIn(roomWith(null))).toBeUndefined();
		expect(lastResultIn(undefined)).toBeUndefined();
	});
});
