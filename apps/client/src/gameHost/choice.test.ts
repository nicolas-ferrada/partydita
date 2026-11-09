// The table's games, fake ones, which the client knows only through the registry: the host picks one through the room, everyone there sees the room's pick
// and its lobby, and the host may go back to the choice to change it.
import type { GameModule } from '@partydita/game-kit';
import type { SelectedGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { choiceShows, createChanging, pickAmong, pickGame, tileOrder } from './choice';
import { fakeCard } from './fakeCard';
import { lobbyBack } from './lobby';
import { listedGames, type GameEntry, type GameRegistry, type ListedGame } from './registry';

const module: Promise<GameModule> = new Promise(() => {});
const entry = (en: string, available = true): GameEntry => ({
	name: { en, es: `[es] ${en}` },
	card: fakeCard(),
	load: () => module,
	available,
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
		const games = listedGames({ ...REGISTRY, rate: mode('Mixed bag'), awards: mode('Prizes') });
		expect(games.map(({ id }) => id)).toEqual([
			'tutti_frutti',
			'rate',
			'hidden_word',
			'quiz',
			'awards',
		]);
		expect(tileOrder(games).map(({ id }) => id)).toEqual([
			'rate',
			'awards',
			'tutti_frutti',
			'hidden_word',
			'quiz',
		]);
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
	it('asks the room to pick the game, at its defaults, which its own lobby then sets', () => {
		expect(pickGame(SECRET)).toEqual({
			type: 'room.select_game',
			payload: { gameId: 'hidden_word' },
			errors: ['not_host', 'in_game', 'unknown_game', 'bad_options'],
		});
	});

	it('picks no game that can’t be picked, as the awards, which the host starts', () => {
		expect(pickGame({ id: 'awards', entry: entry('Awards') })).toBeNull();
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
