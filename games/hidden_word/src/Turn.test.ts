// A turn drawn to HTML, as the production client draws it, in English and Spanish: the board, the
// balloon and its mistakes, the last move, the words already risked, what the player can do, and
// the keys at the foot, which only the player whose turn it is can press, every other key off but
// still reachable; the word's clue over its board, the keys ringed and "Your turn!" on the player's
// turn, and the call over who plays when as the turn becomes theirs, never over the board.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { HIDDEN_WORD_POINTS } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	AUDIENCE_VIEWS,
	audienceSnapshotOf,
	CARO,
	contextOf,
	DANI,
	MOVES,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from './fixtures';
import Game from './Game.svelte';
import TurnCall from './parts/TurnCall.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const t = translatorOf(en);

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

/** Each key, by its letter, and whether it can be pressed now. */
function keysOf(html: string): Map<string, { readonly on: boolean; readonly look: string }> {
	const keys = [...html.matchAll(/<button[^>]*class="key ([a-z]+)[^"]*"[^>]*>/g)];
	return new Map(
		keys.flatMap(([button, look]) => {
			const letter = /data-letter="([^"]+)"/.exec(button)?.[1];
			if (letter === undefined) return [];
			const off = /aria-disabled="true"/.test(button);
			return [[letter, { on: !off, look: look ?? '' }]];
		}),
	);
}

/** The board's tiles, each by what it shows: "_" hidden, "*" with a letter typed. */
function tilesOf(html: string): string {
	return [...html.matchAll(/<span class="cell tile (hidden|shown|typed)[^"]*">([\s\S]*?)<\/span>/g)]
		.map(([, kind, inside]) =>
			kind === 'hidden' ? '_' : (inside ?? '').replace(/<[^>]+>/g, '').trim(),
		)
		.join('');
}

const LANGUAGES = { en: t, es: translatorOf(es) } as const;

/** A line of the turn's, by its class, as drawn: its words, and whether they show; or undefined. */
function lineOf(html: string, line: string): { words: string; shown: boolean } | undefined {
	const found = new RegExp(`<p class="${line}([^"]*)">([^<]*)</p>`).exec(html);
	if (found === null) return undefined;
	const [, classes = '', words = ''] = found;
	return { words: words.trim(), shown: !/\bunseen\b/.test(classes) };
}

/** The `<div>` whose opening tag `opens` finds, whole, up to the tag that closes it, or nothing. */
function divOf(html: string, opens: RegExp): string {
	const start = html.search(opens);
	if (start < 0) return '';
	const tags = /<div[\s>]|<\/div>/g;
	tags.lastIndex = start + 1;
	let depth = 1;
	for (let tag = tags.exec(html); tag !== null; tag = tags.exec(html)) {
		depth += tag[0] === '</div>' ? -1 : 1;
		if (depth === 0) return html.slice(start, tag.index + tag[0].length);
	}
	return html.slice(start);
}

/** What keeps "Risk the word"'s place unseen on anyone else's turn, whole, or nothing. */
const keptOf = (html: string): string => divOf(html, /<div class="kept[\s"]/);

/** "Risk the word" as drawn: shown, its place kept unseen, or not there. */
function riskOf(html: string): 'shown' | 'kept' | 'none' {
	const kept = keptOf(html);
	if (/<div class="row open[\s"]/.test(html.replace(kept, ''))) return 'shown';
	return /<div class="row open[\s"]/.test(kept) ? 'kept' : 'none';
}

