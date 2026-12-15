// ¡Cambio!'s screen drawn to HTML, as its first frame: the header in every phase; the block's
// countdown with what changed and who fell; a microgame's order, with its goal's mark; its time bar
// burning as a fuse, and the stage held still as the change lands; the strip of hearts in both
// modes, with everyone's points once a microgame ends, each one's total, and the pair's score; the
// podium with how far each one got and its record; what it says where it can't play the block, or
// watches it; a scene whose run ended on a miss past its goal; the points past a goal as they come;
// and Apila's tower, cut where a crate overhung, glowing on a perfect.
import type { GameSnapshot } from '@partydita/game-kit';
import { readCambioGame } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import cambio from '.';
import { beatMsOf } from './beat';
import { seedAt } from './block';
import {
	ANA,
	BETO,
	contextOf,
	DANI,
	DUO_PLAYED,
	DUO_VIEWS,
	FELL,
	NEXT_BLOCK,
	NOW,
	PAID,
	PAYING,
	PLAYED,
	SEATS,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from './fixtures';
import { FREEZE_MS } from './freeze';
import Game from './Game.svelte';
import Scene from './parts/Scene.svelte';
import { runOf } from './run';
import type { Shown } from './runner';
import {
	INFLA_SHORT,
	MICROGAME,
	MICROGAMES,
	msOf,
	saltoMid,
	schedule,
	TRONCO_HIT,
	type ApilaState,
	type MicrogameId,
} from './sim';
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

/** A player's line in the strip, as a screen reader reads it, with their total of the match. */
const withTotal = (line: string, name: string, count: number): string =>
	[line, t('total.of', { name, count })].join('. ');

/** Each face's total, in the strip's order, as drawn. */
const totalsDrawn = (html: string): number[] =>
	[...html.matchAll(/class="total[^"]*"[^>]*>[\s\S]*?data-words="(\d+)"/g)].map(([, total]) =>
		Number(total),
	);

/** Every aria-label, in order. */
const labelsOf = (html: string): string[] =>
	[...html.matchAll(/aria-label="([^"]*)"/g)].map(([, label]) => label ?? '');

/** How many of the elements of class `name` there are, by their first class. */
const countOf = (html: string, name: string): number =>
	html.match(new RegExp(`class="${name}[ "]`, 'g'))?.length ?? 0;

/** What a screen reader hears beside the stage as it changes. */
const saidOf = (html: string): string => /<p aria-live="polite">([^<]*)<\/p>/.exec(html)?.[1] ?? '';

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

	it('draws each microgame’s goal as its mark, a dot for each moment it asks for', () => {
		for (const id of MICROGAMES) {
			const view = { ...VIEWS.playing, list: [id, 'infla', 'cuerda', 'infla'] };
			const html = draw(snapshotOf('playing', { view }), view.startsAt + 100);
			// The fixture's block is at level 1. A microgame's state is the one its id names: the union
			// of them can't say so.
			const game = MICROGAME[id];
			const { goal } = game.tally(game.init(seedAt(view, 0), 1, view.speed) as never);
			expect(goal, id).toBeGreaterThan(0);
			expect(countOf(html, 'dot'), id).toBe(goal);
			expect(countOf(html, 'flag'), id).toBe(1);
		}
	});

	it('orders each microgame with its verb and the control its rules give, drawn and said, in every language', () => {
		// The rules have both controls, so that both icons and both words are seen.
		expect(new Set(MICROGAMES.map((id) => MICROGAME[id].control))).toEqual(
			new Set(['tap', 'hold']),
		);
		for (const id of MICROGAMES) {
			const { control } = MICROGAME[id];
			const view = { ...VIEWS.playing, list: [id, 'infla', 'cuerda', 'infla'] };
			for (const words of Object.values(LANGUAGES)) {
				const html = draw(snapshotOf('playing', { view }), view.startsAt + 100, words);
				expect(html, id).toContain(`data-words="${words(`verb.${id}`)}"`);
				expect(html, id).toMatch(new RegExp(`class="control ${control}[ "]`));
				// A hold's finger is in a ring; a tap's is alone.
				expect(countOf(html, 'ring'), id).toBe(control === 'hold' ? 1 : 0);
				expect(saidOf(html), id).toBe(`${words(`verb.${id}`)} ${words(`control.${control}`)}`);
			}
		}
	});

	it('presses a hold’s finger down as its ring fills, and taps a tap’s twice, in the same place', () => {
		const [hold, tap] = (['puente', 'carril'] as const).map((id) => {
			const view = { ...VIEWS.playing, list: [id, 'infla', 'cuerda', 'infla'] };
			const [slot] = schedule(view.list as MicrogameId[], 1, view.speed);
			const order = msOf(slot?.play ?? 0) - msOf(slot?.at ?? 0);
			/** The order `share` of the way through it: whether its finger is down, and its ring. */
			return (share: number) => {
				const html = draw(snapshotOf('playing', { view }), view.startsAt + share * order);
				const ring =
					/class="ring[^"]*"[^>]*stroke-dasharray="([\d.]+)"[^>]*stroke-dashoffset="([\d.e-]+)"/.exec(
						html,
					);
				return {
					pressed: countOf(html, 'finger pressed') === 1,
					fingers: countOf(html, 'finger'),
					// How full the ring is, from 0 to 1, or null with none.
					ring: ring === null ? null : 1 - Number(ring[2]) / Number(ring[1]),
				};
			};
		});
		if (hold === undefined || tap === undefined) throw new Error('Two orders.');
		expect(MICROGAME.puente.control).toBe('hold');
		expect(MICROGAME.carril.control).toBe('tap');
		// Both up at first, then down together.
		expect(hold(0.05)).toMatchObject({ pressed: false, ring: 0 });
		expect(tap(0.05)).toMatchObject({ pressed: false, ring: null });
		expect(hold(0.2).pressed).toBe(true);
		expect(tap(0.2).pressed).toBe(true);
		// A tap lifts and taps again; a hold stays down, its ring filling.
		expect(tap(0.4).pressed).toBe(false);
		expect(tap(0.6).pressed).toBe(true);
		expect(tap(0.8)).toMatchObject({ pressed: false, ring: null });
		for (const share of [0.4, 0.6, 0.8]) expect(hold(share).pressed).toBe(true);
		expect(hold(0.4).ring).toBeGreaterThan(hold(0.2).ring ?? 1);
		expect(hold(0.8).ring).toBeGreaterThan(hold(0.4).ring ?? 1);
		expect(hold(0.95).ring).toBeCloseTo(1);
		// One finger each, as big, where the other's is.
		expect(hold(0.5).fingers).toBe(1);
		expect(tap(0.5).fingers).toBe(1);
	});

	it('plays the bridge and the jump with the player’s own character, on their cliffs and posts', () => {
		for (const [id, platform] of [
			['puente', 'ink cliff'],
			['salto', 'ink post'],
		] as const) {
			const view = { ...VIEWS.playing, list: [id, 'infla', 'cuerda', 'infla'] };
			const html = draw(snapshotOf('playing', { view }), view.startsAt + 1500);
			expect(html, id).toMatch(/class="time[ "]/);
			expect(countOf(html, platform), id).toBeGreaterThanOrEqual(2);
			expect(countOf(html, 'star'), id).toBe(1);
		}
	});

	it('plays the log with the player’s own character', () => {
		const log = { ...VIEWS.playing, list: ['tronco', 'infla', 'cuerda', 'infla'] };
		const throwing = draw(snapshotOf('playing', { view: log }), log.startsAt + 1500);
		expect(throwing).toMatch(/class="time[ "]/);
		expect(countOf(throwing, 'ink log')).toBe(1);
		// The knives the log came with, and the one coming to the star's hand.
		expect(countOf(throwing, 'ink came')).toBeGreaterThanOrEqual(1);
		expect(countOf(throwing, 'star')).toBe(1);
	});

	it('shows the play with its time left once the order is over', () => {
		const [cuerda] = schedule(['cuerda'], 1, 11);
		const html = draw(
			snapshotOf('playing'),
			VIEWS.playing.startsAt + msOf(cuerda?.play ?? 0) + 500,
		);
		expect(html).not.toContain(t('verb.cuerda'));
		expect(html).toMatch(/class="time[ "]/);
		expect(html).not.toMatch(/class="time lit[ "]/);
		expect(countOf(html, 'spark')).toBe(0);
	});

	it('burns the time bar as a fuse in the play’s last beats, a spark at its end', () => {
		const [cuerda] = schedule(['cuerda'], 1, VIEWS.playing.speed);
		const change = VIEWS.playing.startsAt + msOf((cuerda?.play ?? 0) + (cuerda?.ticks ?? 0));
		const html = draw(snapshotOf('playing'), change - beatMsOf(VIEWS.playing.speed));
		expect(html).toMatch(/class="time lit[ "]/);
		expect(countOf(html, 'spark')).toBe(1);
	});

	it('holds the stage still as the change lands, and lets it go within the payoff', () => {
		const [cuerda] = schedule(['cuerda'], 1, VIEWS.playing.speed);
		const change = VIEWS.playing.startsAt + msOf((cuerda?.play ?? 0) + (cuerda?.ticks ?? 0));
		expect(draw(snapshotOf('playing'), change + 10)).toMatch(/class="hold frozen[ "]/);
		const later = draw(snapshotOf('playing'), change + FREEZE_MS + 10);
		expect(later).toMatch(/class="hold[ "]/);
		expect(later).not.toContain('frozen');
		expect(draw(snapshotOf('playing'), change - 10)).not.toContain('frozen');
	});

	it('carries each one’s total of the match on their face, the blocks over and this one so far', () => {
		// Beto first, then Ana, Caro and Dani, out.
		expect(totalsDrawn(draw(snapshotOf('playing')))).toEqual([2, 6, 1, 0]);
		expect(totalsDrawn(draw(snapshotOf('playing', { view: PLAYED })))).toEqual([6, 8, 3, 0]);
		expect(totalsDrawn(draw(snapshotOf('playing', { view: DUO_PLAYED })))).toEqual([6, 4]);
		// The player's own first from their private view.
		const own = { block: 2, results: [{ ok: true, precision: 800, extra: 3 }, null, null, null] };
		expect(totalsDrawn(draw(snapshotOf('playing', { own })))[0]).toBe(5);
	});

	it('pays each face its points into its total as they come, the stage held still', () => {
		const paying = draw(snapshotOf('playing', { view: PAYING }));
		expect(paying).toMatch(/class="hold frozen[ "]/);
		expect(totalsDrawn(paying)).toEqual([4, 7, 3, 0]);
		const verdict = (extra: number) => ({ ok: true, precision: 800, extra });
		const own = { block: 2, results: [verdict(1), null, verdict(1), verdict(2)] };
		// The player's own first, from their private view.
		expect(totalsDrawn(draw(snapshotOf('playing', { view: PAYING, own })))).toEqual([6, 7, 3, 0]);
		const paid = draw(snapshotOf('playing', { view: PAID, own }));
		expect(totalsDrawn(paid)).toEqual([6, 8, 3, 0]);
		expect(saidOf(paid)).toBe(
			[
				t('passed'),
				t('extra.of', { name: 'Ana', count: 1, total: 8 }),
				t('extra.of', { name: 'Beto', count: 2, total: 6 }),
				t('extra.of', { name: 'Caro', count: 0, total: 3 }),
			].join('. '),
		);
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
			withTotal(t('hearts.of', { name: 'Beto', hearts: 3, max: 4 }), 'Beto', 2),
			withTotal(t('hearts.of', { name: 'Ana', hearts: 4, max: 4 }), 'Ana', 6),
			withTotal(t('hearts.of', { name: 'Caro', hearts: 2, max: 4 }), 'Caro', 1),
			withTotal(t('hearts.out', { name: 'Dani' }), 'Dani', 0),
		]);
	});

	it('takes the player’s own heart as soon as their private view says they failed', () => {
		const own = { block: 2, results: [{ ok: false, precision: 0, extra: 0 }, null, null, null] };
		expect(heartsOf(draw(snapshotOf('playing', { own })))).toContain(
			withTotal(t('hearts.of', { name: 'Beto', hearts: 2, max: 4 }), 'Beto', 2),
		);
	});

	it('gives the pair their shared hearts', () => {
		expect(heartsOf(draw(snapshotOf('playing', { view: DUO_VIEWS.playing })))).toEqual([
			t('hearts.pair', { hearts: 3, max: 4 }),
			t('pair.score', { score: 6 }),
			t('total.of', { name: 'Ana', count: 3 }),
			t('total.of', { name: 'Beto', count: 1 }),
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

	it('shows everyone’s points in a microgame by their faces once it ends, and says them', () => {
		const [cuerda] = schedule(['cuerda'], 1, VIEWS.playing.speed);
		const payoff = VIEWS.playing.startsAt + msOf((cuerda?.play ?? 0) + (cuerda?.ticks ?? 0)) + 50;
		const own = { block: 2, results: [{ ok: true, precision: 800, extra: 1 }, null, null, null] };
		const html = draw(snapshotOf('playing', { own }), payoff);
		expect(countOf(html, 'extra')).toBe(2);
		expect(html).toContain(`data-words="${t('extra', { count: 2 })}"`);
		expect(html).toContain(`data-words="${t('extra', { count: 1 })}"`);
		expect(saidOf(html)).toBe(
			[
				t('passed'),
				t('extra.of', { name: 'Ana', count: 2, total: 6 }),
				t('extra.of', { name: 'Beto', count: 1, total: 3 }),
			].join('. '),
		);
		// While the next one plays, none.
		expect(
			countOf(draw(snapshotOf('playing', { own }), VIEWS.playing.startsAt + 1500), 'extra'),
		).toBe(0);
	});

	it('lays the last microgame’s points side by side as the block is played out', () => {
		const html = draw(snapshotOf('playing', { view: PLAYED }));
		expect(countOf(html, 'extra')).toBe(3);
		for (const count of [0, 1, 2]) {
			expect(html).toContain(`data-words="${t('extra', { count })}"`);
		}
		expect(saidOf(html)).toBe(
			[
				t('extra.of', { name: 'Ana', count: 1, total: 8 }),
				t('extra.of', { name: 'Beto', count: 2, total: 6 }),
				t('extra.of', { name: 'Caro', count: 0, total: 3 }),
				t('waiting'),
			].join('. '),
		);
	});

	it('gives the pair their points side by side, and their score beside their hearts', () => {
		const html = draw(snapshotOf('playing', { view: DUO_PLAYED }));
		expect(countOf(html, 'extra')).toBe(2);
		expect(countOf(html, 'pair-score')).toBe(1);
		expect(html).toContain(`data-words="${DUO_PLAYED.pairScore}"`);
		expect(heartsOf(html)).toEqual([
			t('hearts.pair', { hearts: 3, max: 4 }),
			t('pair.score', { score: 6 }),
			t('total.of', { name: 'Ana', count: 6 }),
			t('total.of', { name: 'Beto', count: 4 }),
		]);
		// With 3 or more, no pair's score.
		expect(countOf(draw(snapshotOf('playing', { view: PLAYED })), 'pair-score')).toBe(0);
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
		// The microgame each one reached, never their score, and their points in the game under it.
		expect(html).toContain(t('reached', { count: 19 }));
		expect(html).not.toContain(t('reached', { count: 19_004 }));
		expect(html).toContain('kit.points 4');
	});

	it('celebrates the pair’s new record on the podium, with their score', () => {
		const html = draw(snapshotOf('game_over', { view: DUO_VIEWS.game_over }));
		expect(html).toContain(t('over.together', { count: 21 }));
		expect(html).toContain(t('reached', { count: 13 }));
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

describe('the scene', () => {
	const game = readCambioGame({ phase: 'playing', view: VIEWS.playing });
	if (game === null) throw new Error('unreadable');

	/** Infla's scene with its goal's balloon done and the next one let go short, ended there. */
	const scene = {
		id: 'infla',
		state: { ...MICROGAME.infla.init(1, 1, 10), n: 1, status: INFLA_SHORT },
		before: MICROGAME.infla.init(1, 1, 10),
	} as const;
	const shown = {
		view: game.view,
		plays: 'play',
		moment: { kind: 'play', i: 0, tick: 120 },
		scene,
		slot: null,
		alpha: 0,
		left: 0.5,
		orderMs: 500,
		orderAt: 1,
		lit: false,
		frozen: false,
		passed: true,
		run: runOf(scene),
	} as const satisfies Shown;
	const drawScene = (passed: boolean): string =>
		render(Scene, {
			props: {
				shown: { ...shown, passed },
				t,
				side: 360,
				star: null,
				out: false,
				turners: [null, null],
			},
		}).body;

	it('says a miss past the goal lost no heart, its verdict a pass, its goal met', () => {
		const html = drawScene(true);
		expect(html).toContain(`data-words="${t('kept')}"`);
		expect(html).toMatch(/class="verdict passed[ "]/);
		expect(countOf(html, 'tally met')).toBe(1);
		expect(html).toMatch(/class="dot done[ "]/);
	});

	it('says nothing of the kind for a failure', () => {
		const html = drawScene(false);
		expect(html).not.toContain(t('kept'));
		expect(html).toMatch(/class="verdict failed[ "]/);
	});

	/** A scene in play, played by Beto's character. */
	const drawPlaying = (scene: NonNullable<Shown['scene']>): string =>
		render(Scene, {
			props: {
				shown: { ...shown, scene, passed: null, run: runOf(scene) },
				t,
				side: 360,
				star: SEATS[1]?.character ?? null,
				out: false,
				turners: [null, null],
			},
		}).body;

	/** Apila's scene in play with `changes` to its start. */
	const drawApila = (changes: Partial<ApilaState>): string => {
		const state = { ...MICROGAME.apila.init(1, 1, 10), tick: 40, from: 60, ...changes };
		return drawPlaying({ id: 'apila', state, before: state });
	};

	it('counts the gaps crossed and the posts reached past their goal as points, its goal met', () => {
		const puente = { ...MICROGAME.puente.init(1, 1, 10), n: 3 };
		const start = MICROGAME.salto.init(1, 1, 10);
		const salto = { ...start, n: 2, x: saltoMid(start, 2), to: saltoMid(start, 2) };
		for (const [html, count] of [
			[drawPlaying({ id: 'puente', state: puente, before: puente }), 2],
			[drawPlaying({ id: 'salto', state: salto, before: salto }), 1],
		] as const) {
			expect(countOf(html, 'tally met')).toBe(1);
			expect(html).toContain(`data-words="${t('extra', { count })}"`);
		}
	});

	it('counts the knives stuck past their goal as points', () => {
		const tronco = { ...MICROGAME.tronco.init(1, 1, 10), n: 3 };
		const html = drawPlaying({ id: 'tronco', state: tronco, before: tronco });
		expect(countOf(html, 'dot')).toBe(2);
		expect(countOf(html, 'tally met')).toBe(1);
		expect(html).toContain(`data-words="${t('extra', { count: 1 })}"`);
	});

	it('draws a knife bounced off the log', () => {
		const tronco = { ...MICROGAME.tronco.init(1, 1, 10), status: TRONCO_HIT, last: 0 };
		const bounced = drawPlaying({ id: 'tronco', state: tronco, before: tronco });
		expect(countOf(bounced, 'ink spark')).toBe(1);
		expect(countOf(bounced, 'bounced')).toBe(1);
	});

	it('drops what Apila’s landing cut off beside the tower, and narrows the tower', () => {
		// The first crate landed 70,000 millionths right of the base's middle: its right end cut off.
		const html = drawApila({ placed: [535_000], widths: [200_000], dropX: 535_000, cut: 70_000 });
		expect(countOf(html, 'cut')).toBe(1);
		expect(html).toMatch(/--drop: \d/);
		expect(countOf(html, 'glow')).toBe(0);
		expect(countOf(html, 'ink crate')).toBe(2);
		expect(html).toContain(`width="${200_000 * (360 / 1_000_000)}"`);
	});

	it('glows Apila’s perfect crate on top of the tower, a note over it', () => {
		const html = drawApila({ placed: [500_000], widths: [270_000], dropX: 500_000, streak: 2 });
		expect(countOf(html, 'glow')).toBe(1);
		expect(countOf(html, 'note')).toBe(1);
		expect(countOf(html, 'cut')).toBe(0);
		expect(html).toMatch(/class="star[ "]/);
	});
});
