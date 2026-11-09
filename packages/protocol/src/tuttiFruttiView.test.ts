import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from './games';
import { ProtocolError } from './parse';
import { readTuttiFruttiGame, TUTTI_FRUTTI_PHASES, type TuttiFruttiPhase } from './tuttiFruttiView';

const a = 'player-a';
const b = 'player-b';
const c = 'player-c';

const categories = [
	{ id: 'animal', name: 'Animal' },
	{ id: 'country', name: 'Country' },
	{ id: 'color', name: 'Color' },
	{ id: 'player_2', name: 'Pizza topping' },
];

/** Before round 1, as `category_write` has it: the same shape in every phase, each filling its own. */
const before = {
	round: 0,
	totalRounds: 3,
	players: [a, b, c],
	scores: { [a]: 0, [b]: 0, [c]: 0 },
	unique: { [a]: 0, [b]: 0, [c]: 0 },
	letter: '',
	categories: [],
	candidates: null,
	drawn: null,
	articles: ['the', 'a', 'an'],
	inputOpensAt: 0,
	writeEndsAt: 0,
	bastaBy: null,
	closingAt: null,
	closedBy: null,
	review: null,
	reviewIndex: 0,
	ready: [b],
	result: null,
	winners: [],
	tiebreak: 'none',
	endReason: null,
	options: { bastaMode: 'full', bonus: true, responsibleBasta: true },
	audience: false,
};

/** Round 2 of 3, writing. */
const writing = {
	...before,
	round: 2,
	scores: { [a]: 40, [b]: 35, [c]: 30 },
	unique: { [a]: 3, [b]: 3, [c]: 2 },
	letter: 'M',
	categories,
	inputOpensAt: 1794010002000,
	writeEndsAt: 1794010062000,
	ready: [],
};

const closing = {
	...writing,
	bastaBy: a,
	closingAt: 1794010042800,
	closedBy: 'basta',
};

/** A group of a category not resolved yet. */
const open = (id: number, text: string, authors: string[], objectors: string[] = []) => ({
	id,
	text,
	authors,
	flag: null,
	objectors,
	valid: null,
	points: null,
});

/** Where a group of the category under review stands, everyone here: 2 objections void it. */
const live = (against: number) => ({ worth: 10, against, need: 2, voided: false });

const review = [
	{
		id: 'animal',
		name: 'Animal',
		groups: [
			{
				id: 0,
				text: 'Monkey',
				authors: [a, b],
				flag: null,
				objectors: [],
				valid: true,
				points: 5,
			},
			{
				id: 1,
				text: 'Moose',
				authors: [c],
				flag: null,
				objectors: [b],
				valid: true,
				points: 10,
			},
		],
		wrongLetter: [],
		blocked: [],
		empty: [],
		answered: 3,
		votable: true,
		resolved: true,
	},
	{
		id: 'country',
		name: 'Country',
		// Under review: each group says where it stands now, with who is here.
		groups: [
			{ ...open(0, 'Mali', [b]), ...live(0) },
			{ ...open(1, 'Mexico', [a]), ...live(0) },
			{ ...open(2, 'Mordor', [c], [b]), ...live(1) },
		],
		wrongLetter: [],
		blocked: [],
		empty: [],
		answered: 3,
		votable: true,
		resolved: false,
	},
	{
		id: 'color',
		name: 'Color',
		groups: [
			{
				id: 0,
				text: 'Magenta',
				authors: [a],
				flag: null,
				objectors: [],
				valid: null,
				points: null,
			},
		],
		wrongLetter: [{ playerId: c, text: 'Red' }],
		blocked: [],
		empty: [b],
		answered: 1,
		votable: true,
		resolved: false,
	},
	{
		id: 'player_2',
		name: 'Pizza topping',
		groups: [
			{ id: 0, text: 'Mango', authors: [c], flag: null, objectors: [], valid: null, points: null },
			{
				id: 1,
				text: 'Mozzarella',
				authors: [b],
				flag: null,
				objectors: [],
				valid: null,
				points: null,
			},
			{
				id: 2,
				text: 'Mushrooms',
				authors: [a],
				flag: null,
				objectors: [],
				valid: null,
				points: null,
			},
		],
		wrongLetter: [],
		blocked: [],
		empty: [],
		answered: 3,
		votable: true,
		resolved: false,
	},
];

