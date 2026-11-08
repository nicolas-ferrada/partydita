import { describe, expect, it } from 'vitest';
import { ACCESSORIES, designFor, PLAYER } from './design';

/** Ids as the room gives them, and a few that differ only by a character. */
const IDS = [
	'5b0f3c2e-8d1a-4c6b-9e7f-1a2b3c4d5e6f',
	'5b0f3c2e-8d1a-4c6b-9e7f-1a2b3c4d5e6e',
	'0e9d8c7b-6a5f-4e3d-2c1b-0a9f8e7d6c5b',
	'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
	'ffffffff-ffff-4fff-bfff-ffffffffffff',
	'00000000-0000-4000-8000-000000000000',
	'test-1',
	'test-2',
];

describe('designFor', () => {
	it('gives the same id the same look on every call', () => {
		for (const id of IDS) expect(designFor(id)).toEqual(designFor(id));
	});

	it('gives different ids different looks', () => {
		const looks = new Set(IDS.map((id) => JSON.stringify(designFor(id))));
		expect(looks.size).toBe(IDS.length);
	});

	it('spreads the looks over the colors and the accessories', () => {
		const many = Array.from({ length: 200 }, (_, i) => designFor(`member-${i}`));
		expect(new Set(many.map((d) => d.color)).size).toBeGreaterThan(8);
		expect(new Set(many.map((d) => d.accessory)).size).toBe(ACCESSORIES.length);
	});

	it('always wears one accessory, and never looks just like the default player', () => {
		for (const id of IDS) {
			const design = designFor(id);
			expect(design.accessory).not.toBeNull();
			expect(design).not.toEqual(PLAYER);
		}
	});
});
