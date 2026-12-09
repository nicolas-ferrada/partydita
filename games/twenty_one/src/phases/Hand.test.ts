// A hand while it's played, drawn to HTML in English and Spanish: the player's table on one card,
// "Your table" with whom the player plays against and the deck, their rivals' rows in a well, each
// one's first card and backs, "vs", and the player's own hand from their own view of it alone, with
// its total, Hit and Stand, or how it stands once done; then every other table as a line, its
// names joined by "vs", a check on who stood, and no cards, each one's verdict in its place, unseen;
// and everyone's points, where they stood before the hand, from its first moment; with 2, 3, 4, 9
// and 12 players, on the doubled hand, to one who watches, and with a rival who left. A 21 on the
// deal shows its words and confetti only where the screen cheers it as news.
import {
	namesList,
	namesOf,
	placeFocus,
	pointsOf,
	type GameSeat,
	type GameSnapshot,
	type GameTranslate,
} from '@partydita/game-kit';
import { readTwentyOneGame, type TwentyOneGame } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';
import type { Cheer } from '../cheer';
import {
	ANA,
	BETO,
	CARO,
	contextOf,
	DANI,
	kit,
	NINE,
	OWN,
	SEATS,
	snapshotOf,
	translatorOf,
	TWO,
	VIEWS,
	ZOE,
} from '../fixtures';
import Game from '../Game.svelte';
import { cardName, rowLabel } from '../labels';
import type { Play } from '../play';
import { screenOf } from '../screen';
import { en } from '../texts/en';
import { es } from '../texts/es';
import Hand from './Hand.svelte';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** HTML without the markers Svelte leaves for hydration. */
const bare = (html: string): string => html.replace(/<!--.*?-->/gs, '');

/** The game's screen, as `room` draws it in `texts`' language. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	bare(render(Game, { props: { context: contextOf(room, texts) } }).body);

/** The phase alone, as the game hands it what it keeps from one snapshot to the next. */
function drawHand(
	room: GameSnapshot,
	{
		cheer = null,
		deciding = false,
		turned = false,
		texts = t,
	}: {
		cheer?: Cheer | null;
		deciding?: boolean;
		turned?: boolean;
		texts?: GameTranslate<typeof en>;
	} = {},
): string {
	const screen = screenOf(room);
	const game = screen.game as Exclude<TwentyOneGame, { phase: 'game_over' }>;
	const play: Play = {
		t: texts,
		kit,
		clock: { now: () => 0 },
		you: screen.you,
		seatOf: (id) => screen.seats.get(id),
		...namesOf(kit, () => screen),
		send() {},
		claimBack: () => () => {},
	};
	const props = {
		play,
		game,
		screen,
		dealing: false,
		cheer,
		deciding,
		focus: placeFocus('x'),
		turned,
	};
	return bare(render(Hand, { props }).body);
}

/** What the table's top says under its title. */
const captionOf = (html: string): string =>
	(/<span class="caption[^"]*">([^<]*)<\/span>/.exec(html)?.[1] ?? '').trim();

/** The rivals' rows, in order: their name and what their hand reads. */
const rowsOf = (html: string): [string, string][] =>
	[
		...html.matchAll(
			/<span class="name[^"]*">([^<]*)<\/span>\s*<span class="status[^"]*">([^<]*)<\/span>/g,
		),
	].map(([, name, status]) => [name ?? '', status ?? '']);

/**
 * Each other table's line, in order: its names as read, with what screen readers alone hear of each,
 * and how many checks show on its faces.
 */
