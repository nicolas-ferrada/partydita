import { LOCALES } from '@partydita/core';
import type { GameModule, RoundsModule } from '@partydita/game-kit';
import { sceneProblems } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';
import {
	DILEMMA_PRESETS,
	HIDDEN_WORD_PRESETS,
	IMPOSTOR_PRESETS,
	openAwards,
	QUIZ_PRESETS,
	RATE_PRESETS,
	selectGame,
	SHUFFLE_PRESETS,
	SHUFFLE_WHEEL,
	TUTTI_FRUTTI_PRESETS,
	TWENTY_ONE_PRESETS,
} from '@partydita/protocol';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { choiceShows, pickGame, tileOrder } from './choice';
import { fakeCard } from './fakeCard';
import { otherGames } from './otherGames';
import {
	ALL_GAMES,
	EXTRA_GAMES,
	gameEntry,
	gameNameOf,
	GAMES,
	listedGames,
	loadGame,
	loadingWithTexts,
	namesMissingGame,
	offeredGames,
	roundEntry,
	secretCardGames,
	type GameEntry,
	type GameRegistry,
	type PlainEntry,
} from './registry';
import { textProblems } from './texts';

/** How long a game's module may take to load and compile in a test, on a busy machine. */
const LOAD_MS = 30_000;

