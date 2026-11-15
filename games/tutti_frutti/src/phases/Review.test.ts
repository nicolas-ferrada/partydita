// The review drawn to HTML, in English and Spanish, as the production client lays it out: the
// category under review and its place among those voted, a card per answer with what it's worth,
// its authors and who objects, the answers that weren't voted, and "Ready" with how many people are,
// at the frame's foot.
// What an answer is worth, the objections that count, how many void it and whether it's voided show
// exactly as the view says them.
import { ICONS as KIT_ICONS, type GameSnapshot } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	CARO,
	contextOf,
	DANI,
	SEATS,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from '../fixtures';
import Game from '../Game.svelte';
import { ICONS } from '../icons';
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

const VIEW = VIEWS.review as typeof VIEWS.review & {
	readonly review: readonly { readonly groups: readonly object[] }[];
};

/** Beto's screen while the review is on "Color", or on `category` in its place. */
const reviewing = (extra: Parameters<typeof snapshotOf>[1] = {}, category?: object): GameSnapshot =>
	snapshotOf('review', {
		...(category === undefined
			? {}
			: { view: { ...VIEW, review: [VIEW.review[0], { ...VIEW.review[1], ...category }] } }),
		...extra,
	});

/** A group of the category under review, as the server sends it. */
const group = (id: number, text: string, authors: readonly string[], extra: object = {}) => ({
	id,
	text,
	authors,
	flag: null,
	objectors: [],
	valid: null,
	points: null,
	...extra,
});

/** Each answer's card, in order. */
const cardsOf = (html: string): string[] =>
	[...html.matchAll(/<li>(.*?)<\/li>/gs)].map(([, card]) => card ?? '');

/** The text of an element by its class, as drawn. */
const textOf = (html: string, name: string): string[] =>
	[...html.matchAll(new RegExp(`<[a-z0-9]+ class="${name}[^"]*">([^<]*)<`, 'g'))].map(
		([, text]) => text?.trim() ?? '',
	);

/** The "Ready" button, as drawn. */
const readyOf = (html: string): string =>
	/<button type="button" class="button primary[^"]*"[^>]*>[^<]*<\/button>/.exec(html)?.[0] ?? '';

