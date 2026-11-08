import { describe, expect, it } from 'vitest';
import { IMPOSTOR_PHASES } from './impostorView';
import { readImpostorPrivate } from './impostorPrivate';
import { ProtocolError } from './parse';

const fruits = { id: 'fruits_vegetables', name: 'Fruits & vegetables', emoji: '🍎' };
const civilian = { round: 2, role: 'civilian', category: fruits, word: 'apple', myVote: null };
const impostor = { round: 2, role: 'impostor', category: fruits, word: null, myVote: 'p-caro' };
const spectator = { round: 2, role: 'spectator' };

/**
 * Each phase: the private views it may bring, a seated player's (a civilian's and the impostor's)
 * until the word is public, and a spectator's in every phase.
 */
const SEATED_UNTIL: readonly string[] = IMPOSTOR_PHASES.slice(
	0,
	IMPOSTOR_PHASES.indexOf('impostor_guess') + 1,
);
const viewsIn = (phase: string): readonly unknown[] =>
	SEATED_UNTIL.includes(phase) ? [civilian, impostor, spectator] : [null, spectator];

describe('readImpostorPrivate', () => {
	it('reads the private view each phase brings, as a civilian, the impostor and a spectator', () => {
		for (const phase of IMPOSTOR_PHASES) {
			for (const view of viewsIn(phase)) expect(readImpostorPrivate(view), phase).toEqual(view);
		}
	});

	it('reads a civilian’s word, and the impostor’s none, telling them apart by the role', () => {
		const read = readImpostorPrivate(civilian);
		if (read?.role !== 'civilian') throw new Error('a civilian should read as one');
		const word: string = read.word;
		expect(word).toBe('apple');
		const other = readImpostorPrivate(impostor);
		if (other?.role !== 'impostor') throw new Error('the impostor should read as one');
		const none: null = other.word;
		expect(none).toBeNull();
	});

	it('leaves out fields it doesn’t know, a spectator’s seat parts included', () => {
		expect(readImpostorPrivate({ ...civilian, hint: 'red' })).toEqual(civilian);
		expect(readImpostorPrivate({ ...spectator, category: fruits })).toEqual(spectator);
	});

	it('refuses an off-shape private view', () => {
		const offShape = [
			undefined,
			'apple',
			{ ...civilian, word: null },
			{ ...impostor, word: 'apple' },
			{ ...civilian, myVote: undefined },
			{ ...impostor, category: 'fruits_vegetables' },
			{ ...civilian, role: 'detective' },
			{ role: 'spectator' },
		];
		for (const view of offShape) expect(() => readImpostorPrivate(view)).toThrow(ProtocolError);
	});

	it('never names the word in a failure', () => {
		expect(() => readImpostorPrivate({ ...impostor, word: 'apple' })).toThrow(
			/^private\.word: expected null$/,
		);
	});
});
