// A table that hosts a family of games, with games that are fake, which the client knows only
// through the registry: the host picks one through the room, everyone there sees the room's pick
// and its lobby, and the host may go back to the choice to change it.
import type { GameModule } from '@partydita/game-kit';
import type { SelectedGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { choiceShows, pickAmong, pickGame } from './choice';
import { gamesAt, type GameEntry, type GameRegistry, type ListedGame } from './registry';

const module: Promise<GameModule> = new Promise(() => {});
const entry = (en: string, available = true): GameEntry => ({
	name: { en, es: `[es] ${en}` },
	load: () => module,
	table: 'tutti',
	available,
});

// Two fake games at the Words table, a locked one with them, and one at another table.
const REGISTRY: GameRegistry = {
	tutti_frutti: entry('Fruit salad'),
	hidden_word: entry('Secret word'),
	quiz: entry('Locked quiz', false),
	impostor: { ...entry('Elsewhere'), table: 'impostor' },
};
const FAMILY = gamesAt(REGISTRY, 'tutti');
const [FRUIT, SECRET, LOCKED] = FAMILY as [ListedGame, ListedGame, ListedGame];

const picked = (id: string): SelectedGame => ({ id, options: {} });
const host = { hosting: true, changing: null };
const guest = { hosting: false, changing: null };

describe('a table’s family', () => {
	it('is the registry’s games at the table, the locked one included', () => {
		expect(FAMILY.map(({ id }) => id)).toEqual(['tutti_frutti', 'hidden_word', 'quiz']);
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

describe('what a table with a family of games shows', () => {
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
