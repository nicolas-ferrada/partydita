// The round's result drawn to HTML, as the production client's, in English and Spanish: its clearest
// clues and the but the table missed most, each popping in with its icon, its quote and what it was;
// everyone ranked from where they stood before the round, with what it gave each where it gave
// something, its place kept empty while the round's moment plays; and "Ready" with how many of
// those here are. Every number on it is the view's.
import {
	FORGETFUL,
	namesOf,
	type GameSeat,
	type GameSnapshot,
	type GameTranslate,
} from '@partydita/game-kit';
import { AUDIENCE_SEAT, type RatedBut } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	audienceOf,
	BETO,
	CARO,
	contextOf,
	DANI,
	kit,
	NOW,
	PRIVATE,
	SEATS,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from '../fixtures';
import Game from '../Game.svelte';
import { ICONS } from '../icons';
import type { Play } from '../play';
import { screenOf } from '../screen';
import { en } from '../texts/en';
import { es } from '../texts/es';
import RoundResult from './RoundResult.svelte';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

/** Each item of a list, as it reads: what screen readers skip, its tags and the spaces between gone. */
function rowsOf(html: string, list: string): string[] {
	const found = new RegExp(`<(?:ol|ul) class="${list}[^"]*"[^>]*>([\\s\\S]*?)</(?:ol|ul)>`).exec(
		html,
	)?.[1];
	return [...(found ?? '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => {
		let said = row ?? '';
		// Innermost first, until none is left, as an avatar holds its own hidden initial.
		for (let before = ''; before !== said;) {
			before = said;
			said = said.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '');
		}
		return said
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim();
	});
}

/** Each highlight as it reads: what it is, the but and its author, and what it was. */
const highlightsIn = (html: string): string[] => rowsOf(html, 'highlights');

/** A revealed but of the round. */
const but = (
	id: number,
	by: string,
	text: string,
	target: number,
	writer: number,
	average: number | null,
): RatedBut => ({
	id,
	text,
	by,
	target,
	guesses: {},
	average,
	miss: null,
	points: {},
	writer,
});

const RATED = [
	but(0, CARO, 'snores like a tractor', 2, 2, 3.3),
	but(1, ANA, 'claps when the plane lands', 9, 3, 8.7),
	but(2, BETO, 'tips the waiter in coins', 7, 0, 3.5),
	but(3, DANI, 'hums in elevators', 4, 1, 5.5),
];

/**
 * A round with two clear clues, Caro's and Ana's, and Beto's missed most. Before it, Ana had 4,
 * Beto 6, Caro 4 and Dani 0; it gave Beto nothing.
 */
const RESULT = {
	...VIEWS.round_result,
	scores: { [ANA]: 9, [BETO]: 6, [CARO]: 7, [DANI]: 1 },
	rated: RATED,
	result: {
		round: 1,
		points: { [ANA]: 5, [BETO]: 0, [CARO]: 3, [DANI]: 1 },
		clear: [0, 1],
		missed: 2,
	},
};

/** Beto's screen on the round's result, with `view`. */
const at = (view: object = RESULT, extra: Parameters<typeof snapshotOf>[1] = {}): GameSnapshot =>
	snapshotOf('round_result', { view, own: PRIVATE.over(), ...extra });

/** The "Ready" button's HTML, or undefined where there's none. */
const readyButton = (html: string, texts: GameTranslate<typeof en> = t): string | undefined =>
	new RegExp(`<button[^>]*>\\s*${texts('result.ready', { ready: '\\d+', total: '\\d+' })}`).exec(
		html,
	)?.[0];

