// The table's panel drawn to HTML, from the registry alone: the way back and the plaza's eye come
// first, before anything else, never at its foot; a lone game that's locked says so and never
// launches its lobby, and an available one launches its lobby in a room. Several games, fake
// ones, offer the host the pick among them as their tiles, a mode first, tell everyone else the host
// picks, and launch the room's pick's lobby for everyone there, the host changing it from a strip of
// the same games over it. A game the room opens on its own once
// the night has played enough, as the night's awards, is locked until then by the room's numbers,
// and then the host's to open. What the room needs the player to know first shows under its name.
import {
	translator,
	type Locale,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
} from '@partydita/core';
import type { RoomPlayer, RoomView } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { PALETTE } from '@partydita/game-kit/palette';
import { createRawSnippet, type Snippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { fakeCard } from './gameHost/fakeCard';
import type { LaunchedLobby, LobbyLauncher } from './gameHost/lobby';
import {
	GAMES,
	listedGames,
	type GameEntry,
	type GameRegistry,
	type ListedGame,
} from './gameHost/registry';
import TablePanel from './TablePanel.svelte';

const t = translator('en');
const i18nIn = (locale: Locale): I18n => ({ locale, t: translator(locale), setLocale() {} });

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

/** A game, fake: all the client learns of it is its line, and how often it loads. */
function fake(en: string, line: string, available = true) {
	let loads = 0;
	const entry: GameEntry = {
		name: { en, es: `[es] ${en}` },
		card: fakeCard(line),
		load: () => {
			loads += 1;
			return new Promise(() => {});
		},
		available,
	};
	return { entry, loads: () => loads };
}

/** A game, fake, alone at the table. */
function registryWith(available: boolean): { registry: GameRegistry; loads: () => number } {
	const quiz = fake('Trivia night', 'Quick questions', available);
	return { registry: { quiz: quiz.entry }, loads: quiz.loads };
}

// Three fake games, one of them locked.
const fruit = fake('Fruit salad', 'Pick a fruit');
const secret = fake('Secret word', 'Find it');
const locked = fake('Locked riddle', 'Solve it', false);
const WORDS: GameRegistry = {
	tutti_frutti: fruit.entry,
	hidden_word: secret.entry,
	quiz: locked.entry,
};

/** The plaza, as the panel shows beside it or hidden, which its buttons follow. */
interface Plaza {
	readonly canHide?: boolean;
	readonly plazaHidden?: boolean;
	readonly beside?: boolean;
}

function draw(
	registry: GameRegistry,
	connection: RoomConnection | undefined,
	locale: Locale = 'en',
	notice?: Snippet,
	{ canHide = false, plazaHidden = false, beside = false }: Plaza = {},
) {
	const launches: string[] = [];
	const launch: LobbyLauncher = (game: ListedGame): LaunchedLobby => {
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
	};
	const html = render(TablePanel, {
		props: {
			games: listedGames(registry),
			i18n: i18nIn(locale),
			connection,
			launch,
			canHide,
			plazaHidden,
			beside,
			onBack() {},
			onTogglePlaza() {},
			notice,
		},
	}).body;
	return { html, launches };
}

/** What a screen reader hears of `html`: its words, without what's hidden from it. */
const heard = (html: string): string =>
	html
		.replace(/<(svg|span)[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/\1>/g, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/**
 * The buttons drawn, each by what a screen reader hears of it, its label or else its words, and
 * whether it's disabled.
 */
function buttons(html: string): { text: string; disabled: boolean }[] {
	return [...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)].map(
		([, attributes, inner]) => ({
			text: /\saria-label="([^"]*)"/.exec(attributes ?? '')?.[1] ?? heard(inner ?? ''),
			disabled: /\sdisabled/.test(attributes ?? ''),
		}),
	);
}

/**
 * The choice's tiles, in order, each by its list item's own classes, without Svelte's scoping one,
 * and what a screen reader hears of it.
 */
const tiles = (html: string): string[] =>
	[...html.matchAll(/<li class="([^"]*)">([\s\S]*?)<\/li>/g)].map(([, classes, inner]) => {
		const own = (classes ?? '').split(/\s+/).filter((name) => name && !name.startsWith('svelte-'));
		return `${own.join(' ')}: ${heard(inner ?? '')}`;
	});

/**
 * The host's strip over the pick's lobby, named for screen readers, its tiles as `buttons` reads
 * them, or undefined where none is drawn.
 */
