// The table's games, fake ones, which the client knows only through the registry: the host picks one through the room, everyone there sees the room's pick
// and its lobby, and the host may go back to the choice to change it. A game the room starts with an
// action of its own, rather than as a pick, says so as data, and so does whether the room keeps it
// locked until the night has played enough: the choice reads both from there.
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
	choiceShows,
	createChanging,
	locks,
	pickAmong,
	pickGame,
	tileOrder,
	tileSays,
	type TileSays,
} from './choice';
import { fakeCard } from './fakeCard';
import { lobbyBack } from './lobby';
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
	name: { en, es: `[es] ${en}` },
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
const host = { hosting: true, changing: null };
const guest = { hosting: false, changing: null };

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

	it('locks the tile only while it’s coming soon or waits on the night', () => {
		const says: [TileSays | null, boolean][] = [
			[null, false],
			[{ kind: 'soon' }, true],
			[{ kind: 'night', left: 2 }, true],
			[{ kind: 'played', count: 5 }, false],
			[{ kind: 'opener', name: 'Luna' }, false],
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
		expect(choiceShows(games, picked('rate'), host)).toEqual({ kind: 'choice', picked: undefined });
	});
});

describe('what the table shows', () => {
	it('shows everyone the choice until the room holds a pick of the table’s', () => {
		for (const who of [host, guest]) {
			expect(choiceShows(FAMILY, null, who)).toEqual({ kind: 'choice', picked: undefined });
			expect(choiceShows(FAMILY, picked('impostor'), who)).toEqual({
				kind: 'choice',
				picked: undefined,
			});
			expect(choiceShows(FAMILY, picked('quiz'), who)).toEqual({
				kind: 'choice',
				picked: undefined,
			});
		}
	});

	it('shows everyone at the table the lobby of the room’s pick, the host’s and their own alike', () => {
		for (const who of [host, guest]) {
			expect(choiceShows(FAMILY, picked('hidden_word'), who)).toEqual({
				kind: 'lobby',
				game: SECRET,
			});
		}
	});

	it('takes the host back to the choice to change the pick, with the room’s pick marked', () => {
		expect(
			choiceShows(FAMILY, picked('hidden_word'), { hosting: true, changing: 'hidden_word' }),
		).toEqual({ kind: 'choice', picked: SECRET });
	});

	it('leaves everyone else in the pick’s lobby while the host changes it', () => {
		expect(
			choiceShows(FAMILY, picked('hidden_word'), { hosting: false, changing: 'hidden_word' }),
		).toEqual({ kind: 'lobby', game: SECRET });
	});

	it('shows the host the new pick’s lobby once the room holds it', () => {
		expect(
			choiceShows(FAMILY, picked('tutti_frutti'), { hosting: true, changing: 'hidden_word' }),
		).toEqual({ kind: 'lobby', game: FRUIT });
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

describe('changing the game', () => {
	it('starts with nothing being changed', () => {
		expect(createChanging(lobbyBack().claim).state).toBeNull();
	});

	it('takes Back while it is open: the first press closes it, and the next is the table’s', () => {
		const back = lobbyBack();
		const changing = createChanging(back.claim);
		changing.start('hidden_word');
		expect(changing.state).toBe('hidden_word');
		expect(back.back()).toBe(true);
		expect(changing.state).toBeNull();
		expect(back.back()).toBe(false);
	});

	it('gives Back up once it closes any other way, as the host picking a game', () => {
		const back = lobbyBack();
		const changing = createChanging(back.claim);
		changing.start('hidden_word');
		changing.stop();
		expect(changing.state).toBeNull();
		expect(back.back()).toBe(false);
	});

	it('claims Back once however many times it is opened', () => {
		const back = lobbyBack();
		const changing = createChanging(back.claim);
		changing.start('hidden_word');
		changing.start('tutti_frutti');
		expect(changing.state).toBe('hidden_word');
		changing.stop();
		expect(back.back()).toBe(false);
	});

	it('is forgotten when the player leaves the table, so that sitting again shows the lobby', () => {
		const back = lobbyBack();
		const changing = createChanging(back.claim);
		changing.start('hidden_word');
		changing.stop();
		changing.stop();
		expect(changing.state).toBeNull();
		expect(back.back()).toBe(false);
	});

	it('tells every change, to the one that follows it', () => {
		const changing = createChanging(lobbyBack().claim);
		const seen: (string | null)[] = [];
		const end = changing.subscribe((now) => seen.push(now));
		changing.start('hidden_word');
		changing.stop();
		end();
		changing.start('hidden_word');
		expect(seen).toEqual([null, 'hidden_word', null]);
	});
});
