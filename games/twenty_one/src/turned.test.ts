// A hand's result drawn to HTML on the server's clock, in English and Spanish, as one who plays and
// one who watches, as the production client shows it: until every hand turns, "Let's see the
// cards!" and the points as they stood before the hand; then the verdict at the player's table and
// at each other one, how the player's own hand ended, and everyone's points sliding to the
// server's, place by place. Every outcome, point and winner is the view's: views whose outcomes
// disagree with their cards say what the server says.
import {
	pointsOf,
	type GameSeat,
	type GameSnapshot,
	type GameTranslate,
} from '@partydita/game-kit';
import { twentyOneTurnAt } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	CARO,
	contextOf,
	DANI,
	kit,
	SEATS,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from './fixtures';
import Game from './Game.svelte';
import { rowLabel } from './labels';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** The moment the fixtures' hand turns face up, on the server's clock. */
const TURN = twentyOneTurnAt(VIEWS.result);

/** The screen's HTML at `now` on the server's clock, without the markers Svelte leaves. */
const draw = (
	room: GameSnapshot,
	now: number | null,
	texts: GameTranslate<typeof en> = t,
): string =>
	render(Game, { props: { context: contextOf(room, texts, undefined, now) } }).body.replace(
		/<!--.*?-->/g,
		'',
	);

/** What the points chip in the header reads. */
const chipOf = (html: string): string | undefined =>
	/<button[^>]*class="chip[^"]*"[\s\S]*?<span class="label[^"]*">([^<]*)<\/span>/.exec(html)?.[1];

/** What the table's top says under its title. */
const captionOf = (html: string): string | undefined =>
	/<span class="caption[^"]*">([^<]*)<\/span>/.exec(html)?.[1];

/** The player's own line, as its words read, or undefined for none. */
const lineOf = (html: string): string | undefined => {
	const line = /<p class="line[^"]*" role="status">([\s\S]*?)<\/p>/.exec(html)?.[1];
	return line
		?.replace(/<[^>]*>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
};

/** The rivals' rows, in order: their name, what their hand reads, and its tone, if any. */
const rowsOf = (html: string): string[] =>
	[
		...html.matchAll(
			/<span class="name[^"]*">([^<]*)<\/span>\s*<span class="status(?: (scored|missed))?[^"]*">([^<]*)<\/span>/g,
		),
	].map(([, name, tone, status]) => `${name}: ${status}${tone ? ` (${tone})` : ''}`);

/** Words in `html`, as read, without its tags. */
const wordsOf = (html: string): string =>
	html
		.replace(/<[^>]*>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/**
 * Each other table's line, in order: its names, with what screen readers alone hear of each; who
 * won there, where the line says it; and how many checks show on its faces.
 */
const linesOf = (html: string): { names: string; verdict?: string; checks: number }[] =>
	[...html.matchAll(/<li class="line[^"]*">([\s\S]*?)<\/li>/g)].map(([, line = '']) => {
		const verdict = /<span class="verdict[^"]*">([^<]*)<\/span>/.exec(line)?.[1];
		return {
			names: wordsOf(
				/<span class="names[^"]*">([\s\S]*?)(?:<span class="verdict|<\/p>)/.exec(line)?.[1] ?? '',
			),
			...(verdict === undefined ? {} : { verdict }),
			checks: line.match(/class="check/g)?.length ?? 0,
		};
	});

/** What each row's cards are worth, as the screen shows it, faint or not. */
const totalsOf = (html: string): string[] =>
	[...html.matchAll(/<span class="total( faded)?[^"]*">\s*([^<]*?)\s*<\/span>/g)].map(
		([, faded, total]) => `${total ?? ''}${faded ? ' (faded)' : ''}`,
	);

/** The player's own total. */
const ownTotalOf = (html: string): string | undefined =>
	/<p class="total[^"]*">([^<]*)<\/p>/.exec(html)?.[1]?.trim();

/**
 * What shows: the screen without the place the player's hint and Hit and Stand keep, unseen and out
 * of reach, once the hand is done.
 */
