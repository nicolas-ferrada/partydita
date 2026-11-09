// A table's panel drawn to HTML, from the registry alone: a table with no game says it's coming, a
// lone game that's locked says so and never launches its lobby, and an available one launches its
// lobby in a room. A table that hosts a family of games, fake ones, offers the host the pick among
// them, tells everyone else the host picks, and launches the room's pick's lobby for everyone there.
import {
	translator,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
} from '@partydita/core';
import type { RoomPlayer, RoomView } from '@partydita/protocol';
import type { TableId } from '@partydita/plaza';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { LaunchedLobby, LobbyLauncher } from './gameHost/lobby';
import { gamesAt, type GameEntry, type GameRegistry, type ListedGame } from './gameHost/registry';
import TablePanel from './TablePanel.svelte';

const t = translator('en');
const i18n: I18n = { locale: 'en', t, setLocale() {} };

const LUNA = 'p-luna';
const SOL = 'p-sol';

const player = (id: string, name: string): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});

/** A room in the lobby, Luna's and Sol's, with `extra` over it, as `you` sees it. */
function room(extra: Partial<RoomView> = {}, you = LUNA): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 7,
		step: 0,
		hostId: LUNA,
		contentLocale: 'en',
		players: [player(LUNA, 'Luna'), player(SOL, 'Sol')],
		selectedGame: null,
		game: null,
		lastResult: null,
		audience: { count: 0 },
		...extra,
	};
	return { you, seq: 7, view, private: null, online: [LUNA, SOL] };
}

/** A stay in a room, as it stands. */
function stay(state: RoomConnectionState): RoomConnection {
	return {
		subscribe(run: (state: RoomConnectionState) => void) {
			run(state);
			return () => {};
		},
		state,
	} as unknown as RoomConnection;
}

const inRoom = (extra: Partial<RoomView> = {}, you = LUNA) =>
	stay({ phase: 'in', room: room(extra, you) });

/** A game, fake, at `table`: all the client learns of it is its line, and how often it loads. */
function fake(en: string, table: TableId, available = true) {
	let loads = 0;
	const entry: GameEntry = {
		name: { en, es: `[es] ${en}` },
		load: () => {
			loads += 1;
			return new Promise(() => {});
		},
		table,
		available,
	};
	return { entry, loads: () => loads };
}

/** A second game, fake, launched alone from the trivia table. */
function registryWith(available: boolean): { registry: GameRegistry; loads: () => number } {
	const quiz = fake('Trivia night', 'trivia', available);
	return { registry: { quiz: quiz.entry }, loads: quiz.loads };
}

// Three fake games at the Words table, one of them locked.
const fruit = fake('Fruit salad', 'tutti');
const secret = fake('Secret word', 'tutti');
const locked = fake('Locked riddle', 'tutti', false);
const WORDS: GameRegistry = {
	tutti_frutti: fruit.entry,
	hidden_word: secret.entry,
	quiz: locked.entry,
};

function draw(registry: GameRegistry, connection: RoomConnection | undefined, table: TableId) {
	const launches: string[] = [];
	const launch: LobbyLauncher = Object.assign(
		(game: ListedGame): LaunchedLobby => {
			launches.push(game.id);
			return {
				subscribe(run) {
					run('loading');
					return () => {};
				},
				state: 'loading',
				attach: () => () => {},
				retry() {},
			};
		},
		{ claimBack: () => () => {} },
	);
	const html = render(TablePanel, {
		props: {
			table,
			games: gamesAt(registry, table),
			open: true,
			i18n,
			connection,
			launch,
			canHide: false,
			plazaHidden: false,
			onBack() {},
			onTogglePlaza() {},
		},
	}).body;
	return { html, launches };
}

/** The buttons drawn, each by what it says, and whether it's disabled. */
function buttons(html: string): { text: string; disabled: boolean }[] {
	return [...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)].map(
		([, attributes, inner]) => ({
			text: (inner ?? '')
				.replace(/<[^>]+>/g, ' ')
				.replace(/\s+/g, ' ')
				.trim(),
			disabled: /\sdisabled/.test(attributes ?? ''),
		}),
	);
}

describe('a table’s panel', () => {
	it('names the table after the family of games it hosts', () => {
		const { html } = draw(WORDS, inRoom(), 'tutti');
		expect(t('table.tutti')).toBe('Words');
		expect(html).toContain(t('table.tutti'));
	});

	it('says a table with no game this app has is coming soon', () => {
		const { html, launches } = draw({}, inRoom(), 'trivia');
		expect(html).toContain(t('table.soon'));
		expect(launches).toEqual([]);
	});

	it('says a locked game is locked, and never launches its lobby, in a room or out of one', () => {
		const { registry, loads } = registryWith(false);
		for (const connection of [inRoom(), undefined]) {
			const { html, launches } = draw(registry, connection, 'trivia');
			expect(html).toContain(t('game.locked'));
			expect(html).not.toContain(t('table.noRoom'));
			expect(launches).toEqual([]);
		}
		expect(loads()).toBe(0);
	});

	it('launches an available game’s own lobby in a room, which says it loads', () => {
		const { registry } = registryWith(true);
		const { html, launches } = draw(registry, inRoom(), 'trivia');
		expect(launches).toEqual(['quiz']);
		expect(html).toContain(t('game.loading'));
		expect(html).not.toContain(t('game.locked'));
	});

	it('asks to get into a room first, waits for it, and leaves a game that runs to its screen', () => {
		const running = { id: 'quiz', phase: 'question', deadline: null, view: {} };
		const cases: [RoomConnection | undefined, string][] = [
			[undefined, t('table.noRoom')],
			[stay({ phase: 'connecting' }), t('room.connecting')],
			[inRoom({ game: running }), t('table.placeholder')],
		];
		for (const registry of [registryWith(true).registry, WORDS]) {
			const table = registry === WORDS ? 'tutti' : 'trivia';
			for (const [connection, says] of cases) {
				const { html, launches } = draw(registry, connection, table);
				expect(html, `${table}: ${says}`).toContain(says);
				expect(html).not.toContain(t('table.pick'));
				expect(launches).toEqual([]);
			}
		}
	});
});