describe('a turn', () => {
	it('draws the board, its hidden tiles empty and its uncovered letters as the server shows them', () => {
		expect(tilesOf(draw(snapshotOf('turn')))).toBe('_O_AR_EAR');
		const accented = { ...VIEWS.turn, board: ['A', null, 'O', ' ', 'N', 'U', 'E', 'V', null] };
		expect(tilesOf(draw(snapshotOf('turn', { view: accented })))).toBe('A_ONUEV_');
	});

	it('says how many mistakes the balloon holds, of how many that pop it, in each language', () => {
		expect(draw(snapshotOf('turn'))).toContain(t('balloon', { misses: 1, max: 9 }));
		expect(draw(snapshotOf('turn'), translatorOf(es))).toContain('1 de 9 errores');
		expect(draw(snapshotOf('turn'))).toContain('class="balloon');
	});

	it('draws a dot for each mistake the balloon takes, those made filled, for the eye alone', () => {
		const dots = (html: string) =>
			/<span class="dots[^"]*" aria-hidden="true">([\s\S]*?)<\/span>\s*<\/div>/.exec(html)?.[1] ??
			'';
		const html = draw(snapshotOf('turn'));
		expect(dots(html).match(/class="dot[\s"]/g)).toHaveLength(9);
		expect(dots(html).match(/class="dot made[\s"]/g)).toHaveLength(1);
		const view = { ...VIEWS.turn, misses: 4, maxMisses: 6 };
		const more = draw(snapshotOf('turn', { view }));
		expect(dots(more).match(/class="dot[\s"]/g)).toHaveLength(6);
		expect(dots(more).match(/class="dot made[\s"]/g)).toHaveLength(4);
	});

	it('says the last move, a mistake in quieter words and a letter that’s there in the found mint', () => {
		const missed = draw(snapshotOf('turn'));
		expect(missed).toMatch(/class="last missed[^"]*">Caro asked for X: not there<\/p>/);
		const hit = { ...VIEWS.turn, last: { kind: 'letter', by: CARO, letter: 'o', hits: 2 } };
		expect(draw(snapshotOf('turn', { view: hit }))).toMatch(
			/class="last [^"]*">Caro asked for O: there are 2!<\/p>/,
		);
		expect(draw(snapshotOf('turn', { view: hit }), translatorOf(es))).toContain(
			'Caro pidió la O: ¡hay 2!',
		);
	});

	it('lists the words already risked, each in its language’s quotes', () => {
		const view = {
			...VIEWS.turn,
			wrongWords: [
				{ by: CARO, text: 'POLAR STAR' },
				{ by: DANI, text: 'SOLAR BEAR' },
			],
		};
		expect(draw(snapshotOf('turn', { view }))).toContain(
			'Already said: “POLAR STAR”, “SOLAR BEAR”',
		);
		expect(draw(snapshotOf('turn', { view }), translatorOf(es))).toContain(
			'Ya dijeron: «POLAR STAR», «SOLAR BEAR»',
		);
	});

	it('tells the player whose turn it is how each move scores, from the protocol’s points', () => {
		const mine = draw(snapshotOf('turn', { you: DANI }));
		expect(lineOf(mine, 'help')).toEqual({
			words: t('turn.help', HIDDEN_WORD_POINTS),
			shown: true,
		});
		expect(riskOf(mine)).toBe('shown');
		const theirs = draw(snapshotOf('turn'));
		expect(lineOf(theirs, 'help')?.shown).toBe(false);
		expect(riskOf(theirs)).toBe('kept');
	});

	it('keeps the place of what the player’s turn says, and of “Risk the word”, from the word’s start, unseen on anyone else’s turn, so that nothing moves as the turn goes on', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const theirs = draw(snapshotOf('turn'), texts);
			const mine = draw(snapshotOf('turn', { you: DANI }), texts);
			expect([lineOf(theirs, 'help'), lineOf(mine, 'help')], language).toEqual([
				{ words: texts('turn.help', HIDDEN_WORD_POINTS), shown: false },
				{ words: texts('turn.help', HIDDEN_WORD_POINTS), shown: true },
			]);
			// "Risk the word" keeps its place, which a computer's styles alone hold, out of reach.
			expect([riskOf(theirs), riskOf(mine)], language).toEqual(['kept', 'shown']);
			expect(keptOf(theirs), language).toMatch(/^<div class="kept[^"]*" aria-hidden="true" inert/);
			expect(keptOf(theirs), language).toContain(texts('guess.open'));
		}
		// One who watches has no turn, and keeps no place for one.
		const watching = draw(snapshotOf('turn', { you: ZOE }));
		expect(lineOf(watching, 'help')).toBeUndefined();
		expect(riskOf(watching)).toBe('none');
	});

	it('keeps the place of the words already risked from the word’s start, unseen until one is', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			expect(lineOf(draw(snapshotOf('turn'), texts), 'tried'), language).toEqual({
				words: texts('tried', { words: '' }).trim(),
				shown: false,
			});
			const view = { ...VIEWS.turn, wrongWords: [{ by: CARO, text: 'POLAR STAR' }] };
			expect(lineOf(draw(snapshotOf('turn', { view }), texts), 'tried')?.shown, language).toBe(
				true,
			);
		}
	});

	it('tells one who watches that they play from the next word', () => {
		expect(draw(snapshotOf('turn', { you: ZOE }))).toContain(t('watching'));
		expect(draw(snapshotOf('turn'))).not.toContain(t('watching'));
	});
});