const linesOf = (html: string): [string, number][] =>
	[...html.matchAll(/<li class="line[^"]*">([\s\S]*?)<\/li>/g)].map(([, line = '']) => [
		(/<span class="names[^"]*">([\s\S]*?)<\/p>/.exec(line)?.[1] ?? '')
			.replace(/<[^>]*>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim(),
		line.match(/class="check/g)?.length ?? 0,
	]);

/** The player's own hand, at the foot of their table's card, up to the other tables, if any. */
const mineOf = (html: string): string => {
	const start = html.indexOf('<div class="mine');
	const end = html.indexOf('<div class="side', start);
	return html.slice(start, end < 0 ? undefined : end);
};

/** What each card row is worth, as the screen shows it, faint or not. */
const totalsOf = (html: string): string[] =>
	[...html.matchAll(/<span class="total( faded)?[^"]*">\s*([^<]*?)\s*<\/span>/g)].map(
		([, faded, total]) => `${total ?? ''}${faded ? ' (faded)' : ''}`,
	);

/** What a screen reader hears of each row of cards. */
const labelsOf = (html: string): string[] =>
	[...html.matchAll(/role="img" aria-label="([^"]*)"/g)].map(([, label]) => label ?? '');

/** The player's own total. */
const ownTotalOf = (html: string): string | undefined =>
	/<p class="total[^"]*">([^<]*)<\/p>/.exec(html)?.[1]?.trim();

/** Hit and Stand, by their places, with their words. */
const actionsOf = (html: string): string[] =>
	[...html.matchAll(/<button[^>]*data-place="(\w+)"[\s\S]*?<span class="fit[^"]*">([^<]*)</g)].map(
		([, place, words]) => `${place}: ${(words ?? '').trim()}`,
	);

/** The player's state, once their hand is done. */
const stateOf = (html: string): string | undefined =>
	/<p class="state[^"]*">([^<]*)<\/p>/.exec(html)?.[1]?.trim();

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

/** Under the player's cards, what decides the hand, or how it stands, whole. */
const thenOf = (html: string): string => divOf(html, /<div class="then[\s"]/);

/** What keeps Hit and Stand's place unseen once the hand is done, whole, or nothing. */
const keptOf = (html: string): string => divOf(html, /<div class="kept[\s"]/);

/** Hit and Stand, as drawn, without where the focus comes back to: their place's shape. */
const decisionsOf = (html: string): string =>
	divOf(html, /<div class="decisions[\s"]/).replace(/ data-place="\w+"/g, '');

/** The play phase's view with `changes`. */
const playing = (changes: object = {}) => ({ ...VIEWS.play, ...changes });

/** `count` players seated in arrival order, Beto second, each dealt in, paired two by two. */
function tableOf(count: number) {
	const ids = [ANA, BETO, CARO, DANI, ...Array.from({ length: 8 }, (_, n) => `p-${n + 5}`)];
	const players = ids.slice(0, count);
	const seats: GameSeat[] = players.map((id, n) => ({
		id,
		name: SEATS[n]?.name ?? `Player ${n + 1}`,
		avatar: null,
		character: { body: 'pink', accessory: 'none', accent: 'pink' },
		bot: n > 3,
		away: false,
	}));
	const tables: string[][] = [];
	for (let at = 0; at < players.length; at += 2) tables.push(players.slice(at, at + 2));
	const odd = tables.at(-1)?.length === 1 && tables.length > 1 ? tables.pop() : undefined;
	if (odd) tables.at(-1)?.push(...odd);
	const cards = ['KD', '9S', 'AH', '5C', '7H', 'QS', '2D', '10C', '8S', 'JH', '3C', '6D'];
	const hands = Object.fromEntries(
		players.map((id, n) => [id, { cards: [cards[n]], hidden: 1, done: n % 3 === 2 }]),
	);
	const zero = Object.fromEntries(players.map((id) => [id, 0]));
	return {
		view: playing({ players, hands, tables, scores: zero, wins: zero }),
		seats,
	};
}