function strip(
	html: string,
): { name: string; tiles: { text: string; disabled: boolean }[] } | undefined {
	const [, name, tiles] =
		/<ul class="strip[^"]*" aria-label="([^"]*)"[^>]*>([\s\S]*?)<\/ul>/.exec(html) ?? [];
	return name === undefined ? undefined : { name, tiles: buttons(tiles ?? '') };
}

const LOCKED = `Locked riddle ${t('table.soon')} ${t('table.locked')}`;

describe('the table’s panel', () => {
	it('names the table', () => {
		const { html } = draw(WORDS, inRoom());
		expect(t('table.name')).toBe('Game table');
		expect(html).toContain(t('table.name'));
	});

	it('says a locked game is locked, and never launches its lobby, in a room or out of one', () => {
		const { registry, loads } = registryWith(false);
		for (const connection of [inRoom(), undefined]) {
			const { html, launches } = draw(registry, connection);
			expect(html).toContain(t('game.locked'));
			expect(html).not.toContain(t('table.roomComing'));
			expect(launches).toEqual([]);
		}
		expect(loads()).toBe(0);
	});

	it('launches an available game’s own lobby in a room, which says it loads', () => {
		const { registry } = registryWith(true);
		const { html, launches } = draw(registry, inRoom());
		expect(launches).toEqual(['quiz']);
		expect(html).toContain(t('game.loading'));
		expect(html).not.toContain(t('game.locked'));
	});

	it('draws the game choice’s shape while the room comes, its words for screen readers alone', () => {
		const words = new RegExp(`<p class="words[^"]*" role="status">${t('table.roomComing')}</p>`);
		// Out of a room, the room every way to the table creates: the host's head over the tiles.
		const creating = draw(WORDS, undefined).html.replace(/<!--.*?-->/g, '');
		expect(creating).toMatch(words);
		expect(creating).toMatch(
			/<div class="shape[^"]*" aria-hidden="true"><div class="choice[^"]*"><div class="head/,
		);
		// Its room as it first opens, someone else's: the card that says the host picks.
		const joining = draw(WORDS, stay({ phase: 'connecting' })).html.replace(/<!--.*?-->/g, '');
		expect(joining).toMatch(words);
		expect(joining).toMatch(/<div class="choice[^"]*"><div class="waiting/);
	});

	it('says the room is on its way until it has the player, and leaves a game that runs to its screen', () => {
		const running = { id: 'quiz', phase: 'question', deadline: null, view: {} };
		const cases: [RoomConnection | undefined, string][] = [
			// Out of a room, as while the room every way to the table creates is on its way.
			[undefined, t('table.roomComing')],
			// Its room as it first opens.
			[stay({ phase: 'connecting' }), t('table.roomComing')],
			[inRoom({ game: running }), t('table.placeholder')],
		];
		for (const [games, registry] of [
			['one game', registryWith(true).registry],
			['several', WORDS],
		] as const) {
			for (const [connection, says] of cases) {
				const { html, launches } = draw(registry, connection);
				expect(html, `${games}: ${says}`).toContain(says);
				expect(html).not.toContain(t('table.pick'));
				expect(launches).toEqual([]);
			}
		}
	});

	it('says nothing of a game that runs which isn’t one of its games, which would never appear there', () => {
		const running = { id: 'a_newer_game', phase: 'play', deadline: null, view: {} };
		for (const registry of [registryWith(true).registry, WORDS]) {
			const { html, launches } = draw(registry, inRoom({ game: running }));
			expect(html).not.toContain(t('table.placeholder'));
			expect(html).not.toContain(t('table.pick'));
			expect(launches).toEqual([]);
		}
	});

	it('shows what the room needs the player to know first under its name and the way back, before its games', () => {
		const notice = createRawSnippet(() => ({ render: () => '<p>A notice</p>' }));
		const { html } = draw(WORDS, inRoom(), 'en', notice);
		expect(heard(html)).toMatch(
			new RegExp(`^${t('table.name')} ${t('table.back')} A notice ${t('table.pick')}`),
		);
		expect(draw(WORDS, inRoom()).html).not.toContain('A notice');
	});

	it('puts the way back and the plaza’s eye first, over the plaza or at its head, never at its foot', () => {
		const selectedGame = { id: 'tutti_frutti', options: {} };
		for (const connection of [inRoom(), inRoom({ selectedGame }), undefined]) {
			for (const beside of [true, false]) {
				const shown = draw(WORDS, connection, 'en', undefined, { canHide: true, beside });
				expect(buttons(shown.html).slice(0, 2)).toEqual([
					{ text: t('table.back'), disabled: false },
					{ text: t('table.hidePlaza'), disabled: false },
				]);
				expect(shown.html.includes('class="panel beside'), `${beside}`).toBe(beside);
			}
			const hidden = draw(WORDS, connection, 'en', undefined, {
				canHide: true,
				plazaHidden: true,
			});
			expect(buttons(hidden.html).slice(0, 2)).toEqual([
				{ text: t('table.back'), disabled: false },
				{ text: t('table.showPlaza'), disabled: false },
			]);
			// With no plaza to hide, as the 2D plaza or the room's audience: the way back alone.
			expect(buttons(draw(WORDS, connection).html)[0]).toEqual({
				text: t('table.back'),
				disabled: false,
			});
			expect(draw(WORDS, connection).html).not.toContain(t('table.hidePlaza'));
		}
	});
});

