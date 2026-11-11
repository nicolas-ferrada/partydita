import { describe, expect, it } from 'vitest';
import { createSharing } from './sharing';

const IMPOSTOR = {
	game: 'impostor',
	result: { podium: [{ id: 'ana', name: 'Ana', avatar: null, points: '5 points', place: 1 }] },
};
const NIGHT = { game: 'awards', result: { podium: [] } };

describe('createSharing', () => {
	it('shows the result shared, in place of any that showed, and tells it', () => {
		const sharing = createSharing();
		const told: unknown[] = [];
		sharing.subscribe((shared) => told.push(shared));
		sharing.open(IMPOSTOR);
		sharing.open(NIGHT);
		expect(sharing.state).toBe(NIGHT);
		expect(told).toEqual([null, IMPOSTOR, NIGHT]);
	});

	it('closes on Back, which it takes only while it shows', () => {
		const sharing = createSharing();
		expect(sharing.back()).toBe(false);
		sharing.open(IMPOSTOR);
		expect(sharing.back()).toBe(true);
		expect(sharing.state).toBeNull();
		expect(sharing.back()).toBe(false);
	});

	it('closes, as the game ends, whether it showed or not', () => {
		const sharing = createSharing();
		sharing.close();
		sharing.open(IMPOSTOR);
		sharing.close();
		expect(sharing.state).toBeNull();
	});
});