describe('the hand in play', () => {
	it('draws the player’s table, their rival, “vs”, their own hand, and the other table as a line, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(snapshotOf('play'), texts);
			expect(captionOf(html), language).toBe(texts('table.against', { names: 'Ana' }));
			expect(html, language).toContain(`>${texts('table.title')}<`);
			expect(html, language).toMatch(
				new RegExp(`<p class="vs[^"]*"><span[^>]*>${texts('table.vs')}</span></p>`),
			);
			expect(html, language).toContain(`>${texts('hand.title')}<`);
			expect(html, language).toContain(texts('hand.hint'));
			expect(actionsOf(html), language).toEqual([
				`hit: ${texts('hand.hit')}`,
				`stand: ${texts('hand.stand')}`,
			]);
			expect(rowsOf(html), language).toEqual([['Ana', texts('state.thinking')]]);
			expect(ownTotalOf(html), language).toBe('20');
			expect(totalsOf(html), language).toEqual(['10 (faded)']);
			expect(labelsOf(html), language).toEqual([
				rowLabel(texts, ['KD'], 1),
				rowLabel(texts, OWN.cards),
			]);
			// The other table: its names, what each one's hand reads for screen readers, a check on
			// Caro, who stood, and none of its cards.
			expect(html, language).toContain(`>${texts('table.others')}<`);
			const [stood, thinking, vs] = [
				texts('state.stood'),
				texts('state.thinking'),
				texts('table.vs'),
			];
			expect(linesOf(html), language).toEqual([[`Caro ${stood} ${vs} Dani ${thinking}`, 1]]);
			expect(html, language).not.toContain(rowLabel(texts, ['AH'], 1));
		}
	});

	it('draws every other table of nine as a line under the player’s table, checks on those who stood', () => {
		const html = draw(snapshotOf('play', { view: NINE.play, seats: NINE.seats }));
		const [stood, thinking, vs] = [t('state.stood'), t('state.thinking'), t('table.vs')];
		expect(captionOf(html)).toBe(t('table.against', { names: `Ana ${t('and')} Caro` }));
		expect(rowsOf(html)).toEqual([
			['Ana', thinking],
			['Caro', stood],
		]);
		expect(linesOf(html)).toEqual([
			[`Dani ${thinking} ${vs} Eli ${stood}`, 1],
			[`Fer ${stood} ${vs} Gus ${thinking}`, 1],
			[`Hugo ${stood} ${vs} Ivan ${thinking}`, 1],
		]);
		// Cards only at the player's table: their two rivals' and their own.
		expect(labelsOf(html)).toHaveLength(3);
	});

	it('rings the player’s table while it waits on them, and draws the deck in its top', () => {
		const html = draw(snapshotOf('play'));
		expect(html).toMatch(/class="panel highlight[^"]*"/);
		expect(html).toMatch(/class="deck[^"]*" aria-hidden="true"/);
	});

	it('words both totals of a soft hand', () => {
		const own = { hand: 3, cards: ['AS', '5H'], done: false };
		expect(ownTotalOf(draw(snapshotOf('play', { own })))).toBe(
			t('hand.soft', { low: 6, high: 16 }),
		);
	});

	it('draws the player’s first card and backs, with no total, until their own view comes', () => {
		const html = draw(snapshotOf('play', { own: null }));
		expect(ownTotalOf(html)).toBe('');
		expect(labelsOf(mineOf(html))[0]).toBe(rowLabel(t, ['9S'], 2));
		expect(actionsOf(html)).toHaveLength(2);
	});

	it('draws none of the player’s cards from their view of another hand', () => {
		const html = draw(snapshotOf('play', { own: { ...OWN, hand: 2 } }));
		expect(labelsOf(mineOf(html))[0]).toBe(rowLabel(t, ['9S'], 2));
		expect(ownTotalOf(html)).toBe('');
	});

	it('says how the player’s hand stands once it’s done, waiting for the others', () => {
		const cases = [
			[{ ...OWN, done: true }, 'state.stood', '20'],
			[{ hand: 3, cards: ['9S', '7D', '8H'], done: true }, 'state.bust', '24'],
			[{ hand: 3, cards: ['9S', '2D', 'KH'], done: true }, 'state.twentyOne', '21'],
			[{ hand: 3, cards: ['AS', 'KH'], done: true }, 'state.natural', '21'],
		] as const;
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			for (const [own, state, total] of cases) {
				const html = draw(snapshotOf('play', { own }), texts);
				expect(stateOf(html), `${language} ${state}`).toBe(
					texts('hand.waiting', { state: texts(state) }),
				);
				expect(ownTotalOf(html), state).toBe(total);
				expect(actionsOf(html), state).toEqual([]);
				expect(html, state).not.toMatch(/class="panel highlight/);
			}
		}
	});

	it('keeps Hit and Stand’s place, unseen, once the hand is done, how it stands in it, so that nothing moves as the player decides', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const open = drawHand(snapshotOf('play'), { texts });
			const stood = drawHand(snapshotOf('play', { own: { ...OWN, done: true } }), { texts });
			// Open, Hit and Stand themselves, with nothing kept.
			expect(actionsOf(open), language).toHaveLength(2);
			expect(keptOf(open), language).toBe('');
			// Done, how it stands, over the same Hit and Stand, kept unseen with no place for the focus.
			expect(actionsOf(stood), language).toEqual([]);
			expect(stateOf(thenOf(stood)), language).toBe(
				texts('hand.waiting', { state: texts('state.stood') }),
			);
			expect(keptOf(stood), language).toMatch(/^<div class="kept[^"]*" aria-hidden="true" inert/);
			expect(keptOf(stood), language).not.toMatch(/^<div class="kept settled/);
			expect(decisionsOf(keptOf(stood)), language).toBe(decisionsOf(open));
			// Settled, nobody decides any more: how it stands alone, over the hint's place as well,
			// kept as the hand settles, which only a computer's styles keep.
			const settled = keptOf(drawHand(snapshotOf('result'), { texts }));
			expect(settled, language).toMatch(/^<div class="kept settled[^"]*" aria-hidden="true" inert/);
			expect(settled, language).toContain(texts('hand.hint'));
			expect(decisionsOf(settled), language).toBe(decisionsOf(open));
		}
	});

	it('cheers a 21 over how the hand stands, in Hit and Stand’s place, as the hit that made it closes the hand', () => {
		const own = { hand: 3, cards: ['9S', '2D', 'KH'], done: true };
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = drawHand(snapshotOf('play', { own }), {
				cheer: { hand: 3, kind: 'twentyOne' },
				texts,
			});
			const then = thenOf(html);
			expect(then, language).toMatch(
				new RegExp(`class="twenty-one[^"]*">${texts('state.twentyOne')}<`),
			);
			expect(stateOf(then), language).toBe(
				texts('hand.waiting', { state: texts('state.twentyOne') }),
			);
			expect(decisionsOf(keptOf(html)), language).not.toBe('');
		}
	});

	it('says the player stood where the table says so before their own view does', () => {
		const hands = { ...VIEWS.play.hands, [BETO]: { cards: ['9S'], hidden: 2, done: true } };
		const html = draw(snapshotOf('play', { view: playing({ hands }), own: null }));
		expect(stateOf(html)).toBe(t('hand.waiting', { state: t('state.stood') }));
		expect(actionsOf(html)).toEqual([]);
	});

	it('never shows a 21 or a bust in anyone else’s row while the hand is played', () => {
		// Beto went over, and Ana has a 21 on the deal, which each one's own view alone says.
		const bust = { hand: 3, cards: ['9S', '7D', '8H'], done: true };
		const natural = { hand: 3, cards: ['KD', 'AH'], done: true };
		const betos = draw(snapshotOf('play', { own: bust }));
		const anas = draw(snapshotOf('play', { you: ANA, own: natural }));
		expect(stateOf(betos)).toBe(t('hand.waiting', { state: t('state.bust') }));
		expect(stateOf(anas)).toBe(t('hand.waiting', { state: t('state.natural') }));
		// On Ana's screen Beto is thinking still, his first card showing, and on Beto's, Ana too.
		expect(rowsOf(anas)[0]).toEqual(['Beto', t('state.thinking')]);
		expect(labelsOf(anas)[0]).toBe(rowLabel(t, ['9S'], 2));
		expect(rowsOf(betos)[0]).toEqual(['Ana', t('state.thinking')]);
		expect(labelsOf(betos)[0]).toBe(rowLabel(t, ['KD'], 1));
		for (const card of ['7D', '8H'] as const) expect(anas).not.toContain(cardName(t, card));
		expect(anas).not.toContain(t('state.bust'));
		expect(betos).not.toContain(t('state.natural'));
	});

	it('lists two players alone, three at one table, and twelve as six tables', () => {
		const two = tableOf(2);
		const html2 = draw(snapshotOf('play', { view: two.view, seats: two.seats, own: null }));
		expect(captionOf(html2)).toBe(t('table.against', { names: 'Ana' }));
		expect(rowsOf(html2).map(([name]) => name)).toEqual(['Ana']);
		expect(html2).not.toContain(t('table.others'));

		const three = tableOf(3);
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html3 = draw(
				snapshotOf('play', { view: three.view, seats: three.seats, own: null }),
				texts,
			);
			const names = namesList(['Ana', 'Caro'], texts('and'));
			expect(captionOf(html3), language).toBe(texts('table.against', { names }));
			expect(rowsOf(html3).map(([name]) => name)).toEqual(['Ana', 'Caro']);
		}

		const twelve = tableOf(12);
		const html12 = draw(snapshotOf('play', { view: twelve.view, seats: twelve.seats, own: null }));
		expect(rowsOf(html12).map(([name]) => name)).toEqual(['Ana']);
		expect(linesOf(html12)).toHaveLength(5);
		expect(linesOf(html12)[0]?.[0]).toMatch(/^Caro .* Dani /);
	});

	it('says the last hand counts double over the table, and only then', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(snapshotOf('play', { view: playing({ double: true }) }), texts);
			expect(html, language).toContain(texts('double'));
			expect(html, language).toMatch(/class="panel highlight yellow/);
			expect(draw(snapshotOf('play'), texts), language).not.toContain(texts('double'));
		}
	});

	it('tells one who watches that they play from the next hand, with no table, every table a line', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(snapshotOf('play', { you: ZOE, own: null }), texts);
			expect(html, language).toContain(texts('watching'));
			expect(captionOf(html), language).toBe('');
			expect(html, language).not.toContain(`>${texts('table.title')}<`);
			expect(html, language).not.toMatch(/class="deck/);
			expect(actionsOf(html), language).toEqual([]);
			expect(html, language).not.toContain(texts('hand.title'));
			expect(rowsOf(html), language).toEqual([]);
			expect(labelsOf(html), language).toEqual([]);
			expect(linesOf(html).map(([names]) => names.split(' ')[0])).toEqual(['Ana', 'Caro']);
		}
	});

	it('gives a rival who left no row, and says the goal to the player left alone, with no “vs”', () => {
		const hands = Object.fromEntries(Object.entries(VIEWS.play.hands).filter(([id]) => id !== ANA));
		const view = playing({ players: [BETO, CARO, DANI], hands });
		const html = draw(snapshotOf('play', { view, seats: SEATS.slice(1) }));
		expect(captionOf(html)).toBe(t('table.goal'));
		expect(rowsOf(html)).toEqual([]);
		expect(html).not.toMatch(/class="rivals/);
		expect(html).not.toMatch(/<p class="vs/);
		expect(linesOf(html)).toHaveLength(1);
		expect(actionsOf(html)).toHaveLength(2);
	});

	it('names the audience’s seat as such, as one more rival', () => {
		const hands = { ...VIEWS.play.hands, '@publico': { cards: ['QS'], hidden: 1, done: false } };
		const tables = [
			[ANA, BETO, '@publico'],
			[CARO, DANI],
		];
		const html = draw(snapshotOf('play', { view: playing({ hands, tables }) }));
		expect(rowsOf(html)[1]).toEqual([kit('scoreboard.audience'), t('state.thinking')]);
	});

	it('keeps Hit and Stand within reach while one is on its way, waiting', () => {
		const html = drawHand(snapshotOf('play'), { deciding: true });
		const buttons = [...html.matchAll(/<button[^>]*data-place="\w+"[^>]*>/g)].map(([tag]) => tag);
		expect(buttons).toHaveLength(2);
		for (const tag of buttons) {
			expect(tag).toContain('aria-disabled="true"');
			expect(tag).not.toMatch(/\sdisabled[\s=>]/);
		}
	});

	it('draws the player’s hand once it settled with how it stands alone, no hint and no Hit or Stand', () => {
		const html = drawHand(snapshotOf('result'));
		expect(html).toContain(t('hand.title'));
		expect(html).toMatch(new RegExp(`class="state[^"]*">${t('state.stood')}<`));
		// The hint and Hit and Stand only as their place, unseen and out of reach.
		expect(html.replace(keptOf(html), '')).not.toContain(t('hand.hint'));
		expect(actionsOf(html)).toEqual([]);
	});
});