function shownOf(html: string): string {
	const start = html.search(/<div class="kept[\s"]/);
	if (start < 0) return html;
	const tags = /<div[\s>]|<\/div>/g;
	tags.lastIndex = start + 1;
	let depth = 1;
	for (let tag = tags.exec(html); tag !== null; tag = tags.exec(html)) {
		depth += tag[0] === '</div>' ? -1 : 1;
		if (depth === 0) return html.slice(0, start) + html.slice(tag.index + tag[0].length);
	}
	return html.slice(0, start);
}

/** What the player's own hand says of how it stands, under its cards, or undefined for none. */
const stateOf = (html: string): string | undefined =>
	/<p class="state[^"]*">([^<]*)<\/p>/.exec(html)?.[1];

/** Whether the player's own line shows in mint, as for a hand that scored. */
const lineScored = (html: string): boolean => /<p class="line[^"]*\bscored\b/.test(html);

/**
 * Everyone's points under the hand, as each row reads to a screen reader, in the order they're
 * listed: on its first frame, as here, where they stood before the hand, sliding and counting from
 * there. A face's initial and the total's number, which a screen reader skips, aren't read.
 */
const pointsRows = (html: string): string[] | undefined => {
	const list = /<ol class="ranked[^"]*"[^>]*>([\s\S]*?)<\/ol>/.exec(html)?.[1];
	return list
		?.split(/<li\b/)
		.slice(1)
		.map((row) =>
			row
				.replace(/^[^>]*>/, '')
				.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '')
				.replace(/<[^>]*>/g, ' ')
				.replace(/\s+/g, ' ')
				.trim(),
		);
};

/** The fixtures' hand settled, changed by `change`, on Beto's screen unless told otherwise. */
const settled = (change: object = {}, room: Parameters<typeof snapshotOf>[1] = {}): GameSnapshot =>
	snapshotOf('result', { view: { ...VIEWS.result, ...change }, ...room });

/** The outcomes of a hand at Ana and Beto's table, Caro and Dani's as in the fixtures. */
const outcomes = (ana: [string, number], beto: [string, number]) => ({
	result: {
		outcomes: {
			...VIEWS.result.result.outcomes,
			[ANA]: { outcome: ana[0], points: ana[1] },
			[BETO]: { outcome: beto[0], points: beto[1] },
		},
	},
});

/** Every word a hand's result says of how it went, in `texts`' language. */
const outcomeWords = (texts: GameTranslate<typeof en>): string[] => [
	texts('you.win'),
	texts('you.lose'),
	texts('you.bust'),
	texts('outcome.win'),
	texts('outcome.lose'),
	texts('table.allBust'),
	kit('kit.gained', { points: 1 }),
];