describe('the keys', () => {
	it('are a phone’s QWERTY in the view’s alphabet, Ñ in Spanish, shown to everyone', () => {
		const english = keysOf(draw(snapshotOf('turn')));
		expect(english.size).toBe(26);
		expect(english.has('ñ')).toBe(false);
		const spanish = { ...VIEWS.turn, alphabet: 'abcdefghijklmnñopqrstuvwxyz' };
		const keys = keysOf(draw(snapshotOf('turn', { view: spanish })));
		expect(keys.size).toBe(27);
		expect(keys.has('ñ')).toBe(true);
		expect(draw(snapshotOf('turn', { view: spanish }))).toContain('>Ñ</button>');
	});

	it('mark the letters asked, in the word or not', () => {
		const keys = keysOf(draw(snapshotOf('turn', { you: DANI })));
		expect(keys.get('a')?.look).toBe('hit');
		expect(keys.get('x')?.look).toBe('miss');
		expect(keys.get('q')?.look).toBe('free');
	});

	it('let only the player whose turn it is press a letter not asked yet', () => {
		const mine = keysOf(draw(snapshotOf('turn', { you: DANI })));
		expect(mine.get('q')?.on).toBe(true);
		// Asked already: off, but still a button that keeps the focus.
		expect(mine.get('a')?.on).toBe(false);
		expect(mine.get('x')?.on).toBe(false);
		for (const room of [snapshotOf('turn'), snapshotOf('turn', { you: ZOE })]) {
			expect([...keysOf(draw(room)).values()].every((key) => !key.on)).toBe(true);
		}
	});

	it('wait while the room opens again', () => {
		const keys = keysOf(draw(snapshotOf('turn', { you: DANI, live: false })));
		expect([...keys.values()].every((key) => !key.on)).toBe(true);
	});

	it('fade as what can’t be used on anyone else’s turn and while the room opens again', () => {
		const faded = (room: GameSnapshot) => /<div class="grid off[\s"]/.test(draw(room));
		expect(faded(snapshotOf('turn', { you: DANI }))).toBe(false);
		expect(faded(snapshotOf('turn'))).toBe(true);
		expect(faded(snapshotOf('turn', { you: ZOE }))).toBe(true);
		expect(faded(snapshotOf('turn', { you: DANI, live: false }))).toBe(true);
	});

	it('stay off the page outside the turns', () => {
		for (const phase of ['word_result', 'game_over'] as const) {
			expect(keysOf(draw(snapshotOf(phase))).size, phase).toBe(0);
		}
	});

	it('are never disabled, so that the keyboard and a gamepad keep their place', () => {
		expect(draw(snapshotOf('turn'))).not.toMatch(/<button[^>]*class="key[^>]*disabled=""/);
	});
});

describe('a refusal', () => {
	it('shakes as it says why', () => {
		const html = draw(snapshotOf('turn', { you: DANI }));
		expect(html).toMatch(
			/<div class="shake[^"]*"[^>]*><div class="said"><div class="note[^"]*" role="alert">/,
		);
	});
});

describe('the clue', () => {
	/** The clue as drawn, whole, or nothing. */
	const clueOf = (html: string): string =>
		/<p class="clue[^"]*">[\s\S]*?<\/p>/.exec(html)?.[0] ?? '';

	it('stands over the word’s board, its icon and its name, on its turns and its result, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			for (const phase of ['turn', 'word_result'] as const) {
				const html = draw(snapshotOf(phase), texts);
				const said = `${language} ${phase}`;
				expect(clueOf(html), said).toContain('<svg');
				expect(clueOf(html), said).toContain(`>${VIEWS[phase].category.name}</span>`);
				expect(html.indexOf('<p class="clue'), said).toBeLessThan(html.indexOf('class="cell'));
			}
		}
	});

	it('leaves the header’s line', () => {
		for (const phase of ['turn', 'word_result'] as const) {
			const header = /<header[\s\S]*?<\/header>/.exec(draw(snapshotOf(phase)))?.[0] ?? '';
			expect(header, phase).not.toContain(VIEWS[phase].category.name);
		}
	});

	it('is the same on every turn of the word, whoever’s it is', () => {
		const clue = clueOf(draw(snapshotOf('turn')));
		expect(clueOf(draw(snapshotOf('turn', { view: MOVES.hit })))).toBe(clue);
		expect(clueOf(draw(snapshotOf('turn', { you: DANI })))).toBe(clue);
	});
});

