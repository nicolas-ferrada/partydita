import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { BODY_PROFILE, BODY_RADIUS, NAME_HEIGHT, SCALE } from '../avatars/body';
import type { Seat } from '../avatars/crowd';
import { BAND_NAME_SIZE, NAME_SIZE, nameTall } from '../labels';
import { stackNames } from '../nameStack';
import { applyShot, type Point, type Shot } from '../shot';
import { TABLES, type Table } from '../tables';
import { framedRun, framedSeats } from './framing';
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
	stripView,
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

/**
 * How many seated the band and the strip show the names of a room over whole. Past that, the
 * table's row has come so far round toward the camera at its ends that the band, deep enough for
 * its near ends and its far middle, shows them smaller, and the longest names are cut short to fit,
 * none covering another.
 */
const WHOLE_UP_TO = 10;

/**
 * Whether a name placed `placed` CSS pixels wide shows as it should with `count` seated: whole up
 * to WHOLE_UP_TO, and past that, at least half of it.
 */
const shows = (placed: number | undefined, width: number, count: number): boolean =>
	placed !== undefined && (count <= WHOLE_UP_TO ? placed === width : placed >= width / 2);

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
		'leaves room on the band over everyone seated at $id for the names of a room of twelve, none covering another',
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
					expect(
						shows(placed.get(tag.key)?.width, tag.width, table.seats.length),
						`${width}×${height}, ${tag.key}`,
					).toBe(true);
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

/**
 * The seats `table`'s views frame for a party of `count`, seated from its middle out as seats fill:
 * theirs, and its two middle ones.
 */
function party(table: Table, count: number): Seat[] {
	const held = new Set(table.seats.slice(0, count));
	return framedSeats(
		table,
		framedRun(table, (seat) => held.has(seat)),
	);
}

/**
 * How many pixels a metre across takes on a canvas `width` by `height` framed by `shot`, at the
 * seat in the middle of `table`'s row: the row curves toward the camera, and there those seated
 * show smallest.
 */
function pxPerMetre(table: Table, shot: Shot, width: number, height: number): number {
	const seat = table.seats[0];
	if (!seat) throw new Error('no seat');
	const across = acrossOf(table);
	const at = (side: number): number =>
		onScreen(shot, width / height, {
			x: seat.x + (across.x * side) / 2,
			y: 0.8,
			z: seat.z + (across.z * side) / 2,
		}).x;
	return ((at(1) - at(-1)) / 2) * width;
}

/**
 * The widths of the names of a room of twelve as the page sets them, in CSS pixels, in the order
 * they take the seats: Ana, the player, Caro, Dani, Eli, Valentina, Federico, Gabriela, Hugo, Inés,
 * Juan Pablo and Karina. The player's own doesn't show.
 */
const NAMES = [37, 0, 41, 41, 28, 69, 64, 63, 47, 38, 78, 51];

/**
 * Strips along the top of a screen, in CSS pixels: 30% of its height, on phones in portrait, and
 * turned sideways, the shortest, a tablet turned sideways, and the strip's own shape.
 */
const STRIPS = [
	[390, 253],
	[360, 192],
	[844, 117],
	[932, 129],
	[1024, 230],
	[1440, 400],
] as const;

/** The least height of the plaza's box over a sheet, in CSS pixels, as the client keeps it. */
const BOX_LEAST = 120;

/**
 * The plaza's box over a sheet on a phone held upright, in CSS pixels: as wide as the screen less
 * its 12 px inset on each side, at 390 and 375 px, and from its least height, under the tallest
 * sheet, to what a short sheet leaves it.
 */
const BOXES = [366, 351].flatMap((width) =>
	Array.from({ length: 14 }, (_, i) => [width, BOX_LEAST + 40 * i] as const),
);

