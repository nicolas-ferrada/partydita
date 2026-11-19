// When the call that the turn has become the player's shows, and what it says.
import { describe, expect, it } from 'vitest';
import {
	ANA,
	AUDIENCE_VIEWS,
	audienceSnapshotOf,
	BETO,
	DANI,
	MOVES,
	snapshotOf,
	VIEWS,
	ZOE,
} from './fixtures';
import { screenOf, type Screen } from './screen';
import { callOf, followCalls } from './turnCall';

type Phase = keyof typeof VIEWS;

/** Beto's screen in `phase`, unless told otherwise, with the view changed by `change`. */
const screenIn = (
	phase: Phase,
	change: object = {},
	options: Parameters<typeof snapshotOf>[1] = {},
): Screen => screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change }, ...options }));

/** The turn after Dani's `move`, Ana's, on `options`' screen. */
const after = (move: keyof typeof MOVES, options: Parameters<typeof snapshotOf>[1] = {}) =>
	screenIn('turn', MOVES[move], options);

/** The third word's first turn, Ana's, nothing asked yet. */
const wordStarts = (options: Parameters<typeof snapshotOf>[1] = {}) =>
	screenIn(
		'turn',
		{
			round: 3,
			turn: 9,
			turnOf: ANA,
			next: BETO,
			board: [null, null, null],
			guessed: [],
			hits: [],
			misses: 0,
			last: null,
		},
		options,
	);

const ana = { you: ANA };

describe('callOf', () => {
	it('says the player starts the word where nothing has happened in it yet, and that it’s their turn after', () => {
		expect(callOf(wordStarts(ana))).toBe('start');
		expect(callOf(after('hit', ana))).toBe('turn');
		expect(callOf(after('skipped', ana))).toBe('turn');
	});

	it('says nothing on anyone else’s turn, to one who watches, or out of the turns', () => {
		expect(callOf(wordStarts())).toBeNull();
		expect(callOf(wordStarts({ you: ANA, watching: true }))).toBeNull();
		expect(callOf(screenIn('word_result', {}, ana))).toBeNull();
		expect(callOf(screenIn('game_over', {}, ana))).toBeNull();
	});

	it('tells someone in the audience to vote on its seat’s turn, and on no other', () => {
		expect(callOf(screenOf(audienceSnapshotOf('turn')))).toBe('vote');
		expect(callOf(screenOf(audienceSnapshotOf('turn', { view: AUDIENCE_VIEWS.asked })))).toBeNull();
	});
});

describe('followCalls', () => {
	it('calls the turn as it becomes the player’s, once, until it passes', () => {
		const follow = followCalls();
		expect(follow(screenIn('turn', {}, ana), false)).toBeNull();
		const called = follow(after('hit', ana), false);
		expect(called).toEqual({ turn: 8, call: 'turn' });
		// The same turn again, as a fresh view of it: the same call, never another.
		expect(follow(after('hit', ana), false)).toBe(called);
		expect(
			follow(screenIn('turn', { ...MOVES.hit, turn: 9, turnOf: BETO }, ana), false),
		).toBeNull();
	});

	it('calls the start of a word the player plays first, after another word’s result', () => {
		const follow = followCalls();
		follow(screenIn('word_result', {}, ana), false);
		expect(follow(wordStarts(ana), false)).toEqual({ turn: 9, call: 'start' });
	});

	it('calls nothing on a turn that came before the first screen, as on joining a game that runs', () => {
		const follow = followCalls();
		expect(follow(wordStarts(ana), false)).toBeNull();
		expect(follow(wordStarts(ana), false)).toBeNull();
	});

	it('calls the game’s first turn on its first screen, once the room says the game started here', () => {
		const follow = followCalls();
		expect(follow(wordStarts(ana), false)).toBeNull();
		// The room says so a moment later, on the same turn.
		expect(follow(wordStarts(ana), true)).toEqual({ turn: 9, call: 'start' });
		const now = followCalls();
		expect(now(wordStarts(ana), true)).toEqual({ turn: 9, call: 'start' });
	});

	it('calls nothing on a later turn the first screen didn’t see come, even where the game started here', () => {
		const follow = followCalls();
		follow(screenIn('turn', {}, { you: DANI }), true);
		// Dani's turn was the first screen's, not his: he moved, and the turn passed to Ana.
		expect(follow(after('hit', { you: DANI }), true)).toBeNull();
	});

	it('never calls to one who watches, nor right after a screen it couldn’t read', () => {
		const watching = followCalls();
		watching(screenIn('turn', {}, { you: ZOE, watching: true }), true);
		expect(watching(after('hit', { you: ZOE, watching: true }), true)).toBeNull();
		const unread = followCalls();
		unread({ ...screenIn('turn', {}, ana), game: null }, false);
		expect(unread(after('hit', ana), false)).toBeNull();
	});
});
