import type { ActionOutcome } from '@partydita/game-kit';
import { RATE_GUESS, rateGuess } from '@partydita/protocol';
import { render } from 'svelte/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRateAsks } from './asks';
import { audienceOf, contextOf, PRIVATE, snapshotOf, translatorOf, VIEWS } from './fixtures';
import Game from './Game.svelte';
import { GUESSES, guessTap, ratingPartOf, shownGuess } from './rating';
import { refusalOf } from './refusals';
import { screenOf } from './screen';
import { en } from './texts/en';

/** Beto's own view of the but on screen, someone else's, which he guessed 8. */
const heard = PRIVATE.rating();
const rating = { own: false, guess: 8 };
const view = VIEWS.rating;

describe('the guess’s numbers', () => {
	it('are every number the API documents a guess may be, in order', () => {
		expect(GUESSES[0]).toBe(RATE_GUESS.min);
		expect(GUESSES[GUESSES.length - 1]).toBe(RATE_GUESS.max);
		expect(GUESSES).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
	});
});

describe('ratingPartOf', () => {
	const partOf = (own: unknown, extra: Parameters<typeof snapshotOf>[1] = {}) =>
		ratingPartOf(screenOf(snapshotOf('rating', { own, ...extra })));

	it('gives one who plays the numbers, and the author their own but’s panel', () => {
		expect(partOf(PRIVATE.rating())).toBe('guess');
		expect(partOf({ ...PRIVATE.rating(), own: true, rating: null })).toBe('own');
	});

	it('tells one who watches, or has no number this round, that they play from the next', () => {
		expect(partOf(PRIVATE.spectator())).toBe('watching');
		expect(partOf(null, { watching: true })).toBe('watching');
		expect(partOf({ ...PRIVATE.rating(), target: null, rating: null })).toBe('watching');
	});

	it('waits for the player’s own view of the but on screen, as it comes right after the next but', () => {
		// The last but's, the player's own or not, lingers a moment as the next one comes.
		expect(partOf(PRIVATE.rating(0))).toBe('waiting');
		expect(partOf({ ...PRIVATE.rating(0), own: true })).toBe('waiting');
		// The writing's, as the rating starts.
		expect(partOf(PRIVATE.writing())).toBe('waiting');
	});

	it('gives someone in the audience the numbers once the view seats it, which never wrote a but', () => {
		expect(ratingPartOf(screenOf(audienceOf('rating')))).toBe('guess');
		expect(ratingPartOf(screenOf(audienceOf('rating', { view: VIEWS.rating })))).toBe('watching');
	});
});

describe('shownGuess', () => {
	const now = (change: Partial<Parameters<typeof shownGuess>[1]> = {}) => ({
		view,
		heard,
		said: undefined,
		rating,
		...change,
	});

	it('shows the server’s guess where the player tapped nothing, or none', () => {
		expect(shownGuess(null, now())).toBe(8);
		expect(shownGuess(null, now({ rating: { own: false, guess: null } }))).toBeNull();
		expect(shownGuess(null, now({ rating: null }))).toBeNull();
	});

	it('shows a tap at once, while its guess is on its way, and the next tap in its place', () => {
		expect(shownGuess(guessTap(view, 5, heard), now())).toBe(5);
		expect(shownGuess(guessTap(view, 3, heard), now())).toBe(3);
	});

	it('shows the server’s once the guess was refused or got no answer', () => {
		const tap = guessTap(view, 5, heard);
		const refused = {
			kind: 'refused',
			ask: 'guess',
			text: refusalOf('rate_limited'),
			step: 7,
		} as const;
		expect(shownGuess(tap, now({ said: refused }))).toBe(8);
		const unanswered = { kind: 'unanswered', ask: 'guess', step: 7 } as const;
		expect(shownGuess(tap, now({ said: unanswered }))).toBe(8);
		expect(shownGuess(tap, now({ said: unanswered, rating: { own: false, guess: null } }))).toBe(
			null,
		);
	});

	it('keeps the tap where the room said something of another action', () => {
		const tap = guessTap(view, 5, heard);
		const write = { kind: 'refused', ask: 'write', text: refusalOf('bad_but'), step: 3 } as const;
		expect(shownGuess(tap, now({ said: write }))).toBe(5);
	});

	it('shows the server’s once the player’s own view of the but came again', () => {
		const tap = guessTap(view, 5, heard);
		expect(
			shownGuess(tap, now({ heard: { ...heard, rating: 5 }, rating: { own: false, guess: 5 } })),
		).toBe(5);
		expect(shownGuess(tap, now({ heard: { ...heard } }))).toBe(8);
	});

	it('starts each but clean, and each round', () => {
		const tap = guessTap(view, 5, heard);
		const none = { own: false, guess: null };
		expect(shownGuess(tap, now({ view: { ...view, index: 2 }, rating: none }))).toBeNull();
		expect(shownGuess(tap, now({ view: { ...view, round: 2 }, rating: none }))).toBeNull();
	});

	it('keeps the tap of someone in the audience as theirs, whom no view tells it, until the but changes', () => {
		const audience = (change: Partial<Parameters<typeof shownGuess>[1]> = {}) =>
			now({ heard: null, rating: null, audience: true, ...change });
		const tap = guessTap(view, 5, null);
		expect(shownGuess(null, audience())).toBeNull();
		expect(shownGuess(tap, audience())).toBe(5);
		// A fresh view of the seat, as after a reconnection, says nothing of their vote.
		expect(shownGuess(tap, audience({ heard: { ...heard } }))).toBe(5);
		expect(shownGuess(tap, audience({ view: { ...view, index: 2 } }))).toBeNull();
		const unanswered = { kind: 'unanswered', ask: 'guess', step: 7 } as const;
		expect(shownGuess(tap, audience({ said: unanswered }))).toBeNull();
	});
});

