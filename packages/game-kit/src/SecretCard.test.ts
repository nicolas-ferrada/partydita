// The secret card drawn to HTML, as it first shows, in English and Spanish: face down, its back and
// how to turn it, what screen readers hear of it, and "Move", not moving yet, with nothing of what it
// holds; face up, with it, where the player last left it up; and the fake game in streamer mode,
// which draws its secret only in the card, and out of it, where it always did.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { Character } from '@partydita/protocol';
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { GameContext, GameSnapshot } from './context';
import FakeGame from './FakeGame.fixture.svelte';
import { ICONS } from './icons';
import { FORGETFUL, type GameMemory } from './memory';
import SecretCard from './SecretCard.svelte';
import { keepSide } from './secretSide';
import type { GameTranslate } from './texts';

// What every seat here wears, which none of these draws.
const LOOK: Character = { body: 'pink', accessory: 'none', accent: 'pink' };

/** The secret the card holds in these tests, which mustn't show while it's down. */
const SECRET = 'Pineapple';

/** Without the markers Svelte leaves for hydration. */
const bare = (html: string): string => html.replace(/<!--.*?-->/g, '');

/** What it says, its markup aside. */
const said = (html: string): string =>
	html
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

const drawCard = (locale: Locale, memory: GameMemory = FORGETFUL): string =>
	bare(
		render(SecretCard, {
			props: {
				kit: translator(locale),
				memory,
				children: createRawSnippet(() => ({ render: () => `<span>${SECRET}</span>` })),
			},
		}).body,
	);

/** A device's memory where the player last left the card up, or down. */
const kept = (up: boolean): GameMemory => {
	const values = new Map<string, string>();
	const memory: GameMemory = {
		get: (key) => values.get(key),
		set: (key, value) => void values.set(key, value),
	};
	keepSide(memory, up);
	return memory;
};

/** An icon's path, as the markup has it. */
const path = (d: string): string => `<path d="${d}"`;

describe('SecretCard', () => {
	it.each(LOCALES)('in %s, draws face down, with nothing of what it holds', (locale) => {
		const kit = translator(locale);
		const html = drawCard(locale);
		expect(html).not.toContain(SECRET);
		expect(said(html)).toBe(
			`${kit('kit.secretDown')} ${kit('kit.secret')} ${kit('kit.secretSee')}`,
		);
		expect(html).toMatch(
			/<button type="button" class="face down svelte-[\w-]+" aria-pressed="false">/,
		);
		expect(html).toContain(path(ICONS.visibility.d));
	});

	it.each(LOCALES)('in %s, its back’s word is for the eye alone', (locale) => {
		const html = drawCard(locale);
		expect(html).toMatch(
			new RegExp(
				`<span class="back svelte-[\\w-]+" aria-hidden="true">${translator(locale)('kit.secret')}</span>`,
			),
		);
	});

	it.each(LOCALES)('in %s, has "Move", named for screen readers, not moving yet', (locale) => {
		const html = drawCard(locale);
		expect(html).toMatch(
			new RegExp(
				`<button type="button" class="move svelte-[\\w-]+" aria-label="${translator(locale)('kit.secretMove')}" aria-pressed="false">`,
			),
		);
		expect(html).toContain(path(ICONS.openWith.d));
		// Where screen readers hear a move start and stop, there before the first, and silent.
		expect(html).toMatch(/<span class="heard svelte-[\w-]+" role="status"><\/span>/);
	});

	it.each(LOCALES)(
		'in %s, draws face up, with what it holds, where the player last left it up',
		(locale) => {
			const kit = translator(locale);
			const html = drawCard(locale, kept(true));
			expect(said(html)).toBe(`${kit('kit.secretUp')} ${SECRET} ${kit('kit.secretHide')}`);
			expect(html).toMatch(
				/<button type="button" class="face up svelte-[\w-]+" aria-pressed="true">/,
			);
			expect(html).toContain(path(ICONS.visibilityOff.d));
		},
	);

	it('draws face down where the player last turned it down', () => {
		const html = drawCard('en', kept(false));
		expect(html).not.toContain(SECRET);
		expect(html).toMatch(/class="face down /);
	});

	it('floats over the screen, with no corner of its own', () => {
		expect(drawCard('en')).toMatch(
			/<div class="secret svelte-[\w-]+" role="group" style="left: \d+px; top: \d+px;/,
		);
	});

	it('says it in each language’s own words', () => {
		const english = translator('en');
		for (const locale of LOCALES.filter((each) => each !== 'en')) {
			const kit = translator(locale);
			for (const key of [
				'kit.secret',
				'kit.secretSee',
				'kit.secretHide',
				'kit.secretDown',
				'kit.secretUp',
				'kit.secretMove',
				'kit.secretMoving',
				'kit.secretPlaced',
			] as const) {
				expect(kit(key), `${locale} ${key}`).not.toBe(english(key));
			}
		}
	});
});

/** The fake game's own texts, which only these tests read. */
const TEXTS: Readonly<Record<string, string>> = {
	startLine: 'Find the impostor!',
	tip: 'Vote for who you think it is.',
	next: 'Next round',
	ready: 'Ready',
	over: 'Ana wins!',
	'phase.vote': 'Vote',
	'phase.game_over': 'Game over',
};
const t: GameTranslate<typeof TEXTS> = (key) => TEXTS[key] ?? key;

/** Ana's screen in the vote, her private view holding the secret. */
const roomOf = (extra: Partial<GameSnapshot> = {}): GameSnapshot => ({
	phase: 'vote',
	deadline: null,
	step: 3,
	view: {},
	private: { secret: SECRET },
	seats: [
		{ id: 'p-ana', name: 'Ana', avatar: null, character: LOOK, bot: false, away: false },
		{ id: 'p-beto', name: 'Beto', avatar: null, character: LOOK, bot: false, away: false },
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

const drawGame = (room: GameSnapshot, locale: Locale): string =>
	bare(render(FakeGame, { props: { context: contextOf(room, locale) } }).body);

describe('a game in streamer mode', () => {
	it.each(LOCALES)('in %s, draws its secret only in the card, face down', (locale) => {
		const html = drawGame(roomOf({ streamerMode: true }), locale);
		expect(html).not.toContain(SECRET);
		expect(html).toContain(translator(locale)('kit.secretDown'));
		expect(html).toMatch(/class="secret svelte-[\w-]+"/);
	});

	it.each(LOCALES)(
		'in %s, out of it, draws its secret where it always did, and no card',
		(locale) => {
			for (const room of [roomOf(), roomOf({ streamerMode: false })]) {
				const html = drawGame(room, locale);
				expect(html).toContain(SECRET);
				expect(html).not.toContain(translator(locale)('kit.secretDown'));
				expect(html).not.toContain('class="secret ');
			}
		},
	);

	it('draws no card where the player has no secret', () => {
		const html = drawGame(roomOf({ streamerMode: true, private: null }), 'en');
		expect(html).not.toContain(translator('en')('kit.secretDown'));
	});
});
