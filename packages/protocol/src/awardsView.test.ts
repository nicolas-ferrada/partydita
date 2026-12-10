import { describe, expect, it } from 'vitest';
import { AWARD_IDS, AWARDS_PHASES, readAwardsGame, type AwardsPhase } from './awardsView';
import { AUDIENCE_SEAT, GAME_OVER_PHASE } from './games';
import { ProtocolError } from './parse';

const names = { 'u-ana': 'Ana', 'u-beto': 'Beto', 'u-caro': 'Caro', 'u-dani': 'Dani' };

/** The ceremony's title card, as the contract describes it: 8 awards to come. */
const intro = {
	since: 1767218400000,
	played: 7,
	index: -1,
	total: 8,
	award: null,
	shownAt: 1767225996000,
	revealAt: 1767225998500,
	names,
	awards: null,
	table: null,
	highlight: null,
};

const telepath = { id: 'telepath', game: 'rate', winners: ['u-caro'], value: 4 };

/** The contract's example: the 4th award of 8, on screen. */
const award = {
	since: 1767218400000,
	played: 7,
	index: 3,
	total: 8,
	award: telepath,
	shownAt: 1767226000000,
	revealAt: 1767226002500,
	names,
	awards: null,
	table: null,
	highlight: null,
};

const misread = {
	id: 'misread',
	game: 'rate',
	winners: ['u-dani'],
	value: 45,
	text: 'never returns the tupperware',
	context: 'Your boss · it was a 9, they guessed 4.5',
};

const awards = [
	{ id: 'kamikaze', game: 'twenty_one', winners: ['u-beto'], value: 3 },
	{ id: 'encyclopedia', game: 'quiz', winners: ['u-ana', 'u-dani'], value: 4 },
	{ id: 'fastest', game: 'quiz', winners: ['u-ana'], value: 1840 },
	telepath,
	misread,
	{ id: 'all_rounder', game: null, winners: ['u-ana'], value: 3 },
	{ id: 'lantern', game: null, winners: ['u-dani'], value: 21 },
	{ id: 'mvp', game: null, winners: ['u-ana'], value: 52 },
];

const row = {
	id: 'u-ana',
	played: 7,
	points: 52,
	wins: 4,
	awards: ['encyclopedia', 'fastest', 'all_rounder', 'mvp'],
};

/** The contract's example: the night's table, after its 8 awards. */
const table = {
	since: 1767218400000,
	played: 7,
	index: 8,
	total: 8,
	award: null,
	shownAt: 1767226032000,
	revealAt: 1767226034500,
	names,
	awards,
	table: [
		row,
		{ id: 'u-beto', played: 7, points: 38, wins: 2, awards: ['kamikaze'] },
		{ id: 'u-caro', played: 7, points: 30, wins: 1, awards: ['telepath'] },
		{
			id: 'u-dani',
			played: 6,
			points: 21,
			wins: 0,
			awards: ['encyclopedia', 'misread', 'lantern'],
		},
	],
	highlight: 'misread',
};