describe('a guess', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	/** The game's asks, answering every action with `outcome`, and what they sent. */
	const asksAnswering = (outcome: ActionOutcome) => {
		const sent: { action: unknown; options: unknown }[] = [];
		const asks = createRateAsks((action, options) => {
			sent.push({ action: { type: action.type, payload: action.payload }, options });
			return Promise.resolve(outcome);
		});
		return { asks, sent };
	};

	it('sends the round, the but on screen and the number, on the step, and another changes it', async () => {
		const { asks, sent } = asksAnswering({ ok: true, answer: { t: 'ack', cid: 'c1' } });
		for (const value of [5, 8]) {
			const action = rateGuess(view, value);
			if (action) await asks.send('guess', action, 7);
		}
		expect(sent).toEqual([
			{
				action: { type: 'game.rate', payload: { round: 1, index: 1, value: 5 } },
				options: { atStep: 7 },
			},
			{
				action: { type: 'game.rate', payload: { round: 1, index: 1, value: 8 } },
				options: { atStep: 7 },
			},
		]);
	});

	it('that the room refused, or didn’t answer, goes back to the server’s', async () => {
		const outcomes: ActionOutcome[] = [
			{ ok: false, why: 'refused', code: 'rate_limited' },
			{ ok: false, why: 'timed_out', retry: () => new Promise(() => {}) },
			{ ok: false, why: 'offline', retry: () => new Promise(() => {}) },
		];
		for (const outcome of outcomes) {
			const { asks } = asksAnswering(outcome);
			const tap = guessTap(view, 5, heard);
			const action = rateGuess(view, 5);
			if (action) await asks.send('guess', action, 7);
			expect(shownGuess(tap, { view, heard, said: asks.state.note, rating })).toBe(8);
		}
	});

	it('logs nothing of what the player picked, however the room answers it', async () => {
		const logs = (['log', 'info', 'warn', 'error', 'debug', 'trace'] as const).map((method) =>
			vi.spyOn(console, method).mockImplementation(() => {}),
		);
		const outcomes: ActionOutcome[] = [
			{ ok: true, answer: { t: 'ack', cid: 'c1' } },
			{ ok: false, why: 'refused', code: 'own_but' },
			{ ok: false, why: 'refused', code: 'too_late' },
			{ ok: false, why: 'timed_out', retry: () => new Promise(() => {}) },
		];
		// A number that the round, the but, the step and the server's guess don't hold.
		const pick = 9;
		for (const outcome of outcomes) {
			const { asks } = asksAnswering(outcome);
			const action = rateGuess(view, pick);
			if (action) await asks.send('guess', action, 42);
			// What the screen keeps of how it went never holds the number.
			expect(JSON.stringify(asks.state.note ?? null)).not.toContain(String(pick));
			shownGuess(guessTap(view, pick, heard), { view, heard, said: asks.state.note, rating });
		}
		// The screen drawing the room's guess of it.
		const own = { ...PRIVATE.rating(), rating: pick };
		render(Game, {
			props: { context: contextOf(snapshotOf('rating', { own }), translatorOf(en)) },
		});
		for (const log of logs) expect(log).not.toHaveBeenCalled();
	});
});