describe('GAMES', () => {
	it('lists every game this app has at the table, in the lobby’s order', () => {
		expect(listedGames(GAMES).map(({ id }) => id)).toEqual([
			'shuffle',
			'impostor',
			'tutti_frutti',
			'rate',
			'dilemma',
			'hidden_word',
			'quiz',
			'twenty_one',
			'doodle_chain',
			'cambio',
			'awards',
		]);
	});

	it('lists Garabato en cadena in every build, production’s too, before ¡Cambio!', () => {
		for (const offer of [undefined, '', 'doodle_chain']) {
			const ids = listedGames(offeredGames(offer)).map(({ id }) => id);
			expect(ids.slice(-3), String(offer)).toEqual(['doodle_chain', 'cambio', 'awards']);
		}
		const doodle = gameEntry(GAMES, 'doodle_chain');
		expect(doodle?.available).toBe(true);
		expect(doodle?.opens).toBeUndefined();
	});

	it('picks Garabato en cadena at the room’s defaults, with no pick of its own', () => {
		const doodle = gameEntry(GAMES, 'doodle_chain');
		expect(doodle?.pick).toBeUndefined();
		expect(doodle && pickGame({ id: 'doodle_chain', entry: doodle })).toEqual(
			selectGame('doodle_chain'),
		);
	});

	it('lists ¡Cambio! in every build, production’s too, last before the night’s awards', () => {
		for (const offer of [undefined, '', 'cambio']) {
			const ids = listedGames(offeredGames(offer)).map(({ id }) => id);
			expect(ids.slice(-2), String(offer)).toEqual(['cambio', 'awards']);
		}
		const cambio = gameEntry(GAMES, 'cambio');
		expect(cambio?.available).toBe(true);
		expect(cambio?.opens).toBeUndefined();
	});

	it('picks ¡Cambio!, which has no options, at the room’s defaults, with no pick of its own', () => {
		const cambio = gameEntry(GAMES, 'cambio');
		expect(cambio?.pick).toBeUndefined();
		expect(cambio && pickGame({ id: 'cambio', entry: cambio })).toEqual(selectGame('cambio'));
	});

	it('says ¡Cambio!’s best on a profile as how far the player got, and every other game’s as points', () => {
		for (const [id, entry] of Object.entries(ALL_GAMES)) {
			expect(entry.best, id).toBe(id === 'cambio' ? 'reached' : undefined);
		}
	});

	it('offers Trivia at the table, where it can be picked and started', () => {
		expect(gameEntry(GAMES, 'quiz')?.available).toBe(true);
	});

	it('offers 21 at the table, where it can be picked and started', () => {
		expect(gameEntry(GAMES, 'twenty_one')?.available).toBe(true);
	});

	it('opens the night’s awards with the room’s own action, once the night has played enough', () => {
		const awards = gameEntry(GAMES, 'awards');
		expect(awards?.available).toBe(true);
		expect(awards?.opens?.action()).toEqual(openAwards());
		expect(awards?.opens?.waitsForNight).toBe(true);
	});

	it('has the host pick every other game through the room', () => {
		for (const { id, entry } of listedGames(GAMES)) {
			if (id !== 'awards') expect(entry.opens, id).toBeUndefined();
		}
	});

	it('picks every game the host picks through the room at its quick pace, as the contract’s presets set it', () => {
		const quick: Readonly<Record<string, object>> = {
			shuffle: SHUFFLE_PRESETS.quick,
			impostor: IMPOSTOR_PRESETS.quick,
			tutti_frutti: TUTTI_FRUTTI_PRESETS.quick,
			rate: RATE_PRESETS.quick,
			dilemma: DILEMMA_PRESETS.quick,
			hidden_word: HIDDEN_WORD_PRESETS.quick,
			quiz: QUIZ_PRESETS.quick,
			twenty_one: TWENTY_ONE_PRESETS.quick,
		};
		const picked = listedGames(GAMES).filter(
			({ id, entry }) => entry.opens === undefined && id !== 'cambio' && id !== 'doodle_chain',
		);
		expect(picked.map(({ id }) => id).sort()).toEqual(Object.keys(quick).sort());
		for (const game of picked) {
			expect(pickGame(game), game.id).toMatchObject({
				type: 'room.select_game',
				payload: { gameId: game.id, options: quick[game.id] },
			});
		}
	});

	it('marks the games with secrets for the secret card, and lists them in the lobby’s order', () => {
		expect(secretCardGames(GAMES).map(({ id }) => id)).toEqual([
			'impostor',
			'rate',
			'twenty_one',
			'doodle_chain',
		]);
		for (const { id, entry } of listedGames(ALL_GAMES)) {
			expect(entry.secretCard, id).toBe(
				['impostor', 'rate', 'twenty_one', 'doodle_chain'].includes(id) ? true : undefined,
			);
		}
	});

	it('marks the night’s awards as naming no winners, and only them', () => {
		for (const { id, entry } of listedGames(ALL_GAMES)) {
			expect(entry.namesWinners, id).toBe(id === 'awards' ? false : undefined);
		}
	});

	// Each game's module loads in a case of its own, given more than vitest's 5 s: loading one
	// compiles its components, and the first also game-kit's, which a machine busy with the other
	// workspaces' tests takes longer for. One case for them all would grow with every game it lists.
	for (const [id, entry] of Object.entries(ALL_GAMES)) {
		it(
			`lists ${id} with a module that’s its own, with its texts in every language`,
			async () => {
				const module = await entry.load();
				expect(module.id).toBe(id);
				expect(textProblems(module.texts)).toEqual([]);
			},
			LOAD_MS,
		);
	}

	it('names each game in every language', () => {
		for (const [id, entry] of Object.entries(ALL_GAMES)) {
			for (const locale of LOCALES) {
				expect(entry.name[locale].trim(), `${id} ${locale}`).not.toBe('');
			}
		}
	});

	it('gives the games a Zapping match can play a round of, as the API’s contract lists them, their line on the wheel', () => {
		const rounds = listedGames(GAMES).filter(({ entry }) => entry.wheel !== undefined);
		expect(rounds.map(({ id }) => id)).toEqual(SHUFFLE_WHEEL);
	});

	it('hands a Zapping match the wheel’s games the API’s contract lists, in its order, each one its round player plays', () => {
		for (const locale of LOCALES) {
			const { rounds } = otherGames(GAMES, () => locale);
			expect(
				rounds.map(({ id }) => id),
				locale,
			).toEqual(SHUFFLE_WHEEL);
			for (const { id } of rounds) expect(roundEntry(GAMES, id), `${id} ${locale}`).toBeDefined();
		}
	});

	it('says each line on the wheel in every language, and in no other', () => {
		for (const [id, { wheel }] of Object.entries(ALL_GAMES)) {
			if (wheel === undefined) continue;
			expect(Object.keys(wheel).sort(), id).toEqual([...LOCALES].sort());
			for (const locale of LOCALES) {
				expect(wheel[locale].trim(), `${id} ${locale}`).not.toBe('');
			}
		}
	});

	it('gives each game a card of its own: a line in every language, a color and a scene', () => {
		const scenes = new Set<string>();
		for (const [id, { card }] of Object.entries(ALL_GAMES)) {
			for (const locale of LOCALES) {
				expect(card.line[locale].trim(), `${id} ${locale}`).not.toBe('');
			}
			expect(Object.keys(PALETTE), id).toContain(card.color);
			expect(card.scene.trim(), id).not.toBe('');
			scenes.add(card.scene);
		}
		expect(scenes.size).toBe(Object.keys(ALL_GAMES).length);
	});

	it('draws each game’s scene with shapes alone, as the page takes it under Discord’s policy', () => {
		for (const [id, { card }] of Object.entries(ALL_GAMES)) {
			expect(sceneProblems(card.scene), id).toEqual([]);
		}
	});

	it('marks the Zapping alone as a mode, which plays a bit of the others, and the game that plays their rounds', () => {
		for (const [id, entry] of Object.entries(ALL_GAMES)) {
			expect(entry.mode === true, id).toBe(id === 'shuffle');
			expect(entry.playsRounds === true, id).toBe(id === 'shuffle');
		}
		expect(gameEntry(GAMES, 'shuffle')?.available).toBe(true);
	});

	it('marks the Zapping alone as the game the table recommends to start with', () => {
		for (const [id, entry] of Object.entries(ALL_GAMES)) {
			expect(entry.recommended, id).toBe(id === 'shuffle' ? true : undefined);
		}
	});

	it('draws the Zapping first in the table’s game choice, as its wide banner', () => {
		expect(tileOrder(listedGames(GAMES)).map(({ id }) => id)[0]).toBe('shuffle');
	});

	it('opens a new room, which holds the Zapping at its defaults, on its lobby', () => {
		// A new room holds the Zapping picked, as the API says, at its defaults, which are Normal's.
		const selected = { id: 'shuffle', options: SHUFFLE_PRESETS.normal };
		const shows = choiceShows(listedGames(GAMES), selected);
		expect(shows.kind).toBe('lobby');
		expect(shows.kind === 'lobby' && shows.game.id).toBe('shuffle');
	});
});