describe('a hand’s result before every hand turns', () => {
	it('says only “Let’s see the cards!”, and nothing of how the hand went, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			for (const now of [VIEWS.result.revealAt, TURN - 300, TURN - 1, null]) {
				const html = draw(settled(), now, texts);
				const at = `${language} at ${now}`;
				expect(captionOf(html), at).toBe(texts('table.flipping'));
				expect(lineOf(html), at).toBeUndefined();
				// Everyone's points where they stood before the hand, as while it was played, equal
				// ones by the hands won before it, with nothing the hand gave.
				expect(pointsRows(html), at).toEqual([
					`1 Ana ${pointsOf(kit, 2)}`,
					`2 ${kit('kit.you', { name: 'Beto' })} ${pointsOf(kit, 1)}`,
					`3 Caro ${pointsOf(kit, 1)}`,
					`4 Dani ${pointsOf(kit, 0)}`,
				]);
				expect(pointsRows(html), at).toEqual(pointsRows(draw(snapshotOf('play'), 0, texts)));
				for (const word of outcomeWords(texts)) expect(html, `${at}: ${word}`).not.toContain(word);
			}
		}
		expect(draw(settled(), TURN - 1, LANGUAGES.es)).toContain(es['table.flipping']);
	});

	it('keeps the rival’s cards face down but the first, “Stood”, and checks everyone at the other table, a bust included, with no verdict', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(settled(), TURN - 1, texts);
			const stood = texts('state.stood');
			expect(rowsOf(html), language).toEqual([`Ana: ${stood}`]);
			expect(totalsOf(html), language).toEqual(['10 (faded)']);
			expect(html, language).not.toContain(`aria-label="${rowLabel(texts, ['KD', '9H'])}"`);
			expect(html, language).toContain(`aria-label="${rowLabel(texts, ['KD'], 1)}"`);
			// The other table shows no cards, and no verdict before the turn.
			expect(html, language).not.toContain(rowLabel(texts, ['5C'], 2));
			expect(linesOf(html), language).toEqual([
				{ names: `Caro ${stood} ${texts('table.vs')} Dani ${stood}`, checks: 2 },
			]);
		}
	});

	it('shows the player’s own cards and how their hand stands, alone, with no Hit or Stand', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(settled(), TURN - 1, texts);
			expect(stateOf(html), language).toBe(texts('state.stood'));
			expect(html, language).toContain(`aria-label="${rowLabel(texts, ['9S', '7D', '4H'])}"`);
			// The hint and Hit and Stand only as their place, unseen and out of reach, which a
			// computer keeps.
			const shown = shownOf(html);
			expect(shown, language).not.toContain(texts('hand.hit'));
			expect(shown, language).not.toContain(texts('hand.hint'));
			expect(html, language).not.toMatch(/data-place="(hit|stand)"/);
		}
		const busted = settled({
			hands: { ...VIEWS.result.hands, [BETO]: { cards: ['9S', '7D', 'KH'], done: true } },
		});
		expect(stateOf(draw(busted, TURN - 1))).toBe(t('state.bust'));
	});

	it('holds the player’s points where they stood before the hand', () => {
		// Beto won the hand's point: 2 by the server, 1 before the hand.
		expect(chipOf(draw(settled(), TURN - 1))).toBe(pointsOf(kit, 1));
		expect(chipOf(draw(settled(), null))).toBe(pointsOf(kit, 1));
		// A doubled hand's two points, too.
		const doubled = settled({
			double: true,
			scores: { ...VIEWS.result.scores, [BETO]: 3 },
			...outcomes(['lose', 0], ['win', 2]),
		});
		expect(chipOf(draw(doubled, TURN - 1))).toBe(pointsOf(kit, 1));
		expect(chipOf(draw(doubled, TURN))).toBe(pointsOf(kit, 3));
	});
});

