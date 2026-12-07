// The table's games, fake ones, which the client knows only through the registry: the host picks
// one through the room, and everyone there sees the room's pick and its lobby, where the host
// changes it from a strip of the same games. A game the room starts with an action of its own,
// rather than as a pick, says so as data, and so does whether the room keeps it locked until the
// night has played enough: the choice reads both from there.
import type { ActionOutcome } from '@partydita/core';
import { createLobbyRequests } from '@partydita/game-kit/lobbyRequests';
import type { GameModule } from '@partydita/game-kit';
import {
	openAwards,
	selectGame,
	selectQuiz,
	type Action,
	type RoomSession,
	type SelectedGame,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	choiceComing,
	choiceShows,
	locks,
	pickAmong,
	pickByItself,
	pickGame,
	recommendedOf,
	tileOrder,
	tileSays,
	type TileSays,
} from './choice';
import { fakeCard } from './fakeCard';
import {
	GAMES,
	listedGames,
	type GameEntry,
	type GameOpening,
	type GameRegistry,
	type ListedGame,
} from './registry';

const module: Promise<GameModule> = new Promise(() => {});
const entry = (en: string, available = true): GameEntry => ({
	name: { en, es: `[es] ${en}`, pt: `[pt] ${en}` },
	card: fakeCard(),
	load: () => module,
	available,
});

/** A fake action of the room's own, which starts a game at once. */
const OPEN: Action<'not_host'> = { type: 'room.fake_open', errors: ['not_host'] };

/** A fake game the room starts with its own action, waiting for the night or not. */
const opened = (en: string, waitsForNight = true, available = true): GameEntry => ({
	...entry(en, available),
	opens: { action: () => OPEN, waitsForNight } satisfies GameOpening,
});

/** The night so far, as the room's view says it. */
const night = (played: number, awardsFrom: number): RoomSession => ({
	played,
	since: played === 0 ? null : 1_000,
	awardsFrom,
});

// Two fake games, and a locked one with them.
const REGISTRY: GameRegistry = {
	tutti_frutti: entry('Fruit salad'),
	hidden_word: entry('Secret word'),
	quiz: entry('Locked quiz', false),
};
const FAMILY = listedGames(REGISTRY);
const [FRUIT, SECRET, LOCKED] = FAMILY as [ListedGame, ListedGame, ListedGame];

const picked = (id: string): SelectedGame => ({ id, options: {} });

describe('the game the table recommends', () => {
	const RECOMMENDED: ListedGame = {
		id: 'shuffle',
		entry: { ...entry('Mixed bag'), recommended: true },
	};

	it('is the one its registry line marks, and none where no line does', () => {
		expect(recommendedOf([...FAMILY, RECOMMENDED])).toBe(RECOMMENDED);
		expect(recommendedOf(FAMILY)).toBeUndefined();
	});

	it('is never one that can’t be played here, or that the room starts on its own', () => {
		const locked = { ...RECOMMENDED, entry: { ...RECOMMENDED.entry, available: false } };
		const opening = { id: 'awards', entry: { ...opened('Prizes'), recommended: true } } as const;
		expect(recommendedOf([...FAMILY, locked, opening])).toBeUndefined();
	});

	it('is what the host’s app picks by itself, where the room is open and holds no game', () => {
		const games = [...FAMILY, RECOMMENDED];
		const empty = { selectedGame: null, game: null };
		expect(pickByItself(games, empty, { hosting: true, live: true })).toBe(RECOMMENDED);
		// Not for everyone else, nor while the room opens again.
		expect(pickByItself(games, empty, { hosting: false, live: true })).toBeUndefined();
		expect(pickByItself(games, empty, { hosting: true, live: false })).toBeUndefined();
		// Not over a pick the room holds, one this app can't show included, nor while a game runs.
		expect(
			pickByItself(
				games,
				{ selectedGame: picked('a_newer_game'), game: null },
				{ hosting: true, live: true },
			),
		).toBeUndefined();
		expect(
			pickByItself(
				games,
				{ selectedGame: null, game: { id: 'quiz' } },
				{ hosting: true, live: true },
			),
		).toBeUndefined();
		// Nor where the table recommends none.
		expect(pickByItself(FAMILY, empty, { hosting: true, live: true })).toBeUndefined();
	});
});

