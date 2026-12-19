import { describe, expect, it } from 'vitest';
import { deliverableOf, mayDeliver } from './turnWork';

describe('"Listo"', () => {
	it('delivers work that’s ready', () => {
		expect(deliverableOf({ wire: 'un gato', ready: true, delivered: null, isIn: false })).toEqual({
			isIn: false,
			news: true,
		});
		expect(deliverableOf({ wire: 'ga', ready: false, delivered: null, isIn: false }).news).toBe(
			false,
		);
	});

	it('changes what’s in only for something new', () => {
		const delivered = 'un gato';
		expect(deliverableOf({ wire: 'un gato', ready: true, delivered, isIn: true }).news).toBe(false);
		expect(deliverableOf({ wire: 'un perro', ready: true, delivered, isIn: true }).news).toBe(true);
		// Back mid-turn with nothing this screen delivered: what's on it is new.
		expect(deliverableOf({ wire: 'un gato', ready: true, delivered: null, isIn: true }).news).toBe(
			true,
		);
	});
});

describe('"Listo" now', () => {
	const deliverable = { isIn: false, news: true };
	it('goes with something new, the room live, nothing on its way and time left', () => {
		expect(mayDeliver({ deliverable, live: true, sending: false, ended: false })).toBe(true);
		expect(mayDeliver({ deliverable, live: false, sending: false, ended: false })).toBe(false);
		expect(mayDeliver({ deliverable, live: true, sending: true, ended: false })).toBe(false);
		expect(mayDeliver({ deliverable, live: true, sending: false, ended: true })).toBe(false);
		const old = { isIn: true, news: false };
		expect(mayDeliver({ deliverable: old, live: true, sending: false, ended: false })).toBe(false);
	});
});
