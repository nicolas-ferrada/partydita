import { describe, expect, it } from 'vitest';
import { NO_CUE, type Cue } from './avatars/crowd';
import type { Mood } from './avatars/design';
import { createCues, REACTION_SECONDS } from './cues';

/** The room's ids and their avatars in the crowd: the player is 0. */
const AVATARS = new Map([
	['me', 0],
	['ana', 4],
	['beto', 5],
]);

function setUp(reducedMotion = false) {
	const cued: [number, Cue][] = [];
	const felt: [readonly number[], Mood | null][] = [];
	const avatars = new Map(AVATARS);
	const eye = { x: 3, z: -9 };
	const cues = createCues({
		crowd: { cue: (id, cue) => void cued.push([id, cue]) },
		feel: (ids, mood) => void felt.push([[...ids], mood]),
		avatarOf: (id) => avatars.get(id),
		eye,
		reducedMotion,
	});
	return { cues, cued, felt, avatars, eye };
}

describe('createCues', () => {
	it('gives each one who points the avatar they point at, by their ids in the room', () => {
		const { cues, cued } = setUp();
		cues.set({ pointing: { ana: 'me', me: 'beto', zoe: 'ana', beto: 'zoe' }, turn: null });
		cues.step(1 / 60);
		// Zoe isn't in the plaza: she points at no one, and no one at her.
		expect(cued).toEqual([
			[4, { pointAt: 0, standOut: null, gesture: null }],
			[0, { pointAt: 5, standOut: null, gesture: null }],
		]);
		// Nothing changed, nothing to tell.
		cues.step(1 / 60);
		expect(cued).toHaveLength(2);
	});

	it('lifts whoever takes their turn toward the camera, and lowers whoever no cue names', () => {
		const { cues, cued, eye } = setUp();
		cues.set({ pointing: { ana: 'beto' }, turn: 'ana' });
		cues.step(1 / 60);
		expect(cued).toEqual([[4, { pointAt: 5, standOut: eye, gesture: null }]]);
		cues.set({ pointing: {}, turn: 'beto' });
		cues.step(1 / 60);
		expect(cued.slice(1)).toEqual([
			[5, { pointAt: null, standOut: eye, gesture: null }],
			[4, NO_CUE],
		]);
	});

	it('picks up the cue of one who comes later, and drops that of one who goes', () => {
		const { cues, cued, avatars } = setUp();
		cues.set({ pointing: { zoe: 'ana' }, turn: null });
		cues.step(1 / 60);
		expect(cued).toEqual([]);
		avatars.set('zoe', 9);
		cues.step(1 / 60);
		expect(cued).toEqual([[9, { pointAt: 4, standOut: null, gesture: null }]]);
		avatars.delete('zoe');
		cues.step(1 / 60);
		expect(cued.at(-1)).toEqual([9, NO_CUE]);
	});

	it('shows a reaction as a mood and a gesture for a moment, then gives the mood back', () => {
		const { cues, cued, felt } = setUp();
		cues.react(['ana', 'zoe', 'me'], 'joy');
		expect(felt).toEqual([[[4, 0], 'grin']]);
		cues.step(1 / 60);
		const [[, cue] = []] = cued;
		expect(cue?.gesture?.arms[0]).toBeGreaterThan(2);
		expect(cued.map(([id]) => id)).toEqual([4, 0]);
		for (let t = 0; t < REACTION_SECONDS; t += 0.1) cues.step(0.1);
		expect(felt.at(-1)).toEqual([[4, 0], null]);
		expect(cued.slice(-2)).toEqual([
			[4, NO_CUE],
			[0, NO_CUE],
		]);
	});

	it('ends every reaction at once when the strip is let go, however long the plaza then stops', () => {
		const { cues, cued, felt } = setUp();
		cues.set({ pointing: { ana: 'beto' }, turn: null });
		cues.react(['ana', 'me'], 'surprise');
		cues.step(1 / 60);
		cues.endReactions();
		// Their own moods back at once, not when the next frames would have aged the reaction.
		expect(felt.at(-1)).toEqual([[4, 0], null]);
		cues.set({ pointing: {}, turn: null });
		// The plaza draws again much later: nothing left of the reaction.
		cues.step(60);
		expect(felt).toHaveLength(2);
		expect(cued.slice(-2)).toEqual([
			[4, NO_CUE],
			[0, NO_CUE],
		]);
	});

	it('keeps whom a reacting avatar points at, and starts a new reaction over', () => {
		const { cues, cued, felt } = setUp();
		cues.set({ pointing: { ana: 'beto' }, turn: null });
		cues.react(['ana'], 'suspicion');
		cues.step(1 / 60);
		expect(cued.at(-1)?.[1]).toMatchObject({ pointAt: 5 });
		expect(cued.at(-1)?.[1].gesture?.lean).toBeGreaterThan(0);
		for (let t = 0; t < REACTION_SECONDS / 2; t += 0.1) cues.step(0.1);
		cues.react(['ana'], 'surprise');
		for (let t = 0; t < REACTION_SECONDS * 0.9; t += 0.1) cues.step(0.1);
		expect(felt.map(([, mood]) => mood)).toEqual(['sus', 'wow']);
		cues.step(REACTION_SECONDS);
		expect(felt.at(-1)).toEqual([[4], null]);
		expect(cued.at(-1)).toEqual([4, { pointAt: 5, standOut: null, gesture: null }]);
	});

	it('shows only the mood of a reaction when the player asked for less motion', () => {
		const { cues, cued, felt } = setUp(true);
		cues.react(['beto'], 'surprise');
		cues.step(1 / 60);
		expect(felt).toEqual([[[5], 'wow']]);
		expect(cued).toEqual([]);
	});
});