describe('Review', () => {
	it('names the category under review and its place among those voted, in each language', () => {
		for (const language of LANGUAGE_KEYS) {
			const t = LANGUAGES[language];
			const html = draw(reviewing(), language);
			// The category's name, past the table's row and its players' names.
			expect(textOf(html.slice(html.indexOf('<h3')), 'name'), language).toEqual(['Color']);
			expect(html, language).toContain(t('review.progress', { position: 2, count: 2 }));
			expect(html, language).toContain(t('review.tap'));
		}
		const notVoted = { ...VIEW, review: [{ ...VIEW.review[0], votable: false }, VIEW.review[1]] };
		expect(draw(reviewing({ view: notVoted }))).toContain('>1/1<');
	});

	it('names a player’s or the host’s own category with a person before it', () => {
		const headOf = (html: string): string =>
			/<h3 class="name[^"]*">(.*?)<\/h3>/s.exec(html)?.[1] ?? '';
		expect(headOf(draw(reviewing()))).not.toContain(ICONS.person.d);
		for (const id of ['player_2', 'custom_1']) {
			const head = headOf(draw(reviewing({}, { id, name: 'Pizza topping' })));
			expect(head, id).toContain(ICONS.person.d);
			expect(head, id).toMatch(/<\/span>\s*Pizza topping\s*$/);
		}
	});

	it('draws a card per answer, with what it’s worth, its authors and who objects', () => {
		for (const language of LANGUAGE_KEYS) {
			const t = LANGUAGES[language];
			const [magenta = '', maroon = ''] = cardsOf(draw(reviewing(), language));
			expect(textOf(magenta, 'text'), language).toEqual(['Magenta']);
			expect(textOf(magenta, 'chip'), language).toEqual([t('review.worth', { points: 10 })]);
			expect(magenta, language).toContain(`${t('review.yourAnswer')} · Beto`);
			expect(magenta, language).toContain(t('review.objections', { names: 'Caro' }));
			expect(magenta, language).toContain(t('review.toReject', { against: 1, need: 2 }));
			expect(textOf(maroon, 'text'), language).toEqual(['the Maroon']);
			expect(maroon, language).toContain(t('review.article', { letter: 'M', article: 'the' }));
			expect(maroon, language).not.toContain(t('review.yourAnswer'));
			expect(maroon, language).not.toContain(t('review.toReject', { against: 0, need: 2 }));
		}
	});

	it('shows what the view says an answer is worth, its count and whether it’s voided, as they come', () => {
		const html = draw(
			reviewing(
				{},
				{
					groups: [
						group(0, 'Mango', [ANA], {
							objectors: [DANI, CARO],
							...{ worth: 7, against: 3, need: 5, voided: false },
						}),
						group(1, 'Melon', [CARO], {
							objectors: [DANI],
							...{ worth: 13, against: 0, need: 9, voided: true },
						}),
						group(2, 'Mint', [DANI], {
							objectors: [ANA],
							...{ worth: 20, against: 1, need: null, voided: false },
						}),
						group(3, 'Mocha', [ANA]),
					],
				},
			),
		);
		const [mango = '', melon = '', mint = '', mocha = ''] = cardsOf(html);
		const t = LANGUAGES.en;
		expect(textOf(mango, 'chip')).toEqual(['+7']);
		expect(mango).toContain(t('review.toReject', { against: 3, need: 5 }));
		expect(mango).toContain(t('review.objections', { names: 'Caro and Dani' }));
		expect(mango).not.toContain('class="text voided');
		expect(textOf(melon, 'chip')).toEqual([t('review.rejected')]);
		expect(melon).toContain('class="text voided');
		expect(melon).toContain(t('review.toReject', { against: 0, need: 9 }));
		expect(melon).not.toContain('+13');
		// Nobody who may object to it is here: nothing voids it, and no count shows.
		expect(textOf(mint, 'chip')).toEqual(['+20']);
		expect(mint).toContain(t('review.objections', { names: 'Ana' }));
		expect(mint).not.toMatch(/ of .* to reject/);
		// A view that doesn't say where it stands shows no points.
		expect(textOf(mocha, 'chip')).toEqual([]);
	});

	it('lets the player toggle their objection to someone else’s answer, never their own', () => {
		const [magenta = '', maroon = ''] = cardsOf(draw(reviewing()));
		expect(magenta).not.toContain('<button');
		expect(maroon).toMatch(/<button type="button" class="card[^"]*" aria-pressed="false"/);
		// Named by its words, as they show, then whether the player objects, for screen readers.
		expect(maroon).not.toContain('aria-label');
		expect(maroon).toMatch(/the Maroon.*\+10.*Ana/s);
		// What a tap does, as it shows, and no ring.
		expect(maroon).toMatch(
			new RegExp(`class="said[^"]*">.*?<span>${LANGUAGES.en('review.notObjecting')}</span>`, 's'),
		);
		expect(maroon).toContain(KIT_ICONS.close.d);
		expect(maroon).not.toContain('class="ring');
	});

	it('shows the player’s objection the view holds, ringed as anything picked, with a check', () => {
		const html = draw(
			reviewing(
				{},
				{
					groups: [
						group(0, 'Magenta', [BETO]),
						group(1, 'Maroon', [ANA], {
							objectors: [BETO],
							...{ worth: 10, against: 1, need: 2, voided: false },
						}),
					],
				},
			),
			'es',
		);
		const maroon = cardsOf(html)[1] ?? '';
		expect(maroon).toMatch(/aria-pressed="true"/);
		expect(maroon).toMatch(/class="ring selected/);
		expect(maroon).toContain(KIT_ICONS.check.d);
		expect(maroon).toContain(LANGUAGES.es('review.objecting'));
		expect(maroon).toContain(LANGUAGES.es('review.objections', { names: 'Beto' }));
	});

	it('holds the cards and "Ready" back while the room opens again', () => {
		const html = draw(reviewing({ live: false }));
		expect(cardsOf(html)[1]).toMatch(/<button[^>]*disabled/);
		expect(readyOf(html)).toContain('disabled');
		expect(cardsOf(draw(reviewing()))[1]).not.toMatch(/<button[^>]*disabled/);
	});

	it('lists the answers that weren’t voted, in each language', () => {
		const lists = {
			wrongLetter: [
				{ playerId: DANI, text: 'Red' },
				{ playerId: CARO, text: 'Rojo' },
			],
			blocked: [ANA, CARO],
			empty: [DANI],
		};
		for (const language of LANGUAGE_KEYS) {
			const t = LANGUAGES[language];
			const html = draw(reviewing({}, lists), language);
			const and = t('and');
			expect(html, language).toContain(
				t('review.wrongLetter', { letter: 'M', answers: 'Dani (Red), Caro (Rojo)' }),
			);
			expect(html, language).toContain(t('review.blocked', { names: `Ana ${and} Caro` }));
			expect(html, language).toContain(t('review.empty', { names: 'Dani' }));
		}
		const none = draw(reviewing({}, { wrongLetter: [], blocked: [], empty: [] }));
		expect(none).not.toContain(LANGUAGES.en('review.empty', { names: '' }).split(':')[0]);
	});

	it('counts the people who are ready, never the bots, in each language', () => {
		for (const language of LANGUAGE_KEYS) {
			const t = LANGUAGES[language];
			expect(readyOf(draw(reviewing(), language)), language).toContain(
				t('ready', { ready: 1, total: 4 }),
			);
		}
		const room = reviewing({ view: { ...VIEW, ready: [ANA, DANI] } });
		const bots = {
			...room,
			seats: SEATS.map((seat) => (seat.id === DANI ? { ...seat, bot: true } : seat)),
		};
		expect(readyOf(draw(bots))).toContain(LANGUAGES.en('ready', { ready: 1, total: 3 }));
	});

	it('takes "Ready" once, and keeps the cards open after it', () => {
		const html = draw(reviewing({ view: { ...VIEW, ready: [ANA, BETO] } }));
		expect(readyOf(html)).toContain('disabled');
		expect(cardsOf(html)[1]).toMatch(/<button[^>]*aria-pressed/);
		expect(cardsOf(html)[1]).not.toMatch(/<button[^>]*disabled/);
	});

	it('shows one who watches every card, with no objection and no "Ready"', () => {
		for (const language of LANGUAGE_KEYS) {
			const t = LANGUAGES[language];
			const html = draw(reviewing({ you: ZOE }), language);
			expect(cardsOf(html), language).toHaveLength(2);
			expect(html, language).not.toContain('aria-pressed');
			expect(html, language).not.toContain(t('review.tap'));
			expect(readyOf(html), language).toBe('');
			expect(html, language).toContain(t('review.toReject', { against: 1, need: 2 }));
		}
	});
});