/** The contract's example: reviewing "Country", with "Animal" resolved. */
const reviewing = { ...closing, review, reviewIndex: 1, ready: [a] };

/** A category under review with an article, a blocked answer and the audience's seat. */
const odd = {
	id: 'city',
	name: 'City',
	groups: [
		{
			id: 0,
			text: 'Los Mochis',
			authors: [b, AUDIENCE_SEAT],
			flag: 'article',
			objectors: [a],
			valid: null,
			points: null,
		},
	],
	wrongLetter: [],
	blocked: [c],
	empty: [a],
	answered: 1,
	votable: true,
	resolved: false,
};

/** Reviewing one category alone. */
const alone = (category: object) => ({ ...reviewing, review: [category], reviewIndex: 0 });

/** `odd`, its group saying where it stands now as `live` says. */
const at = (category: typeof odd, live: object) => ({
	...category,
	groups: [{ ...category.groups[0], ...live }],
});

const result = {
	round: 2,
	letter: 'M',
	closedBy: 'basta',
	bastaBy: a,
	byCategory: {
		[a]: { animal: 5, country: 10, color: 20, player_2: 10 },
		[b]: { animal: 5, country: 10, player_2: 10 },
		[c]: { animal: 10, country: 0, player_2: 10 },
	},
	points: { [a]: 45, [b]: 25, [c]: 20 },
	bastaPenalty: null,
	highlights: [{ playerId: a, categoryId: 'color', text: 'Magenta', points: 20 }],
};

// Resolved, a group no longer says where it stands now.
const resolved = review.map((category) => ({
	...category,
	groups: category.groups.map(({ id, text, authors, flag, objectors }) => ({
		...{ id, text, authors, flag, objectors },
		valid: true,
		points: 10,
	})),
	resolved: true,
}));

const scored = {
	...reviewing,
	scores: { [a]: 85, [b]: 60, [c]: 50 },
	review: resolved,
	reviewIndex: 3,
	ready: [],
	result,
};

const over = {
	...scored,
	round: 3,
	categories: [...categories.slice(0, 3), { ...categories[3], by: c }],
	review: null,
	winners: [a],
	tiebreak: 'none',
	endReason: 'completed',
};

