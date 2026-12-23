// ¡Cambio! as a round of the Zapping, drawn to HTML as the app hands it a round, in English and
// Spanish: no title, which the match's banner holds, and its speed; before its one block, how many
// microgames it has; no hearts, and in their place each one's tally of the round's microgames, the
// player's own verdicts first from their private view, nobody out; the round's points by each face
// as its block is played out, and each one's total on their face; and the audience watching it.
import type { GameSnapshot } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	CARO,
	contextOf,
	NOW,
	snapshotOf,
	translatorOf,
	ZAPPING_PLAYED,
	ZAPPING_VIEWS,
	ZOE,
} from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** `room` as the app hands it to a round of a match: a round, never started on its own. */
const round = (room: GameSnapshot): GameSnapshot => ({ ...room, asRound: true, started: false });

/** The round's screen in `phase`, with `view`, as Beto's unless told otherwise. */
const draw = (
	phase: 'ready' | 'playing',
	{
		view = ZAPPING_VIEWS[phase],
		now = NOW,
		words = t,
		...more
	}: { view?: object; now?: number; words?: typeof t } & Parameters<typeof snapshotOf>[1] = {},
): string =>
	render(Game, {
		props: {
			context: contextOf(round(snapshotOf(phase, { view, ...more })), words, undefined, now),
		},
	}).body.replace(/<!--.*?-->/g, '');

/** The strip beside the stage as a screen reader reads it. */
const stripOf = (html: string): string[] => {
	const list = /<ul class="hearts[^"]*">([\s\S]*?)<\/ul>/.exec(html)?.[1] ?? '';
	return [...list.matchAll(/<li[^>]*>([^<]*)<\/li>/g)].map(([, line]) => line ?? '');
};

/** One player's tally of the round's 4 microgames, and their points in it, as the strip says them. */
const tallied = (name: string, made: number, points: number): string =>
	[t('tally.of', { name, made, count: 4 }), t('total.of', { name, count: points })].join('. ');

/** How many of the elements of class `name` there are, by their first class. */
const countOf = (html: string, name: string): number =>
	html.match(new RegExp(`class="${name}[ "]`, 'g'))?.length ?? 0;

/** What a screen reader hears beside the stage as it changes. */
const saidOf = (html: string): string => /<p aria-live="polite">([^<]*)<\/p>/.exec(html)?.[1] ?? '';

describe('¡Cambio! as a round of the Zapping', () => {
	it('has no title, which the match’s banner holds, only its speed, in each language', () => {
		for (const [language, words] of Object.entries(LANGUAGES)) {
			for (const phase of ['ready', 'playing'] as const) {
				const html = draw(phase, { words });
				expect(html, `${language} ${phase}`).not.toContain('<h2');
				expect(html, `${language} ${phase}`).not.toContain(words('title.block', { block: 1 }));
				expect(html, `${language} ${phase}`).toContain(words('speed', { speed: '1.1' }));
			}
		}
	});

	it('says before its one block how many microgames it has, in each language', () => {
		for (const [language, words] of Object.entries(LANGUAGES)) {
			const four = draw('ready', { words });
			expect(four, language).toContain(words('news.start'));
			expect(four, language).toContain(`data-words="${words('zapping.many', { count: 4 })}"`);
			expect(saidOf(four), language).toBe(
				[words('news.start'), words('zapping.many', { count: 4 })].join('. '),
			);
			const one = draw('ready', { words, view: { ...ZAPPING_VIEWS.ready, list: ['salto'] } });
			expect(one, language).toContain(`data-words="${words('zapping.one')}"`);
		}
	});

	it('draws no hearts: each one’s tally in their place, the player first, a mark a microgame', () => {
		const html = draw('playing');
		expect(countOf(html, 'heart')).toBe(0);
		expect(countOf(html, 'verdicts')).toBe(4);
		// Ana made the first, Dani missed it, and the rest is to come.
		expect(countOf(html, 'pip made')).toBe(1);
		expect(countOf(html, 'pip missed')).toBe(1);
		expect(countOf(html, 'pip open')).toBe(14);
		expect(stripOf(html)).toEqual([
			tallied('Beto', 0, 0),
			tallied('Ana', 1, 2),
			tallied('Caro', 0, 0),
			tallied('Dani', 0, 0),
		]);
	});

	it('leaves nobody out on a miss: no one faded, crossed out or told to watch', () => {
		const html = draw('playing', { now: ZAPPING_VIEWS.playing.startsAt + 2000 });
		expect(html).not.toContain('class="cross');
		expect(html).not.toMatch(/class="chip[^"]* out/);
		expect(html).not.toContain(t('out'));
		expect(html).not.toContain(t('hearts.out', { name: 'Dani' }));
	});

	it('counts the player’s own verdict in their tally as soon as their private view says it', () => {
		const own = { block: 1, results: [{ ok: true, precision: 700, extra: 1 }, null, null, null] };
		expect(stripOf(draw('playing', { own }))[0]).toBe(tallied('Beto', 1, 1));
		// Another block's says nothing of this one.
		const stale = { ...own, block: 2 };
		expect(stripOf(draw('playing', { own: stale }))[0]).toBe(tallied('Beto', 0, 0));
	});

	it('lays the round’s points by each face, and its tally, as its block is played out', () => {
		const html = draw('playing', { view: ZAPPING_PLAYED });
		expect(countOf(html, 'extra')).toBe(4);
		expect(stripOf(html)).toEqual([
			tallied('Beto', 2, 3),
			tallied('Ana', 3, 3),
			tallied('Caro', 0, 0),
			tallied('Dani', 3, 4),
		]);
		expect(saidOf(html)).toContain(t('waiting'));
	});

	it('carries each one’s total of the round on their face, with their tally', () => {
		const html = draw('playing', { view: ZAPPING_PLAYED });
		const totals = [...html.matchAll(/class="total[^"]*"[^>]*>[\s\S]*?data-words="(\d+)"/g)];
		expect(totals.map(([, total]) => Number(total))).toEqual([3, 3, 0, 4]);
		expect(saidOf(html)).toContain(t('extra.of', { name: 'Dani', count: 1, total: 4 }));
	});

	it('tallies only those still here: one who left drops out', () => {
		const view = { ...ZAPPING_VIEWS.playing, players: [ANA, BETO, CARO], in: [ANA, BETO, CARO] };
		expect(stripOf(draw('playing', { view })).map((line) => line.split(':')[0])).toEqual([
			'Beto',
			'Ana',
			'Caro',
		]);
	});

	it('lets the audience, which has no seat in it, watch it, saying so', () => {
		const html = draw('playing', {
			you: ZOE,
			watching: true,
			now: ZAPPING_VIEWS.playing.startsAt + 2000,
		});
		expect(html).toContain(t('watching'));
		expect(html).toContain(t('watchStage'));
		expect(stripOf(html)).toHaveLength(4);
	});
});
