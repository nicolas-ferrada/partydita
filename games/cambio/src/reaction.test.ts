import { describe, expect, it } from 'vitest';
import { poseOf, reactionOf } from './reaction';

describe('reactionOf', () => {
	it('strains while the button is held, and is at ease otherwise as it plays', () => {
		expect(reactionOf({ out: false, passed: null, missed: false, held: true })).toBe('effort');
		expect(reactionOf({ out: false, passed: null, missed: false, held: false })).toBe('calm');
	});

	it('jumps for joy on a pass and takes the blow on a miss, held or not', () => {
		expect(reactionOf({ out: false, passed: true, missed: false, held: false })).toBe('joy');
		expect(reactionOf({ out: false, passed: false, missed: false, held: true })).toBe('miss');
	});

	it('takes the blow on a miss past the goal, which still passed', () => {
		expect(reactionOf({ out: false, passed: true, missed: true, held: false })).toBe('miss');
		expect(reactionOf({ out: false, passed: false, missed: true, held: false })).toBe('miss');
	});

	it('stays out while out of the game, whatever the microgame does', () => {
		expect(reactionOf({ out: true, passed: null, missed: false, held: false })).toBe('out');
		expect(reactionOf({ out: true, passed: true, missed: false, held: true })).toBe('out');
	});
});

describe('poseOf', () => {
	it('smiles at ease, and in La cuerda is delighted to jump', () => {
		expect(poseOf('calm', 'infla')).toEqual({
			face: 'happy',
			knocked: false,
			cheer: false,
			grey: false,
		});
		expect(poseOf('calm', 'carril').face).toBe('happy');
		expect(poseOf('calm', 'apila').face).toBe('happy');
		expect(poseOf('calm', 'cuerda').face).toBe('joy');
	});

	it('strains with its eyes shut', () => {
		expect(poseOf('effort', 'infla')).toMatchObject({ face: 'effort', knocked: false });
	});

	it('cheers on a pass, its eyes curved shut', () => {
		expect(poseOf('joy', 'carril')).toEqual({
			face: 'joy',
			knocked: false,
			cheer: true,
			grey: false,
		});
	});

	it('crosses its eyes on a miss, its hat knocked off', () => {
		expect(poseOf('miss', 'cuerda')).toEqual({
			face: 'ko',
			knocked: true,
			cheer: false,
			grey: false,
		});
	});

	it('watches grey once out, its eyes crossed and its hat on', () => {
		expect(poseOf('out', 'infla')).toEqual({
			face: 'ko',
			knocked: false,
			cheer: false,
			grey: true,
		});
	});
});
