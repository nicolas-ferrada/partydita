import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { BODY_RADIUS, NAME_HEIGHT } from '../avatars/body';
import { BAND_NAME_SIZE, nameTall } from '../labels';
import { stackNames } from '../nameStack';
import { applyShot, type Point, type Shot } from '../shot';
import { TABLES, type Table } from '../tables';
import {
	BAND_HIGH,
	BAND_LOW,
	BAND_ROWS,
	bandView,
	besideView,
	LONG_NAME,
	seatsFromLeft,
	spaceBeside,
	STRIP_ASPECT,
	TALL_MARGIN,
} from './strip';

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

// Screens a game goes centered on, in CSS pixels, with the game's width there, rim included, as the
// client gives it: about 60% of the screen, leaving each side at least 300 px, and no wider than
// 1200 px. The narrowest the client takes, 16:9 and 16:10 computers', a 21:9 one, a window resized
// short and wide, and a big one; and the same screens with a game only as wide as its column.
const CENTERED = [
	[1160, 720, 560],
	[1280, 720, 680],
	[1280, 800, 680],
	[1366, 768, 766],
	[1440, 900, 840],
	[1920, 1080, 1152],
	[2560, 1080, 1200],
	[1600, 500, 960],
	[2560, 1440, 1200],
] as const;
const SCREENS = [
	...CENTERED,
	...CENTERED.map(([width, height]) => [width, height, COLUMN] as const),
];

/**
 * The view beside a game `column` pixels wide on a screen `width` by `height`, and the share its
 * space takes.
 */