/** Each phase: views as the server sends them, and views that are off-shape for it. */
const PHASES: { readonly [Phase in AwardsPhase]: { good: object[]; offShape: object[] } } = {
	intro: {
		good: [
			intro,
			{ ...intro, total: 0 },
			{ ...intro, played: 5, names: { ...names, [AUDIENCE_SEAT]: AUDIENCE_SEAT } },
			{ ...intro, names: {} },
			{ ...intro, final: true, champion: null },
			{ ...intro, final: false },
		],
		offShape: [
			{ ...intro, award: telepath },
			{ ...intro, awards },
			{ ...intro, awards: [] },
			{ ...intro, table: table.table },
			{ ...intro, highlight: 'misread' },
			{ ...intro, since: null },
			{ ...intro, since: '1767218400000' },
			{ ...intro, played: undefined },
			{ ...intro, index: '-1' },
			{ ...intro, total: null },
			{ ...intro, shownAt: undefined },
			{ ...intro, revealAt: '1767225998500' },
			{ ...intro, names: null },
			{ ...intro, names: ['Ana'] },
			{ ...intro, names: { 'u-ana': 1 } },
			{ ...intro, award: undefined },
			{ ...intro, champion: ['u-ana'] },
			{ ...intro, champion: [] },
			{ ...intro, final: 'yes' },
		],
	},
	award: {
		good: [
			award,
			{ ...award, index: 0 },
			{ ...award, index: 7, award: { ...awards[7], winners: [AUDIENCE_SEAT] } },
			{ ...award, award: { ...telepath, winners: ['u-ana', 'u-beto', 'gone'] } },
			{ ...award, award: { ...awards[2] } },
			{ ...award, award: misread },
			{ ...award, award: { ...awards[5], game: null } },
			{ ...award, final: true, champion: null },
		],
		offShape: [
			{ ...award, award: null },
			{ ...award, award: undefined },
			{ ...award, award: { ...telepath, winners: [1] } },
			{ ...award, award: { ...telepath, winners: [null] } },
			{ ...award, award: { ...telepath, winners: 'u-caro' } },
			{ ...award, award: { ...telepath, winners: undefined } },
			{ ...award, award: { ...telepath, id: null } },
			{ ...award, award: { ...telepath, id: undefined } },
			{ ...award, award: { ...telepath, game: undefined } },
			{ ...award, award: { ...telepath, game: 7 } },
			{ ...award, award: { ...telepath, value: '4' } },
			{ ...award, award: { ...telepath, value: null } },
			{ ...award, award: { ...misread, text: 42 } },
			{ ...award, award: { ...misread, text: null } },
			{ ...award, award: { ...misread, context: ['Your boss'] } },
			{ ...award, awards },
			{ ...award, table: table.table },
			{ ...award, highlight: 'telepath' },
			{ ...award, index: 8 },
			{ ...award, index: 9 },
			{ ...award, index: -1 },
			{ ...award, index: 1.5 },
			{ ...award, index: 0, total: 0 },
			{ ...award, champion: ['u-ana'] },
			{ ...award, final: 1 },
		],
	},
	table: {
		good: [
			table,
			{ ...table, highlight: null },
			{ ...table, index: 0, total: 0, awards: [], table: [] },
			{
				...table,
				awards: [...awards.slice(0, 7), { ...awards[7], winners: [AUDIENCE_SEAT] }],
				table: [{ ...row, id: AUDIENCE_SEAT, awards: ['mvp'] }, ...table.table.slice(1)],
			},
			{ ...table, table: [{ ...row, awards: [] }] },
			{ ...table, final: true, champion: ['u-ana'] },
			{ ...table, final: false, champion: ['u-ana', AUDIENCE_SEAT, 'gone'] },
			{ ...table, index: 0, total: 0, awards: [], table: [], final: true, champion: [] },
		],
		offShape: [
			{ ...table, table: null },
			{ ...table, awards: null },
			{ ...table, table: undefined },
			{ ...table, award: telepath },
			{ ...table, highlight: 7 },
			{ ...table, highlight: undefined },
			{ ...table, awards: [{ ...telepath, winners: [2] }] },
			{ ...table, awards: [{ ...misread, context: 0 }] },
			{ ...table, table: [{ ...row, id: 1 }] },
			{ ...table, table: [{ ...row, points: '52' }] },
			{ ...table, table: [{ ...row, played: undefined }] },
			{ ...table, table: [{ ...row, wins: null }] },
			{ ...table, table: [{ ...row, awards: 'mvp' }] },
			{ ...table, table: [{ ...row, awards: [3] }] },
			{ ...table, table: { 'u-ana': row } },
			{ ...table, champion: null },
			{ ...table, champion: 'u-ana' },
			{ ...table, champion: [1] },
			{ ...table, final: null },
		],
	},
};

