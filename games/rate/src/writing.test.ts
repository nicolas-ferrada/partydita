import { RATE_GUESS } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { BETO, NUMBER, PRIVATE, snapshotOf, VIEWS, ZOE } from './fixtures';
import { screenOf } from './screen';
import { doneOf, hasNews, SCALE, writesOf, yoursOf } from './writing';

describe('writesOf', () => {
	it('says one with a seat and a number writes', () => {
		expect(writesOf(screenOf(snapshotOf('writing', { own: PRIVATE.writing() })))).toBe(true);
	});

	it('says one who watches doesn’t, as the room says, as the view leaves them out, or as their own view does', () => {
		expect(writesOf(screenOf(snapshotOf('writing', { watching: true })))).toBe(false);
		expect(writesOf(screenOf(snapshotOf('writing', { you: ZOE })))).toBe(false);
		expect(writesOf(screenOf(snapshotOf('writing', { own: PRIVATE.spectator() })))).toBe(false);
	});

	it('says one seated with no number this round doesn’t', () => {
		const late = snapshotOf('writing', { own: PRIVATE.writing(1, null) });
		expect(writesOf(screenOf(late))).toBe(false);
	});

	it('doesn’t know for the moment before the player’s own view of the round comes', () => {
		expect(writesOf(screenOf(snapshotOf('writing')))).toBeNull();
		// The last round's lingers a moment as the next one starts.
		const next = snapshotOf('writing', {
			view: { ...VIEWS.writing, round: 2 },
			own: PRIVATE.over(),
		});
		expect(writesOf(screenOf(next))).toBeNull();
	});

	it('reads the number the player writes for', () => {
		const screen = screenOf(snapshotOf('writing', { own: PRIVATE.writing() }));
		expect(screen.number).toBe(NUMBER);
	});
});

describe('the player’s but', () => {
	it('shows as the room keeps it, or, until their view brings it, as the room took it from this screen', () => {
		expect(yoursOf('snores', 'but snores')).toBe('snores');
		expect(yoursOf(null, 'snores')).toBe('snores');
		expect(yoursOf(null, null)).toBeNull();
	});

	it('is in once the room counts the player and there’s a but to show', () => {
		expect(doneOf([BETO], BETO, 'snores')).toBe(true);
		expect(doneOf([], BETO, 'snores')).toBe(false);
		expect(doneOf([BETO], BETO, null)).toBe(false);
	});
});

describe('hasNews', () => {
	it('says Send has something to write: words other than the but the room has', () => {
		expect(hasNews({ text: 'snores', done: false, held: null, taken: null })).toBe(true);
		expect(hasNews({ text: '  ', done: false, held: null, taken: null })).toBe(false);
		// The same words, before they're in, as one the room refused: they may go again.
		expect(hasNews({ text: 'snores', done: false, held: 'snores', taken: null })).toBe(true);
	});

	it('says nothing is new once the but is in and the field holds it, as written or as the room keeps it', () => {
		const done = { done: true, held: 'snores', taken: 'but snores' };
		expect(hasNews({ ...done, text: ' snores ' })).toBe(false);
		expect(hasNews({ ...done, text: 'but snores' })).toBe(false);
		expect(hasNews({ ...done, text: 'snores loudly' })).toBe(true);
	});
});

describe('SCALE', () => {
	it('names a guess’s lowest, its middle and its highest, as the production client’s tip does', () => {
		expect(SCALE.map(({ value }) => value)).toEqual([RATE_GUESS.min, 5, RATE_GUESS.max]);
	});
});
