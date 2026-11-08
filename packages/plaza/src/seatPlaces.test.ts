import { describe, expect, it, vi } from 'vitest';
import { createPlazaGrid } from './nav/walkable';
import { distanceTo, REACH } from './reach';
import { seatPlaces, standPlace } from './seatPlaces';
import { TABLES } from './tables';

// The client's entry loads this module without the plaza, so Three.js must never be among what it
// brings: here, importing Three.js throws, and this file can't load if it is.
vi.mock('three', () => {
	throw new Error('Three.js was imported');
});

describe('seatPlaces', () => {
	it('places each table’s seats where the plaza seats its players, in the same order', () => {
		for (const table of TABLES) {
			expect(seatPlaces(table.id)).toEqual(table.seats.map(({ x, z }) => ({ x, z })));
		}
	});

	it.each(TABLES)('stands one with no seat at $id on free ground, within reach of it', (table) => {
		const place = standPlace(table.id);
		expect(createPlazaGrid().isFree(place.x, place.z)).toBe(true);
		expect(distanceTo(table.footprint, place.x, place.z)).toBeLessThan(REACH);
		expect(standPlace(table.id)).toBe(place);
	});

	it('loads without Three.js', async () => {
		await expect(import('./seatPlaces')).resolves.toHaveProperty('seatPlaces');
		await expect(import('three')).rejects.toThrow();
	});
});
