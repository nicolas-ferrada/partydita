// The round's result drawn to HTML, in English and Spanish, as the production client lays it out:
// how the writing closed, the STOP! penalty, the answers nobody else gave, everyone ranked from where
// they stood before the round with what it gave each, the player's own round and Ready, at the
// frame's foot, and the ranking's place kept empty while the round's moment plays. Every number on it
// is the view's.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	audienceSnapshotOf,
	BETO,
	CARO,
	contextOf,
	DANI,
	kit,
	playOf,
	SEATS,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from '../fixtures';
import Game from '../Game.svelte';
import type { Play } from '../play';
import type { RoundAnswer } from '../result';
import { en } from '../texts/en';
import { es } from '../texts/es';
import { ICONS } from '../icons';
import YourRound from '../parts/YourRound.svelte';
import { screenOf } from '../screen';
import RoundResult from './RoundResult.svelte';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

/** Beto's screen on the round's result, its view changed by `extra`. */
const at = (extra: object = {}, room: Parameters<typeof snapshotOf>[1] = {}): GameSnapshot =>
	snapshotOf('round_result', { view: { ...VIEWS.round_result, ...extra }, ...room });

/** The result of the round in the fixtures, changed by `extra`. */
const result = (extra: object = {}): object => ({
	...(VIEWS.round_result as { result: object }).result,
	...extra,
});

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

/** Each of the ranking's rows' height, in CSS pixels. */
const ROW = 48;