describe('a hand’s result once every hand turned', () => {
	it('turns at the protocol’s moment on the server’s clock, a clock moved forward included', () => {
		expect(captionOf(draw(settled(), TURN - 1))).toBe(t('table.flipping'));
		for (const now of [TURN, TURN + 250, TURN + 4_000]) {
			const html = draw(settled(), now);
			expect(captionOf(html), String(now)).toBe(t('table.wins', { names: 'Beto', total: 20 }));
			expect(chipOf(html), String(now)).toBe(pointsOf(kit, 2));
		}
	});

	it('says who won at the player’s table, how the player did, and everyone’s points, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(settled(), TURN, texts);
			expect(captionOf(html), language).toBe(texts('table.wins', { names: 'Beto', total: 20 }));
			expect(lineOf(html), language).toBe(
				`${texts('you.win')} ${kit('kit.gained', { points: 1 })}`,
			);
			expect(lineScored(html), language).toBe(true);
			// Each row: its place, then the name, what the hand gave and the total in words.
			expect(pointsRows(html), language).toEqual([
				`1 Ana ${pointsOf(kit, 2)}`,
				`2 ${kit('kit.you', { name: 'Beto' })} ${kit('kit.gained', { points: 1 })} ${pointsOf(kit, 1)}`,
				`3 Caro ${kit('kit.gained', { points: 1 })} ${pointsOf(kit, 1)}`,
				`4 Dani ${pointsOf(kit, 0)}`,
			]);
		}
	});

	it('turns every card face up, says how the rival’s hand ended, in mint or coral, and who won the other table', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(settled(), TURN, texts);
			const stood = texts('state.stood');
			expect(rowsOf(html), language).toEqual([`Ana: ${texts('outcome.lose')} (missed)`]);
			expect(totalsOf(html), language).toEqual(['19']);
			expect(html, language).toContain(`aria-label="${rowLabel(texts, ['KD', '9H'])}"`);
			expect(html, language).not.toContain(rowLabel(texts, ['5C', '10S', '9D']));
			expect(linesOf(html), language).toEqual([
				{
					names: `Caro ${stood} ${texts('table.vs')} Dani ${stood}`,
					verdict: texts('table.wins', { names: 'Caro', total: 17 }),
					checks: 2,
				},
			]);
			expect(stateOf(html), language).toBeUndefined();
		}
	});

	it('says only the total a soft hand settled with, in its row and in the player’s own hand', () => {
		// Ana stood on her ace and six; Beto on his ace, two and four.
		const soft = settled({
			hands: {
				...VIEWS.result.hands,
				[ANA]: { cards: ['AH', '6S'], done: true },
				[BETO]: { cards: ['AS', '2D', '4H'], done: true },
			},
		});
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(soft, TURN, texts);
			const anas = rowLabel(texts, ['AH', '6S'], 0, true);
			expect(totalsOf(html), language).toEqual(['17']);
			expect(anas, language).toMatch(/: 17$/);
			expect(html, language).toContain(`aria-label="${anas}"`);
			expect(ownTotalOf(html), language).toBe('17');
			expect(html, language).toContain(
				`aria-label="${rowLabel(texts, ['AS', '2D', '4H'], 0, true)}"`,
			);
			expect(html, language).not.toContain(texts('hand.soft', { low: 7, high: 17 }));
			// Before the turn too, the player's own hand says the total it settled with.
			expect(ownTotalOf(draw(soft, TURN - 1, texts)), language).toBe('17');
		}
	});

	it('says a tie at the player’s table, and the push with its point', () => {
		const tie = settled({
			hands: { ...VIEWS.result.hands, [ANA]: { cards: ['KD', 'QH'], done: true } },
			scores: { ...VIEWS.result.scores, [ANA]: 3 },
			wins: { ...VIEWS.result.wins, [ANA]: 3 },
			...outcomes(['push', 1], ['push', 1]),
		});
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(tie, TURN, texts);
			const names = `Ana ${texts('and')} Beto`;
			expect(captionOf(html), language).toBe(texts('table.tie', { names, total: 20 }));
			expect(lineOf(html), language).toBe(
				`${texts('you.push')} ${kit('kit.gained', { points: 1 })}`,
			);
			expect(lineScored(html), language).toBe(true);
		}
	});

	it('says everyone at the player’s table went over, and the player’s own bust, unscored', () => {
		const over = settled({
			hands: {
				...VIEWS.result.hands,
				[ANA]: { cards: ['KD', '9H', '5S'], done: false },
				[BETO]: { cards: ['9S', '7D', 'KH'], done: false },
			},
			scores: { ...VIEWS.result.scores, [BETO]: 1 },
			wins: { ...VIEWS.result.wins, [BETO]: 1 },
			...outcomes(['bust', 0], ['bust', 0]),
		});
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(over, TURN, texts);
			expect(captionOf(html), language).toBe(texts('table.allBust'));
			expect(lineOf(html), language).toBe(texts('you.bust'));
			expect(lineScored(html), language).toBe(false);
			expect(chipOf(html), language).toBe(pointsOf(kit, 1));
		}
	});

	it('gives a doubled hand’s two points', () => {
		const doubled = settled({
			double: true,
			scores: { ...VIEWS.result.scores, [BETO]: 3 },
			...outcomes(['lose', 0], ['win', 2]),
		});
		const html = draw(doubled, TURN);
		expect(lineOf(html)).toBe(`${t('you.win')} ${kit('kit.gained', { points: 2 })}`);
		expect(pointsRows(html)?.[1]).toBe(
			`2 ${kit('kit.you', { name: 'Beto' })} ${kit('kit.gained', { points: 2 })} ${pointsOf(kit, 1)}`,
		);
	});

	it('says what the server says, where its outcomes disagree with the cards', () => {
		// Beto's 20 beats Ana's 19 by the cards; the server gave Ana the hand.
		const disagreeing = settled({
			scores: { ...VIEWS.result.scores, [ANA]: 3, [BETO]: 1 },
			wins: { ...VIEWS.result.wins, [ANA]: 3, [BETO]: 1 },
			...outcomes(['win', 1], ['lose', 0]),
		});
		const html = draw(disagreeing, TURN);
		expect(captionOf(html)).toBe(t('table.wins', { names: 'Ana', total: 19 }));
		expect(lineOf(html)).toBe(t('you.lose'));
		expect(lineScored(html)).toBe(false);
		expect(chipOf(html)).toBe(pointsOf(kit, 1));
		expect(pointsRows(html)?.[0]).toBe(
			`1 Ana ${kit('kit.gained', { points: 1 })} ${pointsOf(kit, 2)}`,
		);
		expect(chipOf(draw(disagreeing, TURN - 1))).toBe(pointsOf(kit, 1));
	});

	it('turns a hand dealt straight to its result at its own moment', () => {
		// Every seat was dealt a 21 of two cards: the fourth hand settles as it's dealt.
		const naturals = {
			[ANA]: { cards: ['AS', 'KD'], done: true },
			[BETO]: { cards: ['QH', 'AD'], done: true },
			[CARO]: { cards: ['AC', 'JS'], done: true },
			[DANI]: { cards: ['10D', 'AH'], done: true },
		};
		const pushes = Object.fromEntries(
			[ANA, BETO, CARO, DANI].map((id) => [id, { outcome: 'push', points: 1 }]),
		);
		const next = settled({
			hand: 4,
			hands: naturals,
			revealAt: VIEWS.result.revealAt + 6_000,
			scores: { [ANA]: 3, [BETO]: 3, [CARO]: 3, [DANI]: 1 },
			wins: { [ANA]: 3, [BETO]: 3, [CARO]: 3, [DANI]: 1 },
			result: { outcomes: pushes },
		});
		const at = TURN + 6_000;
		expect(captionOf(draw(next, at - 1))).toBe(t('table.flipping'));
		expect(chipOf(draw(next, at - 1))).toBe(pointsOf(kit, 2));
		const html = draw(next, at);
		expect(captionOf(html)).toBe(t('table.tie', { names: `Ana ${t('and')} Beto`, total: 21 }));
		expect(lineOf(html)).toBe(`${t('you.push')} ${kit('kit.gained', { points: 1 })}`);
	});

	it('gives one who watches no table and no line of their own, but each table’s verdict and everyone’s points', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			for (const now of [TURN - 1, TURN]) {
				const html = draw(settled({}, { you: ZOE }), now, texts);
				const at = `${language} at ${now}`;
				expect(captionOf(html), at).toBeUndefined();
				expect(html, at).toContain(texts('watching'));
				expect(lineOf(html), at).toBeUndefined();
				expect(chipOf(html), at).toBe(kit('kit.scores'));
			}
			const html = draw(settled({}, { you: ZOE }), TURN, texts);
			expect(
				linesOf(html).map(({ verdict }) => verdict),
				language,
			).toEqual([
				texts('table.wins', { names: 'Beto', total: 20 }),
				texts('table.wins', { names: 'Caro', total: 17 }),
			]);
			expect(pointsRows(html), language).toHaveLength(4);
		}
	});

	it('ranks twelve at the table under the hand', () => {
		const ids = Array.from({ length: 12 }, (_, seat) => `p-${seat + 1}`);
		const seats = [
			...SEATS,
			...ids.map((id): GameSeat => ({
				id,
				name: id,
				avatar: null,
				character: { body: 'pink', accessory: 'none', accent: 'pink' },
				bot: false,
				away: false,
			})),
		];
		const twelve = settled(
			{
				players: ids,
				scores: Object.fromEntries(ids.map((id, seat) => [id, seat % 3])),
				wins: Object.fromEntries(ids.map((id, seat) => [id, seat % 3])),
				hands: Object.fromEntries(ids.map((id) => [id, { cards: ['9S', '7D'], done: true }])),
				tables: Array.from({ length: 6 }, (_, table) => ids.slice(table * 2, table * 2 + 2)),
				result: {
					outcomes: Object.fromEntries(
						ids.map((id, seat) => [
							id,
							seat % 3 > 0 ? { outcome: 'win', points: 1 } : { outcome: 'lose', points: 0 },
						]),
					),
				},
			},
			{ you: 'p-3', seats },
		);
		const rows = pointsRows(draw(twelve, TURN)) ?? [];
		expect(rows).toHaveLength(12);
		expect(rows.filter((row) => row.includes(kit('kit.gained', { points: 1 })))).toHaveLength(8);
		expect(captionOf(draw(twelve, TURN))).toBe(t('table.wins', { names: 'p-3', total: 16 }));
	});
});
