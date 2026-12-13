import { describe, expect, it } from 'vitest';
import { createSharing } from './sharing';

const IMPOSTOR = {
	game: 'impostor',
	result: { podium: [{ id: 'ana', name: 'Ana', avatar: null, points: '5 points', place: 1 }] },
};
const NIGHT = { game: 'awards', result: { podium: [] } };
const STAY = { a: 'stay' };

describe('createSharing', () => {
	it('shows the result shared, in place of any that showed, and tells it', () => {
		const sharing = createSharing();
		const told: unknown[] = [];
		sharing.subscribe((shared) => told.push(shared));
		sharing.open(IMPOSTOR, STAY);
		sharing.open(NIGHT, STAY);
		expect(sharing.state).toBe(NIGHT);
		expect(told).toEqual([null, IMPOSTOR, NIGHT]);
	});

	it('closes on Back, which it takes only while it shows', () => {
		const sharing = createSharing();
		expect(sharing.back()).toBe(false);
		sharing.open(IMPOSTOR, STAY);
		expect(sharing.back()).toBe(true);
		expect(sharing.state).toBeNull();
		expect(sharing.back()).toBe(false);
	});

	it('closes, whether it showed or not', () => {
		const sharing = createSharing();
		sharing.close();
		sharing.open(IMPOSTOR, STAY);
		sharing.close();
		expect(sharing.state).toBeNull();
	});

	it('stays as its game ends in the stay it opened in, back in the lobby', () => {
		const sharing = createSharing();
		sharing.open(IMPOSTOR, STAY);
		sharing.seeStay(STAY);
		expect(sharing.state).toBe(IMPOSTOR);
	});

	it('closes as the stay it opened in ends, or another one takes its place', () => {
		const sharing = createSharing();
		sharing.open(IMPOSTOR, STAY);
		sharing.seeStay(undefined);
		expect(sharing.state).toBeNull();
		sharing.open(NIGHT, STAY);
		sharing.seeStay({ another: 'stay' });
		expect(sharing.state).toBeNull();
	});

	it('closes as a game ends where it opened in no stay', () => {
		const sharing = createSharing();
		sharing.open(IMPOSTOR, undefined);
		sharing.seeStay(undefined);
		expect(sharing.state).toBeNull();
	});
});