describe('the views of a party at the table', () => {
	it.each(TABLES)('frames every seat of $id as its own views do', (table) => {
		const all = party(table, table.seats.length);
		expect(all).toHaveLength(table.seats.length);
		for (const aspect of [390 / 253, 844 / 117, STRIP_ASPECT, 2.7, 7.24, 1.6, 0.5]) {
			expect(stripView(table, all)(aspect)).toEqual(stripView(table)(aspect));
			expect(bandView(table, all)(aspect)).toEqual(bandView(table)(aspect));
			expect(besideView(table, () => 0.3, all)(aspect)).toEqual(
				besideView(table, () => 0.3)(aspect),
			);
		}
	});

	it.each(TABLES)('shows a party of four or six at $id as big as a table of six did', (table) => {
		const space = spaceBeside(1440, 840);
		for (const count of [4, 6]) {
			const seats = party(table, count);
			const px = (shot: Shot, width: number, height: number) =>
				pxPerMetre(table, shot, width, height);
			// The strip on a phone in portrait, and turned sideways; the band on a phone in portrait;
			// and beside a game at 1440×900, in its 300 px: where a table of six showed them at 41,
			// 44, 41 and 58 px a metre.
			expect(px(stripView(table, seats)(390 / 253), 390, 253), `${count}`).toBeGreaterThan(41);
			expect(px(stripView(table, seats)(844 / 117), 844, 117), `${count}`).toBeGreaterThan(44);
			expect(px(bandView(table, seats)(2.7), 270, 100), `${count}`).toBeGreaterThan(41);
			// Six in a row 0.86 m apart, with room for an arm out at each end, are 5.4 m across:
			// 300 px show them at 55, where six round a table were 1 m narrower. With room only for
			// their hands at rest, they'd show at 57: 58 would cut those hands off.
			expect(
				px(besideView(table, () => space, seats)(1440 / 900), 1440, 900),
				`${count}`,
			).toBeGreaterThan(count === 4 ? 58 : 54);
		}
	});

	it.each(TABLES)(
		'frames every party at $id whole on the strip, the names over them none covering another',
		(table) => {
			const across = acrossOf(table);
			for (let count = 1; count <= table.seats.length; count++) {
				const seats = party(table, count);
				for (const [width, height] of STRIPS) {
					const aspect = width / height;
					const shot = stripView(table, seats)(aspect);
					const at = `${count} seated, ${width}×${height}`;
					for (const seat of seats) {
						// Their faces from under their mouths, and the foot of the name over them.
						const face = onScreen(shot, aspect, { x: seat.x, y: seat.height + 0.3, z: seat.z });
						const name = onScreen(shot, aspect, {
							x: seat.x,
							y: seat.height + NAME_HEIGHT,
							z: seat.z,
						});
						expect(face.y, at).toBeGreaterThan(-1);
						expect(name.y, at).toBeLessThan(1);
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
					const tags = table.seats.slice(0, count).flatMap((seat, key) => {
						const named = NAMES[key % NAMES.length] ?? 0;
						if (named === 0) return [];
						const { x, y } = onScreen(shot, aspect, {
							x: seat.x,
							y: seat.height + NAME_HEIGHT,
							z: seat.z,
						});
						return [{ key, x: ((x + 1) / 2) * width, y: ((1 - y) / 2) * height, width: named }];
					});
					const placed = stackNames(tags, {
						left: 0,
						right: width,
						top: 0,
						height: nameTall(NAME_SIZE),
					});
					for (const tag of tags)
						expect(shows(placed.get(tag.key)?.width, tag.width, count), at).toBe(true);
				}
			}
		},
	);

	it.each(TABLES)(
		'frames every party at $id whole in the plaza’s box over a sheet, the names over them none covering another',
		(table) => {
			const across = acrossOf(table);
			for (let count = 1; count <= table.seats.length; count++) {
				const seats = party(table, count);
				for (const [width, height] of BOXES) {
					const aspect = width / height;
					const shot = stripView(table, seats)(aspect);
					const at = `${count} seated, ${width}×${height}`;
					for (const seat of seats) {
						const face = onScreen(shot, aspect, { x: seat.x, y: seat.height + 0.3, z: seat.z });
						const name = onScreen(shot, aspect, {
							x: seat.x,
							y: seat.height + NAME_HEIGHT,
							z: seat.z,
						});
						expect(face.y, at).toBeGreaterThan(-1);
						expect(name.y, at).toBeLessThan(1);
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
					// Everyone seated is a member, named: the player, who stands in the plaza, isn't there.
					const tags = table.seats.slice(0, count).map((seat, key) => {
						const named = NAMES[key % NAMES.length] || (NAMES[0] ?? 0);
						const { x, y } = onScreen(shot, aspect, {
							x: seat.x,
							y: seat.height + NAME_HEIGHT,
							z: seat.z,
						});
						return { key, x: ((x + 1) / 2) * width, y: ((1 - y) / 2) * height, width: named };
					});
					const placed = stackNames(tags, {
						left: 0,
						right: width,
						top: 0,
						height: nameTall(NAME_SIZE),
					});
					// As on the strip, whole up to WHOLE_UP_TO seated, and past that at least half; but in
					// the box's least height, under the tallest sheet, eleven and twelve names stack only
					// three rows high over them, and the longest are cut to about two fifths.
					for (const tag of tags) {
						const width = placed.get(tag.key)?.width;
						const fits =
							height > BOX_LEAST || count <= WHOLE_UP_TO
								? shows(width, tag.width, count)
								: width !== undefined && width >= tag.width / 3;
						expect(fits, at).toBe(true);
					}
				}
			}
		},
	);

	it.each(TABLES)(
		'frames every party at $id on the band, their names none covering another, as big as the band lets them',
		(table) => {
			const across = acrossOf(table);
			for (let count = 1; count < table.seats.length; count++) {
				const seats = party(table, count);
				for (const [width, height] of BANDS) {
					if (height < 100 || width < 270) continue;
					const aspect = width / height;
					const shot = bandView(table, seats)(aspect);
					const at = `${count} seated, ${width}×${height}`;
					const room = -shot.shift[1];
					const reach = Math.max(
						...seats.flatMap((seat) => [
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
					expect(reach, at).toBeCloseTo(1, 6);
					const tags = table.seats.slice(0, count).flatMap((seat, key) => {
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
						expect(shows(placed.get(tag.key)?.width, tag.width, count), at).toBe(true);
				}
			}
		},
	);

	it.each(TABLES)(
		'never jumps as the band changes shape, with any party at $id, as it grows to the screen and back',
		(table) => {
			for (let count = 1; count <= table.seats.length; count++) {
				const view = bandView(table, party(table, count));
				// From a phone's whole screen in portrait to a band wider than a phone's turned sideways,
				// a small step at a time: as the host grows and shrinks for the round's moment.
				let last = view(0.4);
				for (let aspect = 0.4; aspect < 8; aspect *= 1.002) {
					const shot = view(aspect);
					const at = `${count} seated, ${aspect.toFixed(3)}`;
					expect(Math.abs(Math.log(shot.dist / last.dist)), at).toBeLessThan(0.01);
					expect(Math.abs(shot.shift[1] - last.shift[1]), at).toBeLessThan(0.01);
					last = shot;
				}
			}
		},
	);

	it.each(TABLES)(
		'frames every party at $id whole beside a game, centered in the space left of its column',
		(table) => {
			const across = acrossOf(table);
			for (let count = 1; count < table.seats.length; count++) {
				const seats = party(table, count);
				for (const [width, height, column] of SCREENS) {
					const aspect = width / height;
					const space = spaceBeside(width, column);
					const shot = besideView(table, () => space, seats)(aspect);
					const at = `${count} seated, ${width}×${height}, ${column}`;
					const right = 2 * space - 1;
					const xs: number[] = [];
					for (const seat of seats) {
						const feet = onScreen(shot, aspect, { x: seat.x, y: seat.height, z: seat.z });
						const name = onScreen(shot, aspect, {
							x: seat.x,
							y: seat.height + NAME_HEIGHT,
							z: seat.z,
						});
						expect(feet.y, at).toBeGreaterThan(-0.9);
						expect(name.y, at).toBeLessThan(0.85);
						xs.push(onScreen(shot, aspect, { x: seat.x, y: seat.height + 0.6, z: seat.z }).x);
						for (const side of [-1, 1]) {
							const edge = onScreen(shot, aspect, {
								x: seat.x + across.x * side * (BODY_RADIUS + 0.15),
								y: seat.height + 0.5,
								z: seat.z + across.z * side * (BODY_RADIUS + 0.15),
							});
							expect(edge.x, at).toBeGreaterThan(-1);
							expect(edge.x, at).toBeLessThan(right);
						}
					}
					const inSpace = (x: number): number => (x + 1) / (2 * space);
					const left = inSpace(Math.min(...xs));
					const rightmost = inSpace(Math.max(...xs));
					expect(Math.abs(left - (1 - rightmost)), at).toBeLessThan(0.08);
				}
			}
		},
	);
});

/** A point on a screen, in CSS pixels from its top left corner. */
interface Pixel {
	readonly x: number;
	readonly y: number;
}

/** The convex outline of `points`, counterclockwise on the screen. */
function hull(points: readonly Pixel[]): Pixel[] {
	const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
	const cross = (o: Pixel, a: Pixel, b: Pixel): number =>
		(a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
	const half = (list: readonly Pixel[]): Pixel[] => {
		const out: Pixel[] = [];
		for (const p of list) {
			while (out.length >= 2 && cross(out[out.length - 2]!, out[out.length - 1]!, p) <= 0)
				out.pop();
			out.push(p);
		}
		out.pop();
		return out;
	};
	return [...half(sorted), ...half([...sorted].reverse())];
}

/** Whether `point` is inside the convex outline `shape`. */
function inside(shape: readonly Pixel[], point: Pixel): boolean {
	return shape.every((a, i) => {
		const b = shape[(i + 1) % shape.length]!;
		return (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x) > 0;
	});
}

/**
 * Which seats' faces, framed by `shot` on a screen `width` × `height`, anyone seated nearer the
 * camera covers: the middle of their eyes and the corners and foot of their mouth, turned to the
 * camera, against the outline of a nearer one's round body and of the tallest hat, a top hat.
 */
function facesCovered(table: Table, shot: Shot, width: number, height: number): string[] {
	const camera = new PerspectiveCamera();
	applyShot(camera, shot, width / height);
	const toPixels = (x: number, y: number, z: number): Pixel => {
		const p = new Vector3(x, y, z).project(camera);
		return { x: ((p.x + 1) / 2) * width, y: ((1 - p.y) / 2) * height };
	};
	const eye = camera.position;
	const away = (seat: Seat): number => Math.hypot(seat.x - eye.x, seat.z - eye.z);
	const covered: string[] = [];
	table.seats.forEach((seat, s) => {
		const ahead = { x: (eye.x - seat.x) / away(seat), z: (eye.z - seat.z) / away(seat) };
		const side = { x: -ahead.z, z: ahead.x };
		const face = (
			[
				[-0.115, 0.43, 0.27],
				[0.115, 0.43, 0.27],
				[-0.065, 0.31, 0.3],
				[0.065, 0.31, 0.3],
				[0, 0.26, 0.3],
			] as const
		).map(([across, up, forward]) =>
			toPixels(
				seat.x + (side.x * across + ahead.x * forward) * SCALE,
				seat.height + up * SCALE,
				seat.z + (side.z * across + ahead.z * forward) * SCALE,
			),
		);
		table.seats.forEach((other, o) => {
			if (o === s || away(other) >= away(seat)) return;
			const ring = (radius: number, y: number): Pixel[] =>
				Array.from({ length: 32 }, (_, i) => (i / 32) * 2 * Math.PI).map((a) =>
					toPixels(
						other.x + Math.cos(a) * radius,
						other.height + y,
						other.z + Math.sin(a) * radius,
					),
				);
			const shapes = [
				hull(BODY_PROFILE.flatMap(([radius, y]) => ring(radius * SCALE, y * SCALE))),
				hull([0.615, 0.645].flatMap((y) => ring(0.3 * SCALE, y * SCALE))),
				hull([0.64, 0.98].flatMap((y) => ring(0.205 * SCALE, y * SCALE))),
			];
			if (face.some((point) => shapes.some((shape) => inside(shape, point))))
				covered.push(`seat ${s} by seat ${o}`);
		});
	});
	return covered;
}

describe('the views of a full table', () => {
	it.each(TABLES)(
		'show every face at $id, none covered by anyone seated nearer the camera',
		(table) => {
			const covered: string[] = [];
			for (const [width, height] of STRIPS) {
				const shot = stripView(table)(width / height);
				for (const c of facesCovered(table, shot, width, height))
					covered.push(`strip ${width}×${height}: ${c}`);
			}
			for (const [width, height] of BOXES) {
				const shot = stripView(table)(width / height);
				for (const c of facesCovered(table, shot, width, height))
					covered.push(`box ${width}×${height}: ${c}`);
			}
			for (const [width, height] of BANDS) {
				const shot = bandView(table)(width / height);
				for (const c of facesCovered(table, shot, width, height))
					covered.push(`band ${width}×${height}: ${c}`);
			}
			for (const [width, height, column] of SCREENS) {
				const { shot } = beside(table, width, height, column);
				for (const c of facesCovered(table, shot, width, height))
					covered.push(`beside ${width}×${height}, ${column}: ${c}`);
			}
			expect(covered).toEqual([]);
		},
	);
});
