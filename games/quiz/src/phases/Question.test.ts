// A question drawn to HTML, as the production client draws it, in English and Spanish: its text
// alone while it's read, "Get ready…" under it, then its four options in the player's own order,
// each with the letter and the gradient of its place, the player's pick ringed and the rest dimmed,
// "Answer sent", its place kept unseen until then, and who answered; "Double points!" over a
// question that counts double; and for
// one who watches, that they play from the next question, over options they can't press.
import {
	placeOfKey,
	type GameSeat,
	type GameSnapshot,
	type GameTranslate,
} from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { render } from 'svelte/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	ANA,
	AUDIENCE_VIEWS,
	audienceSnapshotOf,
	BETO,
	CARO,
	contextOf,
	DANI,
	OPENS_AT,
	seat,
	SEATS,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from '../fixtures';
import Game from '../Game.svelte';
import { optionOrder } from '../order';
import { canAnswer, looksOf, shownAnswer } from '../pick';
import { NO_VOTES, voteAnswered, votedOn, voteSent } from '../vote';
import { en } from '../texts/en';
import { es } from '../texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** The screen's HTML at `now` on the server's clock, without the markers Svelte leaves. */
const draw = (
	room: GameSnapshot,
	{ texts = t, now = OPENS_AT + 5_000 }: { texts?: GameTranslate<typeof en>; now?: number } = {},
): string =>
	render(Game, { props: { context: contextOf(room, texts, { now }) } }).body.replace(
		/<!--.*?-->/g,
		'',
	);

/** An option's tile as it's drawn. */
interface Tile {
	/** A button the player can reach; otherwise there's nothing to press. */
	readonly button: boolean;
	readonly label: string;
	readonly pressed: boolean;
	/** A press does nothing. */
	readonly spent: boolean;
	readonly ringed: boolean;
	readonly faded: boolean;
	/** Its gradient, the theme's option of that number. */
	readonly option: string;
	readonly letter: string;
	readonly text: string;
}

/** The options' tiles, in their places on screen. */
function tilesOf(html: string): Tile[] {
	const tiles = html.split(/(?=<(?:button|div) [^>]*\bclass="tile\b)/).slice(1);
	return tiles.map((tile) => {
		const [, tag = '', attributes = '', fill = '', option = '', letter = '', text = ''] =
			/^<(button|div) ([^>]*)>\s*<span class="fill([^"]*)"[^>]*?--fill: var\(--ui-option-(\d)\)[^>]*>\s*<span class="letter[^"]*">([^<]*)<\/span>\s*<span class="text[^"]*">([^<]*)<\/span>/.exec(
				tile,
			) ?? [];
		return {
			button: tag === 'button',
			label: /aria-label="([^"]*)"/.exec(attributes)?.[1] ?? '',
			pressed: /aria-pressed="true"/.test(attributes),
			spent: /aria-disabled="true"/.test(attributes),
			ringed: /<span class="ring selected\b/.test(tile),
			faded: /\bfaded\b/.test(fill),
			option,
			letter,
			text,
		};
	});
}

/** The options' words, in their places on screen. */
const wordsOf = (html: string): string[] => tilesOf(html).map(({ text }) => text);

// The options' place while the question's read alone: kept unseen and out of reach, "Get ready…"
// right after it.
const KEPT = /<div class="kept unseen\b[^"]*" inert="">([\s\S]*?)<\/div>\s*(?=<p class="ready\b)/;

/** What the options' place holds while it's kept, unseen and out of reach, or null where it isn't. */
const keptOf = (html: string): string | null => KEPT.exec(html)?.[1] ?? null;

/** What shows: the screen without what its options' place keeps unseen. */
const shownOf = (html: string): string => html.replace(KEPT, '');

