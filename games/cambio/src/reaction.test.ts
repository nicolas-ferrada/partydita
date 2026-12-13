import { describe, expect, it } from 'vitest';
import { poseOf, reactionOf } from './reaction';

describe('reactionOf', () => {
	it('strains while the button is held, and is at ease otherwise as it plays', () => {
		expect(reactionOf({ out: false, passed: null, held: true })).toBe('effort');
		expect(reactionOf({ out: false, passed: null, held: false })).toBe('calm');
	});

	it('jumps for joy on a pass and takes the blow on a miss, held or not', () => {
		expect(reactionOf({ out: false, passed: true, held: false })).toBe('joy');
		expect(reactionOf({ out: false, passed: false, held: true })).toBe('miss');
	});

	it('stays out while out of the game, whatever the microgame does', () => {
		expect(reactionOf({ out: true, passed: null, held: false })).toBe('out');
		expect(reactionOf({ out: true, passed: true, held: true })).toBe('out');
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
		expect(poseOf('calm', 'estaciona').face).toBe('happy');
		expect(poseOf('calm', 'carril').face).toBe('happy');
		expect(poseOf('calm', 'apila').face).toBe('happy');
		expect(poseOf('calm', 'cuerda').face).toBe('joy');
	});

	it('strains with its eyes shut', () => {
		expect(poseOf('effort', 'infla')).toMatchObject({ face: 'effort', knocked: false });
	});

	it('cheers on a pass, its eyes curved shut', () => {
		expect(poseOf('joy', 'estaciona')).toEqual({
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