describe('the table with one game', () => {
	it('goes straight to its lobby, with no choice, whatever game the room holds', () => {
		const { registry } = registryWith(true);
		for (const selectedGame of [null, { id: 'impostor', options: {} }]) {
			for (const you of [LUNA, SOL]) {
				const { html, launches } = draw(registry, inRoom({ selectedGame }, you));
				expect(launches).toEqual(['quiz']);
				expect(html).not.toContain(t('table.pick'));
				expect(html).not.toContain(t('table.change'));
				expect(html).not.toContain('Trivia night');
			}
		}
	});
});

describe('the table with several games', () => {
	it('offers the host each of its games to pick, in the lobby’s order, before any lobby', () => {
		const { html, launches } = draw(WORDS, inRoom());
		expect(html).toContain(t('table.pick'));
		expect(buttons(html)).toEqual([
			{ text: t('table.back'), disabled: false },
			{ text: 'Fruit salad Pick a fruit', disabled: false },
			{ text: 'Secret word Find it', disabled: false },
			{ text: LOCKED, disabled: true },
		]);
		expect(launches).toEqual([]);
		expect(fruit.loads() + secret.loads() + locked.loads()).toBe(0);
	});

	it('shows a locked game as locked, which can’t be picked, to the host and everyone else', () => {
		for (const you of [LUNA, SOL]) {
			const { html } = draw(WORDS, inRoom({}, you));
			expect(tiles(html)).toContain(`: ${LOCKED}`);
			expect(html).not.toContain('Solve it');
			expect(buttons(html).filter(({ text }) => text.includes('Locked riddle'))).toEqual(
				you === LUNA ? [{ text: LOCKED, disabled: true }] : [],
			);
		}
	});

	it('puts a mode first, as a banner, wherever the lobby lists it, for the host and everyone else', () => {
		const mix = fake('Mixed bag', 'A bit of each');
		const registry: GameRegistry = { ...WORDS, rate: { ...mix.entry, mode: true } };
		for (const you of [LUNA, SOL]) {
			expect(tiles(draw(registry, inRoom({}, you)).html), you).toEqual([
				'banner: Mixed bag A bit of each',
				': Fruit salad Pick a fruit',
				': Secret word Find it',
				`: ${LOCKED}`,
			]);
		}
	});

	it('tells everyone else the host picks, with the games and nothing to press but the way back', () => {
		const { html, launches } = draw(WORDS, inRoom({}, SOL));
		expect(html).toContain(t('table.waitPick', { name: 'Luna' }));
		expect(html).not.toContain(t('table.pick'));
		expect(tiles(html)).toEqual([
			': Fruit salad Pick a fruit',
			': Secret word Find it',
			`: ${LOCKED}`,
		]);
		expect(buttons(html)).toEqual([{ text: t('table.back'), disabled: false }]);
		expect(launches).toEqual([]);
	});

	it('keeps the choice while the room holds a game this app doesn’t have, or one locked here', () => {
		for (const id of ['impostor', 'quiz']) {
			const { html, launches } = draw(WORDS, inRoom({ selectedGame: { id, options: {} } }));
			expect(html, id).toContain(t('table.pick'));
			expect(launches, id).toEqual([]);
		}
	});

	it('shows everyone at the table the room’s pick on its world, and launches its lobby', () => {
		const selectedGame = { id: 'hidden_word', options: {} };
		for (const you of [LUNA, SOL]) {
			const { html, launches } = draw(WORDS, inRoom({ selectedGame }, you));
			expect(launches, you).toEqual(['hidden_word']);
			expect(html).toMatch(/<section class="panel[^"]* world[^"]*"/);
			expect(html).toContain(`--world: ${PALETTE.lilac}`);
			// No grid of tiles, which say their lines.
			expect(html).not.toContain('Pick a fruit');
			expect(html).not.toContain(t('table.pick'));
			expect(html).toContain(t('game.loading'));
		}
	});

	it('keeps the sky at the choice, before the room holds a pick', () => {
		for (const you of [LUNA, SOL]) {
			const { html } = draw(WORDS, inRoom({}, you));
			expect(html).not.toMatch(/<section class="panel[^"]* world/);
			expect(html).not.toContain('--world');
		}
	});

	it('gives the host alone a strip of every game over the pick’s lobby, in the grid’s order, the pick marked', () => {
		const selectedGame = { id: 'hidden_word', options: {} };
		const host = draw(WORDS, inRoom({ selectedGame }, LUNA));
		expect(strip(host.html)).toEqual({
			name: t('table.change'),
			tiles: [
				{ text: 'Fruit salad', disabled: false },
				{ text: `Secret word ${t('table.picked')}`, disabled: false },
				{ text: `Locked riddle ${t('table.soon')}`, disabled: true },
			],
		});
		expect(host.html).toMatch(/<li class="picked[^"]*">/);
		expect(host.launches).toEqual(['hidden_word']);
		expect(host.html).not.toContain(t('table.pick'));
		const guest = draw(WORDS, inRoom({ selectedGame }, SOL));
		expect(strip(guest.html)).toBeUndefined();
		expect(guest.html).not.toContain(t('table.change'));
		expect(buttons(guest.html)).toEqual([{ text: t('table.back'), disabled: false }]);
	});

	it('draws no strip before the first pick, for the host or anyone else', () => {
		for (const you of [LUNA, SOL])
			expect(strip(draw(WORDS, inRoom({}, you)).html), you).toBeUndefined();
	});

	it('puts a mode first in the strip, as in the grid', () => {
		const mix = fake('Mixed bag', 'A bit of each');
		const registry: GameRegistry = { ...WORDS, rate: { ...mix.entry, mode: true } };
		const selectedGame = { id: 'tutti_frutti', options: {} };
		expect(
			strip(draw(registry, inRoom({ selectedGame })).html)?.tiles.map(({ text }) => text),
		).toEqual([
			'Mixed bag',
			`Fruit salad ${t('table.picked')}`,
			'Secret word',
			`Locked riddle ${t('table.soon')}`,
		]);
	});

	it('keeps the host’s choice and strip waiting while the room opens again', () => {
		const choosing = draw(
			WORDS,
			stay({ phase: 'reconnecting', room: room() } as RoomConnectionState),
		);
		expect(buttons(choosing.html).filter(({ text }) => text !== t('table.back'))).toEqual([
			{ text: 'Fruit salad Pick a fruit', disabled: true },
			{ text: 'Secret word Find it', disabled: true },
			{ text: LOCKED, disabled: true },
		]);
		const selectedGame = { id: 'tutti_frutti', options: {} };
		const picked = draw(
			WORDS,
			stay({ phase: 'reconnecting', room: room({ selectedGame }) } as RoomConnectionState),
		);
		expect(strip(picked.html)?.tiles).toEqual([
			{ text: `Fruit salad ${t('table.picked')}`, disabled: true },
			{ text: 'Secret word', disabled: true },
			{ text: `Locked riddle ${t('table.soon')}`, disabled: true },
		]);
	});
});

