// The table on its way, with fake games: one wait from its first frame to what it shows, whose one
// shape stands for the room, the host's pick and the pick's lobby alike, laid out as the table will
// be, the host's strip included, its larger square where the room's pick will be.
import type { GameModule } from '@partydita/game-kit';
import type { RoomPlayer, SelectedGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { fakeCard } from './fakeCard';
import { listedGames, type GameEntry, type ListedGame } from './registry';
import { tableShape, tableWaits, type TableRoom } from './tableWait';

const module: Promise<GameModule> = new Promise(() => {});
const entry = (en: string, extra: Partial<GameEntry> = {}): GameEntry => ({
	name: { en, es: `[es] ${en}`, pt: `[pt] ${en}` },
	card: fakeCard(),
	load: () => module,
	available: true,
	...extra,
});

// A mode the table recommends, two other games and a locked one.
const GAMES = listedGames({
	shuffle: entry('Mixed bag', { mode: true, recommended: true }),
	tutti_frutti: entry('Fruit salad'),
	hidden_word: entry('Secret word'),
	quiz: entry('Locked quiz', { available: false }),
});
const byId = (id: string): ListedGame => GAMES.find((game) => game.id === id)!;
const MIX = byId('shuffle');
const FRUIT = byId('tutti_frutti');
const LONE = [FRUIT];

const LUNA = 'p-luna';
const SOL = 'p-sol';
const player = (id: string): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});

/** A room in the lobby, Luna's, with `players` in it and `selectedGame` picked, as `you` sees it. */
const room = (
	selectedGame: SelectedGame | null = null,
	you = LUNA,
	players = [LUNA, SOL],
): TableRoom => ({
	you,
	view: { hostId: LUNA, players: players.map(player), selectedGame, game: null },
});
const RUNNING = { id: 'tutti_frutti', phase: 'play', deadline: null, view: {} };

describe('the table’s one wait', () => {
	it('goes on while the room comes, whatever else is on its way', () => {
		for (const under of [undefined, false, true]) {
			expect(tableWaits(GAMES, undefined, under)).toBe(true);
			expect(tableWaits(LONE, undefined, under)).toBe(true);
		}
	});

	it('goes on, once the room is there, while what it shows under its shape says it’s on its way: the host’s pick or the lobby', () => {
		expect(tableWaits(GAMES, room(), true)).toBe(true);
		expect(tableWaits(GAMES, room({ id: 'shuffle', options: {} }), true)).toBe(true);
		expect(tableWaits(GAMES, room(null, SOL), true)).toBe(true);
	});

	it('is over once what it shows under its shape says all of it is there', () => {
		expect(tableWaits(GAMES, room(), false)).toBe(false);
		expect(tableWaits(LONE, room(), false)).toBe(false);
	});

	it('goes on, until what shows under its shape says, for what the room holds to come: the host’s pick, a lobby, or a lone game’s', () => {
		// The host's app is to pick the recommended game.
		expect(tableWaits(GAMES, room(), undefined)).toBe(true);
		// The room's pick's lobby, for everyone at the table.
		const held = { id: 'tutti_frutti', options: {} };
		expect(tableWaits(GAMES, room(held), undefined)).toBe(true);
		expect(tableWaits(GAMES, room(held, SOL), undefined)).toBe(true);
		expect(tableWaits(LONE, room(), undefined)).toBe(true);
	});

	it('is over at once where nothing is on its way: for everyone but the host while the room holds no game', () => {
		expect(tableWaits(GAMES, room(null, SOL), undefined)).toBe(false);
		// Nor for the host where the table recommends no game to pick.
		const unrecommended = GAMES.filter((game) => game !== MIX);
		expect(tableWaits(unrecommended, room(), undefined)).toBe(false);
	});

	it('leaves a game that runs to its screen at once', () => {
		const running = room();
		for (const under of [undefined, true]) {
			expect(
				tableWaits(GAMES, { ...running, view: { ...running.view, game: RUNNING } }, under),
			).toBe(false);
		}
	});
});

describe('the table’s shape', () => {
	/** A lobby's shape: how many it lists, what it says over its game's name, and whether it's brief. */
	const lobby = (
		members: number | undefined,
		recommended = false,
		pickedBy = false,
		brief = false,
	) => ({ members, recommended, pickedBy, brief });

	it('is the host’s strip over the lobby for a room the player creates, the recommended game’s square larger, and the player alone in it', () => {
		expect(tableShape(GAMES, undefined, true)).toEqual({
			strip: { picked: MIX },
			lobby: lobby(1, true),
		});
	});

	it('is the lobby alone while someone else’s room comes, as many in it as a lobby’s shape lists until the room says, under who picked its game', () => {
		expect(tableShape(GAMES, undefined, false)).toEqual({
			strip: null,
			lobby: lobby(undefined, false, true),
		});
	});

	it('is the host’s strip over the lobby, by the room’s pick, or the game the host’s app will pick where it holds none', () => {
		expect(tableShape(GAMES, room(), false)).toEqual({
			strip: { picked: MIX },
			lobby: lobby(2, true),
		});
		expect(tableShape(GAMES, room({ id: 'tutti_frutti', options: {} }), false)).toEqual({
			strip: { picked: FRUIT },
			lobby: lobby(2),
		});
		// Its room as the room says, once it's there, whoever opened it.
		expect(tableShape(GAMES, room(null, LUNA, [LUNA]), true).lobby.members).toBe(1);
	});

	it('marks no square where the room holds a pick the strip can’t show, as a game this app doesn’t have', () => {
		expect(tableShape(GAMES, room({ id: 'a_newer_game', options: {} }), false)).toEqual({
			strip: { picked: undefined },
			lobby: lobby(2),
		});
	});

	it('is the lobby alone for everyone but the host, under who picked its game, as many in it as the room has', () => {
		expect(tableShape(GAMES, room(null, SOL, [LUNA, SOL, 'p-mar']), true)).toEqual({
			strip: null,
			lobby: lobby(3, false, true),
		});
		const mix = room({ id: 'shuffle', options: {} }, SOL);
		expect(tableShape(GAMES, mix, false).lobby).toEqual(lobby(2, true, true));
	});

	it('is a public room’s short card alone, which has no host, for anyone in it: no strip, and nothing over its name', () => {
		const mix = room({ id: 'shuffle', options: {} }, SOL);
		const open: TableRoom = { ...mix, view: { ...mix.view, hostId: null, public: true } };
		expect(tableShape(GAMES, open, false)).toEqual({
			strip: null,
			lobby: lobby(2, false, false, true),
		});
		expect(tableShape(GAMES, { ...open, you: 'p-sky', audience: { points: 0 } }, false)).toEqual({
			strip: null,
			lobby: lobby(2, false, false, true),
		});
	});

	it('has no strip at a lone game’s place, whose lobby has none, its own game’s', () => {
		expect(tableShape(LONE, undefined, true)).toEqual({ strip: null, lobby: lobby(1) });
		expect(tableShape(LONE, room(), false)).toEqual({ strip: null, lobby: lobby(2) });
		expect(tableShape([MIX], room(null, SOL), false).lobby).toEqual(lobby(2, true, true));
	});
});