// "Answer sent" under the options: its line, and whether what it says is kept unseen.
const SENT =
	/<p class="sent\b[^"]*" role="status">\s*<span class="said\b([^"]*)">([\s\S]*?)<\/span>\s*<\/p>/;

/** "Answer sent" as it's drawn: said, its place kept unseen with nothing said, or not there. */
function sentOf(html: string, texts = t): 'said' | 'unseen' | 'none' {
	const [, classes = '', inner = ''] = SENT.exec(html) ?? [];
	if (!inner.includes(texts('question.sent'))) return 'none';
	return /\bunseen\b/.test(classes) ? 'unseen' : 'said';
}

/** The line's markup, said or kept unseen alike, to tell that it takes the same place either way. */
const sentPlaceOf = (html: string): string =>
	(SENT.exec(html)?.[0] ?? '').replace(/ unseen\b/g, '');

/** The question's options, as the view has them. */
const OPTIONS = VIEWS.question.question.options;

/** Beto's own view of the question, holding his answer, as an index in the server's order. */
const answered = (choice: number | null, index = 3) => ({ index, role: 'player', choice });

describe('a question', () => {
	it('shows its text alone while it’s read, and “Get ready…” in its options’ place, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(snapshotOf('question'), { texts, now: OPENS_AT - 2_000 });
			expect(html, language).toContain(VIEWS.question.question.text);
			expect(html, language).toContain(texts('question.ready'));
			expect(tilesOf(shownOf(html)), language).toEqual([]);
			expect(html, language).not.toContain(texts('question.answered', { ready: 2, total: 4 }));
		}
	});

	it('keeps its options’ place while it’s read, with the very tiles that open, unseen and out of reach, so that nothing moves as they open', () => {
		const double = { ...VIEWS.question, question: { ...VIEWS.question.question, double: true } };
		const long = {
			...VIEWS.question,
			question: {
				...VIEWS.question.question,
				options: VIEWS.question.question.options.map((city) => `${city}, `.repeat(12)),
			},
		};
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			for (const [name, room] of Object.entries({
				plays: snapshotOf('question', { own: answered(null) }),
				double: snapshotOf('question', { view: double }),
				long: snapshotOf('question', { view: long }),
				watches: snapshotOf('question', { you: ZOE }),
				audience: audienceSnapshotOf('question'),
			})) {
				const reading = draw(room, { texts, now: OPENS_AT - 2_000 });
				const open = draw(room, { texts, now: OPENS_AT + 1_000 });
				const kept = keptOf(reading) ?? '';
				expect(tilesOf(kept), `${language} ${name}`).toHaveLength(4);
				expect(tilesOf(kept), `${language} ${name}`).toEqual(tilesOf(open));
				expect(kept.includes(texts('watching')), `${language} ${name}`).toBe(
					open.includes(texts('watching')),
				);
				expect(keptOf(open), `${language} ${name}`).toBeNull();
			}
		}
	});

	it('shows its options only once they open, by the server’s clock, moved forward or back', () => {
		expect(tilesOf(shownOf(draw(snapshotOf('question'), { now: OPENS_AT - 1 })))).toEqual([]);
		expect(tilesOf(draw(snapshotOf('question'), { now: OPENS_AT }))).toHaveLength(4);
		// A clock moved forward past the opening shows them; one moved back before it hides them.
		expect(tilesOf(draw(snapshotOf('question'), { now: OPENS_AT + 9_000 }))).toHaveLength(4);
		const back = draw(snapshotOf('question'), { now: OPENS_AT - 500 });
		expect(tilesOf(shownOf(back))).toEqual([]);
		expect(back).toContain(t('question.ready'));
	});

	it('shows the options in the player’s own order, the production client’s, each with its place’s letter and gradient', () => {
		const tiles = tilesOf(draw(snapshotOf('question')));
		const order = optionOrder(BETO, 3, 4);
		expect(tiles.map(({ text }) => text)).toEqual(order.map((i) => OPTIONS[i]));
		expect(tiles.map(({ letter }) => letter)).toEqual(['A', 'B', 'C', 'D']);
		expect(tiles.map(({ option }) => option)).toEqual(['1', '2', '3', '4']);
		expect(tiles[0]?.label).toBe(`kit.option A ${OPTIONS[order[0] ?? 0]}`);
	});

	it('shows each player their own order', () => {
		const orders = [ANA, BETO, CARO, DANI].map((you) =>
			wordsOf(draw(snapshotOf('question', { you }))),
		);
		for (const [i, you] of [ANA, BETO, CARO, DANI].entries()) {
			expect(orders[i], you).toEqual(optionOrder(you, 3, 4).map((at) => OPTIONS[at]));
		}
		expect(new Set(orders.map((words) => words.join())).size).toBeGreaterThan(1);
	});

	it('opens every option to one who plays while nothing’s picked, with no “Answer sent”', () => {
		const html = draw(snapshotOf('question', { own: answered(null) }));
		const tiles = tilesOf(html);
		expect(tiles).toHaveLength(4);
		expect(tiles.every(({ button, spent, pressed }) => button && !spent && !pressed)).toBe(true);
		expect(sentOf(html)).toBe('unseen');
	});

	it('keeps the place of “Answer sent” from the question’s first showing, unseen until it’s said, so that nothing moves as it comes', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const reading = draw(snapshotOf('question', { own: answered(null) }), {
				texts,
				now: OPENS_AT - 2_000,
			});
			const open = draw(snapshotOf('question', { own: answered(null) }), { texts });
			const picked = draw(snapshotOf('question', { own: answered(0) }), { texts });
			expect(
				[reading, open, picked].map((html) => sentOf(html, texts)),
				language,
			).toEqual(['unseen', 'unseen', 'said']);
			expect(sentPlaceOf(reading), language).toBe(sentPlaceOf(picked));
			expect(sentPlaceOf(open), language).toBe(sentPlaceOf(picked));
			// One who watches says nothing, and keeps no place for it.
			expect(sentOf(draw(snapshotOf('question', { you: ZOE }), { texts }), texts)).toBe('none');
		}
	});

	it('rings the answer the room holds, dims the rest, and keeps them all reachable, after reconnecting too', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			// Option 0, Sydney, is at Beto's second place.
			const html = draw(snapshotOf('question', { own: answered(0) }), { texts });
			const tiles = tilesOf(html);
			expect(tiles, language).toHaveLength(4);
			const place = optionOrder(BETO, 3, 4).indexOf(0);
			expect(tiles.map(({ ringed }) => ringed)).toEqual([0, 1, 2, 3].map((at) => at === place));
			expect(tiles[place]?.pressed, language).toBe(true);
			expect(tiles[place]?.label, language).toBe(`kit.option B Sydney. kit.yourAnswer`);
			expect(
				tiles.filter(({ faded }) => faded),
				language,
			).toHaveLength(3);
			expect(
				tiles.every(({ button, spent }) => button && spent),
				language,
			).toBe(true);
			expect(sentOf(html, texts), language).toBe('said');
		}
	});

	it('takes the room’s answer for the question on screen only, never the one before', () => {
		const html = draw(snapshotOf('question', { own: answered(0, 2) }));
		expect(tilesOf(html)).toHaveLength(4);
		expect(tilesOf(html).some(({ ringed }) => ringed)).toBe(false);
		expect(tilesOf(html).every(({ spent }) => !spent)).toBe(true);
		expect(sentOf(html)).toBe('unseen');
	});

	it('says “Double points!” over a question that counts double, from its reading on', () => {
		const view = { ...VIEWS.question, question: { ...VIEWS.question.question, double: true } };
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			for (const now of [OPENS_AT - 2_000, OPENS_AT + 1_000]) {
				expect(draw(snapshotOf('question', { view }), { texts, now }), language).toContain(
					texts('question.double'),
				);
			}
		}
		expect(draw(snapshotOf('question'))).not.toContain(t('question.double'));
	});

	it('beats “Double points!” within its place, so that nothing that holds it cuts its peak', () => {
		const doubled = <View extends { question: object }>(view: View): View => ({
			...view,
			question: { ...view.question, double: true },
		});
		for (const [name, room] of Object.entries({
			plays: snapshotOf('question', { view: doubled(VIEWS.question) }),
			audience: audienceSnapshotOf('question', { view: doubled(AUDIENCE_VIEWS.question) }),
		})) {
			const style = /<div class="double[^"]*">\s*<div class="pop[^"]*"[^>]*style="([^"]*)"/.exec(
				draw(room),
			)?.[1];
			expect(style, name).toBeDefined();
			// The banner's width at the beat's peak, as a share of its place's.
			const to = Number(/--to: ([\d.]+)/.exec(style ?? '')?.[1]);
			const free = Number(/margin-inline: ([\d.]+)%/.exec(style ?? '')?.[1] ?? 0);
			const peak = (1 - (2 * free) / 100) * to;
			expect(peak, name).toBeLessThanOrEqual(1);
			expect(peak, name).toBeGreaterThan(0.999);
		}
	});

	it('tells one who watches they play from the next question, over options they can’t press', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			for (const room of [
				snapshotOf('question', { you: ZOE }),
				snapshotOf('question', { watching: true }),
				snapshotOf('question', { own: { index: 3, role: 'spectator' } }),
			]) {
				const html = draw(room, { texts });
				expect(html, language).toContain(texts('watching'));
				const tiles = tilesOf(html);
				expect(tiles, language).toHaveLength(4);
				expect(
					tiles.every(({ button, faded }) => !button && faded),
					language,
				).toBe(true);
				expect(sentOf(html, texts), language).toBe('none');
				expect(html, language).toContain(texts('question.answered', { ready: 2, total: 4 }));
			}
			expect(
				shownOf(draw(snapshotOf('question', { you: ZOE }), { texts, now: OPENS_AT - 1 })),
			).not.toContain(texts('watching'));
		}
		expect(draw(snapshotOf('question'))).not.toContain(t('watching'));
	});

	it('dims the options while the room opens again, a press doing nothing, and keeps the pick', () => {
		const tiles = tilesOf(draw(snapshotOf('question', { live: false })));
		expect(tiles).toHaveLength(4);
		expect(tiles.every(({ button, spent, faded }) => button && spent && faded)).toBe(true);
		const kept = tilesOf(draw(snapshotOf('question', { live: false, own: answered(2) })));
		expect(kept.filter(({ ringed }) => ringed)).toHaveLength(1);
	});
});

