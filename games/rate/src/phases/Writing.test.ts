// The round's writing drawn to HTML, in English and Spanish, as the production client lays it out:
// the round's line, the player's number, what to write, the tip's place over the field, the field as
// long as a but may be and Send, Change with the player's but once it's in, the idea and "Another
// idea", how many have written, and one who watches, or has no number, told they play from the next
// round.
import type { GameSnapshot } from '@partydita/game-kit';
import { RATE_BUT } from '@partydita/protocol';
import { render } from 'svelte/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	ANA,
	audienceOf,
	BETO,
	CARO,
	contextOf,
	DANI,
	NUMBER,
	PRIVATE,
	SEATS,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from '../fixtures';
import Game from '../Game.svelte';
import { en } from '../texts/en';
import { es } from '../texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) };

type Language = keyof typeof LANGUAGES;

const LANGUAGE_KEYS = Object.keys(LANGUAGES) as Language[];

/** The screen's HTML in `language`, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, language: Language = 'en'): string =>
	render(Game, { props: { context: contextOf(room, LANGUAGES[language]) } }).body.replace(
		/<!--.*?-->/g,
		'',
	);

/** Beto's own view of the writing, with no but sent yet. */
const OWN = { ...PRIVATE.writing(), but: null };

/** Beto's screen while everyone writes, with his own view of it. */
const writing = (extra: Parameters<typeof snapshotOf>[1] = {}): GameSnapshot =>
	snapshotOf('writing', { own: OWN, ...extra });

/** The field's input element, as drawn. */
const inputOf = (html: string): string => /<input[^>]*>/.exec(html)?.[0] ?? '';

/** The filled button under the field: its words, and whether it's dimmed. */
const sendOf = (html: string) => {
	const button = /<button type="button" class="button primary[^"]*"([^>]*)>([^<]*)<\/button>/.exec(
		html,
	);
	return { words: button?.[2]?.trim() ?? '', dimmed: button?.[1]?.includes('disabled') ?? false };
};

/** The text button under the idea: its words, and whether it's dimmed. */
const anotherOf = (html: string) => {
	const button =
		/<button type="button" class="button secondary[^"]*"([^>]*)>([^<]*)<\/button>/.exec(html);
	return { words: button?.[2]?.trim() ?? '', dimmed: button?.[1]?.includes('disabled') ?? false };
};

/** Where the tip goes, over the field: it shows once its moment comes, on a screen in a browser. */
const TIP = /<div class="tip[^"]*" role="status">/;

/** The `<div>` that opens at `start`, whole, up to the tag that closes it. */
const divAt = (html: string, start: number): string => {
	const tags = /<div[\s>]|<\/div>/g;
	tags.lastIndex = start + 1;
	let depth = 1;
	for (let tag = tags.exec(html); tag !== null; tag = tags.exec(html)) {
		depth += tag[0] === '</div>' ? -1 : 1;
		if (depth === 0) return html.slice(start, tag.index + tag[0].length);
	}
	return html.slice(start);
};

/** What docks over the phone's keyboard while the player types, whole, or nothing. */
const entryOf = (html: string): string => {
	const at = html.search(/<div class="entry[\s"]/);
	return at < 0 ? '' : divAt(html, at);
};

/**
 * The phase's own line of how many have written, as a phone shows it, or nothing: a computer's
 * table's row says it too.
 */
const progressOf = (html: string): string =>
	/<p class="progress[^"]*">([^<]*)<\/p>/.exec(html)?.[1] ?? '';

// The line under Send that says the player's but: the room kept for it, and its words.
const YOURS =
	/<p class="yours[^"]*">\s*<span class="room[^"]*" aria-hidden="true">([\s\S]*?)<\/span>\s*<span class="words([^"]*)">\s*([\s\S]*?)\s*<\/span>\s*<\/p>/;

/**
 * The line that says the player's but, as drawn: its words, whether they show or only keep their
 * place, and how many lines its room keeps; null where it has none.
 */
function yoursOf(html: string): { words: string; shown: boolean; lines: number } | null {
	const [, room, classes = '', words = ''] = YOURS.exec(html) ?? [];
	if (room === undefined) return null;
	return {
		words,
		shown: !/\bunseen\b/.test(classes),
		lines: room.split(/<br\s*\/?>/).length,
	};
}

/** How many `<br>` a piece of HTML breaks its lines with. */
const breaksIn = (html: string): number => html.match(/<br\s*\/?>/g)?.length ?? 0;

/**
 * The idea's place, as drawn: how many lines of words its room keeps on a phone, and on a computer,
 * which leaves its third out, and the idea's words in it; null where there's none.
 */
