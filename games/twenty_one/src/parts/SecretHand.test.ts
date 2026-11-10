// The hand in the secret card, drawn to HTML in English and Spanish: the game's own playing cards,
// fanned, never text; one still face down as its back; the total in its badge once every card
// shows, a soft one's two while it's played and coral once it's over 21; and what a screen reader
// hears, as it hears the hand.
import type { TwentyOneCard } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { kit, translatorOf } from '../fixtures';
import { FAN_PIVOT } from '../fan';
import { rowLabel, totalText } from '../labels';
import type { Play } from '../play';
import { CARD_WIDTHS } from '../row';
import type { Secret } from '../secret';
import { en } from '../texts/en';
import { es } from '../texts/es';
import SecretHand from './SecretHand.svelte';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;

/** `html` without the markers Svelte leaves for hydration, nor the classes it scopes styles by. */
const bare = (html: string): string =>
	html.replace(/<!--.*?-->/gs, '').replace(/ svelte-[a-z0-9]+/g, '');

const playIn = (t: Play['t']): Play => ({
	t,
	kit,
	clock: { now: () => 0 },
	you: 'p-beto',
	seatOf: () => undefined,
	nameOf: (id) => id,
	labelOf: (id) => id,
	send() {},
	claimBack: () => () => {},
});

const draw = (
	cards: readonly TwentyOneCard[],
	{ hidden = 0, settled = false, t = LANGUAGES.en } = {},
): string => {
	const secret: Secret = {
		mine: { cards, hidden, done: settled },
		settled,
		turnDownOn: '3:false',
	};
	return bare(render(SecretHand, { props: { play: playIn(t), secret } }).body);
};

/** How many times `part` shows in `html`. */
const count = (html: string, part: string): number => html.split(part).length - 1;

/** What the total's badge says, or undefined with none. */
const badgeOf = (html: string): string | undefined =>
	/<span class="total[^"]*" aria-hidden="true">([^<]*)<\/span>/.exec(html)?.[1];

describe('the hand in the secret card', () => {
	it.each(Object.entries(LANGUAGES))('in %s, draws each card as the game’s own card', (_, t) => {
		const html = draw(['9S', '7D', '4H'], { t });
		expect(count(html, '<div class="card face')).toBe(3);
		for (const rank of ['9', '7', '4']) {
			expect(html).toContain(`<span class="rank">${rank}</span>`);
		}
		expect(html).toContain('<div class="card face ink"');
		expect(count(html, '<div class="card face red"')).toBe(2);
		expect(html).not.toMatch(/class="chip/);
	});

	it('fans them, the middle one upright, the others turned about a point under the hand', () => {
		const html = draw(['9S', '7D', '4H']);
		const turns = [...html.matchAll(/transform: rotate\((-?[\d.]+)deg\)/g)].map((m) => m[1]);
		expect(turns).toEqual(['-6', '0', '6']);
		expect(count(html, `transform-origin: 50% ${FAN_PIVOT * 100}%`)).toBe(3);
	});

	it('draws the cards no bigger than the player’s own until it knows its room', () => {
		expect(draw(['9S', '7D'])).toContain(`--w: ${CARD_WIDTHS.own}px;`);
	});

	it.each(Object.entries(LANGUAGES))(
		'in %s, says the total in its badge once every card shows, and a soft hand’s two',
		(_, t) => {
			expect(badgeOf(draw(['9S', '7D', '4H'], { t }))).toBe('20');
			const soft: TwentyOneCard[] = ['AS', '6D'];
			expect(badgeOf(draw(soft, { t }))).toBe(totalText(t, soft));
			expect(badgeOf(draw(soft, { t, settled: true }))).toBe('17');
		},
	);

	it('paints the badge coral once the hand is over 21, and yellow up to it', () => {
		expect(draw(['9S', '7D', 'KH'])).toContain('<span class="total over"');
		expect(draw(['9S', '7D', '4H'])).toContain('<span class="total"');
	});

	it('draws a card still face down as its back, and no total until every card shows', () => {
		const html = draw(['9S'], { hidden: 2 });
		expect(count(html, '<div class="card back"')).toBe(2);
		expect(count(html, '<div class="card face')).toBe(1);
		expect(badgeOf(html)).toBeUndefined();
	});

	it.each(Object.entries(LANGUAGES))(
		'in %s, is heard as the hand is, its cards and total, the drawing skipped',
		(_, t) => {
			const cards: TwentyOneCard[] = ['9S', '7D', '4H'];
			const html = draw(cards, { t });
			expect(html).toContain(`role="img" aria-label="${rowLabel(t, cards)}"`);
			expect(count(html, 'class="at" aria-hidden="true"')).toBe(3);
			expect(html).toMatch(/<span class="total[^"]*" aria-hidden="true">/);
		},
	);
});