describe('the table’s games', () => {
	it('are the registry’s games, the locked one included', () => {
		expect(FAMILY.map(({ id }) => id)).toEqual(['tutti_frutti', 'hidden_word', 'quiz']);
	});
});

describe('the choice’s tiles', () => {
	it('go in the lobby’s order', () => {
		expect(tileOrder(FAMILY)).toEqual(FAMILY);
		expect(tileOrder([])).toEqual([]);
	});

	it('put a mode first, over the rest, wherever the lobby lists it', () => {
		const mode = (en: string): GameEntry => ({ ...entry(en), mode: true });
		const games = listedGames({ ...REGISTRY, rate: mode('Mixed bag'), twenty_one: mode('Cards') });
		expect(games.map(({ id }) => id)).toEqual([
			'tutti_frutti',
			'rate',
			'hidden_word',
			'quiz',
			'twenty_one',
		]);
		expect(tileOrder(games).map(({ id }) => id)).toEqual([
			'rate',
			'twenty_one',
			'tutti_frutti',
			'hidden_word',
			'quiz',
		]);
	});

	it('put the night’s awards last, where the lobby lists them', () => {
		expect(tileOrder(listedGames(GAMES)).at(-1)?.id).toBe('awards');
	});
});

describe('what a tile says in place of its line', () => {
	const at = (game: ListedGame, session: RoomSession, hosting = true, host = 'Luna') =>
		tileSays(game, session, { hosting, host });
	const NIGHT: ListedGame = { id: 'rate', entry: opened('Prize night') };

	it('is its card’s line, for a game picked as every other, whatever the night', () => {
		for (const session of [night(0, 5), night(9, 5)]) {
			expect(at(FRUIT, session)).toBeNull();
			expect(at(FRUIT, session, false)).toBeNull();
		}
	});

	it('is that a locked game is coming soon, the night’s or not', () => {
		expect(at(LOCKED, night(0, 5))).toEqual({ kind: 'soon' });
		const lockedNight: ListedGame = { id: 'rate', entry: opened('Prize night', true, false) };
		expect(at(lockedNight, night(9, 5))).toEqual({ kind: 'soon' });
	});

	it('counts the games the room still waits for, from its own numbers, for everyone', () => {
		const cases: [RoomSession, number][] = [
			[night(0, 5), 5],
			[night(3, 5), 2],
			[night(4, 5), 1],
			[night(1, 3), 2],
		];
		for (const [session, left] of cases) {
			for (const hosting of [true, false]) {
				expect(at(NIGHT, session, hosting), JSON.stringify(session)).toEqual({
					kind: 'night',
					left,
				});
			}
		}
	});

	it('opens once the night reaches the room’s mark: the host reads how many games it played', () => {
		expect(at(NIGHT, night(5, 5))).toEqual({ kind: 'played', count: 5 });
		expect(at(NIGHT, night(8, 5))).toEqual({ kind: 'played', count: 8 });
		expect(at(NIGHT, night(1, 1))).toEqual({ kind: 'played', count: 1 });
	});

	it('tells everyone else who opens it, by the host’s name, or how many games were played without one', () => {
		expect(at(NIGHT, night(5, 5), false)).toEqual({ kind: 'opener', name: 'Luna' });
		expect(tileSays(NIGHT, night(5, 5), { hosting: false, host: undefined })).toEqual({
			kind: 'played',
			count: 5,
		});
	});

	it('never waits on the night for a game the room starts on its own at any time', () => {
		const anytime: ListedGame = { id: 'rate', entry: opened('Prize night', false) };
		expect(at(anytime, night(0, 5))).toBeNull();
		expect(at(anytime, night(0, 5), false)).toBeNull();
	});

	it('locks the tile while it’s coming soon or waits on the night, and for everyone but the host who opens it', () => {
		const says: [TileSays | null, boolean][] = [
			[null, false],
			[{ kind: 'soon' }, true],
			[{ kind: 'night', left: 2 }, true],
			[{ kind: 'played', count: 5 }, false],
			// As anyone seated in a public room reads it, who picks the other games.
			[{ kind: 'opener', name: 'Luna' }, true],
		];
		for (const [said, locked] of says) expect(locks(said), said?.kind).toBe(locked);
	});
});

