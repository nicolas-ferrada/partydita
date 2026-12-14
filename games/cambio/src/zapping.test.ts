// ¡Cambio! as a round of the Zapping, drawn to HTML as the app hands it a round, in English and
// Spanish: no title, which the match's banner holds, and its speed; before its one block, how many
// microgames it has; no hearts, and in their place each one's tally of the round's microgames, the
// player's own verdicts first from their private view, nobody out; the round's points by each face
// as its block is played out; and the audience watching it.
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
			const three = draw('ready', { words });
			expect(three, language).toContain(words('news.start'));
			expect(three, language).toContain(`data-words="${words('zapping.many', { count: 3 })}"`);
			expect(saidOf(three), language).toBe(
				[words('news.start'), words('zapping.many', { count: 3 })].join('. '),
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
		expect(countOf(html, 'pip open')).toBe(10);
		expect(stripOf(html)).toEqual([
			t('tally.of', { name: 'Beto', made: 0, count: 3 }),
			t('tally.of', { name: 'Ana', made: 1, count: 3 }),
			t('tally.of', { name: 'Caro', made: 0, count: 3 }),
			t('tally.of', { name: 'Dani', made: 0, count: 3 }),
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
		const own = { block: 1, results: [{ ok: true, precision: 700, extra: 1 }, null, null] };
		expect(stripOf(draw('playing', { own }))[0]).toBe(
			t('tally.of', { name: 'Beto', made: 1, count: 3 }),
		);
		// Another block's says nothing of this one.
		const stale = { ...own, block: 2 };
		expect(stripOf(draw('playing', { own: stale }))[0]).toBe(
			t('tally.of', { name: 'Beto', made: 0, count: 3 }),
		);
	});

	it('lays the round’s points by each face, and its tally, as its block is played out', () => {
		const html = draw('playing', { view: ZAPPING_PLAYED });
		expect(countOf(html, 'extra')).toBe(4);
		expect(stripOf(html)).toEqual([
			t('tally.of', { name: 'Beto', made: 2, count: 3 }),
			t('tally.of', { name: 'Ana', made: 2, count: 3 }),
			t('tally.of', { name: 'Caro', made: 0, count: 3 }),
			t('tally.of', { name: 'Dani', made: 2, count: 3 }),
		]);
		expect(saidOf(html)).toContain(t('waiting'));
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