/** Each phase: views as the server sends them, and views that are off-shape for it. */
const PHASES: { readonly [Phase in TuttiFruttiPhase]: { good: object[]; offShape: object[] } } = {
	category_write: {
		good: [before, { ...before, ready: [] }],
		offShape: [
			{ ...before, ready: b },
			{ ...before, scores: { [a]: '0' } },
			{ ...before, letter: null },
		],
	},
	category_draw: {
		good: [
			{
				...before,
				ready: [],
				candidates: [
					{ id: 'player_1', name: 'Pizza topping' },
					{ id: 'player_2', name: 'A Simpsons character' },
				],
				drawn: 'player_1',
			},
		],
		offShape: [
			{ ...before, candidates: null, drawn: 'player_1' },
			{ ...before, candidates: [{ id: 'player_1', name: 'Pizza' }], drawn: null },
			{ ...before, candidates: [{ id: 'player_1' }], drawn: 'player_1' },
		],
	},
	writing: {
		good: [
			writing,
			{
				...writing,
				categories: [
					{ id: 'famous', name: 'Famous person', hint: 'real or fictional' },
					...categories,
				],
				audience: true,
				scores: { ...writing.scores, [AUDIENCE_SEAT]: 20 },
			},
		],
		offShape: [
			{ ...writing, categories: [{ id: 'famous', name: 'Famous person', hint: 3 }] },
			{ ...writing, inputOpensAt: null },
			{ ...writing, articles: 'the' },
			{ ...writing, options: { bastaMode: 'some', bonus: true, responsibleBasta: true } },
		],
	},
	closing: {
		good: [closing],
		offShape: [
			{ ...closing, bastaBy: null },
			{ ...closing, closingAt: null },
			{ ...closing, closedBy: 'clock' },
		],
	},
	review: {
		good: [
			reviewing,
			{ ...reviewing, review: [...review, odd], reviewIndex: 4 },
			{ ...writing, closedBy: 'timeout', review, reviewIndex: 0 },
			alone(odd),
			alone(at(odd, { worth: 20, against: 1, need: 1, voided: true })),
			// Nobody who may object to it is here, so nothing voids it.
			alone(at(odd, { worth: 20, against: 0, need: null, voided: false })),
		],
		offShape: [
			{ ...reviewing, review: null },
			{ ...reviewing, reviewIndex: review.length },
			{ ...reviewing, reviewIndex: -1 },
			{ ...reviewing, reviewIndex: 1.5 },
			alone({ ...odd, groups: [{ ...odd.groups[0], flag: 'typo' }] }),
			alone({ ...odd, groups: [{ ...odd.groups[0], valid: 'yes' }] }),
			alone({ ...odd, groups: [{ ...odd.groups[0], points: undefined }] }),
			alone(at(odd, { worth: '10' })),
			alone(at(odd, { against: null })),
			alone(at(odd, { need: 'two' })),
			alone(at(odd, { voided: 'no' })),
			alone({ ...odd, wrongLetter: [{ playerId: c }] }),
			alone({ ...odd, blocked: null }),
			alone({ ...odd, votable: undefined }),
		],
	},
	round_result: {
		good: [
			scored,
			{
				...scored,
				result: { ...result, closedBy: 'timeout', bastaBy: null, bastaPenalty: null },
			},
			{ ...scored, result: { ...result, points: { ...result.points, [a]: 0 }, bastaPenalty: a } },
		],
		offShape: [
			{ ...scored, result: null },
			{ ...scored, review: null },
			{ ...scored, result: { ...result, closedBy: 'clock' } },
			{ ...scored, result: { ...result, highlights: [{ playerId: a, categoryId: 'color' }] } },
			{ ...scored, result: { ...result, byCategory: { [a]: 45 } } },
		],
	},
	game_over: {
		good: [
			over,
			{ ...over, winners: [a, b], tiebreak: 'shared' },
			{ ...before, result: null, winners: [a], endReason: 'not_enough_players' },
		],
		offShape: [
			{ ...over, endReason: null },
			{ ...over, endReason: 'host_ended' },
			{ ...over, tiebreak: 'coin' },
			{ ...over, winners: null },
		],
	},
};