describe('a table with one game', () => {
	it('goes straight to its lobby, with no choice, whatever game the room holds', () => {
		const { registry } = registryWith(true);
		for (const selectedGame of [null, { id: 'impostor', options: {} }]) {
			for (const you of [LUNA, SOL]) {
				const { html, launches } = draw(registry, inRoom({ selectedGame }, you), 'trivia');
				expect(launches).toEqual(['quiz']);
				expect(html).not.toContain(t('table.pick'));
				expect(html).not.toContain(t('table.change'));
				expect(html).not.toContain('Trivia night');
			}
		}
	});
});

describe('a table with a family of games', () => {
	it('offers the host each of its games to pick, in the lobby’s order, before any lobby', () => {
		const { html, launches } = draw(WORDS, inRoom(), 'tutti');
		expect(html).toContain(t('table.pick'));
		expect(buttons(html)).toEqual([
			{ text: 'Fruit salad', disabled: false },
			{ text: 'Secret word', disabled: false },
			{ text: `Locked riddle ${t('table.locked')}`, disabled: true },
			{ text: t('table.back'), disabled: false },
		]);
		expect(launches).toEqual([]);
		expect(fruit.loads() + secret.loads() + locked.loads()).toBe(0);
	});

	it('shows a locked game as locked, which can’t be picked, to the host and everyone else', () => {
		for (const you of [LUNA, SOL]) {
			const { html } = draw(WORDS, inRoom({}, you), 'tutti');
			expect(html).toContain('Locked riddle');
			expect(html).toContain(t('table.locked'));
			expect(buttons(html).filter(({ text }) => text.includes('Locked riddle'))).toEqual(
				you === LUNA ? [{ text: `Locked riddle ${t('table.locked')}`, disabled: true }] : [],
			);
		}
	});

	it('tells everyone else the host picks, with the games and nothing to press but the way back', () => {
		const { html, launches } = draw(WORDS, inRoom({}, SOL), 'tutti');
		expect(html).toContain(t('table.waitPick', { name: 'Luna' }));
		expect(html).not.toContain(t('table.pick'));
		expect(html).toContain('Fruit salad');
		expect(html).toContain('Secret word');
		expect(buttons(html)).toEqual([{ text: t('table.back'), disabled: false }]);
		expect(launches).toEqual([]);
	});

	it('keeps the choice while the room holds a game of another table, or one locked here', () => {
		for (const id of ['impostor', 'quiz']) {
			const { html, launches } = draw(
				WORDS,
				inRoom({ selectedGame: { id, options: {} } }),
				'tutti',
			);
			expect(html, id).toContain(t('table.pick'));
			expect(launches, id).toEqual([]);
		}
	});

	it('shows everyone at the table the room’s pick, named, and launches its lobby', () => {
		const selectedGame = { id: 'hidden_word', options: {} };
		for (const you of [LUNA, SOL]) {
			const { html, launches } = draw(WORDS, inRoom({ selectedGame }, you), 'tutti');
			expect(launches, you).toEqual(['hidden_word']);
			expect(html).toContain('Secret word');
			expect(html).not.toContain('Fruit salad');
			expect(html).not.toContain(t('table.pick'));
			expect(html).toContain(t('game.loading'));
		}
	});

	it('gives the host alone the way back from the pick’s lobby to the choice, to change it', () => {
		const selectedGame = { id: 'tutti_frutti', options: {} };
		const host = draw(WORDS, inRoom({ selectedGame }, LUNA), 'tutti').html;
		const guest = draw(WORDS, inRoom({ selectedGame }, SOL), 'tutti').html;
		expect(buttons(host)).toContainEqual({ text: t('table.change'), disabled: false });
		expect(guest).not.toContain(t('table.change'));
	});

	it('keeps the host’s choice and way back waiting while the room opens again', () => {
		const choosing = draw(
			WORDS,
			stay({ phase: 'reconnecting', room: room() } as RoomConnectionState),
			'tutti',
		);
		expect(buttons(choosing.html).filter(({ text }) => text !== t('table.back'))).toEqual([
			{ text: 'Fruit salad', disabled: true },
			{ text: 'Secret word', disabled: true },
			{ text: `Locked riddle ${t('table.locked')}`, disabled: true },
		]);
		const selectedGame = { id: 'tutti_frutti', options: {} };
		const picked = draw(
			WORDS,
			stay({ phase: 'reconnecting', room: room({ selectedGame }) } as RoomConnectionState),
			'tutti',
		);
		expect(buttons(picked.html)).toContainEqual({ text: t('table.change'), disabled: true });
	});
});