describe('the room’s pick at a table', () => {
	it('is the game the room holds, when it’s one of the table’s and can be played here', () => {
		expect(pickAmong(FAMILY, picked('hidden_word'))).toBe(SECRET);
		expect(pickAmong(FAMILY, picked('tutti_frutti'))).toBe(FRUIT);
	});

	it('is none while the room holds no game, a game of another table or one this app doesn’t have', () => {
		for (const selected of [null, picked('impostor'), picked('a_newer_game'), picked('rate')]) {
			expect(pickAmong(FAMILY, selected), selected?.id).toBeUndefined();
		}
	});

	it('is none for a locked game, which can’t be launched here even if the room holds it', () => {
		expect(LOCKED.entry.available).toBe(false);
		expect(pickAmong(FAMILY, picked('quiz'))).toBeUndefined();
	});

	it('is never a game the room starts on its own, which has no lobby to show', () => {
		const games = listedGames({ ...REGISTRY, rate: opened('Prize night') });
		expect(pickAmong(games, picked('rate'))).toBeUndefined();
		expect(choiceShows(games, picked('rate'))).toEqual({ kind: 'choice' });
	});
});

describe('what the table shows', () => {
	it('shows everyone the choice until the room holds a pick of the table’s', () => {
		for (const selected of [null, picked('impostor'), picked('quiz')]) {
			expect(choiceShows(FAMILY, selected), selected?.id).toEqual({ kind: 'choice' });
		}
	});

	it('shows everyone at the table, the host included, the lobby of the room’s pick', () => {
		expect(choiceShows(FAMILY, picked('hidden_word'))).toEqual({ kind: 'lobby', game: SECRET });
		expect(choiceShows(FAMILY, picked('tutti_frutti'))).toEqual({ kind: 'lobby', game: FRUIT });
	});
});

