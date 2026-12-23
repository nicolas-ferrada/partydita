import { describe, expect, it } from 'vitest';
import {
	DOODLE_CHAIN_PHASES,
	readDoodleChainGame,
	type DoodleChainPhase,
	type DoodleStep,
} from './doodleChainView';
import { ProtocolError } from './parse';

const a = 'player-a';
const b = 'player-b';
const c = 'player-c';
const bot = '@bot:1';

const PACE = { text: 3000, drawing: 3000, hold: 1500 };

/** The second turn of four, a drawing, with player-a done. */
const draw = {
	turn: 1,
	turns: 4,
	seats: [a, b, c, bot],
	players: [a, b, c, bot],
	startedAt: 1794009600000,
	endsAt: 1794009690000,
	delivered: [a],
	albums: [],
	reveal: null,
	pace: PACE,
	likes: [],
	scores: null,
	winners: [],
	endReason: null,
	options: { timeScale: 1 },
};

/** Chain 0's album as the server sends it: a phrase, its drawing, a description that scored. */
const album = [
	{ kind: 'text', by: a, text: 'a cat on a bike' },
	{ kind: 'drawing', by: b, drawing: '0:1' },
	{
		kind: 'text',
		by: c,
		text: 'cat riding something',
		link: { from: [1], to: [0], points: 2 },
	},
	{ kind: 'drawing', by: null, drawing: null, filled: true },
];

/** The reveal of the first album, from its first step. */
const reveal = {
	...draw,
	turn: 3,
	startedAt: null,
	endsAt: null,
	delivered: [],
	albums: [album],
	reveal: { album: 0, from: 0, at: 1794009700000 },
	likes: [[0, 1, 0, 0]],
};

const gameOver = {
	...reveal,
	albums: [album, album],
	reveal: null,
	likes: [
		[0, 1, 0, 0],
		[0, 0, 2, 0],
	],
	scores: { [a]: 0, [b]: 2, [c]: 2, [bot]: 0 },
	winners: [b, c],
	endReason: 'completed',
};

const VIEWS: { readonly [Phase in DoodleChainPhase]: object } = {
	write: { ...draw, turn: 0, delivered: [] },
	draw,
	describe: { ...draw, turn: 2 },
	reveal,
	game_over: gameOver,
};

const read = (phase: string, view: unknown) => readDoodleChainGame({ phase, view });

describe('readDoodleChainGame', () => {
	it('reads every phase as the contract has it', () => {
		expect(DOODLE_CHAIN_PHASES).toEqual(['write', 'draw', 'describe', 'reveal', 'game_over']);
		for (const phase of DOODLE_CHAIN_PHASES) {
			expect(read(phase, VIEWS[phase])?.phase, phase).toBe(phase);
		}
	});

	it('reads each step with what it is, filled or not, and the words a description rescued', () => {
		const steps: readonly DoodleStep[] | undefined = read('reveal', reveal)?.view.albums[0];
		expect(steps).toEqual([
			{ kind: 'text', by: a, filled: false, text: 'a cat on a bike', link: null },
			{ kind: 'drawing', by: b, filled: false, drawing: '0:1', hidden: false },
			{
				kind: 'text',
				by: c,
				filled: false,
				text: 'cat riding something',
				link: { from: [1], to: [0], points: 2 },
			},
			{ kind: 'drawing', by: null, filled: true, drawing: null, hidden: false },
		]);
	});

	it('reads a drawing the host hid, with no blob', () => {
		const hid = [album[0], { kind: 'drawing', by: b, drawing: null, hidden: true }];
		const steps = read('game_over', { ...gameOver, albums: [hid] })?.view.albums[0];
		expect(steps?.[1]).toEqual({
			kind: 'drawing',
			by: b,
			filled: false,
			drawing: null,
			hidden: true,
		});
	});

	it('reads a Zapping’s round as such, and a view that doesn’t say it as the game’s own', () => {
		expect(read('draw', draw)?.view.zapping).toBe(false);
		expect(read('draw', { ...draw, zapping: false })?.view.zapping).toBe(false);
		// The round's turn 1 draws the deck's phrase, nobody's, which its card shows with the drawing.
		const deck = [{ kind: 'text', by: null, text: 'a cat on a bike' }, ...album.slice(1, 3)];
		const card = {
			...reveal,
			turns: 3,
			turn: 2,
			zapping: true,
			pace: { ...PACE, hold: 0 },
			albums: [deck],
		};
		const round = read('reveal', card);
		expect(round?.view.zapping).toBe(true);
		expect(round?.view.albums[0]?.[0]).toEqual({
			kind: 'text',
			by: null,
			filled: false,
			text: 'a cat on a bike',
			link: null,
		});
		expect(() => read('draw', { ...draw, zapping: 'yes' })).toThrow(ProtocolError);
	});

	it('reads a phase this app doesn’t know as nothing to draw, never as a failure', () => {
		expect(read('a_newer_phase', draw)).toBeNull();
	});

	it('refuses a turn with no clock', () => {
		for (const phase of ['write', 'draw', 'describe']) {
			expect(() => read(phase, { ...draw, endsAt: null }), phase).toThrow(ProtocolError);
			expect(() => read(phase, { ...draw, startedAt: null }), phase).toThrow(ProtocolError);
		}
	});

	it('refuses a reveal with no album on screen, or one that isn’t the last shown', () => {
		expect(() => read('reveal', { ...reveal, reveal: null })).toThrow(ProtocolError);
		expect(() => read('reveal', { ...reveal, reveal: { ...reveal.reveal, album: 1 } })).toThrow(
			ProtocolError,
		);
		expect(() =>
			read('reveal', { ...reveal, albums: [album, album], reveal: { ...reveal.reveal } }),
		).toThrow(ProtocolError);
		expect(() => read('reveal', { ...reveal, reveal: { ...reveal.reveal, from: 4 } })).toThrow(
			ProtocolError,
		);
	});

	it('refuses a podium with no totals or no reason', () => {
		expect(() => read('game_over', { ...gameOver, scores: null })).toThrow(ProtocolError);
		expect(() => read('game_over', { ...gameOver, endReason: null })).toThrow(ProtocolError);
	});

	it('refuses a step off the contract’s shape', () => {
		for (const off of [
			{ kind: 'video', by: a, text: 'x' },
			{ kind: 'text', by: a },
			{ kind: 'drawing', by: a },
			{ kind: 'text', by: a, text: 'x', filled: false },
			{ kind: 'text', by: a, text: 'x', link: { from: [0], to: [0] } },
			{ kind: 'drawing', by: a, drawing: null, hidden: false },
		]) {
			expect(() => read('reveal', { ...reveal, albums: [[off]] }), JSON.stringify(off)).toThrow(
				ProtocolError,
			);
		}
	});
});
