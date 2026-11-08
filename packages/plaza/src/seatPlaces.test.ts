import { describe, expect, it, vi } from 'vitest';
import { seatPlaces } from './seatPlaces';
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

	it('loads without Three.js', async () => {
		await expect(import('./seatPlaces')).resolves.toHaveProperty('seatPlaces');
		await expect(import('three')).rejects.toThrow();
	});
});