describe('readTuttiFruttiGame', () => {
	it('reads the public view in each phase', () => {
		for (const phase of TUTTI_FRUTTI_PHASES) {
			for (const view of PHASES[phase].good) {
				expect(readTuttiFruttiGame({ phase, view }), phase).toEqual({ phase, view });
			}
		}
	});

	it('refuses a view that is off-shape for its phase', () => {
		for (const phase of TUTTI_FRUTTI_PHASES) {
			for (const view of PHASES[phase].offShape) {
				expect(() => readTuttiFruttiGame({ phase, view }), phase).toThrow(ProtocolError);
			}
		}
	});

	it('refuses what isn’t a view at all, in any phase', () => {
		for (const phase of TUTTI_FRUTTI_PHASES) {
			for (const view of [null, undefined, [], 'writing', { ...writing, options: undefined }]) {
				expect(() => readTuttiFruttiGame({ phase, view }), phase).toThrow(ProtocolError);
			}
		}
	});

	it('says where a view is off-shape, never what it held', () => {
		expect(() =>
			readTuttiFruttiGame({ phase: 'closing', view: { ...closing, bastaBy: null } }),
		).toThrow('game.view.bastaBy: expected who called it, in closing');
		expect(() =>
			readTuttiFruttiGame({ phase: 'review', view: { ...reviewing, reviewIndex: 7 } }),
		).toThrow('game.view.reviewIndex: expected a category of the review, in review');
		expect(() =>
			readTuttiFruttiGame({ phase: 'writing', view: { ...writing, letter: false } }),
		).toThrow(/^game\.view\.letter: expected a string$/);
	});

	it('narrows the view by its phase', () => {
		const draw = readTuttiFruttiGame({
			phase: 'category_draw',
			view: PHASES.category_draw.good[0],
		});
		if (draw?.phase !== 'category_draw') throw new Error('a draw should read as one');
		const drawn: string = draw.view.drawn;
		expect(drawn).toBe('player_1');

		const game = readTuttiFruttiGame({ phase: 'review', view: reviewing });
		if (game?.phase !== 'review') throw new Error('a review should read as one');
		const current = game.view.review[game.view.reviewIndex];
		expect(current?.name).toBe('Country');

		const end = readTuttiFruttiGame({ phase: 'round_result', view: scored });
		if (end?.phase !== 'round_result') throw new Error('a round_result should read as one');
		const penalty: string | null = end.view.result.bastaPenalty;
		expect(penalty).toBeNull();
	});

	it('keeps a category’s optional parts missing, and leaves out fields it doesn’t know', () => {
		const view = {
			...over,
			mood: 'tense',
			categories: [{ id: 'animal', name: 'Animal', colour: 'green' }],
		};
		const game = readTuttiFruttiGame({ phase: 'game_over', view });
		if (game?.phase !== 'game_over') throw new Error('a game_over should read as one');
		expect('mood' in game.view).toBe(false);
		expect(game.view.categories).toEqual([{ id: 'animal', name: 'Animal' }]);
		const group = readTuttiFruttiGame({
			phase: 'review',
			view: alone({ ...odd, groups: [{ ...odd.groups[0], doubtful: true }] }),
		});
		if (group?.phase !== 'review') throw new Error('a review should read as one');
		expect(group.view.review[0]?.groups[0]).toEqual(odd.groups[0]);
	});

	it('reads where each group under review stands now as the server sends it', () => {
		const game = readTuttiFruttiGame({ phase: 'review', view: reviewing });
		if (game?.phase !== 'review') throw new Error('a review should read as one');
		expect(
			game.view.review[1]?.groups.map(({ worth, against, need, voided }) => [
				worth,
				against,
				need,
				voided,
			]),
		).toEqual([
			[10, 0, 2, false],
			[10, 0, 2, false],
			[10, 1, 2, false],
		]);
		// A group of another category doesn't say it: its fields stay missing.
		for (const group of game.view.review[0]?.groups ?? []) {
			expect(['worth', 'against', 'need', 'voided'].filter((key) => key in group)).toEqual([]);
		}
		const nobody = readTuttiFruttiGame({
			phase: 'review',
			view: alone(at(odd, { worth: 20, against: 0, need: null, voided: false })),
		});
		if (nobody?.phase !== 'review') throw new Error('a review should read as one');
		expect(nobody.view.review[0]?.groups[0]?.need).toBeNull();
	});

	it('reads a view of an earlier version of the game as one this app doesn’t draw', () => {
		for (const phase of TUTTI_FRUTTI_PHASES) {
			const view = { ...PHASES[phase].good[0], rules: 'v2' };
			expect(readTuttiFruttiGame({ phase, view }), phase).toBeNull();
		}
		const v2Review = { ...reviewing, rules: 'v2', review: [{ ...odd, groups: 'all at once' }] };
		expect(readTuttiFruttiGame({ phase: 'review', view: v2Review })).toBeNull();
	});

	it('reads a phase this app doesn’t know as unknown, never as a failure', () => {
		for (const phase of ['vote', '', 'constructor', 'toString']) {
			expect(readTuttiFruttiGame({ phase, view: { anything: true } })).toBeNull();
		}
	});
});
