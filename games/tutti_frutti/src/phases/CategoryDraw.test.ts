// The draw drawn to HTML, in English and Spanish, as the production client lays it out: every
// player's category in the view's order, the highlight where the wheel starts while it spins, and
// where it lands, with what's played, while it holds still. Never who wrote which.
import type { GameSnapshot } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { contextOf, INPUT_OPENS_AT, SEATS, snapshotOf, translatorOf, VIEWS } from '../fixtures';
import Game from '../Game.svelte';
import { en } from '../texts/en';
import { es } from '../texts/es';
import { WHEEL_LANDED_MS, WHEEL_SPIN_MS } from '../wheel';

/** The server's time on the fixtures' clock. */
const NOW = INPUT_OPENS_AT + 20_000;

/** Enough of the draw left for the whole spin and a beat on where it lands. */
const ROOM = WHEEL_SPIN_MS + WHEEL_LANDED_MS;

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) };

type Language = keyof typeof LANGUAGES;

const LANGUAGE_KEYS = Object.keys(LANGUAGES) as Language[];

/** The screen's HTML in `language`, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, language: Language = 'en'): string =>
	render(Game, { props: { context: contextOf(room, LANGUAGES[language]) } }).body.replace(
		/<!--.*?-->/g,
		'',
	);

/** Beto's screen in the draw, with `left` milliseconds of it left. */
const drawing = (left: number, view: object = VIEWS.category_draw): GameSnapshot =>
	snapshotOf('category_draw', { deadline: NOW + left, view });

/**
 * The candidates' names in the order drawn, which one is highlighted, ringed as anything picked, and
 * which one has the check it lands with.
 */
const pillsOf = (
	html: string,
): { names: string[]; on: string[]; ringed: string[]; checked: string[] } => {
	const pills = [
		...html.matchAll(/<li class="pill([^"]*)"><span class="name[^"]*">([^<]*)<\/span>(.*?)<\/li>/g),
	];
	const where = (test: (pill: RegExpExecArray) => boolean) =>
		pills.filter(test).map((pill) => pill[2] ?? '');
	return {
		names: pills.map((pill) => pill[2] ?? ''),
		on: where((pill) => / on( |$)/.test(pill[1] ?? '')),
		ringed: where((pill) => /class="ring /.test(pill[3] ?? '')),
		checked: where((pill) => /class="check /.test(pill[3] ?? '')),
	};
};

const FRIDGE = 'Things in a fridge';
const SIMPSONS = 'A Simpsons character';

describe('CategoryDraw', () => {
	it('shows every candidate in the view’s order, in each language', () => {
		for (const language of LANGUAGE_KEYS) {
			const html = draw(drawing(ROOM), language);
			expect(html, language).toContain(LANGUAGES[language]('draw.help'));
			expect(pillsOf(html).names, language).toEqual([FRIDGE, SIMPSONS]);
		}
	});

	it('starts its spin where its last step lands on the drawn one, saying nothing played yet', () => {
		const html = draw(drawing(ROOM));
		// Two candidates and an odd count of steps: it starts on the other one, ringed, with no check.
		expect(pillsOf(html)).toMatchObject({ on: [FRIDGE], ringed: [FRIDGE], checked: [] });
		expect(html).not.toContain(LANGUAGES.en('draw.played', { name: SIMPSONS }));
	});

	it('holds still on the drawn one when too little of the draw is left, saying it’s played', () => {
		for (const language of LANGUAGE_KEYS) {
			const html = draw(drawing(ROOM - 1), language);
			expect(pillsOf(html), language).toMatchObject({
				on: [SIMPSONS],
				ringed: [SIMPSONS],
				checked: [SIMPSONS],
			});
			expect(html, language).toContain(LANGUAGES[language]('draw.played', { name: SIMPSONS }));
		}
	});

	it('holds still on a lone candidate', () => {
		const view = {
			...VIEWS.category_draw,
			candidates: [{ id: 'player_2', name: SIMPSONS }],
		};
		const html = draw(drawing(ROOM * 2, view));
		expect(pillsOf(html).on).toEqual([SIMPSONS]);
		expect(html).toContain(LANGUAGES.en('draw.played', { name: SIMPSONS }));
	});

	it('never says who wrote which', () => {
		for (const left of [ROOM, 0]) {
			// Past the table's row, which names everyone at the game, with nothing of the categories.
			const html = draw(drawing(left));
			const drawn = html.slice(html.indexOf('<p class="help'));
			for (const seat of SEATS) expect(drawn, `${left} ${seat.name}`).not.toContain(seat.name);
			expect(html, String(left)).not.toContain('<span class="note');
		}
	});
});