describe('who answered', () => {
	const view = (
		answered: readonly string[],
		players: readonly string[] = VIEWS.question.players,
	) => ({
		...VIEWS.question,
		players,
		answered,
	});

	/**
	 * The table's row's words and the faces a phone shows, by their initials: those marked as done,
	 * in the order they did it.
	 */
	function rowOf(html: string): { words: string; faces: string[] } {
		const row =
			/<div class="table[^"]*">([\s\S]*?)<\/ul>\s*(<span class="words[\s\S]*?<\/span>)?/.exec(html);
		const done = [
			...(row?.[1] ?? '').matchAll(
				/<li class="chip[^"]*\bdone\b[^"]*" style="--done-at: (\d+);">([\s\S]*?)<\/li>/g,
			),
		].map(([, at, chip]) => ({
			at: Number(at),
			initial: /data-initial="([^"]*)"/.exec(chip ?? '')?.[1] ?? '',
		}));
		return {
			words: (/<span class="words[^"]*">([^<]*)<\/span>/.exec(row?.[2] ?? '')?.[1] ?? '').trim(),
			faces: done.sort((a, b) => a.at - b.at).map(({ initial }) => initial),
		};
	}

	it('says how many answered of how many, with their faces, in each language', () => {
		expect(rowOf(draw(snapshotOf('question')))).toEqual({
			words: '2/4 answered',
			faces: ['A', 'B'],
		});
		expect(rowOf(draw(snapshotOf('question'), { texts: LANGUAGES.es })).words).toBe(
			'Respondieron 2/4',
		);
	});

	it('never waits on one who’s away, and keeps one who answered before stepping away', () => {
		const seats = SEATS.map((one) => (one.id === DANI ? { ...one, away: true } : one));
		expect(rowOf(draw(snapshotOf('question', { seats, view: view([ANA]) }))).words).toBe(
			'1/3 answered',
		);
		expect(rowOf(draw(snapshotOf('question', { seats, view: view([ANA, DANI]) }))).words).toBe(
			'2/4 answered',
		);
	});

	it('never reads more answered than wait, nor counts the audience’s seat or one who left', () => {
		const players = [ANA, BETO, AUDIENCE_SEAT];
		const html = draw(
			snapshotOf('question', { view: view([AUDIENCE_SEAT, CARO, ANA, BETO], players) }),
		);
		expect(rowOf(html)).toEqual({ words: '2/2 answered', faces: ['A', 'B'] });
	});

	it('counts the bots, who answer as players do', () => {
		const seats = SEATS.map((one) => (one.id === CARO ? { ...one, bot: true } : one));
		expect(rowOf(draw(snapshotOf('question', { seats, view: view([CARO]) }))).words).toBe(
			'1/4 answered',
		);
	});

	it('shows twelve at a table', () => {
		const more: GameSeat[] = Array.from({ length: 8 }, (_, i) =>
			seat(`p-${i}`, String.fromCharCode(69 + i)),
		);
		const seats = [...SEATS, ...more];
		const players = seats.map(({ id }) => id);
		const html = draw(snapshotOf('question', { seats, view: view(players.slice(0, 7), players) }));
		expect(rowOf(html).words).toBe('7/12 answered');
		expect(rowOf(html).faces).toHaveLength(7);
		expect(tilesOf(html)).toHaveLength(4);
	});
});

