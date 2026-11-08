import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { BODY_RADIUS, NAME_HEIGHT } from '../avatars/body';
import { applyShot, type Point, type Shot } from '../shot';
import { TABLES, type Table } from '../tables';
import { seatsFromLeft, STRIP_ASPECT, stripView, tallView } from './strip';

/** Where `point` shows on a canvas of `aspect` framed by `shot`, from -1 to 1 each way. */
function onScreen(shot: Shot, aspect: number, point: Point): { x: number; y: number } {
	const camera = new PerspectiveCamera();
	applyShot(camera, shot, aspect);
	const { x, y } = new Vector3(point.x, point.y, point.z).project(camera);
	return { x, y };
}

/** How far across the camera's view, to its right, `table`'s shots look: a quarter turn off. */
const acrossOf = (table: Table) => {
	const az = (table.strip.az * Math.PI) / 180;
	return { x: Math.sin(az), z: -Math.cos(az) };
};

// The side strip's shapes: 40% of the width of a 4:3 tablet's screen, a 16:10 and a 16:9 computer's
// and a 21:9 one's, a window as wide as it's tall, and windows resized short and wide.
const TALL_SHAPES = [0.4, 0.53, 0.64, 0.71, 0.95, 1.3, 2] as const;

describe('seatsFromLeft', () => {
	it.each(TABLES)('lists the seats of $id as its strip shows them, from left to right', (table) => {
		const camera = new PerspectiveCamera();
		applyShot(camera, table.strip, STRIP_ASPECT);
		// Where each seat's sitter shows across the strip, from -1 at its left to 1 at its right.
		const across = table.seats.map(
			(seat) => new Vector3(seat.x, seat.height + 0.6, seat.z).project(camera).x,
		);
		const order = seatsFromLeft(table);
		expect([...order].sort((a, b) => a - b)).toEqual(table.seats.map((_, place) => place));
		const shown = order.map((place) => across[place] ?? Number.NaN);
		expect(shown).toEqual([...shown].sort((a, b) => a - b));
	});

	it.each(TABLES)('lists the seats of $id in the order its tall strip shows them too', (table) => {
		for (const aspect of TALL_SHAPES) {
			const shot = tallView(table)(aspect);
			const shown = seatsFromLeft(table).map((place) => {
				const seat = table.seats[place];
				if (!seat) throw new Error(`no seat ${place}`);
				return onScreen(shot, aspect, { x: seat.x, y: seat.height + 0.6, z: seat.z }).x;
			});
			expect(shown, `${aspect}`).toEqual([...shown].sort((a, b) => a - b));
		}
	});

	it('puts the best framed seat, listed first, in the middle', () => {
		for (const table of TABLES) {
			const order = seatsFromLeft(table);
			const middle = order.indexOf(0);
			expect(Math.abs(middle - (order.length - 1) / 2), table.id).toBeLessThanOrEqual(0.5);
		}
	});
});

describe('tallView', () => {
	it.each(TABLES)(
		'frames everyone seated at $id whole, their names included, on every side strip',
		(table) => {
			const view = tallView(table);
			const across = acrossOf(table);
			for (const aspect of TALL_SHAPES) {
				const shot = view(aspect);
				for (const seat of table.seats) {
					// Their feet, the foot of the name over them, which stands above it, and their sides.
					const feet = onScreen(shot, aspect, { x: seat.x, y: seat.height, z: seat.z });
					const name = onScreen(shot, aspect, {
						x: seat.x,
						y: seat.height + NAME_HEIGHT,
						z: seat.z,
					});
					expect(feet.y, `${aspect}`).toBeGreaterThan(-0.9);
					expect(name.y, `${aspect}`).toBeLessThan(0.85);
					for (const side of [-1, 1]) {
						const edge = onScreen(shot, aspect, {
							x: seat.x + across.x * side * (BODY_RADIUS + 0.15),
							y: seat.height + 0.5,
							z: seat.z + across.z * side * (BODY_RADIUS + 0.15),
						});
						expect(Math.abs(edge.x), `${aspect}`).toBeLessThan(0.95);
					}
				}
			}
		},
	);

	it.each(TABLES)('shows those seated at $id bigger than the wide strip would there', (table) => {
		// How far apart the outermost seats show, as a share of the strip's width.
		const span = (shot: Shot, aspect: number): number => {
			const xs = table.seats.map(
				(seat) => onScreen(shot, aspect, { x: seat.x, y: seat.height + 0.6, z: seat.z }).x,
			);
			return (Math.max(...xs) - Math.min(...xs)) / 2;
		};
		for (const aspect of TALL_SHAPES)
			expect(span(tallView(table)(aspect), aspect), `${aspect}`).toBeGreaterThan(
				1.5 * span(stripView(table)(aspect), aspect),
			);
	});

	it.each(TABLES)('looks at $id from the side its strip does, a little higher', (table) => {
		for (const aspect of TALL_SHAPES) {
			const shot = tallView(table)(aspect);
			expect(shot.az).toBe(table.strip.az);
			expect(shot.el).toBeGreaterThan(table.strip.el);
			expect(shot.el).toBeLessThan(40);
			expect(shot.fov).toBeLessThanOrEqual(30);
		}
	});

	it.each(TABLES)('frames $id the same on a strip of the same shape, at any size', (table) => {
		const view = tallView(table);
		expect(view(576 / 900)).toEqual(view(512 / 800));
	});
});