describe('the extra games', () => {
	it('are none today: Garabato en cadena, the last, is one of every build’s games now', () => {
		expect(EXTRA_GAMES).toEqual({});
		expect(ALL_GAMES).toEqual(GAMES);
	});

	it('are listed by no build whose setting names none, as production’s', () => {
		for (const offer of [undefined, '', ' ', 'a_newer_game', 'constructor', 'cambio']) {
			expect(offeredGames(offer), String(offer)).toEqual(GAMES);
		}
	});

	it('are listed where the build names them, by their ids, in the lobby’s order', () => {
		const extra: GameEntry = {
			name: { en: 'New', es: '[es] New', pt: '[pt] New' },
			card: fakeCard(),
			load: () => new Promise(() => {}),
			available: true,
		};
		const offered = offeredGames(' cambio ,pt', { cambio: extra });
		expect(offered.cambio).toBe(extra);
		expect(listedGames(offered).map(({ id }) => id)).toEqual(
			listedGames(GAMES).map(({ id }) => id),
		);
		expect(offeredGames('', { cambio: extra })).toEqual(GAMES);
	});
});

describe('the registry', () => {
	const module: Promise<GameModule> = new Promise(() => {});
	const quiz: GameEntry = {
		name: { en: 'Trivia night', es: '[es] Trivia night', pt: '[pt] Trivia night' },
		card: fakeCard(),
		load: () => module,
		available: true,
	};
	const rate: GameEntry = {
		...quiz,
		name: { en: 'Rate it', es: '[es] Rate it', pt: '[pt] Rate it' },
	};
	const impostor: GameEntry = {
		...quiz,
		name: { en: 'Impostor', es: '[es] Impostor', pt: '[pt] Impostor' },
	};
	// Written out of the lobby's order, which the table's choice follows all the same.
	const registry: GameRegistry = { quiz, impostor, rate };

	it('finds a game the app has by the id the room names it by', () => {
		expect(gameEntry(registry, 'quiz')).toBe(quiz);
		expect(gameNameOf(registry, 'quiz')).toBe(quiz.name);
	});

	it('finds none for a game the app doesn’t have, known or not', () => {
		for (const id of ['dilemma', 'a_newer_game', 'constructor']) {
			expect(gameEntry(registry, id), id).toBeUndefined();
			expect(gameNameOf(registry, id), id).toBeNull();
		}
	});

	it('lists every game it has, by their ids, in the order the lobby lists them', () => {
		expect(listedGames(registry)).toEqual([
			{ id: 'impostor', entry: impostor },
			{ id: 'rate', entry: rate },
			{ id: 'quiz', entry: quiz },
		]);
		expect(listedGames({})).toEqual([]);
	});

	it('says whether the room names a game it doesn’t have, as the game running or the one picked', () => {
		const game = (id: string) => ({ id, phase: 'play', deadline: null, view: {} });
		const picked = (id: string) => ({ id, options: {} });
		const names = (view: Parameters<typeof namesMissingGame>[0]) =>
			namesMissingGame(view, registry);
		expect(names({ game: null, selectedGame: null })).toBe(false);
		expect(names({ game: game('quiz'), selectedGame: picked('rate') })).toBe(false);
		for (const id of ['dilemma', 'a_newer_game', 'constructor']) {
			expect(names({ game: game(id), selectedGame: picked('quiz') }), id).toBe(true);
			expect(names({ game: null, selectedGame: picked(id) }), id).toBe(true);
			expect(names({ game: game('quiz'), selectedGame: picked(id) }), id).toBe(true);
		}
	});
});