describe('what the player picks', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('is never logged', () => {
		const logs = (['debug', 'info', 'log', 'warn', 'error', 'trace'] as const).map((method) =>
			vi.spyOn(console, method),
		);
		for (const choice of [null, 0, 1, 2, 3]) {
			draw(snapshotOf('question', { own: answered(choice) }));
			draw(snapshotOf('question', { own: answered(choice), live: false }));
		}
		draw(audienceSnapshotOf('question'));
		const order = optionOrder(BETO, 3, 4);
		for (const key of ['1', '2', '3', '4', 'a', 'b', 'c', 'd']) {
			const place = placeOfKey({ key, code: '' }, 4);
			const choice = order[place ?? 0] ?? 0;
			const at = { playing: true, live: true, reading: false, picked: null };
			canAnswer(at, choice);
			canAnswer({ ...at, audience: true, picked: 2 }, choice);
			const tap = { choice, question: 3, heard: null };
			const picked = shownAnswer(tap, { index: 3, own: null, heard: null, failed: false });
			looksOf(order, { picked, pressable: true });
			const vote = { index: 3, choice };
			votedOn(voteAnswered(voteSent(NO_VOTES, vote), vote, 'refused'), 3);
		}
		for (const log of logs) expect(log).not.toHaveBeenCalled();
	});
});