function beside(table: Table, width: number, height: number, column = COLUMN) {
	const space = spaceBeside(width, column);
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
			for (const [width, height, column] of SCREENS) {
				const { shot, aspect } = beside(table, width, height, column);
				const shown = seatsFromLeft(table).map((place) => {
					const seat = table.seats[place];
					if (!seat) throw new Error(`no seat ${place}`);
					return onScreen(shot, aspect, { x: seat.x, y: seat.height + 0.6, z: seat.z }).x;
				});
				expect(shown, `${width}×${height}, ${column}`).toEqual([...shown].sort((a, b) => a - b));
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
			for (const [width, height, column] of SCREENS) {
				const { shot, aspect, space } = beside(table, width, height, column);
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
					expect(feet.y, `${width}×${height}, ${column}`).toBeGreaterThan(-0.9);
					expect(name.y, `${width}×${height}, ${column}`).toBeLessThan(0.85);
					for (const side of [-1, 1]) {
						const edge = onScreen(shot, aspect, {
							x: seat.x + across.x * side * (BODY_RADIUS + 0.15),
							y: seat.height + 0.5,
							z: seat.z + across.z * side * (BODY_RADIUS + 0.15),
						});
						expect(edge.x, `${width}×${height}, ${column}`).toBeGreaterThan(-1);
						expect(edge.x, `${width}×${height}, ${column}`).toBeLessThan(right);
					}
				}
			}
		},
	);

	it.each(TABLES)('centers $id in the space left of the column', (table) => {
		for (const [width, height, column] of SCREENS) {
			const { shot, aspect, space } = beside(table, width, height, column);
			const xs = table.seats.map(
				(seat) => onScreen(shot, aspect, { x: seat.x, y: seat.height + 0.6, z: seat.z }).x,
			);
			// Where the outermost seats show, from 0 at the space's left edge to 1 at the column.
			const inSpace = (x: number): number => (x + 1) / (2 * space);
			const left = inSpace(Math.min(...xs));
			const right = inSpace(Math.max(...xs));
			expect(Math.abs(left - (1 - right)), `${width}×${height}, ${column}`).toBeLessThan(0.08);
		}
	});

	it.each(TABLES)('shows $id in its space as a screen of that space alone would', (table) => {
		for (const [width, height, column] of SCREENS) {
			const { shot, aspect, space } = beside(table, width, height, column);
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
		for (const [width, height, column] of SCREENS) {
			const { shot } = beside(table, width, height, column);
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

// Bands the client shrinks the strip to on phones, in CSS pixels: as wide as the screen less a side
// for the screen's buttons on each, and as tall as two of them, on phones in portrait and turned
// sideways; and bands of other shapes, a whole screen's width or shorter, which the view frames all
// the same, though the names over them may run out of their top.
const BANDS = [
	[240, 100],
	[270, 100],
	[292, 100],
	[724, 100],
	[592, 100],
	[390, 72],
	[360, 64],
	[844, 64],
] as const;

/**
 * How wide the names of a room of twelve are on the band, at its size, in the order they take the
 * seats, in CSS pixels: as a browser sets Ana, the player, Caro, Dani, Eli, Valentina, Federico, Gabriela,
 * Hugo, Inés, Juan Pablo and Karina, the longest about LONG_NAME.
 */
const ROOM_NAMES = [31, 35, 35, 35, 24, 58, 54, 53, 40, 32, LONG_NAME + 6, 43];

/** The band's view of `table` on a band `width` by `height`. */
function band(table: Table, width: number, height: number) {
	const aspect = width / height;
	return { shot: bandView(table)(aspect), aspect };
}

describe('bandView', () => {
	it.each(TABLES)(
		'frames everyone seated at $id, their arms out, across the band, and their faces in it',
		(table) => {
			const across = acrossOf(table);
			for (const [width, height] of BANDS) {
				const { shot, aspect } = band(table, width, height);
				const at = `${width}×${height}`;
				for (const seat of table.seats) {
					// Their face whole, to under the mouth, about 0.2 m over the seat.
					const face = onScreen(shot, aspect, { x: seat.x, y: seat.height + 0.2, z: seat.z });
					expect(face.y, at).toBeGreaterThanOrEqual(-1 - 1e-9);
					for (const side of [-1, 1]) {
						const reach = BODY_RADIUS + 0.15;
						const edge = onScreen(shot, aspect, {
							x: seat.x + across.x * side * reach,
							y: seat.height + 0.6,
							z: seat.z + across.z * side * reach,
						});
						expect(Math.abs(edge.x), at).toBeLessThan(1);
					}
				}
			}
		},
	);

	it.each(TABLES)(
		'leaves room on the band over everyone seated at $id for the names of a room of twelve, whole, none covering another',
		(table) => {
			for (const [width, height] of BANDS) {
				// A band shorter than the client lays out may run the names out of its top, and on one
				// narrower than a phone's in portrait, the longest are cut short to fit (nameStack.ts).
				if (height < 100 || width < 270) continue;
				const { shot, aspect } = band(table, width, height);
				// The player's own name doesn't show: theirs is the second seat.
				const tags = table.seats.flatMap((seat, key) => {
					if (key === 1) return [];
					const { x, y } = onScreen(shot, aspect, {
						x: seat.x,
						y: seat.height + NAME_HEIGHT,
						z: seat.z,
					});
					const named = ROOM_NAMES[key % ROOM_NAMES.length] ?? LONG_NAME;
					return [{ key, x: ((x + 1) / 2) * width, y: ((1 - y) / 2) * height, width: named }];
				});
				const placed = stackNames(tags, {
					left: 0,
					right: width,
					top: 0,
					height: nameTall(BAND_NAME_SIZE),
				});
				for (const tag of tags)
					expect(placed.get(tag.key)?.width, `${width}×${height}, ${tag.key}`).toBe(tag.width);
				const rows = Math.max(...[...placed.values()].map(({ raised }) => raised));
				expect(rows, `${width}×${height}`).toBeLessThan(BAND_ROWS * nameTall(BAND_NAME_SIZE));
			}
		},
	);

	it.each(TABLES)('shows those at $id as big as the band lets them', (table) => {
		const across = acrossOf(table);
		for (const [width, height] of BANDS) {
			const { shot, aspect } = band(table, width, height);
			// The room it leaves the names under its top, which it moves the picture down by.
			const room = -shot.shift[1];
			// How far toward the band's edges what it keeps in reaches, the furthest: one of them
			// touches an edge, the names' room under the top counting as the top, or the camera could
			// come closer.
			const reach = Math.max(
				...table.seats.flatMap((seat) => [
					...[BAND_LOW, BAND_HIGH].map(
						(y) =>
							Math.abs(
								onScreen(shot, aspect, { x: seat.x, y: seat.height + y, z: seat.z }).y + room,
							) /
							(1 - room),
					),
					...[-1, 1].map((side) =>
						Math.abs(
							onScreen(shot, aspect, {
								x: seat.x + across.x * side * TALL_MARGIN,
								y: shot.target.y,
								z: seat.z + across.z * side * TALL_MARGIN,
							}).x,
						),
					),
				]),
			);
			expect(reach, `${width}×${height}`).toBeCloseTo(1, 6);
		}
	});

	it.each(TABLES)('lists the seats of $id in the order the band shows them', (table) => {
		for (const [width, height] of BANDS) {
			const { shot, aspect } = band(table, width, height);
			const shown = seatsFromLeft(table).map((place) => {
				const seat = table.seats[place];
				if (!seat) throw new Error(`no seat ${place}`);
				return onScreen(shot, aspect, { x: seat.x, y: seat.height + 0.6, z: seat.z }).x;
			});
			expect(shown, `${width}×${height}`).toEqual([...shown].sort((a, b) => a - b));
		}
	});

	it.each(TABLES)(
		'looks at $id from the side and as high as its strip does, bending it no more',
		(table) => {
			for (const [width, height] of BANDS) {
				const { shot, aspect } = band(table, width, height);
				expect(shot.az).toBe(table.strip.az);
				expect(shot.el).toBe(table.strip.el);
				expect(shot.fov).toBeLessThanOrEqual(30);
				// As wide an angle across as the strip's own shot, or narrower.
				const wide = (fov: number, a: number) => Math.tan((fov * Math.PI) / 360) * a;
				expect(wide(shot.fov, aspect)).toBeLessThanOrEqual(
					wide(table.strip.fov, STRIP_ASPECT) + 1e-9,
				);
			}
		},
	);
});