describe('a game the room opens on its own once the night has played enough', () => {
	// A fake one, which the room starts with an action of its own: the table knows it only by its
	// registry line, wherever the lobby lists it.
	const prizes = fake('Prize night', 'Never said');
	const NIGHT: GameRegistry = {
		...WORDS,
		rate: {
			...prizes.entry,
			opens: { action: () => ({ type: 'room.fake_open', errors: [] }), waitsForNight: true },
		},
	};
	const night = (played: number): Partial<RoomView> => ({
		session: { played, since: played === 0 ? null : 1_000, awardsFrom: 5 },
	});
	const tileOf = (html: string): string | undefined =>
		tiles(html).find((tile) => tile.includes('Prize night'));

	it('is locked for everyone while the night is short of the room’s mark, counting what’s left', () => {
		const cases: [number, string][] = [
			[0, t('table.nightSoon', { count: 5 })],
			[3, t('table.nightSoon', { count: 2 })],
			[4, t('table.nightSoonOne')],
		];
		for (const [played, says] of cases) {
			const locked = `Prize night ${says} ${t('table.locked')}`;
			const host = draw(NIGHT, inRoom(night(played), LUNA)).html;
			const guest = draw(NIGHT, inRoom(night(played), SOL)).html;
			expect(tileOf(host), `${played}`).toBe(`: ${locked}`);
			expect(tileOf(guest), `${played}`).toBe(`: ${locked}`);
			expect(buttons(host)).toContainEqual({ text: locked, disabled: true });
			expect(host).not.toContain('Never said');
		}
	});

	it('opens to the host once the night reaches the room’s mark, with how many games it played', () => {
		for (const [played, says] of [
			[5, t('table.nightPlayed', { count: 5 })],
			[7, t('table.nightPlayed', { count: 7 })],
		] as const) {
			const { html, launches } = draw(NIGHT, inRoom(night(played)));
			expect(buttons(html)).toContainEqual({ text: `Prize night ${says}`, disabled: false });
			expect(tileOf(html)).toBe(`: Prize night ${says}`);
			expect(launches).toEqual([]);
		}
		const one: Partial<RoomView> = { session: { played: 1, since: 1_000, awardsFrom: 1 } };
		expect(buttons(draw(NIGHT, inRoom(one)).html)).toContainEqual({
			text: `Prize night ${t('table.nightPlayedOne')}`,
			disabled: false,
		});
	});

	it('tells everyone else, once it’s open, that the host opens it, with nothing to press', () => {
		const { html } = draw(NIGHT, inRoom(night(5), SOL));
		expect(tileOf(html)).toBe(`: Prize night ${t('table.nightHost', { name: 'Luna' })}`);
		expect(buttons(html)).toEqual([{ text: t('table.back'), disabled: false }]);
	});

	it('waits, dimmed, while the room opens again', () => {
		const html = draw(
			NIGHT,
			stay({ phase: 'reconnecting', room: room(night(5)) } as RoomConnectionState),
		).html;
		expect(buttons(html)).toContainEqual({
			text: `Prize night ${t('table.nightPlayed', { count: 5 })}`,
			disabled: true,
		});
	});

	it('says it in the language on screen', () => {
		const es = translator('es');
		const locked = draw(NIGHT, inRoom(night(4)), 'es').html;
		expect(tileOf(locked)).toBe(
			`: [es] Prize night ${es('table.nightSoonOne')} ${es('table.locked')}`,
		);
		const open = draw(NIGHT, inRoom(night(5), SOL), 'es').html;
		expect(tileOf(open)).toBe(`: [es] Prize night ${es('table.nightHost', { name: 'Luna' })}`);
		for (const key of ['table.nightSoonOne', 'table.nightHost'] as const) {
			expect(es(key), key).not.toBe(t(key));
		}
	});
});

