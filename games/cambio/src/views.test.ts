// What the screen reads from the views: whether this device plays the block, the strip of hearts in
// both modes, and a round of the Zapping's tally in their place; everyone's points by their faces
// once a microgame ends, what changed as a block comes, and how the game's end reads.
import {
	cambioReachedOf,
	readCambioGame,
	type CambioPrivateView,
	type CambioView,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { endingOf } from './ending';
import { endedAt, extrasOf } from './extras';
import {
	ANA,
	BETO,
	CARO,
	DANI,
	DUO_VIEWS,
	FELL,
	PLAYED,
	VIEWS,
	ZAPPING_VIEWS,
	ZOE,
} from './fixtures';
import { heartsBy, heartsLost, madeOf, stripOf, unshownFails } from './hearts';
import { marksOf } from './marks';
import { followNews, newsOf } from './news';
import { playsOf } from './plays';
import { SIM_VERSION } from './sim';

function read<Phase extends 'ready' | 'playing' | 'game_over'>(phase: Phase, view: object) {
	const game = readCambioGame({ phase, view });
	if (game?.phase !== phase) throw new Error('unreadable');
	return game.view as CambioView;
}

const playing = read('playing', VIEWS.playing);
const duo = read('playing', DUO_VIEWS.playing);

describe('playsOf', () => {
	it('plays the block for a player in it, on the simulation’s version', () => {
		expect(playing.sim).toBe(SIM_VERSION);
		expect(playsOf(playing, BETO, false)).toBe('play');
	});

	it('watches it for one who’s out, has no seat, or only watches', () => {
		expect(playsOf(playing, DANI, false)).toBe('watch');
		expect(playsOf(playing, ZOE, true)).toBe('watch');
		expect(playsOf(playing, BETO, true)).toBe('watch');
	});

	it('refuses to play another version of the rules, even for a player in the block', () => {
		expect(playsOf({ ...playing, sim: SIM_VERSION + 1 }, BETO, false)).toBe('outdated');
		expect(playsOf({ ...playing, sim: SIM_VERSION + 1 }, ZOE, true)).toBe('outdated');
	});

	it('refuses to play a block with a microgame this app doesn’t have', () => {
		const list = ['infla', 'a_newer_one', 'cuerda', 'infla'];
		expect(playsOf({ ...playing, list }, BETO, false)).toBe('unsupported');
	});
});

describe('the strip of hearts', () => {
	it('gives each player their hearts with 3 or more, the player first, those out marked', () => {
		const strip = stripOf(playing, null, BETO);
		expect(strip).toEqual({
			mode: 'last',
			max: 4,
			rows: [
				{ id: BETO, hearts: 3, out: false, you: true },
				{ id: ANA, hearts: 4, out: false, you: false },
				{ id: CARO, hearts: 2, out: false, you: false },
				{ id: DANI, hearts: 0, out: true, you: false },
			],
		});
		expect(heartsBy(strip)).toEqual({ [BETO]: 3, [ANA]: 4, [CARO]: 2, [DANI]: 0 });
	});

	it('keeps the view’s order for one who doesn’t play', () => {
		const strip = stripOf(playing, null, ZOE);
		expect(strip.mode === 'last' && strip.rows.map((row) => row.id)).toEqual([
			ANA,
			BETO,
			CARO,
			DANI,
		]);
	});

	it('gives the pair their shared hearts with 2', () => {
		const strip = stripOf(duo, null, BETO);
		expect(strip).toEqual({ mode: 'duo', max: 4, hearts: 3, players: [ANA, BETO] });
		expect(heartsBy(strip)).toEqual({ pair: 3 });
	});

	it('takes the heart for the player’s own failure at once, as their private view says it first', () => {
		const own: CambioPrivateView = {
			block: 2,
			results: [{ ok: false, precision: 0, extra: 0 }, null],
		};
		expect(unshownFails(playing, own, BETO, [])).toBe(1);
		const strip = stripOf(playing, own, BETO);
		expect(strip.mode === 'last' && strip.rows[0]).toMatchObject({ id: BETO, hearts: 2 });
		expect(stripOf(duo, own, BETO)).toMatchObject({ hearts: 2 });
		// Once the public view says it, it isn't taken twice.
		const shown = {
			...playing,
			hearts: { ...playing.hearts, [BETO]: 2 },
			results: { ...playing.results, [BETO]: [0, null, null, null] as const },
		};
		expect(unshownFails(shown, own, BETO, [])).toBe(0);
	});

	it('takes every heart for a failure in sudden death', () => {
		const own: CambioPrivateView = { block: 2, results: [{ ok: false, precision: 0, extra: 0 }] };
		const strip = stripOf({ ...playing, sudden: true }, own, BETO);
		expect(strip.mode === 'last' && strip.rows[0]).toMatchObject({ hearts: 0, out: true });
	});

	it('keeps the heart for a miss past the goal, which the room passes', () => {
		const own: CambioPrivateView = { block: 2, results: [{ ok: true, precision: 640, extra: 0 }] };
		expect(unshownFails(playing, own, BETO, [])).toBe(0);
		const strip = stripOf(playing, own, BETO);
		expect(strip.mode === 'last' && strip.rows[0]).toMatchObject({ id: BETO, hearts: 3 });
	});

	it('takes the heart as the device sees the player fail, once, until the room says', () => {
		const heartsNow = (view: CambioView, own: CambioPrivateView, fails: readonly number[]) =>
			heartsBy(stripOf(view, own, BETO, fails))[BETO];
		expect(heartsNow(playing, null, [])).toBe(3);
		expect(heartsNow(playing, null, [0])).toBe(2);
		expect(stripOf(duo, null, BETO, [0])).toMatchObject({ hearts: 2 });
		// The room's verdict, the same: the heart isn't taken twice, as its own view says it or as
		// everyone's does.
		const verdict = (ok: boolean): CambioPrivateView => ({
			block: 2,
			results: [{ ok, precision: 0, extra: 0 }],
		});
		expect(heartsNow(playing, verdict(false), [0])).toBe(2);
		const told = {
			...playing,
			hearts: { ...playing.hearts, [BETO]: 2 },
			results: { ...playing.results, [BETO]: [0, null, null, null] as const },
		};
		expect(heartsNow(told, null, [0])).toBe(2);
		// The room decides: where it passes what the device saw fail, the heart is back.
		expect(heartsNow(playing, verdict(true), [0])).toBe(3);
		// A second one in the same block costs another.
		expect(heartsNow(told, null, [0, 1])).toBe(1);
		// Nobody else's change.
		expect(heartsBy(stripOf(playing, null, BETO, [0]))[ANA]).toBe(4);
	});

	it('ignores a private view of another block', () => {
		const own: CambioPrivateView = { block: 1, results: [{ ok: false, precision: 0, extra: 0 }] };
		expect(unshownFails(playing, own, BETO, [])).toBe(0);
	});

	it('tells who lost hearts, and how many', () => {
		expect(heartsLost({ [ANA]: 4, [BETO]: 3 }, { [ANA]: 4, [BETO]: 1, [CARO]: 2 })).toEqual({
			[BETO]: 2,
		});
		expect(heartsLost({ pair: 4 }, { pair: 3 })).toEqual({ pair: 1 });
	});

	it('gives each one their tally in a round of the Zapping, the player first, with no hearts', () => {
		const zapping = read('playing', ZAPPING_VIEWS.playing);
		const strip = stripOf(zapping, null, BETO);
		expect(strip).toEqual({
			mode: 'zapping',
			rows: [
				{ id: BETO, verdicts: [null, null, null, null], you: true },
				{ id: ANA, verdicts: [1, null, null, null], you: false },
				{ id: CARO, verdicts: [null, null, null, null], you: false },
				{ id: DANI, verdicts: [0, null, null, null], you: false },
			],
		});
		expect(heartsBy(strip)).toEqual({});
		// The player's own miss marks its microgame as the device sees it.
		const missed = stripOf(zapping, null, BETO, [1]);
		expect(missed.mode === 'zapping' && missed.rows.map(({ verdicts }) => verdicts[1])).toEqual([
			0,
			null,
			null,
			null,
		]);
		expect(strip.mode === 'zapping' && strip.rows.map(madeOf)).toEqual([0, 1, 0, 0]);
	});

	it('takes the player’s own verdicts in a round’s tally from their private view first', () => {
		const zapping = read('playing', ZAPPING_VIEWS.playing);
		const own: CambioPrivateView = {
			block: 1,
			results: [
				{ ok: false, precision: 0, extra: 0 },
				{ ok: true, precision: 900, extra: 2 },
			],
		};
		const strip = stripOf(zapping, own, BETO);
		expect(strip.mode === 'zapping' && strip.rows[0]?.verdicts).toEqual([0, 1, null, null]);
		// Nobody else's.
		expect(strip.mode === 'zapping' && strip.rows[1]?.verdicts).toEqual([1, null, null, null]);
	});
});

describe('the marks over the faces', () => {
	const fell = read('playing', FELL);

	it('give each player’s verdict on the microgame on screen, as soon as the view has it', () => {
		expect(marksOf(fell, 0)).toEqual({ [ANA]: 1, [CARO]: 0 });
		expect(marksOf(fell, 1)).toEqual({});
	});

	it('give one the room decided before the others, as a bot’s', () => {
		const results = { ...fell.results, [CARO]: [null, null, null, null] as const };
		expect(marksOf({ ...fell, results }, 0)).toEqual({ [ANA]: 1 });
	});

	it('give none for one not in the block, nor a microgame the view hasn’t', () => {
		expect(marksOf({ ...fell, in: [ANA] }, 0)).toEqual({ [ANA]: 1 });
		expect(marksOf(fell, 9)).toEqual({});
	});
});

describe('the points by the faces', () => {
	const played = read('playing', PLAYED);
	const order = (i: number) => ({ kind: 'order', i }) as const;

	it('show a microgame’s from its payoff until the next one’s play', () => {
		expect(endedAt(playing, playing, { kind: 'payoff', i: 0 })).toEqual({ block: 2, i: 0 });
		expect(endedAt(playing, playing, order(1))).toEqual({ block: 2, i: 0 });
		expect(endedAt(playing, playing, order(0))).toBeNull();
		expect(endedAt(playing, playing, { kind: 'play', i: 1, tick: 5 })).toBeNull();
		expect(endedAt(played, played, { kind: 'after' })).toEqual({ block: 2, i: 3 });
	});

	it('show the last block’s last one through the countdown to the next, and none before the first', () => {
		expect(endedAt(playing, playing, { kind: 'before' })).toEqual({ block: 1, i: 3 });
		expect(endedAt(playing, { last: null }, { kind: 'before' })).toBeNull();
	});

	it('give each player’s, side by side, where the view has them', () => {
		expect(extrasOf(played, null, BETO, { block: 2, i: 3 })).toEqual({
			[ANA]: 1,
			[BETO]: 2,
			[CARO]: 0,
		});
		expect(extrasOf(playing, null, BETO, { block: 2, i: 0 })).toEqual({ [ANA]: 2 });
	});

	it('read the last block’s from `last.extra` once it closed, none where one had fallen', () => {
		expect(extrasOf(playing, null, BETO, { block: 1, i: 3 })).toEqual({
			[ANA]: 1,
			[BETO]: 0,
			[CARO]: 0,
		});
		expect(extrasOf(playing, null, BETO, { block: 7, i: 0 })).toEqual({});
	});

	it('give the player’s own from their private view first', () => {
		const own: CambioPrivateView = { block: 2, results: [{ ok: true, precision: 700, extra: 3 }] };
		expect(extrasOf(playing, own, BETO, { block: 2, i: 0 })).toEqual({ [ANA]: 2, [BETO]: 3 });
		expect(extrasOf(playing, own, BETO, { block: 2, i: 1 })).toEqual({});
	});
});

describe('the news as a block comes', () => {
	const pace = { speed: 10, level: 1, sudden: false } as const;

	it('says the game starts, then what changed, else nothing', () => {
		expect(newsOf({ ...playing, block: 1 }, null)).toBe('start');
		expect(newsOf(playing, pace)).toBe('faster');
		expect(newsOf({ ...playing, speed: 10, level: 2 }, pace)).toBe('harder');
		expect(newsOf({ ...playing, speed: 10, sudden: true }, pace)).toBe('sudden');
		expect(newsOf({ ...playing, speed: 10 }, pace)).toBeNull();
		expect(newsOf({ ...playing, otra: 1 }, pace)).toBe('otra');
	});

	it('works each block out once, after the block seen before it', () => {
		const hear = followNews();
		expect(hear({ ...playing, block: 1, speed: 10 })).toBe('start');
		expect(hear({ ...playing, block: 1, speed: 10 })).toBe('start');
		expect(hear(playing)).toBe('faster');
		expect(hear({ ...playing, block: 3 })).toBeNull();
	});

	it('says faster for a device that saw no block before, past the first', () => {
		expect(followNews()(playing)).toBe('faster');
	});
});

describe('the game’s end', () => {
	it('names the winners with 3 or more', () => {
		const view = { ...read('game_over', VIEWS.game_over), endReason: 'completed' as const };
		expect(endingOf(view)).toEqual({ kind: 'winners', winners: [ANA] });
		expect(endingOf({ ...view, winners: [] })).toEqual({ kind: 'nobody' });
	});

	it('says how far the pair got, against its record, with 2', () => {
		const view = { ...read('game_over', DUO_VIEWS.game_over), endReason: 'completed' as const };
		expect(endingOf(view)).toEqual({ kind: 'pair', score: 21, record: 9, newRecord: true });
	});

	it('reads how far each one got from their score, under which the points of those who fell are', () => {
		const view = read('game_over', VIEWS.game_over);
		expect(Object.values(view.scores).map(cambioReachedOf)).toEqual([21, 19, 14, 3]);
		expect(cambioReachedOf(999)).toBe(0);
		expect(cambioReachedOf(33_000)).toBe(33);
	});

	it('says it ended early for too few people', () => {
		const view = read('game_over', VIEWS.game_over);
		expect(endingOf({ ...view, endReason: 'not_enough_players' })).toEqual({ kind: 'early' });
	});
});
