// ¡Cambio!'s screen drawn to HTML, as its first frame: the header in every phase; the block's
// countdown with what changed and who fell; a microgame's order; the strip of hearts in both modes;
// the podium with its record; and what it says where it can't play the block, or watches it.
import type { GameSnapshot } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import cambio from '.';
import {
	ANA,
	BETO,
	contextOf,
	DANI,
	DUO_VIEWS,
	FELL,
	NEXT_BLOCK,
	NOW,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from './fixtures';
import Game from './Game.svelte';
import { msOf, schedule } from './sim';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** The screen's HTML, with the server's clock at `now`, without Svelte's hydration markers. */
const draw = (room: GameSnapshot, now: number | null = NOW, words = t): string =>
	render(Game, { props: { context: contextOf(room, words, undefined, now) } }).body.replace(
		/<!--.*?-->/g,
		'',
	);

/** The header's title as it reads. */
const titleOf = (html: string): string =>
	(/<h2 class="title[^"]*">([\s\S]*?)<\/h2>/.exec(html)?.[1] ?? '').trim();

/** The strip of hearts as a screen reader reads it, beside the stage. */
const heartsOf = (html: string): string[] => {
	const list = /<ul class="hearts[^"]*">([\s\S]*?)<\/ul>/.exec(html)?.[1] ?? '';
	return [...list.matchAll(/<li[^>]*>([^<]*)<\/li>/g)].map(([, line]) => line ?? '');
};

/** Every aria-label, in order. */
const labelsOf = (html: string): string[] =>
	[...html.matchAll(/aria-label="([^"]*)"/g)].map(([, label]) => label ?? '');

describe('the module', () => {
	it('is ¡Cambio!, with its texts in every language', () => {
		expect(cambio.id).toBe('cambio');
		expect(Object.keys(cambio.texts).sort()).toEqual(['en', 'es', 'pt']);
	});
});

