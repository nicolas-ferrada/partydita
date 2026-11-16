import { describe, expect, it } from 'vitest';
import { placesOf } from '../dressing/dressing';
import { TABLE } from '../layout';
import { tableOf } from '../tables';
import { DRESSINGS, type DressingId } from '.';

const ids = Object.keys(DRESSINGS) as DressingId[];
const { seats } = tableOf('games');

describe('DRESSINGS', () => {
	it.each(ids)('%s loads as data, with props, and a few the lowest tier keeps', async (id) => {
		const dressing = await DRESSINGS[id]();
		expect(dressing.props.length).toBeGreaterThan(0);
		expect(dressing.props.some((prop) => prop.few === true)).toBe(true);
	});

	it.each(ids)("%s's mood dims and darkens the plaza, never brightens it", async (id) => {
		const { mood } = await DRESSINGS[id]();
		if (!mood) return;
		expect(mood.light).toBeGreaterThan(0);
		expect(mood.light).toBeLessThanOrEqual(1);
		expect(mood.night).toBeGreaterThanOrEqual(0);
		expect(mood.night).toBeLessThanOrEqual(1);
	});

	it.each(ids)("%s keeps what it stands on the table's top within the top", async (id) => {
		const { props } = await DRESSINGS[id]();
		for (const { place } of props) {
			if (place.kind === 'at') continue;
			const out = place.kind === 'top' ? place.on.out : place.out;
			expect(Math.abs(out)).toBeLessThan(TABLE.half);
			for (const placed of placesOf(place, seats)) expect(placed.y).toBe(TABLE.top);
		}
	});
});