describe('the night’s awards at the table', () => {
	const awards = GAMES.awards!;
	const night = (played: number): Partial<RoomView> => ({
		session: { played, since: played === 0 ? null : 1_000, awardsFrom: 3 },
	});

	it('are the choice’s last tile, locked by the room’s numbers until the night reaches its mark', () => {
		for (const you of [LUNA, SOL]) {
			const { html } = draw(GAMES, inRoom(night(1), you));
			expect(tiles(html).at(-1)).toBe(
				`: ${awards.name.en} ${t('table.nightSoon', { count: 2 })} ${t('table.locked')}`,
			);
		}
	});

	it('are the host’s to open once it does, which loads nothing until the room starts them', () => {
		const { html, launches } = draw(GAMES, inRoom(night(3)));
		expect(buttons(html).at(-1)).toEqual({
			text: `${awards.name.en} ${t('table.nightPlayed', { count: 3 })}`,
			disabled: false,
		});
		expect(launches).toEqual([]);
	});

	it('are the host’s strip’s last tile, locked as in the choice, and the host’s to open from there once open', () => {
		const selectedGame = { id: 'impostor', options: {} };
		const before = strip(draw(GAMES, inRoom({ ...night(1), selectedGame })).html);
		expect(before?.tiles.at(-1)).toEqual({
			text: `${awards.name.en} ${t('table.nightSoon', { count: 2 })}`,
			disabled: true,
		});
		const after = strip(draw(GAMES, inRoom({ ...night(3), selectedGame })).html);
		expect(after?.tiles.at(-1)).toEqual({ text: awards.name.en, disabled: false });
	});
});