describe('loadingWithTexts', () => {
	const game: GameModule = {
		id: 'quiz',
		texts: { en: {}, es: {}, pt: {} },
		mountLobby: () => ({ unmount() {} }),
		mount: () => ({ unmount: () => Promise.resolve() }),
	};
	const quiz: GameEntry = {
		name: { en: 'Trivia night', es: '[es] Trivia night', pt: '[pt] Trivia night' },
		card: fakeCard(),
		load: () => Promise.resolve(game),
		available: true,
		dressing: 'quizShow',
	};
	const shuffle: GameEntry = {
		...quiz,
		playsRounds: true,
		load: () => Promise.resolve({ ...game, id: 'shuffle' }),
	};

	it('fetches each game with the texts that come after the first screen, its line otherwise the same', async () => {
		let waited = 0;
		const registry = loadingWithTexts({ quiz, shuffle }, (load) => async () => {
			waited += 1;
			return load();
		});
		expect(Object.keys(registry)).toEqual(['quiz', 'shuffle']);
		await expect(loadGame(registry.quiz!)).resolves.toEqual({ playsRounds: false, module: game });
		await expect(loadGame(registry.shuffle!)).resolves.toMatchObject({ playsRounds: true });
		expect(waited).toBe(2);
		expect({ ...registry.quiz, load: undefined }).toEqual({ ...quiz, load: undefined });
		expect({ ...registry.shuffle, load: undefined }).toEqual({ ...shuffle, load: undefined });
	});
});

describe('the game that plays rounds of the others', () => {
	const game: GameModule = {
		id: 'quiz',
		texts: { en: {}, es: {}, pt: {} },
		mountLobby: () => ({ unmount() {} }),
		mount: () => ({ unmount: () => Promise.resolve() }),
	};
	const match: RoundsModule = { ...game, id: 'shuffle' };
	const quiz: GameEntry = {
		name: { en: 'Trivia night', es: '[es] Trivia night', pt: '[pt] Trivia night' },
		card: fakeCard(),
		load: () => Promise.resolve(game),
		available: true,
	};
	const shuffle: GameEntry = {
		...quiz,
		name: { en: 'A match', es: '[es] A match', pt: '[pt] A match' },
		playsRounds: true,
		load: () => Promise.resolve(match),
	};
	const registry: GameRegistry = { quiz, shuffle };

	it('is told apart by its mark as its module loads', async () => {
		await expect(loadGame(shuffle)).resolves.toEqual({ playsRounds: true, module: match });
		await expect(loadGame(quiz)).resolves.toEqual({ playsRounds: false, module: game });
	});

	it('can’t be listed as a game the host mounts with a game’s context alone', () => {
		const listings = (): GameEntry[] => [
			// @ts-expect-error: its module needs the way to play a round, which only its mark gets.
			{ ...quiz, load: () => Promise.resolve(match) },
			// @ts-expect-error: and so does its mark, with nothing else.
			{ ...quiz, playsRounds: false, load: () => Promise.resolve(match) },
		];
		expect(listings).toBeTypeOf('function');
		expectTypeOf<PlainEntry['load']>().returns.resolves.not.toEqualTypeOf<RoundsModule>();
	});

	it('is never played as a round, and every other game it lists may be', () => {
		expect(roundEntry(registry, 'quiz')).toBe(quiz);
		expect(roundEntry(registry, 'shuffle')).toBeUndefined();
		for (const id of ['rate', 'a_newer_game']) expect(roundEntry(registry, id), id).toBeUndefined();
	});
});
