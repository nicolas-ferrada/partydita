import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { BODY_RADIUS, NAME_HEIGHT } from '../avatars/body';
import { applyShot, type Point, type Shot } from '../shot';
import { TABLES, type Table } from '../tables';
import { besideView, seatsFromLeft, spaceBeside, STRIP_ASPECT } from './strip';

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

/** A game's column, as wide as game-kit's, centered over the screen. */
const COLUMN = 560;

// Screens a game's column goes centered on, in CSS pixels: the narrowest the client takes, 16:9 and
// 16:10 computers', a 21:9 one, a window resized short and wide, and a big one.
const SCREENS = [
	[1160, 720],
	[1280, 720],
	[1280, 800],
	[1366, 768],
	[1440, 900],
	[1920, 1080],
	[2560, 1080],
	[1600, 500],
	[2560, 1440],
] as const;

/** The view beside the column on a screen `width` by `height`, and the share its space takes. */
function beside(table: Table, width: number, height: number) {
	const space = spaceBeside(width, COLUMN);
	return { shot: besideView(table, () => space)(width / height), aspect: width / height, space };
}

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

	it.each(TABLES)(
		'lists the seats of $id in the order the view beside a game shows them',
		(table) => {
			for (const [width, height] of SCREENS) {
				const { shot, aspect } = beside(table, width, height);
				const shown = seatsFromLeft(table).map((place) => {
					const seat = table.seats[place];
					if (!seat) throw new Error(`no seat ${place}`);
					return onScreen(shot, aspect, { x: seat.x, y: seat.height + 0.6, z: seat.z }).x;
				});
				expect(shown, `${width}×${height}`).toEqual([...shown].sort((a, b) => a - b));
			}
		},
	);

	it('puts the best framed seat, listed first, in the middle', () => {
		for (const table of TABLES) {
			const order = seatsFromLeft(table);
			const middle = order.indexOf(0);
			expect(Math.abs(middle - (order.length - 1) / 2), table.id).toBeLessThanOrEqual(0.5);
		}
	});
});

describe('spaceBeside', () => {
	it('takes what the column leaves to its left, as a share of the width', () => {
		expect(spaceBeside(1280, COLUMN)).toBe(360 / 1280);
		expect(spaceBeside(1920, COLUMN)).toBe(680 / 1920);
	});

	it('leaves the table some width where the column takes it all', () => {
		expect(spaceBeside(560, COLUMN)).toBeGreaterThan(0);
		expect(spaceBeside(300, COLUMN)).toBeGreaterThan(0);
	});
});

describe('besideView', () => {
	it.each(TABLES)(
		'frames everyone seated at $id whole, their names included, in the space left of the column',
		(table) => {
			const across = acrossOf(table);
			for (const [width, height] of SCREENS) {
				const { shot, aspect, space } = beside(table, width, height);
				// The space, from -1 at the screen's left edge, to where the column starts.
				const right = 2 * space - 1;
				for (const seat of table.seats) {
					// Their feet, the foot of the name over them, which stands above it, and their sides.
					const feet = onScreen(shot, aspect, { x: seat.x, y: seat.height, z: seat.z });
					const name = onScreen(shot, aspect, {
						x: seat.x,
						y: seat.height + NAME_HEIGHT,
						z: seat.z,
					});
					expect(feet.y, `${width}×${height}`).toBeGreaterThan(-0.9);
					expect(name.y, `${width}×${height}`).toBeLessThan(0.85);
					for (const side of [-1, 1]) {
						const edge = onScreen(shot, aspect, {
							x: seat.x + across.x * side * (BODY_RADIUS + 0.15),
							y: seat.height + 0.5,
							z: seat.z + across.z * side * (BODY_RADIUS + 0.15),
						});
						expect(edge.x, `${width}×${height}`).toBeGreaterThan(-1 + 0.05 * space);
						expect(edge.x, `${width}×${height}`).toBeLessThan(right - 0.05 * space);
					}
				}
			}
		},
	);

	it.each(TABLES)('centers $id in the space left of the column', (table) => {
		for (const [width, height] of SCREENS) {
			const { shot, aspect, space } = beside(table, width, height);
			const xs = table.seats.map(
				(seat) => onScreen(shot, aspect, { x: seat.x, y: seat.height + 0.6, z: seat.z }).x,
			);
			// Where the outermost seats show, from 0 at the space's left edge to 1 at the column.
			const inSpace = (x: number): number => (x + 1) / (2 * space);
			const left = inSpace(Math.min(...xs));
			const right = inSpace(Math.max(...xs));
			expect(Math.abs(left - (1 - right)), `${width}×${height}`).toBeLessThan(0.08);
		}
	});

	it.each(TABLES)('shows $id in its space as a screen of that space alone would', (table) => {
		for (const [width, height] of SCREENS) {
			const { shot, aspect, space } = beside(table, width, height);
			const alone = { ...shot, shift: [0, 0] as const };
			for (const seat of table.seats) {
				const point = { x: seat.x, y: seat.height + 0.6, z: seat.z };
				const there = onScreen(shot, aspect, point);
				const own = onScreen(alone, aspect * space, point);
				// In pixels from the space's left edge and its top.
				expect(((there.x + 1) / 2) * width).toBeCloseTo(((own.x + 1) / 2) * width * space, 6);
				expect(there.y).toBeCloseTo(own.y, 6);
			}
		}
	});

	it.each(TABLES)('looks at $id from the side its strip does, a little higher', (table) => {
		for (const [width, height] of SCREENS) {
			const { shot } = beside(table, width, height);
			expect(shot.az).toBe(table.strip.az);
			expect(shot.el).toBeGreaterThan(table.strip.el);
			expect(shot.el).toBeLessThan(40);
			expect(shot.fov).toBeLessThanOrEqual(30);
		}
	});

	it.each(TABLES)('frames $id the same on a screen of the same shape, at any size', (table) => {
		const big = beside(table, 1920, 1080).shot;
		const small = beside(table, 1280, 720).shot;
		// The column takes a bigger share of the smaller screen, whose space is narrower.
		expect(small.dist).toBeGreaterThan(big.dist);
		const view = besideView(table, () => 0.3);
		expect(view(1280 / 720)).toEqual(view(1920 / 1080));
	});
});