/** Where each row of the ranking stands, by its place from the top, where it's a row tall. */
const placesOf = (html: string): number[] =>
	html.includes(`--ranked-row: ${ROW}px;`)
		? [...html.matchAll(/style="--ranked-one: (\d+);/g)].map(([, at]) => Number(at))
		: [];

const escaped = (text: string): string => text.replace(/&/g, '&amp;').replace(/'/g, '&#39;');

describe('the round’s result', () => {
	it('says who called STOP!, or that time ran out, in each language', () => {
		for (const texts of Object.values(LANGUAGES)) {
			expect(draw(at(), texts)).toContain(texts('result.basta', { name: 'Beto' }));
			const timeout = at({ result: result({ closedBy: 'timeout', bastaBy: null }) });
			expect(draw(timeout, texts)).toContain(texts('result.time'));
		}
	});

	it('says the STOP! penalty where the server gave one, and nothing otherwise', () => {
		for (const texts of Object.values(LANGUAGES)) {
			const penalty = escaped(texts('result.penalty', { name: 'Beto' }));
			expect(draw(at({ result: result({ bastaPenalty: BETO }) }), texts)).toContain(penalty);
			expect(draw(at(), texts)).not.toContain(escaped(texts('result.penalty', { name: 'Beto' })));
		}
	});

	it('names each answer nobody else gave, by its category, with the points the view gives it', () => {
		const highlights = [
			{ playerId: BETO, categoryId: 'color', text: 'Magenta', points: 13 },
			{ playerId: CARO, categoryId: 'player_2', text: 'Moe', points: 17 },
		];
		for (const texts of Object.values(LANGUAGES)) {
			const html = draw(at({ result: result({ highlights }) }), texts);
			expect(rowsOf(html, 'highlights')).toEqual([
				`${texts('result.highlight', { name: 'Beto', category: 'Color', text: 'Magenta' })} ${kit('kit.gained', { points: 13 })}`,
				`${texts('result.highlight', { name: 'Caro', category: 'A Simpsons character', text: 'Moe' })} ${kit('kit.gained', { points: 17 })}`,
			]);
			expect(html).not.toContain(kit('kit.gained', { points: 20 }));
		}
		expect(draw(at({ result: result({ highlights: [] }) }))).not.toContain('class="highlights');
	});

	it('pops each answer nobody else gave within its place, so that nothing that holds it cuts its peak', () => {
		for (const [name, room] of Object.entries({
			plays: at(),
			audience: audienceSnapshotOf('round_result'),
		})) {
			const list = /<ul class="highlights[\s\S]*?<\/ul>/.exec(draw(room))?.[0] ?? '';
			const styles = [...list.matchAll(/<div class="pop[^"]*"[^>]*style="([^"]*)"/g)];
			expect(styles.length, name).toBeGreaterThan(0);
			for (const [, style = ''] of styles) {
				// The highlight's width at the beat's peak, as a share of its place's.
				const to = Number(/--to: ([\d.]+)/.exec(style)?.[1]);
				const free = Number(/margin-inline: ([\d.]+)%/.exec(style)?.[1] ?? 0);
				const peak = (1 - (2 * free) / 100) * to;
				expect(peak, name).toBeLessThanOrEqual(1);
				expect(peak, name).toBeGreaterThan(0.999);
			}
		}
	});

	it('ranks everyone from where they stood before the round, with what it gave each, "+0" kept', () => {
		const html = draw(
			at({
				scores: { [ANA]: 31, [BETO]: 52, [CARO]: 9, [DANI]: 15, [AUDIENCE_SEAT]: 4 },
				result: result({ points: { [ANA]: 7, [BETO]: 23, [CARO]: 0, [AUDIENCE_SEAT]: 4 } }),
			}),
		);
		// Drawn as they stood before the round, which the ranking moves from as it shows, in the
		// room's order, each moved to its place, in rows of the design's height.
		expect(rowsOf(html, 'ranked')).toEqual([
			`Ana ${kit('kit.gained', { points: 7 })} ${t('points', { count: 24 })}`,
			`${kit('kit.you', { name: 'Beto' })} ${kit('kit.gained', { points: 23 })} ${t('points', { count: 29 })}`,
			`Caro ${kit('kit.gained', { points: 0 })} ${t('points', { count: 9 })}`,
			`Dani ${t('points', { count: 15 })}`,
			`${kit('scoreboard.audience')} ${kit('kit.gained', { points: 4 })} ${t('points', { count: 0 })}`,
		]);
		expect(placesOf(html)).toEqual([1, 0, 3, 2, 4]);
	});

	it('folds the player’s own round, and has them say they’re ready, with how many are', () => {
		for (const texts of Object.values(LANGUAGES)) {
			const html = draw(at({ ready: [ANA, CARO] }), texts);
			expect(html).toContain(texts('result.yours'));
			expect(html).toMatch(/<button[^>]*aria-expanded="false"/);
			expect(html).not.toContain('class="answers');
			const ready = texts('ready', { ready: 2, total: 4 });
			expect(html).toMatch(new RegExp(`<button(?![^>]*disabled)[^>]*>\\s*${ready}`));
		}
	});

	it('counts only the people at the table who are here, and dims Ready once said', () => {
		const html = draw(at({ ready: [BETO] }));
		const ready = t('ready', { ready: 1, total: 4 });
		expect(html).toMatch(new RegExp(`<button[^>]*disabled[^>]*>\\s*${ready}`));
		const away = snapshotOf('round_result', {
			view: { ...VIEWS.round_result, ready: [ANA] },
		});
		const seats = SEATS.map((seat) =>
			seat.id === CARO ? { ...seat, bot: true } : seat.id === DANI ? { ...seat, away: true } : seat,
		);
		expect(draw({ ...away, seats })).toContain(t('ready', { ready: 1, total: 2 }));
	});

	it('gives one who watches neither a round of their own nor Ready', () => {
		const html = draw(at({}, { you: ZOE }));
		expect(html).toContain(t('result.basta', { name: 'Beto' }));
		expect(html).not.toContain(t('result.yours'));
		expect(html).not.toContain(t('ready', { ready: 0, total: 4 }));
	});

	it('dims Ready while the room opens again', () => {
		const html = draw(at({}, { live: false }));
		const ready = t('ready', { ready: 0, total: 4 });
		expect(html).toMatch(new RegExp(`<button[^>]*disabled[^>]*>\\s*${ready}`));
	});
});

describe('the player’s own round', () => {
	const answers: RoundAnswer[] = [
		{
			id: 'animal',
			name: 'Animal',
			written: false,
			text: 'Monkey',
			blocked: false,
			struck: false,
			points: 7,
		},
		{
			id: 'color',
			name: 'Color',
			written: false,
			text: 'Red',
			blocked: false,
			struck: true,
			points: 0,
		},
		{
			id: 'country',
			name: 'Country',
			written: false,
			text: null,
			blocked: true,
			struck: true,
			points: 0,
		},
		{
			id: 'player_2',
			name: 'A Simpsons character',
			written: true,
			text: null,
			blocked: false,
			struck: false,
			points: 0,
		},
	];

	const drawRound = (texts: GameTranslate<typeof en>): string =>
		render(YourRound, { props: { answers, play: { t: texts } as unknown as Play } }).body.replace(
			/<!--.*?-->/g,
			'',
		);

	it('lists each category with the player’s answer and what it scored, in each language', () => {
		for (const texts of Object.values(LANGUAGES)) {
			expect(rowsOf(drawRound(texts), 'answers')).toEqual([
				'Animal Monkey 7',
				'Color Red 0',
				`Country ${texts('result.blocked')} 0`,
				`A Simpsons character ${texts('result.none')} 0`,
			]);
		}
	});

	it('strikes what scored nothing, and sets a player’s own category apart by a person', () => {
		const html = drawRound(t);
		expect(
			[...html.matchAll(/<s class="text[^"]*">([^<]*)<\/s>/g)].map(([, text]) => text),
		).toEqual(['Red', t('result.blocked')]);
		// Each row's category: whether it's set apart, and whether a person stands before it.
		const categories = [
			...html.matchAll(/<li class="answer[^"]*"><span class="category([^"]*)">(.*?)<\/li>/gs),
		];
		expect(categories.map(([, look]) => / written/.test(look ?? ''))).toEqual([
			false,
			false,
			false,
			true,
		]);
		expect(categories.map(([, , row]) => (row ?? '').includes(ICONS.person.d))).toEqual([
			false,
			false,
			false,
			true,
		]);
	});
});

describe('while the round’s moment plays', () => {
	/** Beto's round's result drawn alone, its ranking shown or held back for the moment. */
	const drawHeld = (board: boolean): string => {
		const screen = screenOf(at());
		if (screen.game?.phase !== 'round_result') throw new Error('no round result');
		return render(RoundResult, {
			props: { view: screen.game.view, screen, play: playOf(t), board },
		}).body.replace(/<!--.*?-->/g, '');
	};

	it('keeps the ranking’s place empty, so that nothing under it moves as it comes', () => {
		const held = drawHeld(false);
		expect(placesOf(held)).toEqual([]);
		expect(held).toContain(`style="min-height: ${4 * ROW}px;"`);
		expect(held).toContain('Beto called STOP!');
		expect(held).toContain(t('result.yours'));
		expect(placesOf(drawHeld(true))).toHaveLength(4);
	});
});