describe('the player’s turn, as it lasts', () => {
	const lit = (html: string): boolean => /<div class="keys[^"]*\blit\b/.test(html);
	const signOf = (html: string): string | undefined =>
		/<span class="sign[^"]*">([^<]*)<\/span>/.exec(html)?.[1];

	it('rings the keys and says it’s theirs beside “Risk the word”, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(snapshotOf('turn', { you: DANI }), texts);
			expect(lit(html), language).toBe(true);
			expect(signOf(html.replace(keptOf(html), '')), language).toBe(texts('phase.yourTurn'));
		}
	});

	it('rings nothing and says nothing on anyone else’s turn, the sign’s place kept with “Risk the word”', () => {
		const html = draw(snapshotOf('turn'));
		expect(lit(html)).toBe(false);
		expect(signOf(html.replace(keptOf(html), ''))).toBeUndefined();
		expect(signOf(keptOf(html))).toBe(t('phase.yourTurn'));
		expect(lit(draw(snapshotOf('turn', { you: ZOE })))).toBe(false);
	});

	it('rings the keys for someone in the audience on its seat’s turn, whose line says to vote', () => {
		expect(lit(draw(audienceSnapshotOf('turn')))).toBe(true);
		expect(lit(draw(audienceSnapshotOf('turn', { view: AUDIENCE_VIEWS.asked })))).toBe(false);
	});
});

describe('the call that the turn is the player’s', () => {
	/** The call drawn alone, on `turn`, saying `words`. */
	const drawCall = (turn: number | null, words: string | null): string =>
		render(TurnCall, { props: { turn, words } }).body.replace(/<!--.*?-->/g, '');

	/** The call's place, a status for screen readers, whole. */
	const placeOf = (html: string): string => divOf(html, /<div class="place[^"]*" role="status">/);

	/** The frame's header, whole. */
	const headerOf = (html: string): string =>
		/<header class="head[\s\S]*?<\/header>/.exec(html)?.[0] ?? '';

	/** The turn's phase, whole: the word's clue, its board and its mistakes, which scroll. */
	const phaseOf = (html: string): string => divOf(html, /<div class="turn[\s"]/);

	it('says it as a status a screen reader hears, in each language, taking no focus', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			for (const call of ['start', 'turn', 'vote'] as const) {
				const said = `${language} ${call}`;
				const place = placeOf(drawCall(VIEWS.turn.turn, texts(`call.${call}`)));
				expect(place, said).toMatch(/^<div class="place[^"]*" role="status">/);
				expect(place, said).toContain(`>${texts(`call.${call}`)}</p>`);
				expect(place, said).not.toMatch(/tabindex|<button|<a\b/);
			}
		}
	});

	it('keeps its place empty with no call', () => {
		expect(placeOf(drawCall(null, null))).toMatch(
			/^<div class="place[^"]*" role="status"><\/div>$/,
		);
	});

	it('lays its place over who plays when, in the header, out of the turn’s phase, which holds the word, its clue and its mistakes', () => {
		const html = draw(snapshotOf('turn'));
		const over = divOf(headerOf(html), /<div class="called[\s"]/);
		expect(over).toMatch(/<div class="order[\s"]/);
		expect(placeOf(over)).toMatch(/^<div class="place[^"]*" role="status">/);
		expect(over.indexOf('role="status"')).toBeGreaterThan(over.indexOf('class="order'));
		expect(phaseOf(html)).toContain('class="board');
		expect(phaseOf(html)).not.toContain('role="status"');
	});

	it('keeps its place in the header where no turn order shows, as at a word of one', () => {
		const html = draw(snapshotOf('turn', { view: { ...VIEWS.turn, order: [DANI] } }));
		const over = divOf(headerOf(html), /<div class="called[\s"]/);
		expect(over).not.toMatch(/<div class="order[\s"]/);
		expect(placeOf(over)).toMatch(/^<div class="place[^"]*" role="status">/);
		expect(phaseOf(html)).not.toContain('role="status"');
	});

	it('words each call in both languages, with no parameter', () => {
		for (const call of ['start', 'turn', 'vote'] as const) {
			expect(en[`call.${call}`].trim()).not.toBe('');
			expect(es[`call.${call}`].trim()).not.toBe('');
			expect(es[`call.${call}`]).not.toMatch(/\{/);
		}
	});
});