describe('the column beside the table', () => {
	/** Everyone's points, whole, in what a phone's styles show once every hand turned. */
	const standingsOf = (html: string): string => divOf(html, /<div class="standings[\s"]/);

	/** The other tables and the points, whole. */
	const sideOf = (html: string): string => divOf(html, /<div class="side[\s"]/);

	/** Each row of everyone's points, as a screen reader hears it, in the order they're listed. */
	const pointsRowsOf = (html: string): string[] =>
		[...standingsOf(html).matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(([, row = '']) =>
			row
				.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '')
				.replace(/<[^>]*>/g, ' ')
				.replace(/\s+/g, ' ')
				.trim(),
		);

	/** The fixtures' room of two, Beto's table alone, in `phase`. */
	const twoOf = (phase: 'play' | 'result'): GameSnapshot =>
		snapshotOf(phase, { view: TWO[phase], seats: TWO.seats });

	it('ranks everyone where they stood before the hand from its first moment, with nothing it gave', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = drawHand(snapshotOf('play'), { texts });
			expect(standingsOf(html), language).toMatch(/^<div class="standings svelte-[^"]*">/);
			expect(pointsRowsOf(html), language).toEqual([
				`1 Ana ${pointsOf(kit, 2)}`,
				`2 ${kit('kit.you', { name: 'Beto' })} ${pointsOf(kit, 1)}`,
				`3 Caro ${pointsOf(kit, 1)}`,
				`4 Dani ${pointsOf(kit, 0)}`,
			]);
			expect(standingsOf(html), language).not.toContain('kit.gained');
		}
	});

	it('keeps them so as the hand settles, and gives what it gave once every hand turned', () => {
		const settling = drawHand(snapshotOf('result'));
		expect(pointsRowsOf(settling)).toEqual(pointsRowsOf(drawHand(snapshotOf('play'))));
		expect(standingsOf(settling)).not.toContain('turned');
		const turned = drawHand(snapshotOf('result'), { turned: true });
		expect(standingsOf(turned)).toMatch(/^<div class="standings turned[\s"]/);
		expect(standingsOf(turned)).toContain(kit('kit.gained', { points: 1 }));
	});

	it('marks the column quiet, for a phone, only while it holds no other table and every hand hasn’t turned', () => {
		const quiet = /^<div class="side quiet[\s"]/;
		expect(sideOf(drawHand(twoOf('play')))).toMatch(quiet);
		expect(sideOf(drawHand(twoOf('result')))).toMatch(quiet);
		expect(sideOf(drawHand(twoOf('result'), { turned: true }))).not.toMatch(quiet);
		expect(sideOf(drawHand(snapshotOf('play')))).not.toMatch(quiet);
		// The points are there all along, as the column a computer keeps.
		expect(pointsRowsOf(drawHand(twoOf('play')))).toHaveLength(2);
	});

	it('keeps each other table’s verdict in its place, unseen, until it’s said', () => {
		const kept = '<span class="verdict kept';
		expect(drawHand(snapshotOf('play'))).toContain(kept);
		expect(drawHand(snapshotOf('result'))).toContain(kept);
		expect(drawHand(snapshotOf('result'), { turned: true })).not.toContain(kept);
	});
});