describe('the round’s result', () => {
	it('names its clearest clues, then the but the table missed most, each with its author and what it was, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			expect(highlightsIn(draw(at(), texts)), language).toEqual([
				`${texts('result.clear')} ${texts('result.quote', { text: 'snores like a tractor', name: 'Caro' })} ${texts('result.clearDetail', { target: 2, points: 2 })}`,
				`${texts('result.clear')} ${texts('result.quote', { text: 'claps when the plane lands', name: 'Ana' })} ${texts('result.clearDetail', { target: 9, points: 3 })}`,
				`${texts('result.missed')} ${texts('result.quote', { text: 'tips the waiter in coins', name: 'Beto' })} ${texts('result.missedDetail', { target: 7, average: 3.5 })}`,
			]);
		}
		expect(LANGUAGES.es('result.quote', { text: 'snores', name: 'Caro' })).toBe('«snores» · Caro');
	});

	it('shows each highlight’s numbers as the view gives them', () => {
		const view = {
			...RESULT,
			rated: [but(0, CARO, 'snores', 10, 3, null), but(1, ANA, 'claps', 1, 2, 6.25)],
			result: { ...RESULT.result, clear: [0], missed: 1 },
		};
		expect(highlightsIn(draw(at(view)))).toEqual([
			`${t('result.clear')} “snores” · Caro ${t('result.clearDetail', { target: 10, points: 3 })}`,
			`${t('result.missed')} “claps” · Ana ${t('result.missedDetail', { target: 1, average: 6.25 })}`,
		]);
	});

	it('pops each highlight in, with its own icon', () => {
		const html = draw(at());
		const icon = (d: string): number => html.split(`d="${d}"`).length - 1;
		expect(icon(ICONS.visibility.d)).toBe(2);
		expect(icon(ICONS.helpCenter.d)).toBe(1);
		expect(html.match(/<div class="pop[^"]*"[^>]*style="--to: 1.1;/g)).toHaveLength(3);
	});

	it('pops each highlight within its place, so that nothing that holds it cuts its peak', () => {
		for (const [name, room] of Object.entries({
			plays: at(),
			audience: audienceOf('round_result'),
		})) {
			const list = /<ul class="highlights[\s\S]*?<\/ul>/.exec(draw(room))?.[0] ?? '';
			const styles = [...list.matchAll(/<div class="pop[^"]*"[^>]*style="([^"]*)"/g)];
			expect(styles.length, name).toBeGreaterThan(0);
			for (const [, style = ''] of styles) {
				// The card's width at the beat's peak, as a share of its place's.
				const to = Number(/--to: ([\d.]+)/.exec(style)?.[1]);
				const free = Number(/margin-inline: ([\d.]+)%/.exec(style)?.[1] ?? 0);
				const peak = (1 - (2 * free) / 100) * to;
				expect(peak, name).toBeLessThanOrEqual(1);
				expect(peak, name).toBeGreaterThan(0.999);
			}
		}
	});

	it('says nothing of what the table said of a missed but nobody guessed', () => {
		const view = {
			...RESULT,
			rated: RATED.map((each) => (each.id === 2 ? { ...each, average: null } : each)),
		};
		const missed = highlightsIn(draw(at(view)))[2];
		expect(missed).toBe(
			`${t('result.missed')} ${t('result.quote', { text: 'tips the waiter in coins', name: 'Beto' })}`,
		);
	});

	it('names an author who left as such', () => {
		const view = {
			...RESULT,
			rated: RATED.map((each) => (each.id === 0 ? { ...each, by: 'p-gone' } : each)),
		};
		expect(highlightsIn(draw(at(view)))[0]).toContain(
			t('result.quote', { text: 'snores like a tractor', name: kit('scoreboard.gone') }),
		);
	});

	it('shows only the ranking and “Ready” for a round with no valid buts', () => {
		const view = {
			...RESULT,
			index: 0,
			total: 0,
			rated: [],
			result: { ...RESULT.result, clear: [], missed: null },
		};
		const html = draw(at(view));
		expect(highlightsIn(html)).toEqual([]);
		expect(html).not.toContain(t('result.clear'));
		expect(html).not.toContain(t('result.missed'));
		expect(rowsOf(html, 'ranked')).toHaveLength(4);
		expect(readyButton(html)).toBeDefined();
	});

	it('ranks everyone from where they stood before the round, with what it gave each, never a “+0”, in pts', () => {
		const html = draw(at());
		// Drawn as they stood before the round, in the room's order, each moved to its place, from
		// which the ranking slides as it shows.
		expect(rowsOf(html, 'ranked')).toEqual([
			`Ana ${kit('kit.gained', { points: 5 })} ${t('points', { count: 4 })}`,
			`${kit('kit.you', { name: 'Beto' })} ${t('points', { count: 6 })}`,
			`Caro ${kit('kit.gained', { points: 3 })} ${t('points', { count: 4 })}`,
			`Dani ${kit('kit.gained', { points: 1 })} ${t('points', { count: 0 })}`,
		]);
		expect(html).not.toContain(kit('kit.gained', { points: 0 }));
		expect(html).toContain('--ranked-row: 48px;');
		const rows = [...html.matchAll(/style="--ranked-one: (\d+);/g)];
		expect(rows.map(([, at]) => Number(at))).toEqual([1, 0, 2, 3]);
	});

	it('ranks the players at the table and the audience’s seat once seated, never one who left', () => {
		const view = {
			...RESULT,
			players: [ANA, BETO, CARO, AUDIENCE_SEAT],
			scores: { ...RESULT.scores, [AUDIENCE_SEAT]: 2 },
			result: { ...RESULT.result, points: { ...RESULT.result.points, [AUDIENCE_SEAT]: 2 } },
		};
		const rows = rowsOf(draw(at(view)), 'ranked');
		expect(rows).toHaveLength(4);
		expect(rows[3]).toBe(
			`${kit('scoreboard.audience')} ${kit('kit.gained', { points: 2 })} ${t('points', { count: 0 })}`,
		);
		expect(rows.join()).not.toContain('Dani');
	});

	it('says how many of those here are ready, the bots counted, the away only where they said it first, the audience’s seat not', () => {
		const seats: readonly GameSeat[] = SEATS.map((seat) =>
			seat.id === CARO ? { ...seat, bot: true } : seat.id === DANI ? { ...seat, away: true } : seat,
		);
		const view = {
			...RESULT,
			players: [...RESULT.players, AUDIENCE_SEAT],
			scores: { ...RESULT.scores, [AUDIENCE_SEAT]: 0 },
			ready: [ANA],
		};
		const room = (ready: readonly string[]): GameSnapshot => ({
			...at({ ...view, ready }),
			seats,
		});
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			expect(draw(room([ANA]), texts), language).toContain(
				texts('result.ready', { ready: 1, total: 3 }),
			);
		}
		// One who said it before stepping away still counts, so that the count never drops as they go.
		expect(draw(room([ANA, DANI]))).toContain(t('result.ready', { ready: 2, total: 4 }));
		// Never more ready than it waits for, whoever else the view says is.
		expect(draw(room([ANA, BETO, CARO, 'p-gone', AUDIENCE_SEAT]))).toContain(
			t('result.ready', { ready: 3, total: 3 }),
		);
		expect(draw(at())).toContain(t('result.ready', { ready: 1, total: 4 }));
	});

	it('turns “Ready” off once the player said it, and while the room opens again', () => {
		expect(readyButton(draw(at()))).not.toContain('disabled');
		expect(readyButton(draw(at({ ...RESULT, ready: [CARO, BETO] })))).toContain('disabled');
		expect(readyButton(draw(at(RESULT, { live: false })))).toContain('disabled');
	});

	it('keeps “Ready” in the foot, in sight under what scrolls', () => {
		const html = draw(at());
		expect(readyButton(html.slice(html.indexOf('class="foot')))).toBeDefined();
		expect(readyButton(html.slice(0, html.indexOf('class="foot')))).toBeUndefined();
	});

	it('gives no “Ready” to one who watches', () => {
		expect(readyButton(draw(at(RESULT, { you: ZOE, own: null })))).toBeUndefined();
		expect(
			readyButton(draw(at(RESULT, { watching: true }), LANGUAGES.es), LANGUAGES.es),
		).toBeUndefined();
	});
});

