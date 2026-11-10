import type { ChoiceTap } from '@partydita/game-kit';
import type { QuizPrivateView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { canAnswer, heldChoice, looksOf, shownAnswer } from './pick';

describe('heldChoice', () => {
	it('is the option the player’s own view holds for the question on screen', () => {
		expect(heldChoice({ index: 3, role: 'player', choice: 2 }, 3)).toBe(2);
		expect(heldChoice({ index: 3, role: 'player', choice: 0 }, 3)).toBe(0);
		expect(heldChoice({ index: 3, role: 'player', choice: null }, 3)).toBeNull();
	});

	it('is none from the question before, which may linger a moment, nor for one who watches', () => {
		expect(heldChoice({ index: 2, role: 'player', choice: 2 }, 3)).toBeNull();
		expect(heldChoice({ index: 3, role: 'spectator' }, 3)).toBeNull();
		expect(heldChoice(null, 3)).toBeNull();
	});
});

describe('shownAnswer', () => {
	// The player's own view as it came before they tapped: no answer yet.
	const heard: QuizPrivateView = { index: 3, role: 'player', choice: null };
	const tap = (choice: number, question = 3): ChoiceTap<number> => ({ choice, question, heard });
	const now = (change: Partial<Parameters<typeof shownAnswer>[1]> = {}) => ({
		index: 3,
		own: heard as QuizPrivateView,
		heard: heard as unknown,
		failed: false,
		...change,
	});

	it('shows the player’s tap at once, while its answer is on its way', () => {
		expect(shownAnswer(tap(2), now())).toBe(2);
		expect(shownAnswer(tap(0), now())).toBe(0);
		expect(shownAnswer(null, now())).toBeNull();
	});

	it('shows the room’s once it holds the answer, as after reconnecting', () => {
		const held: QuizPrivateView = { index: 3, role: 'player', choice: 1 };
		expect(shownAnswer(null, now({ own: held, heard: held }))).toBe(1);
		expect(shownAnswer(tap(1), now({ own: held, heard: held }))).toBe(1);
	});

	it('shows the room’s for the question on screen only, never the one before', () => {
		const before: QuizPrivateView = { index: 2, role: 'player', choice: 1 };
		expect(shownAnswer(null, now({ own: before, heard: before }))).toBeNull();
		expect(shownAnswer(tap(2, 2), now())).toBeNull();
	});

	it('shows the room’s once the answer was refused or got no answer: none, so the player taps again', () => {
		expect(shownAnswer(tap(2), now({ failed: true }))).toBeNull();
	});

	it('shows the room’s where another device answered first', () => {
		const other: QuizPrivateView = { index: 3, role: 'player', choice: 0 };
		expect(shownAnswer(tap(2), now({ own: other, heard: other }))).toBe(0);
	});
});

describe('canAnswer', () => {
	const open = { playing: true, live: true, reading: false, picked: null };

	it('takes an answer from one who plays, once the options open, while nothing’s picked', () => {
		expect(canAnswer(open, 1)).toBe(true);
	});

	it('takes none while the question is read, once picked, from one who watches, or while the room opens again', () => {
		expect(canAnswer({ ...open, reading: true }, 1)).toBe(false);
		expect(canAnswer({ ...open, picked: 2 }, 1)).toBe(false);
		expect(canAnswer({ ...open, picked: 0 }, 1)).toBe(false);
		expect(canAnswer({ ...open, playing: false }, 1)).toBe(false);
		expect(canAnswer({ ...open, live: false }, 1)).toBe(false);
	});

	it('takes another vote from someone in the audience, whose last counts, but never the same again', () => {
		const voting = { ...open, audience: true };
		expect(canAnswer(voting, 1)).toBe(true);
		expect(canAnswer({ ...voting, picked: 2 }, 1)).toBe(true);
		expect(canAnswer({ ...voting, picked: 0 }, 3)).toBe(true);
		expect(canAnswer({ ...voting, picked: 1 }, 1)).toBe(false);
		expect(canAnswer({ ...voting, picked: 0 }, 0)).toBe(false);
	});

	it('takes no vote from the audience while the question is read, before its seat sits, or while the room opens again', () => {
		const voting = { ...open, audience: true, picked: 2 };
		expect(canAnswer({ ...voting, reading: true }, 1)).toBe(false);
		expect(canAnswer({ ...voting, playing: false }, 1)).toBe(false);
		expect(canAnswer({ ...voting, live: false }, 1)).toBe(false);
	});
});

describe('looksOf', () => {
	// Places A to D hold the server's options 2, 1, 0 and 3.
	const ORDER = [2, 1, 0, 3];

	it('opens every place while the player can pick', () => {
		expect(looksOf(ORDER, { picked: null, pressable: true })).toEqual([
			'open',
			'open',
			'open',
			'open',
		]);
	});

	it('rings the player’s pick where it is on their screen, and dims the rest', () => {
		expect(looksOf(ORDER, { picked: 0, pressable: true })).toEqual([
			'dimmed',
			'dimmed',
			'mine',
			'dimmed',
		]);
		expect(looksOf(ORDER, { picked: 3, pressable: false })).toEqual([
			'dimmed',
			'dimmed',
			'dimmed',
			'mine',
		]);
	});

	it('keeps the rest open to someone in the audience, whose vote can change, while they can pick', () => {
		expect(looksOf(ORDER, { picked: 0, pressable: true, changeable: true })).toEqual([
			'open',
			'open',
			'mine',
			'open',
		]);
		expect(looksOf(ORDER, { picked: null, pressable: true, changeable: true })).toEqual([
			'open',
			'open',
			'open',
			'open',
		]);
		expect(looksOf(ORDER, { picked: 0, pressable: false, changeable: true })).toEqual([
			'dimmed',
			'dimmed',
			'mine',
			'dimmed',
		]);
	});

	it('dims every place for one who can’t pick, as one who watches', () => {
		expect(looksOf(ORDER, { picked: null, pressable: false })).toEqual([
			'dimmed',
			'dimmed',
			'dimmed',
			'dimmed',
		]);
	});
});