describe('readAwardsGame', () => {
	it('reads the public view in each phase', () => {
		for (const phase of AWARDS_PHASES) {
			for (const view of PHASES[phase].good) {
				expect(readAwardsGame({ phase, view }), phase).toEqual({ phase, view });
			}
		}
	});

	it('refuses a view that is off-shape for its phase', () => {
		for (const phase of AWARDS_PHASES) {
			for (const view of PHASES[phase].offShape) {
				expect(() => readAwardsGame({ phase, view }), `${phase}: ${JSON.stringify(view)}`).toThrow(
					ProtocolError,
				);
			}
		}
	});

	it('refuses what isn’t a view at all, in any phase', () => {
		for (const phase of AWARDS_PHASES) {
			for (const view of [null, undefined, [], 'intro', { ...table, names: undefined }]) {
				expect(() => readAwardsGame({ phase, view }), phase).toThrow(ProtocolError);
			}
		}
	});

	it('reads an award, or a game, this app doesn’t know, as it came', () => {
		const newer = { id: 'night_owl', game: 'newer_game', winners: ['u-beto'], value: 2 };
		expect(readAwardsGame({ phase: 'award', view: { ...award, award: newer } })).toEqual({
			phase: 'award',
			view: { ...award, award: newer },
		});
		const over = readAwardsGame({ phase: 'table', view: { ...table, awards: [newer] } });
		if (over?.phase !== 'table') throw new Error('a table view should read as one');
		expect(over.view.awards).toEqual([newer]);
	});

	it('reads a quote award with no quote as it came, and a quote as it came', () => {
		const bare = { id: 'disputed', game: 'tutti_frutti', winners: ['u-ana'], value: 3 };
		const read = readAwardsGame({ phase: 'award', view: { ...award, award: bare } });
		if (read?.phase !== 'award') throw new Error('an award view should read as one');
		expect(read.view.award).toEqual(bare);
		expect('text' in read.view.award).toBe(false);
		expect('context' in read.view.award).toBe(false);

		const quoted = readAwardsGame({ phase: 'award', view: { ...award, award: misread } });
		if (quoted?.phase !== 'award') throw new Error('an award view should read as one');
		expect(quoted.view.award.text).toBe('never returns the tupperware');
		expect(quoted.view.award.context).toBe('Your boss · it was a 9, they guessed 4.5');
	});

	it('says where a view is off-shape, never what it held', () => {
		expect(() => readAwardsGame({ phase: 'intro', view: { ...intro, award: telepath } })).toThrow(
			/^game\.view\.award: expected no award, in intro$/,
		);
		expect(() => readAwardsGame({ phase: 'award', view: { ...award, award: null } })).toThrow(
			/^game\.view\.award: expected the award on screen, in award$/,
		);
		expect(() =>
			readAwardsGame({
				phase: 'award',
				view: { ...award, award: { ...telepath, winners: ['u-caro', 2] } },
			}),
		).toThrow(/^game\.view\.award\.winners\[1\]: expected a string$/);
		expect(() => readAwardsGame({ phase: 'award', view: { ...award, index: 8 } })).toThrow(
			/^game\.view\.index: expected one of the ceremony’s awards, in award$/,
		);
		expect(() => readAwardsGame({ phase: 'table', view: { ...table, table: null } })).toThrow(
			/^game\.view\.table: expected the night’s table, in table$/,
		);
		expect(() =>
			readAwardsGame({ phase: 'table', view: { ...table, table: [row, { ...row, wins: '1' }] } }),
		).toThrow(/^game\.view\.table\[1\]\.wins: expected a number$/);
	});

	it('narrows the view by its phase', () => {
		const opening = readAwardsGame({ phase: 'intro', view: intro });
		if (opening?.phase !== 'intro') throw new Error('an intro view should read as one');
		const none: null = opening.view.award;
		expect(none).toBeNull();
		expect(opening.view.index).toBe(-1);

		const shown = readAwardsGame({ phase: 'award', view: award });
		if (shown?.phase !== 'award') throw new Error('an award view should read as one');
		const winners: readonly string[] = shown.view.award.winners;
		expect(winners).toEqual(['u-caro']);
		const game: string | null = shown.view.award.game;
		expect(game).toBe('rate');

		const night = readAwardsGame({ phase: 'table', view: table });
		if (night?.phase !== 'table') throw new Error('a table view should read as one');
		const highlight: string | null = night.view.highlight;
		expect(highlight).toBe('misread');
		expect(night.view.table.map(({ id }) => id)).toEqual(['u-ana', 'u-beto', 'u-caro', 'u-dani']);
		expect(night.view.awards.at(-1)?.id).toBe('mvp');
	});

	it('leaves out fields it doesn’t know', () => {
		const game = readAwardsGame({
			phase: 'table',
			view: {
				...table,
				mood: 'festive',
				awards: [{ ...misread, image: 'cup.png' }, ...awards.slice(5)],
				table: [{ ...row, rank: 'gold' }],
			},
		});
		expect(game?.view).toEqual({ ...table, awards: [misread, ...awards.slice(5)], table: [row] });
	});

	it('reads a phase this app doesn’t know as unknown, never as a failure', () => {
		for (const phase of [GAME_OVER_PHASE, 'encore', '', 'constructor', 'toString']) {
			expect(readAwardsGame({ phase, view: { anything: true } })).toBeNull();
		}
	});
});

describe('the awards’ phases', () => {
	it('are the contract’s, with no podium', () => {
		expect(AWARDS_PHASES).toEqual(['intro', 'award', 'table']);
	});
});

describe('the awards’ ids', () => {
	it('are the contract’s, in ceremony order, the MVP always last', () => {
		expect(AWARD_IDS).toEqual([
			'lucky',
			'kamikaze',
			'dealer_hates_you',
			'on_the_edge',
			'random_guess',
			'encyclopedia',
			'fastest',
			'framed',
			'detective',
			'liar',
			'judge',
			'trigger',
			'basta_burn',
			'unique',
			'voided',
			'telepath',
			'no_mercy',
			'softie',
			'crystal_clear',
			'called_it',
			'fearless',
			'hot_air',
			'popper',
			'odd_one_out',
			'hive_mind',
			'disputed',
			'misread',
			'all_rounder',
			'lantern',
			'mvp',
		]);
	});
});