describe('whether the choice is still on its way', () => {
	const RECOMMENDED: ListedGame = {
		id: 'shuffle',
		entry: { ...entry('Mixed bag'), recommended: true },
	};
	const GAMES_WITH_PICK = [...FAMILY, RECOMMENDED];
	const EMPTY = { selectedGame: null, game: null };
	const NOTHING = { asked: false, sending: false, lobby: false };

	it('waits, for the host of a room that holds no game, for the recommended game the host’s app picks, until it has asked', () => {
		expect(choiceComing(GAMES_WITH_PICK, EMPTY, true, NOTHING)).toBe(true);
		expect(choiceComing(GAMES_WITH_PICK, EMPTY, true, { ...NOTHING, sending: true })).toBe(true);
		expect(
			choiceComing(GAMES_WITH_PICK, EMPTY, true, { ...NOTHING, asked: true, sending: true }),
		).toBe(true);
	});

	it('waits for the pick’s lobby once the room holds the pick, and no more once it’s there', () => {
		const held = { selectedGame: picked('shuffle'), game: null };
		const asked = { asked: true, sending: false };
		expect(choiceComing(GAMES_WITH_PICK, held, true, { ...asked, lobby: true })).toBe(true);
		expect(choiceComing(GAMES_WITH_PICK, held, true, { ...asked, lobby: false })).toBe(false);
	});

	it('waits for the room’s pick’s lobby alone, for everyone at the table, whatever the host asks', () => {
		const held = { selectedGame: picked('hidden_word'), game: null };
		for (const hosting of [true, false]) {
			expect(choiceComing(FAMILY, held, hosting, { ...NOTHING, lobby: true })).toBe(true);
			expect(choiceComing(FAMILY, held, hosting, NOTHING)).toBe(false);
			// The host's next pick: the lobby there stays until the room holds it.
			expect(choiceComing(FAMILY, held, hosting, { ...NOTHING, sending: true })).toBe(false);
		}
	});

	it('is there once the host’s app asked and the room answered without holding a pick, or refused it', () => {
		expect(choiceComing(GAMES_WITH_PICK, EMPTY, true, { ...NOTHING, asked: true })).toBe(false);
	});

	it('is there at once for everyone but the host, who read that the host picks', () => {
		expect(choiceComing(GAMES_WITH_PICK, EMPTY, false, NOTHING)).toBe(false);
	});

	it('waits for the pick of anyone else who may pick, as in a public room, while it’s on its way', () => {
		expect(choiceComing(GAMES_WITH_PICK, EMPTY, false, { ...NOTHING, sending: true })).toBe(true);
		// Only the host's app picks by itself.
		expect(choiceComing(GAMES_WITH_PICK, EMPTY, false, { ...NOTHING, asked: true })).toBe(false);
	});

	it('is there at once where the host’s app picks nothing: no recommended game, or a pick this app can’t show', () => {
		expect(choiceComing(FAMILY, EMPTY, true, NOTHING)).toBe(false);
		const newer = { selectedGame: picked('a_newer_game'), game: null };
		expect(choiceComing(GAMES_WITH_PICK, newer, true, NOTHING)).toBe(false);
	});

	it('still waits for the host’s pick while the room opens again, which the host’s app asks once it’s open', () => {
		// Whether the room is open isn't asked: the pick comes once it is.
		expect(choiceComing(GAMES_WITH_PICK, EMPTY, true, NOTHING)).toBe(true);
		expect(pickByItself(GAMES_WITH_PICK, EMPTY, { hosting: true, live: false })).toBeUndefined();
	});
});

describe('the host’s pick', () => {
	it('asks the room to pick a game whose registry line says no pick at the room’s defaults', () => {
		expect(pickGame(SECRET)).toEqual({
			type: 'room.select_game',
			payload: { gameId: 'hidden_word' },
			errors: ['not_host', 'in_game', 'unknown_game', 'bad_options'],
		});
	});

	it('sends the pick a game’s registry line says, and the room’s defaults where it has none', () => {
		const quick = selectQuiz({ questions: 5 })!;
		expect(pickGame({ id: 'quiz', entry: { ...entry('Trivia'), pick: () => quick } })).toBe(quick);
		expect(pickGame({ id: 'quiz', entry: { ...entry('Trivia'), pick: () => null } })).toEqual(
			selectGame('quiz'),
		);
	});

	it('sends a game the room starts on its own its own action, never a pick', () => {
		expect(pickGame({ id: 'rate', entry: opened('Prize night') })).toBe(OPEN);
		expect(pickGame({ id: 'rate', entry: opened('Prize night', false) })).toBe(OPEN);
	});

	it('opens the night’s awards with the room’s own action, as their registry line says', () => {
		const awards = listedGames(GAMES).find(({ id }) => id === 'awards');
		expect(awards).toBeDefined();
		expect(pickGame(awards!)).toEqual(openAwards());
	});

	it('says why the room refused to open them, in the lobby’s words', async () => {
		const awards = listedGames(GAMES).find(({ id }) => id === 'awards')!;
		const sent: Action<string>[] = [];
		const requests = createLobbyRequests<'game'>((action) => {
			sent.push(action);
			return Promise.resolve<ActionOutcome>({ ok: false, why: 'refused', code: 'no_awards_yet' });
		});
		requests.pick(
			'game',
			() => false,
			() => pickGame(awards),
		);
		await new Promise((settled) => setTimeout(settled, 0));
		expect(sent.map(({ type }) => type)).toEqual(['room.awards']);
		expect(requests.state.note).toEqual({ kind: 'refused', text: 'lobby.noAwardsYet' });
	});
});