function placeOf(html: string): { phone: number; computer: number; idea: string } | null {
	const at = html.search(/<div class="place[\s"]/);
	if (at < 0) return null;
	const place = divAt(html, at);
	const room =
		/^<div[^>]*>\s*<span class="room[^"]*" aria-hidden="true">([\s\S]*?)<\/span>\s*<\/span>\s*<button/.exec(
			place,
		)?.[1];
	const third = /<span class="third[^"]*">([\s\S]*?)$/.exec(room ?? '')?.[1] ?? '';
	const idea =
		/<button type="button" class="idea[^"]*">[\s\S]*?<span class="text[^"]*">([^<]*)<\/span>/.exec(
			place,
		)?.[1];
	if (room === undefined || idea === undefined) return null;
	return {
		phone: breaksIn(room) + 1,
		computer: breaksIn(room) - breaksIn(third) + 1,
		idea: idea.trim(),
	};
}

/** How many places say what the room said of the player's last action. */
const notesIn = (html: string): number => html.match(/role="alert"/g)?.length ?? 0;

describe('Writing', () => {
	it('draws the round’s line with the player’s number at its end, the tip, and what to write over the field and Send, in each language', () => {
		for (const language of LANGUAGE_KEYS) {
			const t = LANGUAGES[language];
			const html = draw(writing(), language);
			const at = (text: string) => html.indexOf(text);
			expect(at(VIEWS.writing.prompt), language).toBeGreaterThan(-1);
			expect(at(t('writing.number')), language).toBeGreaterThan(at(VIEWS.writing.prompt));
			// The number in the card, beside the round's line.
			expect(html, language).toMatch(
				new RegExp(`<div class="card beside[^"]*">[\\s\\S]*?<strong[^>]*>${NUMBER}</strong>`),
			);
			expect(html.search(TIP), language).toBeGreaterThan(at(t('writing.number')));
			expect(at(t('writing.help')), language).toBeGreaterThan(html.search(TIP));
			expect(at('<input'), language).toBeGreaterThan(at(t('writing.help')));
			expect(sendOf(html), language).toEqual({ words: t('writing.send'), dimmed: true });
		}
	});

	it('gives the field a but’s longest length, “done” on its Enter key and no capitals, named by what to write', () => {
		const html = draw(writing());
		const input = inputOf(html);
		expect(input).toContain(`maxlength="${RATE_BUT.max}"`);
		expect(input).toContain(`placeholder="${LANGUAGES.en('writing.hint')}"`);
		expect(input).toContain('enterkeyhint="done"');
		expect(input).toContain('autocapitalize="none"');
		// Corrections and the spelling's marks are the browser's, as the production client left them.
		expect(input).not.toContain('autocorrect');
		expect(input).not.toContain('spellcheck');
		const id = /id="([^"]+)"/.exec(input)?.[1];
		expect(html).toMatch(new RegExp(`<label class="help[^"]*" for="${id}">`));
	});

	it('fills the field with the player’s but as the room keeps it, and turns Send into Change, saying it, once it’s in', () => {
		const view = { ...VIEWS.writing, ready: [BETO, CARO] };
		for (const language of LANGUAGE_KEYS) {
			const t = LANGUAGES[language];
			const html = draw(writing({ view, own: { ...OWN, but: 'snores' } }), language);
			// Nothing new to write: the field holds the but that's in.
			expect(sendOf(html), language).toEqual({ words: t('writing.change'), dimmed: true });
			expect(html, language).toContain(t('writing.yours', { text: 'snores' }));
		}
	});

	it('keeps Send until the room counts the player among who wrote', () => {
		const html = draw(writing({ own: { ...OWN, but: 'snores' } }));
		expect(sendOf(html)).toEqual({ words: LANGUAGES.en('writing.send'), dimmed: false });
		expect(yoursOf(html)?.shown).toBe(false);
	});

	it('keeps the place of the player’s but from the start, two lines of it, unseen until it’s in, so that nothing moves as it comes', () => {
		const view = { ...VIEWS.writing, ready: [BETO, CARO] };
		const long = 'x'.repeat(RATE_BUT.max);
		for (const language of LANGUAGE_KEYS) {
			const t = LANGUAGES[language];
			const before = yoursOf(draw(writing(), language));
			const sent = yoursOf(draw(writing({ own: { ...OWN, but: 'snores' } }), language));
			const short = yoursOf(draw(writing({ view, own: { ...OWN, but: 'snores' } }), language));
			const longest = yoursOf(draw(writing({ view, own: { ...OWN, but: long } }), language));
			expect([before, sent, short, longest], language).toEqual([
				{ words: t('writing.yours', { text: '' }), shown: false, lines: 2 },
				{ words: t('writing.yours', { text: 'snores' }), shown: false, lines: 2 },
				{ words: t('writing.yours', { text: 'snores' }), shown: true, lines: 2 },
				{ words: t('writing.yours', { text: long }), shown: true, lines: 2 },
			]);
		}
		// One who watches writes none, and keeps no place for it.
		expect(yoursOf(draw(writing({ you: ZOE, own: null })))).toBeNull();
	});

	it('holds Send back while the room opens again', () => {
		const own = { ...OWN, but: 'snores' };
		expect(sendOf(draw(writing({ own, live: false }))).dimmed).toBe(true);
		expect(sendOf(draw(writing({ own }))).dimmed).toBe(false);
	});

	it('offers the idea, and another one with how many are left, as the production client words it', () => {
		for (const language of LANGUAGE_KEYS) {
			const t = LANGUAGES[language];
			const html = draw(writing(), language);
			expect(html, language).toContain(t('writing.ideas'));
			expect(html, language).toMatch(
				/<button type="button" class="idea[^"]*">[\s\S]*always replies to emails at 3 a\.m\.<\/span><\/button>/,
			);
			expect(anotherOf(html), language).toEqual({
				words: t('writing.anotherIdea', { count: 3 }),
				dimmed: false,
			});
			const one = draw(writing({ own: { ...OWN, ideasLeft: 1 } }), language);
			expect(anotherOf(one), language).toEqual({
				words: t('writing.anotherIdeaOne'),
				dimmed: false,
			});
			const none = draw(writing({ own: { ...OWN, ideasLeft: 0 } }), language);
			expect(anotherOf(none), language).toEqual({ words: t('writing.noMoreIdeas'), dimmed: true });
		}
		expect(anotherOf(draw(writing({ live: false }))).dimmed).toBe(true);
	});

	it('keeps the idea’s place from the start, three lines of it on a phone and two on a computer, whatever idea comes, so that nothing moves as another comes', () => {
		const ideas = [
			PRIVATE.writing().idea,
			'never admits they were wrong, even when the whole table saw it happen twice',
			'x'.repeat(RATE_BUT.max * 2),
		];
		for (const language of LANGUAGE_KEYS) {
			for (const idea of ideas) {
				const places = [
					placeOf(draw(writing({ own: { ...OWN, idea } }), language)),
					placeOf(draw(writing({ own: { ...OWN, idea, ideasLeft: 0 } }), language)),
					placeOf(
						draw(
							writing({
								view: { ...VIEWS.writing, ready: [BETO, CARO] },
								own: { ...OWN, idea, but: 'snores' },
							}),
							language,
						),
					),
				];
				for (const place of places) {
					expect(place, `${language}: ${idea}`).toEqual({ phone: 3, computer: 2, idea });
				}
			}
		}
		// One who watches, someone in the audience, and a player dealt no idea keep no place for one.
		expect(placeOf(draw(writing({ you: ZOE, own: null })))).toBeNull();
		expect(placeOf(draw(audienceOf('writing')))).toBeNull();
		expect(placeOf(draw(writing({ own: { ...OWN, idea: null } })))).toBeNull();
	});

	it('shows no idea where the player has none', () => {
		const html = draw(writing({ own: { ...OWN, idea: null } }));
		expect(html).not.toContain(LANGUAGES.en('writing.ideas'));
		expect(html).not.toContain('class="idea');
		expect(anotherOf(html).words).toBe('');
	});

	it('says how many have written, in each language', () => {
		for (const language of LANGUAGE_KEYS) {
			const t = LANGUAGES[language];
			expect(progressOf(draw(writing(), language)), language).toBe(
				t('writing.progress', { ready: 2, total: 4 }),
			);
		}
	});

	it('never waits on one who’s away, and keeps one who wrote before stepping away', () => {
		const away = (ids: readonly string[]): GameSnapshot => ({
			...writing(),
			seats: SEATS.map((seat) => (ids.includes(seat.id) ? { ...seat, away: true } : seat)),
		});
		// Ana is away and hasn't written: the writing doesn't wait on her.
		expect(progressOf(draw(away([ANA])))).toBe(
			LANGUAGES.en('writing.progress', { ready: 2, total: 3 }),
		);
		// Caro and Dani wrote and went: they still count.
		expect(progressOf(draw(away([CARO, DANI])))).toBe(
			LANGUAGES.en('writing.progress', { ready: 2, total: 4 }),
		);
	});

	it('never reads more who wrote than who it waits on', () => {
		// The view lists one who wrote and then left the table, and Zoe, who never sat.
		const view = { ...VIEWS.writing, players: [ANA, BETO, CARO], ready: [CARO, DANI, ZOE] };
		expect(progressOf(draw(writing({ view })))).toBe(
			LANGUAGES.en('writing.progress', { ready: 1, total: 3 }),
		);
	});

	it('tells one who watches, or one seated with no number, they play from the next round, with no field and no tip', () => {
		for (const language of LANGUAGE_KEYS) {
			const t = LANGUAGES[language];
			for (const room of [
				writing({ you: ZOE, own: null }),
				writing({ own: PRIVATE.spectator() }),
				writing({ own: { ...OWN, target: null } }),
			]) {
				const html = draw(room, language);
				expect(html, language).toContain(VIEWS.writing.prompt);
				expect(html, language).toContain(t('watching'));
				expect(inputOf(html), language).toBe('');
				expect(html, language).not.toMatch(TIP);
				expect(html, language).not.toContain(t('writing.number'));
				// The phase's own count, which a computer's table's row says for everyone instead.
				expect(progressOf(html), language).toBe('');
			}
		}
	});

	it('draws only the round’s line for the moment before the player’s own view of it comes', () => {
		const html = draw(writing({ own: PRIVATE.over() }));
		expect(html).toContain(VIEWS.writing.prompt);
		const next = draw(writing({ own: null }));
		for (const shown of [html, next]) {
			expect(shown).not.toContain(LANGUAGES.en('watching'));
			expect(inputOf(shown)).toBe('');
		}
	});

	describe('with the phone’s keyboard open', () => {
		it('docks the player’s number beside the field and Send, with what the room says under them, in each language', () => {
			for (const language of LANGUAGE_KEYS) {
				const t = LANGUAGES[language];
				const entry = entryOf(draw(writing(), language));
				const at = (text: string) => entry.indexOf(text);
				expect(at(t('writing.number')), language).toBeGreaterThan(-1);
				expect(entry, language).toMatch(new RegExp(`<strong[^>]*>${NUMBER}</strong>`));
				expect(at('<input'), language).toBeGreaterThan(at(t('writing.number')));
				expect(sendOf(entry).words, language).toBe(t('writing.send'));
				const send = entry.search(/<button type="button" class="button primary/);
				expect(send, language).toBeGreaterThan(at('<input'));
				expect(at('role="alert"'), language).toBeGreaterThan(send);
			}
		});

		it('carries the round’s line over them, for a screen too cramped to show its card, hidden from screen readers as the card reads it', () => {
			const entry = entryOf(draw(writing()));
			const line = entry.indexOf(`>${VIEWS.writing.prompt}<`);
			expect(line).toBeGreaterThan(-1);
			expect(line).toBeLessThan(entry.indexOf('<input'));
			expect(entry.slice(0, line)).toMatch(/aria-hidden="true"$/);
		});

		it('keeps what follows the field under it while the keyboard is closed: the player’s but, the idea and how many have written', () => {
			const view = { ...VIEWS.writing, ready: [BETO, CARO] };
			const entry = entryOf(draw(writing({ view, own: { ...OWN, but: 'snores' } })));
			const at = (text: string) => entry.indexOf(text);
			const t = LANGUAGES.en;
			expect(at(t('writing.yours', { text: 'snores' }))).toBeGreaterThan(at('<input'));
			expect(at(t('writing.ideas'))).toBeGreaterThan(at(t('writing.yours', { text: 'snores' })));
			expect(at(t('writing.progress', { ready: 2, total: 4 }))).toBeGreaterThan(
				at(t('writing.ideas')),
			);
			expect(at('role="alert"')).toBeGreaterThan(at(t('writing.progress', { ready: 2, total: 4 })));
		});

		it('says what the room said in one place: in what docks while the player writes, under the phase otherwise', () => {
			const html = draw(writing());
			expect(notesIn(html)).toBe(1);
			expect(notesIn(entryOf(html))).toBe(1);
			for (const room of [
				writing({ you: ZOE, own: null }),
				writing({ own: { ...OWN, target: null } }),
				writing({ own: null }),
				snapshotOf('rating', { own: PRIVATE.rating() }),
			]) {
				const other = draw(room);
				expect(notesIn(other)).toBe(1);
				expect(entryOf(other)).toBe('');
			}
		});
	});

	describe('privacy', () => {
		afterEach(() => {
			vi.restoreAllMocks();
		});

		it('logs nothing of the player’s but, their number or their idea', () => {
			const logs = (['debug', 'info', 'log', 'warn', 'error'] as const).map((method) =>
				vi.spyOn(console, method),
			);
			draw(writing());
			draw(writing({ view: { ...VIEWS.writing, ready: [BETO] }, own: PRIVATE.writing() }));
			draw(writing({ own: PRIVATE.writing(1, null) }));
			for (const log of logs) expect(log).not.toHaveBeenCalled();
		});
	});
});