describe('while the round’s moment plays', () => {
	/** Beto's round's result drawn alone, its ranking shown or held back for the moment. */
	const drawHeld = (board: boolean): string => {
		const screen = screenOf(at());
		if (screen.game?.phase !== 'round_result') throw new Error('no round result');
		const play: Play = {
			t,
			kit,
			clock: { now: () => NOW },
			timers: { setTimeout: () => 0, clearTimeout() {} },
			you: BETO,
			seatOf: (id) => screen.seats.get(id),
			...namesOf(kit, () => screen),
			points: (count) => t('points', { count }),
			send: () => Promise.resolve(null),
			act: () => new Promise(() => {}),
			claimBack: () => () => {},
			sound: { play() {} },
			memory: FORGETFUL,
		};
		return render(RoundResult, {
			props: { view: screen.game.view, play, board },
		}).body.replace(/<!--.*?-->/g, '');
	};

	it('keeps the ranking’s place empty, so that nothing under it moves as it comes', () => {
		const held = drawHeld(false);
		expect(rowsOf(held, 'ranked')).toEqual([]);
		expect(held).toContain('style="min-height: 192px;');
		expect(highlightsIn(held)).toHaveLength(3);
		expect(rowsOf(drawHeld(true), 'ranked')).toHaveLength(4);
	});
});
