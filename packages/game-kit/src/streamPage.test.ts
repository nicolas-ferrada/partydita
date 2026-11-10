// What a stream page leaves out, on a fake game drawn to HTML as every game is, in English and
// Spanish, whose player hosts and saw it start: game-kit's host controls and the game's own, its
// line as it starts and its first-time tip's place show off a stream page, as before, and none of
// them on one.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { GameContext, GameSnapshot } from './context';
import FakeGame from './FakeGame.fixture.svelte';
import { FORGETFUL } from './memory';
import type { GameTranslate } from './texts';

/** The fake game's own texts, which only these tests read. */
const TEXTS: Readonly<Record<string, string>> = {
	startLine: 'Find the impostor!',
	tip: 'Vote for who you think it is.',
	next: 'Next round',
	over: 'Ana wins!',
	'phase.vote': 'Vote',
	'phase.game_over': 'Game over',
};
const t: GameTranslate<typeof TEXTS> = (key) => TEXTS[key] ?? key;

/** Ana's screen, who hosts, in `phase`, the game started while she was in the room. */
const roomOf = (phase: 'vote' | 'game_over', extra: Partial<GameSnapshot> = {}): GameSnapshot => ({
	phase,
	deadline: null,
	step: 3,
	view: {},
	private: null,
	seats: [
		{ id: 'p-ana', name: 'Ana', avatar: null, bot: false, away: false },
		{ id: 'p-beto', name: 'Beto', avatar: null, bot: false, away: false },
	],
	you: 'p-ana',
	host: 'p-ana',
	watching: false,
	started: true,
	live: true,
	...extra,
});

function contextOf(room: GameSnapshot, locale: Locale): GameContext {
	const fixed = <Value>(value: Value) => ({
		subscribe(run: (value: Value) => void) {
			run(value);
			return () => {};
		},
		state: value,
	});
	return {
		room: fixed(room),
		act: () => new Promise(() => {}),
		clock: { now: () => 0 },
		t,
		kit: translator(locale),
		strip: {
			...fixed({ shown: false, atTable: [] }),
			point() {},
			turn() {},
			react() {},
			moment: () => Promise.resolve(),
		},
		claimBack: () => () => {},
		claimHeight: () => () => {},
		sound: { load() {}, play() {} },
		memory: FORGETFUL,
	};
}

/** The fake game's screen in `locale`, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, locale: Locale): string =>
	render(FakeGame, { props: { context: contextOf(room, locale) } }).body.replace(/<!--.*?-->/g, '');

/** A button whose words are `text`, alone. */
const button = (text: string): RegExp => new RegExp(`<button[^>]*>\\s*${text}\\s*</button>`);

/** Where a first-time tip shows, once its moment comes on a screen in a browser. */
const TIP = /<div class="tip[^"]*" role="status">/;

/** Everything a host who saw the game start has on their screen, in `html`, by what it is. */
function shown(html: string, locale: Locale) {
	const kit = translator(locale);
	return {
		endGame: button(kit('kit.endGame')).test(html),
		next: button(TEXTS.next ?? '').test(html),
		toLobby: button(kit('kit.toLobby')).test(html),
		startLine: html.includes(TEXTS.startLine ?? ''),
		tip: TIP.test(html),
	};
}

describe('a game off a stream page', () => {
	it.each(LOCALES)(
		'in %s, has the host’s controls, its start line and its tip, as before',
		(locale) => {
			for (const extra of [{}, { onStream: false }]) {
				expect(shown(draw(roomOf('vote', extra), locale), locale)).toEqual({
					endGame: true,
					next: true,
					toLobby: false,
					startLine: true,
					tip: true,
				});
				expect(shown(draw(roomOf('game_over', extra), locale), locale)).toMatchObject({
					endGame: true,
					toLobby: true,
				});
			}
		},
	);

	it.each(LOCALES)('in %s, has no host control for a guest, as before', (locale) => {
		for (const phase of ['vote', 'game_over'] as const) {
			expect(shown(draw(roomOf(phase, { host: 'p-beto' }), locale), locale)).toMatchObject({
				endGame: false,
				next: false,
				toLobby: false,
			});
		}
	});
});

describe('a game on a stream page', () => {
	it.each(LOCALES)(
		'in %s, shows no host control, no start line and no tip, though its player hosts',
		(locale) => {
			for (const phase of ['vote', 'game_over'] as const) {
				expect(shown(draw(roomOf(phase, { onStream: true }), locale), locale), phase).toEqual({
					endGame: false,
					next: false,
					toLobby: false,
					startLine: false,
					tip: false,
				});
			}
		},
	);

	it('still draws the game: its header and its phase', () => {
		const html = draw(roomOf('game_over', { onStream: true }), 'en');
		expect(html).toContain('>Game over</h2>');
		expect(html).toContain('Ana wins!');
	});
});