describe('Game', () => {
	it('titles each block, its speed, the one more microgame and the game’s end', () => {
		for (const words of Object.values(LANGUAGES)) {
			const playing = draw(snapshotOf('playing'), NOW, words);
			expect(titleOf(playing)).toBe(words('title.block', { block: 2 }));
			expect(playing).toContain(words('speed', { speed: '1.1' }));
			const otra = draw(snapshotOf('ready', { view: { ...VIEWS.ready, otra: 1 } }), NOW, words);
			expect(titleOf(otra)).toBe(words('title.otra'));
			expect(titleOf(draw(snapshotOf('game_over'), NOW, words))).toBe(words('title.over'));
		}
	});

	it('counts down to the first block, which starts the game', () => {
		const html = draw(snapshotOf('ready'));
		expect(html).toContain(t('news.start'));
		expect(html).toContain('data-words="3"');
	});

	it('says the next block is faster, and who fell in the last one', () => {
		const html = draw(snapshotOf('ready', { view: NEXT_BLOCK }), NOW + 1200);
		expect(html).toContain(t('news.faster'));
		expect(html).toContain('data-words="2"');
		expect(html).toContain(t('fell.one', { names: 'Dani' }));
	});

	it('gives the pair’s record before their first block', () => {
		expect(draw(snapshotOf('ready', { view: DUO_VIEWS.ready }))).toContain(
			t('record', { record: 9 }),
		);
	});

	it('shows a microgame’s order: its verb, with the stage as the one button', () => {
		const html = draw(snapshotOf('playing'), VIEWS.playing.startsAt + 100);
		expect(html).toContain(t('verb.cuerda'));
		expect(labelsOf(html)).toContain(t('stage'));
		expect(html).toContain('role="button"');
	});

	it('shows the play with its time left once the order is over', () => {
		const [cuerda] = schedule(['cuerda'], 1, 11);
		const html = draw(
			snapshotOf('playing'),
			VIEWS.playing.startsAt + msOf(cuerda?.play ?? 0) + 500,
		);
		expect(html).not.toContain(t('verb.cuerda'));
		expect(html).toMatch(/class="time[ "]/);
	});

	it('sweeps each microgame in within its order, the shortest at ×2.0 too', () => {
		const fast = { ...VIEWS.playing, speed: 20 };
		const [cuerda] = schedule(['cuerda'], 1, 20);
		const order = msOf(cuerda?.play ?? 0) - msOf(cuerda?.at ?? 0);
		expect(order).toBeLessThan(280);
		const html = draw(snapshotOf('playing', { view: fast }), fast.startsAt + 10);
		expect(html).toContain(t('verb.cuerda'));
		expect(html).toContain(`--channel: ${order}ms`);
		const slow = draw(snapshotOf('playing'), VIEWS.playing.startsAt + 10);
		expect(slow).toContain('--channel: 280ms');
	});

	it('ends the match on screen at once on a game over in the middle of a block', () => {
		const [cuerda] = schedule(['cuerda'], 1, VIEWS.game_over.speed);
		const mid = VIEWS.game_over.startsAt + msOf(cuerda?.play ?? 0) + 500;
		const html = draw(snapshotOf('game_over'), mid);
		expect(titleOf(html)).toBe(t('title.over'));
		expect(html).toContain(t('over.wins', { names: 'Ana' }));
		expect(html).not.toContain('role="button"');
		expect(html).not.toMatch(/class="time[ "]/);
	});

	it('says when it waits for the others after the block', () => {
		expect(draw(snapshotOf('playing'), VIEWS.playing.startsAt + 60_000)).toContain(t('waiting'));
	});

	it('lists each player’s hearts, the player first, and who’s out', () => {
		expect(heartsOf(draw(snapshotOf('playing')))).toEqual([
			t('hearts.of', { name: 'Beto', hearts: 3, max: 4 }),
			t('hearts.of', { name: 'Ana', hearts: 4, max: 4 }),
			t('hearts.of', { name: 'Caro', hearts: 2, max: 4 }),
			t('hearts.out', { name: 'Dani' }),
		]);
	});

	it('takes the player’s own heart as soon as their private view says they failed', () => {
		const own = { block: 2, results: [{ ok: false, precision: 0 }, null, null, null] };
		expect(heartsOf(draw(snapshotOf('playing', { own })))).toContain(
			t('hearts.of', { name: 'Beto', hearts: 2, max: 4 }),
		);
	});

	it('gives the pair their shared hearts', () => {
		expect(heartsOf(draw(snapshotOf('playing', { view: DUO_VIEWS.playing })))).toEqual([
			t('hearts.pair', { hearts: 3, max: 4 }),
		]);
	});

	it('lets one who’s out, or has no seat, watch, saying so', () => {
		const out = draw(snapshotOf('playing', { you: DANI }), VIEWS.playing.startsAt + 2000);
		expect(out).toContain(t('out'));
		expect(labelsOf(out)).toContain(t('watchStage'));
		const guest = draw(
			snapshotOf('playing', { you: ZOE, watching: true }),
			VIEWS.playing.startsAt + 2000,
		);
		expect(guest).toContain(t('watching'));
	});

	it('shows one who fell the others’ verdicts over their faces, live, and says them', () => {
		const html = draw(snapshotOf('playing', { view: FELL }), FELL.startsAt + 2000);
		expect(html).toContain(t('out'));
		expect(html.match(/class="mark passed[ "]/g)).toHaveLength(1);
		expect(html.match(/class="mark failed[ "]/g)).toHaveLength(1);
		expect(html).toContain(
			`${t('mark.passed', { name: 'Ana' })}. ${t('mark.failed', { name: 'Caro' })}`,
		);
		// One who plays sees none.
		const playing = draw(snapshotOf('playing', { view: FELL, you: ANA }), FELL.startsAt + 2000);
		expect(playing).not.toContain('class="mark');
	});

	it('refuses to play another version of the rules, or a microgame it doesn’t have', () => {
		const outdated = draw(snapshotOf('playing', { view: { ...VIEWS.playing, sim: 99 } }));
		expect(outdated).toContain(t('outdated'));
		expect(outdated).not.toContain('role="button"');
		const newer = { ...VIEWS.playing, list: ['infla', 'a_newer_one', 'cuerda', 'infla'] };
		expect(draw(snapshotOf('playing', { view: newer }))).toContain(t('unsupported'));
	});

	it('waits for the server’s clock before it plays', () => {
		expect(draw(snapshotOf('playing'), null)).toContain(t('syncing'));
	});

	it('ranks how far each one got on the podium, naming the winner', () => {
		const html = draw(snapshotOf('game_over'));
		expect(html).toContain(t('over.wins', { names: 'Ana' }));
		expect(html).toContain(t('reached', { count: 21 }));
	});

	it('celebrates the pair’s new record on the podium', () => {
		const html = draw(snapshotOf('game_over', { view: DUO_VIEWS.game_over }));
		expect(html).toContain(t('over.together', { count: 12 }));
		expect(html).toContain(t('newRecord'));
	});

	it('says a phase this version doesn’t know goes on anyway', () => {
		expect(draw(snapshotOf('encore'))).toContain(t('unknown'));
	});

	it('gives the host “End game”, and nobody else', () => {
		expect(draw(snapshotOf('playing', { you: ANA }))).toContain('kit.endGame');
		expect(draw(snapshotOf('playing', { you: BETO }))).not.toContain('kit.endGame');
	});
});
