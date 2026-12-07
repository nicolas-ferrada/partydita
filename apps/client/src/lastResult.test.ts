import { translator, type RoomSnapshot } from '@partydita/core';
import {
	AUDIENCE_SEAT,
	type LastResult,
	type RoomPlayer,
	type RoomView,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { fakeCard } from './gameHost/fakeCard';
import type { GameRegistry } from './gameHost/registry';
import { lastResultOf, sayOutcome } from './lastResult';

/** The games the room played last, by the names they ship. */
const QUIZ = { en: 'Trivia night', es: '[es] Trivia night', pt: '[pt] Trivia night' };
const AWARDS = {
	en: 'The night’s prizes',
	es: '[es] The night’s prizes',
	pt: '[pt] The night’s prizes',
};

const GAMES: GameRegistry = {
	quiz: { name: QUIZ, card: fakeCard(), load: () => new Promise(() => {}), available: true },
	awards: {
		name: AWARDS,
		card: fakeCard(),
		load: () => new Promise(() => {}),
		available: true,
		namesWinners: false,
	},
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
	return { you: LUNA, seq: 9, view, private: null, online: [SOL, LUNA] };
}

/** A result as an older server kept it, naming no winners. */
const result = (
	scores: Readonly<Record<string, number>>,
	names?: Readonly<Record<string, string>>,
): LastResult => ({ gameId: 'quiz', scores, at: 1_793_551_000_000, ...(names && { names }) });

/** A result with the winners the game's podium named. */
const won = (
	winners: readonly string[],
	scores: Readonly<Record<string, number>>,
	names?: Readonly<Record<string, string>>,
): LastResult => ({ ...result(scores, names), winners });

describe('lastResultOf, with the winners the server names', () => {
	it('names the winner the podium named, though another had as many points, by a kept name', () => {
		// Sol and Ceci tied on points, and Ceci won the game's tie-break, then left the room.
		const last = won([GONE], { [SOL]: 2000, [GONE]: 2000, [LUNA]: 1450 }, { [GONE]: 'Ceci' });
		expect(lastResultIn(roomWith(last))).toEqual({
			game: QUIZ,
			outcome: { kind: 'won', who: [{ name: 'Ceci', you: false }] },
		});
	});

	it('names a winner below another’s points, since one who left mid-game wins nothing', () => {
		const last = won([SOL], { [GONE]: 9, [SOL]: 4, [LUNA]: 2 }, { [GONE]: 'Ceci' });
		expect(lastResultIn(roomWith(last))?.outcome).toEqual({
			kind: 'won',
			who: [{ name: 'Sol', you: false }],
		});
	});

	it('names winners who share the win in the server’s order, the player marked', () => {
		const last = won([PIXEL, LUNA], { [SOL]: 3, [LUNA]: 5, [PIXEL]: 5 });
		expect(lastResultIn(roomWith(last))?.outcome).toEqual({
			kind: 'won',
			who: [
				{ name: 'Pixel', you: false },
				{ name: 'Luna', you: true },
			],
		});
	});

	it('names the audience’s seat, and one who left with no name kept, by a text', () => {
		const last = won([AUDIENCE_SEAT, 'p-unnamed'], { [AUDIENCE_SEAT]: 6, 'p-unnamed': 6 });
		expect(lastResultIn(roomWith(last))?.outcome).toEqual({
			kind: 'won',
			who: [{ text: 'scoreboard.audience' }, { text: 'scoreboard.gone' }],
		});
	});

	it('names a winner as the room names them now, over a name it kept', () => {
		const last = won([SOL], { [SOL]: 1 }, { [SOL]: 'Old name' });
		expect(lastResultIn(roomWith(last))?.outcome).toEqual({
			kind: 'won',
			who: [{ name: 'Sol', you: false }],
		});
	});

	it('says nobody won where points were kept, and the host ended it where none were', () => {
		expect(lastResultIn(roomWith(won([], { [SOL]: 4, [LUNA]: 2 })))?.outcome).toEqual({
			kind: 'nobody',
		});
		expect(lastResultIn(roomWith(won([], {})))?.outcome).toEqual({ kind: 'ended' });
	});

	it('says only which game it was, for one that names no winners', () => {
		const awards = (last: LastResult) => roomWith({ ...last, gameId: 'awards' });
		expect(lastResultIn(awards(won([], {})))).toEqual({ game: AWARDS, outcome: null });
		expect(lastResultIn(awards(won([], { [SOL]: 3 })))?.outcome).toBeNull();
		expect(lastResultIn(awards(result({ [SOL]: 3 })))?.outcome).toBeNull();
	});
});

describe('lastResultOf, from a result that names no winners', () => {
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
});

describe('lastResultOf, in any room', () => {
	it('names no game this app doesn’t have, for the screens to say "a game"', () => {
		const other = { ...won([SOL], { [SOL]: 1 }), gameId: 'limbo' };
		expect(lastResultIn(roomWith(other))).toEqual({
			game: null,
			outcome: { kind: 'won', who: [{ name: 'Sol', you: false }] },
		});
	});

	it('says nothing while a game runs, before any game ended, and in no room', () => {
		expect(lastResultIn(roomWith(won([SOL], { [SOL]: 1 }), { running: true }))).toBeUndefined();
		expect(lastResultIn(roomWith(null))).toBeUndefined();
		expect(lastResultIn(undefined)).toBeUndefined();
	});
});

describe('sayOutcome', () => {
	const en = { t: translator('en') };
	const es = { t: translator('es') };
	const luna = { name: 'Luna', you: true };
	const ceci = { name: 'Ceci', you: false };
	const audience = { text: 'scoreboard.audience' } as const;

	it('says who won, the player marked, several joined as a sentence lists them', () => {
		expect(sayOutcome(en, { kind: 'won', who: [ceci] })).toBe('Ceci won.');
		expect(sayOutcome(en, { kind: 'won', who: [luna, ceci] })).toBe('Luna (you) and Ceci won.');
		expect(sayOutcome(en, { kind: 'won', who: [ceci, audience, luna] })).toBe(
			'Ceci, The audience and Luna (you) won.',
		);
	});

	it('says one winner and several apart, where the language tells them apart', () => {
		expect(sayOutcome(es, { kind: 'won', who: [luna] })).toBe(
			es.t('room.lastWonOne', { names: es.t('room.lastYou', { name: 'Luna' }) }),
		);
		const names = `${es.t('scoreboard.audience')} ${es.t('room.lastAnd')} Ceci`;
		expect(sayOutcome(es, { kind: 'won', who: [audience, ceci] })).toBe(
			es.t('room.lastWonMany', { names }),
		);
	});

	it('says nobody won, or that the host ended it', () => {
		expect(sayOutcome(en, { kind: 'nobody' })).toBe('Nobody won.');
		expect(sayOutcome(es, { kind: 'nobody' })).toBe(es.t('room.lastNobody'));
		expect(sayOutcome(en, { kind: 'ended' })).toBe('The host ended it, so no points were kept.');
	});

	it('says nothing more for a game that names no winners', () => {
		expect(sayOutcome(en, null)).toBe('');
	});

	it('says who had the most points, and when nobody scored, from a result that names no winners', () => {
		expect(sayOutcome(en, { kind: 'top', who: [luna, ceci], points: 5 })).toBe(
			'Most points (5): Luna (you), Ceci',
		);
		expect(sayOutcome(en, { kind: 'none' })).toBe('Nobody scored.');
	});
});
