// The table's panel drawn to HTML, from the registry alone: the way back and the plaza's eye come
// first, before anything else, never at its foot; a lone game that's locked says so and never
// launches its lobby, and an available one launches its lobby in a room. Several games, fake ones,
// give the host a strip of them, a mode first, over the room's pick's lobby, which everyone there
// sees, and over the lobby's shape while the room holds none; everyone else reads that the host
// picks. A game the room opens on its own once the night has played enough, as the night's awards,
// is locked in the strip until then by the room's numbers, and then the host's to open. What the
// room needs the player to know first shows under its name.
import {
	LOCALES,
	translator,
	type ChunkFailure,
	type Locale,
	type Platform,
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
import { nightChannelOf } from './daily/fixtures';
import { fakeCard } from './gameHost/fakeCard';
import GameLobby from './gameHost/GameLobby.svelte';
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
const i18nIn = (locale: Locale): I18n => ({
	locale,
	offered: LOCALES,
	t: translator(locale),
	setLocale() {},
});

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
		name: { en, es: `[es] ${en}`, pt: `[pt] ${en}` },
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

/** The code of what shows the games, which the app fetches: there, unless said otherwise. */
interface Code {
	readonly lobby?: typeof GameLobby | undefined;
	readonly failed?: ChunkFailure;
}

const RELOAD: Platform['relaunch'] = {
	available: true,
	label: 'newVersion.reload',
	missingGame: 'newVersion.missingGame',
	run() {},
};

function draw(
	registry: GameRegistry,
	connection: RoomConnection | undefined,
	locale: Locale = 'en',
	notice?: Snippet,
	{ canHide = false, plazaHidden = false, beside = false }: Plaza = {},
	code: Code = {},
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
			lobby: 'lobby' in code ? code.lobby : GameLobby,
			lobbyFailed: code.failed,
			onRetryLobby() {},
			nightChannel: nightChannelOf({ kind: 'none' }),
			relaunch: RELOAD,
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
 * The host's strip over the table's lobby, named for screen readers, its tiles as `buttons` reads
 * them, or undefined where none is drawn.
 */
function strip(
	html: string,
): { name: string; tiles: { text: string; disabled: boolean }[] } | undefined {
	const [, name, tiles] =
		/<ul class="strip[^"]*" aria-label="([^"]*)"[^>]*>([\s\S]*?)<\/ul>/.exec(html) ?? [];
	return name === undefined ? undefined : { name, tiles: buttons(tiles ?? '') };
}

/** The strip's tiles, by what a screen reader hears of each and whether it can be pressed. */
const LOCKED = { text: `Locked riddle ${t('table.soon')}`, disabled: true };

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

	it('draws the table’s shape while the room comes, its words for screen readers alone', () => {
		const words = new RegExp(`<p class="words[^"]*" role="status">${t('table.roomComing')}</p>`);
		// Out of a room, the room every way to the table creates: the host's strip over the lobby.
		const creating = draw(WORDS, undefined).html.replace(/<!--.*?-->/g, '');
		expect(creating).toMatch(words);
		expect(creating).toMatch(
			/<div class="shape[^"]*" aria-hidden="true" inert=""><div class="lobby-stage[^"]*"><div class="tray[^"]*"><ul class="strip/,
		);
		expect(creating).toMatch(/<div class="column[^"]*">\s*<div class="frame[^"]*lobby/);
		// Its room as it first opens, someone else's: the lobby alone.
		const joining = draw(WORDS, stay({ phase: 'connecting' })).html.replace(/<!--.*?-->/g, '');
		expect(joining).toMatch(words);
		expect(joining).toMatch(/<div class="lobby-stage[^"]*">\s*<div class="column/);
		expect(joining).not.toMatch(/class="strip/);
	});

	it('draws the table’s shape while the code of what shows its games comes, as their own wait begins', () => {
		// The wait's shape, from its opening tag to the one that closes it.
		const shape = (html: string): string => {
			const drawn = html.replace(/<!--.*?-->/g, '');
			const start = drawn.indexOf('<div class="shape');
			if (start < 0) return '';
			let depth = 0;
			for (const tag of drawn.slice(start).matchAll(/<\/?div\b[^>]*>/g)) {
				depth += tag[0].startsWith('</') ? -1 : 1;
				if (depth === 0) return drawn.slice(start, start + tag.index + tag[0].length);
			}
			return '';
		};
		// The host's app picks the recommended game, whose lobby loads, under the table's shape.
		const mix = fake('Mixed bag', 'A bit of each');
		const registry: GameRegistry = {
			...WORDS,
			rate: { ...mix.entry, mode: true, recommended: true },
		};
		for (const connection of [inRoom(), undefined]) {
			const coming = draw(registry, connection, 'en', undefined, {}, { lobby: undefined });
			const came = draw(registry, connection);
			expect(shape(coming.html)).not.toBe('');
			expect(shape(coming.html)).toBe(shape(came.html));
			expect(coming.launches).toEqual([]);
		}
		const words = new RegExp(`<p class="words[^"]*" role="status">${t('game.loading')}</p>`);
		expect(draw(WORDS, inRoom(), 'en', undefined, {}, { lobby: undefined }).html).toMatch(words);
	});

	it('says it couldn’t connect, with “Try again”, where that code failed to come, in each language', () => {
		for (const locale of ['en', 'es'] as const) {
			const said = translator(locale);
			const { html } = draw(
				WORDS,
				inRoom(),
				locale,
				undefined,
				{},
				{ lobby: undefined, failed: 'offline' },
			);
			expect(heard(html)).toContain(said('failure.offline'));
			expect(buttons(html).map(({ text }) => text)).toContain(said('failure.retry'));
			expect(html).not.toContain('class="shape');
		}
	});

	it('says a new version is ready, with the platform’s relaunch, where a newer build took that code away', () => {
		for (const locale of ['en', 'es'] as const) {
			const said = translator(locale);
			const { html } = draw(
				WORDS,
				inRoom(),
				locale,
				undefined,
				{},
				{ lobby: undefined, failed: 'outdated' },
			);
			expect(heard(html)).toContain(said('newVersion.title'));
			expect(heard(html)).not.toContain(said('failure.offline'));
			const pressed = buttons(html).map(({ text }) => text);
			expect(pressed).toContain(said('newVersion.reload'));
			expect(pressed).not.toContain(said('failure.retry'));
			expect(html).not.toContain('class="shape');
		}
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
				expect(launches).toEqual([]);
			}
		}
	});

	it('says nothing of a game that runs which isn’t one of its games, which would never appear there', () => {
		const running = { id: 'a_newer_game', phase: 'play', deadline: null, view: {} };
		for (const registry of [registryWith(true).registry, WORDS]) {
			const { html, launches } = draw(registry, inRoom({ game: running }));
			expect(html).not.toContain(t('table.placeholder'));
			expect(strip(html)).toBeUndefined();
			expect(launches).toEqual([]);
		}
	});

	it('shows what the room needs the player to know first under its name and the way back, before its games', () => {
		const notice = createRawSnippet(() => ({ render: () => '<p>A notice</p>' }));
		const { html } = draw(WORDS, inRoom(), 'en', notice);
		expect(heard(html)).toMatch(
			new RegExp(`^${t('table.name')} ${t('table.back')} A notice Fruit salad`),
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
	it('goes straight to its lobby, with no strip, whatever game the room holds', () => {
		const { registry } = registryWith(true);
		for (const selectedGame of [null, { id: 'impostor', options: {} }]) {
			for (const you of [LUNA, SOL]) {
				const { html, launches } = draw(registry, inRoom({ selectedGame }, you));
				expect(launches).toEqual(['quiz']);
				expect(strip(html)).toBeUndefined();
				expect(html).not.toContain(t('table.change'));
			}
		}
	});
});

describe('the table with several games', () => {
	it('gives the host the strip of every game where the room holds none, nothing picked and no lobby yet', () => {
		const { html, launches } = draw(WORDS, inRoom());
		expect(strip(html)).toEqual({
			name: t('table.change'),
			tiles: [
				{ text: 'Fruit salad', disabled: false },
				{ text: 'Secret word', disabled: false },
				LOCKED,
			],
		});
		expect(html).not.toMatch(/<li class="picked/);
		expect(launches).toEqual([]);
		expect(fruit.loads() + secret.loads() + locked.loads()).toBe(0);
	});

	it('tells everyone else, while the room holds no game, that the host picks, with nothing to press but the way back', () => {
		const { html, launches } = draw(WORDS, inRoom({}, SOL));
		expect(html).toContain(t('table.waitPick', { name: 'Luna' }));
		expect(strip(html)).toBeUndefined();
		expect(buttons(html)).toEqual([{ text: t('table.back'), disabled: false }]);
		expect(launches).toEqual([]);
	});

	it('shows no lobby while the room holds a game this app doesn’t have, or one locked here, the host’s strip still there', () => {
		for (const id of ['impostor', 'quiz']) {
			const { html, launches } = draw(WORDS, inRoom({ selectedGame: { id, options: {} } }));
			expect(strip(html)?.tiles, id).toHaveLength(3);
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
			expect(html).not.toContain(t('table.waitPick', { name: 'Luna' }));
			expect(html).toContain(t('game.loading'));
		}
	});

	it('keeps the sky until the room holds a pick', () => {
		for (const you of [LUNA, SOL]) {
			const { html } = draw(WORDS, inRoom({}, you));
			expect(html).not.toMatch(/<section class="panel[^"]* world/);
			expect(html).not.toContain('--world');
		}
	});

	it('gives the host alone a strip of every game over the pick’s lobby, the pick marked', () => {
		const selectedGame = { id: 'hidden_word', options: {} };
		const host = draw(WORDS, inRoom({ selectedGame }, LUNA));
		expect(strip(host.html)).toEqual({
			name: t('table.change'),
			tiles: [
				{ text: 'Fruit salad', disabled: false },
				{ text: `Secret word ${t('table.picked')}`, disabled: false },
				LOCKED,
			],
		});
		expect(host.html).toMatch(/<li class="picked[^"]*">/);
		expect(host.launches).toEqual(['hidden_word']);
		const guest = draw(WORDS, inRoom({ selectedGame }, SOL));
		expect(strip(guest.html)).toBeUndefined();
		expect(guest.html).not.toContain(t('table.change'));
		expect(buttons(guest.html)).toEqual([{ text: t('table.back'), disabled: false }]);
	});

	it('puts a mode first in the strip', () => {
		const mix = fake('Mixed bag', 'A bit of each');
		const registry: GameRegistry = { ...WORDS, rate: { ...mix.entry, mode: true } };
		const selectedGame = { id: 'tutti_frutti', options: {} };
		expect(
			strip(draw(registry, inRoom({ selectedGame })).html)?.tiles.map(({ text }) => text),
		).toEqual(['Mixed bag', `Fruit salad ${t('table.picked')}`, 'Secret word', LOCKED.text]);
	});

	it('shows one shape, the table’s, while the host’s pick and its lobby are on their way, what came hidden under it', () => {
		const mix = fake('Mixed bag', 'A bit of each');
		const registry: GameRegistry = {
			...WORDS,
			rate: { ...mix.entry, mode: true, recommended: true },
		};
		// The room holds no game, which the host's app picks; then the pick, whose lobby loads.
		for (const selectedGame of [null, { id: 'rate', options: {} }]) {
			const { html } = draw(registry, inRoom({ selectedGame }));
			const plain = html.replace(/<!--.*?-->/g, '');
			expect(plain.match(/<div class="shape/g), `${selectedGame?.id}`).toHaveLength(1);
			// The strip's squares over the lobby's, the recommended game's, which the room will hold, larger.
			expect(plain).toMatch(
				/<div class="shape[^"]*" aria-hidden="true" inert=""><div class="lobby-stage[^"]*"><div class="tray[^"]*"><ul class="strip[^"]*"[^>]*><li class="picked/,
			);
			expect(plain).toMatch(/<div class="column[^"]*">\s*<div class="frame[^"]*lobby/);
			expect(plain).toMatch(/<div class="came[^"]*" hidden/);
			expect(plain).toContain(t('game.loading'));
		}
		// Everyone else at a room with no game reads at once that the host picks.
		const guest = draw(registry, inRoom({}, SOL)).html;
		expect(guest).not.toMatch(/<div class="shape/);
		expect(guest).not.toMatch(/<div class="came[^"]*" hidden/);
	});

	it('keeps the host’s strip waiting while the room opens again, with a pick or none', () => {
		const none = draw(WORDS, stay({ phase: 'reconnecting', room: room() } as RoomConnectionState));
		expect(strip(none.html)?.tiles).toEqual([
			{ text: 'Fruit salad', disabled: true },
			{ text: 'Secret word', disabled: true },
			LOCKED,
		]);
		const selectedGame = { id: 'tutti_frutti', options: {} };
		const picked = draw(
			WORDS,
			stay({ phase: 'reconnecting', room: room({ selectedGame }) } as RoomConnectionState),
		);
		expect(strip(picked.html)?.tiles).toEqual([
			{ text: `Fruit salad ${t('table.picked')}`, disabled: true },
			{ text: 'Secret word', disabled: true },
			LOCKED,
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
	const tileOf = (html: string) =>
		strip(html)?.tiles.find(({ text }) => text.includes('Prize night'));

	it('is locked in the host’s strip while the night is short of the room’s mark, counting what’s left', () => {
		const cases: [number, string][] = [
			[0, t('table.nightSoon', { count: 5 })],
			[3, t('table.nightSoon', { count: 2 })],
			[4, t('table.nightSoonOne')],
		];
		for (const [played, says] of cases) {
			const host = draw(NIGHT, inRoom(night(played), LUNA)).html;
			expect(tileOf(host), `${played}`).toEqual({ text: `Prize night ${says}`, disabled: true });
			expect(host).not.toContain('Never said');
		}
	});

	it('opens to the host once the night reaches the room’s mark, loading nothing', () => {
		for (const played of [5, 7]) {
			const { html, launches } = draw(NIGHT, inRoom(night(played)));
			expect(tileOf(html)).toEqual({ text: 'Prize night', disabled: false });
			expect(launches).toEqual([]);
		}
	});

	it('waits, dimmed, while the room opens again', () => {
		const html = draw(
			NIGHT,
			stay({ phase: 'reconnecting', room: room(night(5)) } as RoomConnectionState),
		).html;
		expect(tileOf(html)).toEqual({ text: 'Prize night', disabled: true });
	});

	it('says it in the language on screen', () => {
		const es = translator('es');
		const locked = draw(NIGHT, inRoom(night(4)), 'es').html;
		expect(tileOf(locked)).toEqual({
			text: `[es] Prize night ${es('table.nightSoonOne')}`,
			disabled: true,
		});
		expect(es('table.nightSoonOne')).not.toBe(t('table.nightSoonOne'));
	});
});

describe('the night’s awards at the table', () => {
	const awards = GAMES.awards!;
	const night = (played: number): Partial<RoomView> => ({
		session: { played, since: played === 0 ? null : 1_000, awardsFrom: 3 },
	});

	it('are the host’s strip’s last tile, locked by the room’s numbers until the night reaches its mark, and the host’s to open then', () => {
		const selectedGame = { id: 'impostor', options: {} };
		const before = strip(draw(GAMES, inRoom({ ...night(1), selectedGame })).html);
		expect(before?.tiles.at(-1)).toEqual({
			text: `${awards.name.en} ${t('table.nightSoon', { count: 2 })}`,
			disabled: true,
		});
		const after = draw(GAMES, inRoom({ ...night(3), selectedGame }));
		expect(strip(after.html)?.tiles.at(-1)).toEqual({ text: awards.name.en, disabled: false });
		expect(after.launches).toEqual(['impostor']);
	});
});