describe('a 21 cheered', () => {
	const natural = { hand: 3, cards: ['AS', 'KH'], done: true } as const;

	it('says “21 on the deal!” with confetti over the hand, where the screen cheers it', () => {
		const html = drawHand(snapshotOf('play', { own: natural }), {
			cheer: { hand: 3, kind: 'natural' },
		});
		expect(html).toMatch(new RegExp(`class="natural[^"]*">${t('state.natural')}<`));
		expect(html).toContain('class="confetti');
	});

	it('says only how the hand stands where it doesn’t: another hand’s, or none', () => {
		for (const cheer of [null, { hand: 2, kind: 'natural' } as const]) {
			const html = drawHand(snapshotOf('play', { own: natural }), { cheer });
			expect(html).not.toMatch(/class="natural/);
			expect(html).not.toContain('class="confetti');
			expect(stateOf(html)).toBe(t('hand.waiting', { state: t('state.natural') }));
		}
	});

	it('says “21!” for one a hit made, without confetti', () => {
		const own = { hand: 3, cards: ['9S', '2D', 'KH'], done: true };
		const html = drawHand(snapshotOf('play', { own }), { cheer: { hand: 3, kind: 'twentyOne' } });
		expect(html).toMatch(new RegExp(`class="twenty-one[^"]*">${t('state.twentyOne')}<`));
		expect(html).not.toContain('class="confetti');
	});

	/** The fixtures' hand settled, Beto's own cards `cards`. */
	const settledWith = (cards: readonly string[]): GameSnapshot => {
		const hands = { ...VIEWS.result.hands, [BETO]: { cards, done: true } };
		return snapshotOf('result', { view: { ...VIEWS.result, hands } });
	};

	/** The player's own line, as its words read, or undefined for none. */
	const lineOf = (html: string): string | undefined =>
		/<p class="line[^"]*" role="status">([\s\S]*?)<\/p>/
			.exec(html)?.[1]
			?.replace(/<[^>]*>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim();

	it('stays as the hand settles, until every hand turns', () => {
		const html = drawHand(settledWith(['9S', '2D', 'KH']), {
			cheer: { hand: 3, kind: 'twentyOne' },
		});
		expect(html).toMatch(new RegExp(`class="twenty-one[^"]*">${t('state.twentyOne')}<`));
		expect(stateOf(html)).toBe(t('state.twentyOne'));
		expect(lineOf(html)).toBeUndefined();
	});

	it('gives its place to the player’s line once every hand turned, in each language', () => {
		const cases = [
			[['9S', '2D', 'KH'], 'twentyOne', /class="twenty-one/],
			[['AS', 'KH'], 'natural', /class="natural/],
		] as const;
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			for (const [cards, kind, words] of cases) {
				const cheer = { hand: 3, kind };
				const html = drawHand(settledWith(cards), { cheer, turned: true, texts });
				const at = `${language} ${kind}`;
				expect(html, at).not.toMatch(words);
				expect(html, at).not.toContain(texts(`state.${kind}`));
				expect(lineOf(html), at).toBe(`${texts('you.win')} ${kit('kit.gained', { points: 1 })}`);
				// The confetti, a burst thrown once as the 21 came, plays out.
				expect(html.includes('class="confetti'), at).toBe(kind === 'natural');
			}
		}
	});
});

describe('the player’s cards', () => {
	it('are never logged, drawn or cheered', () => {
		const spies = (['log', 'info', 'warn', 'error', 'debug', 'trace'] as const).map((method) =>
			vi.spyOn(console, method).mockImplementation(() => {}),
		);
		draw(snapshotOf('play'));
		draw(snapshotOf('play', { own: { hand: 3, cards: ['AS', 'KH'], done: true } }));
		drawHand(snapshotOf('play'), { cheer: { hand: 3, kind: 'twentyOne' } });
		readTwentyOneGame({ phase: 'play', view: VIEWS.play });
		for (const spy of spies) expect(spy).not.toHaveBeenCalled();
		for (const spy of spies) spy.mockRestore();
	});
});
