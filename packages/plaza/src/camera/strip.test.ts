import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { BODY_PROFILE, BODY_RADIUS, NAME_HEIGHT, SCALE } from '../avatars/body';
import type { Seat } from '../avatars/crowd';
import { BAND_NAME_SIZE, NAME_SIZE, nameTall } from '../labels';
import { TABLE } from '../layout';
import { stackNames } from '../nameStack';
import { applyShot, cameraPosition, type Point, type Shot } from '../shot';
import { TABLES, type Table } from '../tables';
import { boxView } from './box';
import { framedRun, framedSeats } from './framing';
import {
	BAND_HIGH,
	BAND_LOW,
	BAND_ROWS,
	bandView,
	columnView,
	LONG_NAME,
	overFoot,
	pitchOf,
	seatsFromLeft,
	STRIP_ASPECT,
	stripView,
	wideView,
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

/**
 * How wide a computer's column at the left of the screen is, in CSS pixels, as the client lays it:
 * at its narrowest, on a page as narrow as a Discord window on a laptop, and at its widest.
 */
const NARROW = 300;
const WIDE = 360;

/**
 * Columns at the left of a computer's screen, in CSS pixels: as wide as the client lays them, and as
 * tall as the screen, from the shortest page laid out as a computer's to a tall screen's.
 */
const COLUMNS = [NARROW, WIDE].flatMap((width) =>
	[520, 600, 720, 768, 800, 900, 1080, 1440].map((height) => [width, height] as const),
);

/** How many times bigger a big screen draws the interface: at 1920×1080, 2560×1440 and 3840×2160. */
const SCALES = [1.333, 1.777, 2.666];

/**
 * A big screen's column, in the interface's CSS pixels: the widest, on a page laid out at least
 * 1440×810, as tall as a screen of 16:9 and one of 16:10 lay it out.
 */
const BIG_COLUMNS = [
	[WIDE, 810],
	[WIDE, 900],
] as const;

/** The column's view of `seats` of `table`, all when left out, on a column `width` by `height`. */
function column(table: Table, width: number, height: number, seats: readonly Seat[] = table.seats) {
	const aspect = width / height;
	return { shot: columnView(table, seats, () => ({ height }))(aspect), aspect };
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

	it.each(TABLES)('lists the seats of $id in the order the column shows them', (table) => {
		for (const [width, height] of COLUMNS) {
			const { shot, aspect } = column(table, width, height);
			const shown = seatsFromLeft(table).map((place) => {
				const seat = table.seats[place];
				if (!seat) throw new Error(`no seat ${place}`);
				return onScreen(shot, aspect, { x: seat.x, y: seat.height + 0.6, z: seat.z }).x;
			});
			expect(shown, `${width}×${height}`).toEqual([...shown].sort((a, b) => a - b));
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

describe('columnView', () => {
	it.each(TABLES)('settles at $id on a column only a few pixels tall', (table) => {
		for (const height of [1, 20, 40, 64]) {
			const { shot } = column(table, NARROW, height);
			expect(Number.isFinite(shot.dist), `${height} px`).toBe(true);
		}
	});

	it.each(TABLES)(
		'frames everyone seated at $id whole, their names included, across the column',
		(table) => {
			const across = acrossOf(table);
			for (const [width, height] of COLUMNS) {
				const { shot, aspect } = column(table, width, height);
				const at = `${width}×${height}`;
				for (const seat of table.seats) {
					// Their feet, the foot of the name over them, which stands above it, and their sides.
					const feet = onScreen(shot, aspect, { x: seat.x, y: seat.height, z: seat.z });
					const name = onScreen(shot, aspect, {
						x: seat.x,
						y: seat.height + NAME_HEIGHT,
						z: seat.z,
					});
					expect(feet.y, at).toBeGreaterThan(-0.9);
					expect(name.y, at).toBeLessThan(0.85);
					for (const side of [-1, 1]) {
						const edge = onScreen(shot, aspect, {
							x: seat.x + across.x * side * (BODY_RADIUS + 0.15),
							y: seat.height + 0.5,
							z: seat.z + across.z * side * (BODY_RADIUS + 0.15),
						});
						expect(Math.abs(edge.x), at).toBeLessThan(1);
					}
				}
			}
		},
	);

	it.each(TABLES)('centers $id across the column', (table) => {
		for (const [width, height] of COLUMNS) {
			const { shot, aspect } = column(table, width, height);
			const xs = table.seats.map(
				(seat) => onScreen(shot, aspect, { x: seat.x, y: seat.height + 0.6, z: seat.z }).x,
			);
			expect(Math.abs(Math.min(...xs) + Math.max(...xs)), `${width}×${height}`).toBeLessThan(0.16);
		}
	});

	it.each(TABLES)('looks at $id from the side its strip does, higher', (table) => {
		for (const [width, height] of COLUMNS) {
			const { shot } = column(table, width, height);
			expect(shot.az).toBe(table.strip.az);
			expect(shot.el).toBeGreaterThan(table.strip.el + 10);
			expect(shot.el).toBeLessThan(45);
			expect(shot.fov).toBeLessThanOrEqual(30);
			expect(shot.shift).toEqual([0, 0]);
		}
	});

	it.each(TABLES)('shows $id’s top whole, its ends included, under those seated', (table) => {
		for (const [width, height] of COLUMNS) {
			const { shot, aspect } = column(table, width, height);
			const at = `${width}×${height}`;
			for (const { x, z, hx, hz, high, turn = 0 } of table.blockers) {
				for (const [sx, sz, y] of [
					[-1, -1, 0],
					[-1, 1, 0],
					[1, -1, 0],
					[1, 1, 0],
					[0, 0, high],
				] as const) {
					const dx = sx * hx;
					const dz = sz * hz;
					const point = onScreen(shot, aspect, {
						x: x + dx * Math.cos(turn) + dz * Math.sin(turn),
						y,
						z: z - dx * Math.sin(turn) + dz * Math.cos(turn),
					});
					expect(Math.abs(point.x), at).toBeLessThan(1);
					expect(Math.abs(point.y), at).toBeLessThan(1);
				}
			}
		}
	});

	it.each(TABLES)(
		'stands $id in the middle of the column, up and down, with room over it for the names',
		(table) => {
			for (const [width, height] of COLUMNS) {
				const { shot, aspect } = column(table, width, height);
				const at = `${width}×${height}`;
				// The highest name's foot with three rows of names over it, and the lowest of the seats'
				// feet and the ground under the table's ends.
				const names = Math.max(
					...table.seats.map(
						({ x, height: sat, z }) => onScreen(shot, aspect, { x, y: sat + NAME_HEIGHT, z }).y,
					),
				);
				const rows = (2 * (BAND_ROWS * nameTall(NAME_SIZE) + (BAND_ROWS - 1) * 2)) / height;
				const foot = Math.min(
					...table.seats.map(({ x, z }) => onScreen(shot, aspect, { x, y: 0, z }).y),
					...table.blockers.map(({ x, z }) => onScreen(shot, aspect, { x, y: 0, z }).y),
				);
				expect(names + rows, at).toBeLessThan(1);
				expect(Math.abs(names + rows + foot), at).toBeLessThan(0.1);
			}
		},
	);

	it.each(TABLES)('frames $id from further back on a taller column', (table) => {
		for (const width of [NARROW, WIDE]) {
			const short = column(table, width, 600).shot;
			const tall = column(table, width, 1440).shot;
			// The seats fill its width, which takes a smaller share of a taller column.
			expect(tall.dist).toBeGreaterThan(short.dist);
		}
	});

	it.each(TABLES)(
		'frames $id in a big screen’s column as at the interface’s own size, the names grown with it',
		(table) => {
			for (const scale of SCALES)
				for (const [width, height] of BIG_COLUMNS) {
					const own = column(table, width, height).shot;
					// The column and the names over the seats, in the canvas's pixels, that many times bigger.
					const big = columnView(table, table.seats, () => ({ height: height * scale, scale }))(
						width / height,
					);
					const at = `×${scale}, ${width}×${height}`;
					expect(big.dist, at).toBeCloseTo(own.dist, 9);
					expect(big.target.x, at).toBeCloseTo(own.target.x, 9);
					expect(big.target.y, at).toBeCloseTo(own.target.y, 9);
					expect(big.target.z, at).toBeCloseTo(own.target.z, 9);
					expect([big.az, big.el, big.fov, big.shift], at).toEqual([
						own.az,
						own.el,
						own.fov,
						own.shift,
					]);
				}
		},
	);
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

/**
 * How much of the strip's foot the table's panel covers on a phone, in CSS pixels: its rounded top,
 * a panel's radius over the strip, as the client lays it.
 */
const PANEL_TOP = 26;

/**
 * How much of the strip's top the buttons over it cover on a phone, in CSS pixels: the row of the
 * room's chip and the gear, whose place they take, 44 px round and 12 from the screen's top, as the
 * client lays it.
 */
const BUTTONS = 56;

/**
 * Strips along the top of a phone's screen, in CSS pixels, 30% of its height, the buttons over their
 * top and the table's panel over their foot: in portrait at 390×677, as Discord's on a phone, at
 * 390×844 and 360×640, and turned sideways at 844×390 and 932×430. And how high over their seats
 * those seated show from over the panel at the least, in metres, and up to how many seated the names
 * over them show whole. In portrait, where it looks from as high as the column, from low on their
 * bodies, about where the table's top hides them from (BAND_LOW). Turned sideways, the part over the
 * panel is shorter than any strip the table's shot is framed for, 91 px on a strip of 117: their
 * faces from under their mouths, as the strip shows them on its own, and the names of a few whole,
 * where on the whole strip those of ten were.
 */
const PANEL_STRIPS = [
	[390, 203, BAND_LOW, WHOLE_UP_TO],
	[390, 253, BAND_LOW, WHOLE_UP_TO],
	[360, 192, BAND_LOW, WHOLE_UP_TO],
	[844, 117, 0.3, 7],
	[932, 129, 0.3, 8],
] as const;

/**
 * A strip `width` wide as the client lays it on a phone, the buttons and the panel over it, laid out
 * `height` tall when given.
 */
const phoneStrip = (width: number, height?: number) => () => ({
	width,
	top: BUTTONS,
	foot: PANEL_TOP,
	...(height === undefined ? {} : { home: { width, height } }),
});

/** The strip's own shot of `seats` of `table` on a strip `width` wide, over the table's panel. */
const underPanel = (table: Table, seats: readonly Seat[], width: number) =>
	overFoot(stripView(table, seats), phoneStrip(width));

/** The wide strip's view of `seats` of `table` at it, on a phone's strip `width` by `height`. */
const atTable = (table: Table, seats: readonly Seat[], width: number, height: number) =>
	overFoot(wideView(table, seats, phoneStrip(width, height)), phoneStrip(width, height));

/**
 * How far before someone seated, in metres, along the strip's view, what a game puts on the table
 * stands: on the half of its top nearer its open side, as Trivia's buzzer before the middle seats.
 */
const ON_TOP = 1.1;

/**
 * How much of the top of the plaza's box over a sheet the row of the room's chip and the gear
 * covers, in CSS pixels: the row's 44, as the client lays it on a phone.
 */
const BOX_COVER = 44;

/** The least height of the plaza's box under that row, in CSS pixels, as the client keeps it. */
const BOX_LEAST = 120;

/**
 * The plaza's box over a sheet on a phone held upright, in CSS pixels: as wide as the screen less
 * its 12 px inset on each side, at 390 and 375 px, and from its least height, under the tallest
 * sheet, to what a short sheet leaves it.
 */
const BOXES = [366, 351].flatMap((width) =>
	Array.from({ length: 14 }, (_, i) => [width, BOX_COVER + BOX_LEAST + 40 * i] as const),
);

/** The box's view of `seats` of `table` in a box `height` px tall, under the row's cover. */
const boxed = (table: Table, seats: readonly Seat[], height: number) =>
	boxView(table, seats, () => ({ height, top: BOX_COVER }));

describe('overFoot', () => {
	const table = TABLES[0];
	if (!table) throw new Error('no table');

	it('shows what the view shows on a strip the shape of the part over the cover, in that part', () => {
		const view = stripView(table, party(table, 6));
		const points = table.seats.flatMap(({ x, height, z }) =>
			[BAND_LOW, 0.6, NAME_HEIGHT].map((y) => ({ x, y: height + y, z })),
		);
		for (const [width, height] of PANEL_STRIPS) {
			const share = PANEL_TOP / height;
			const shot = underPanel(table, party(table, 6), width)(width / height);
			const part = view(width / (height - PANEL_TOP));
			for (const point of points) {
				const there = onScreen(part, width / (height - PANEL_TOP), point);
				const here = onScreen(shot, width / height, point);
				// Across, as it was; up and down, squeezed into the part, from the strip's top.
				expect(here.x).toBeCloseTo(there.x, 9);
				expect(here.y).toBeCloseTo((1 - share) * there.y + share, 9);
			}
		}
	});

	it('works the part out for the shape it frames, as that many pixels of a strip as wide', () => {
		// As the player sits down, the camera frames the strip's shape while the picture still shrinks
		// to it from the whole screen: the part it keeps is the strip's.
		const view = stripView(table, party(table, 2));
		const foot = phoneStrip(390);
		for (const height of [203, 253, 677]) {
			const share = PANEL_TOP / height;
			const shot = overFoot(view, foot)(390 / height);
			expect(shot.shift[1]).toBeCloseTo(
				(1 - share) * view(390 / (height - PANEL_TOP)).shift[1] + share,
				12,
			);
		}
	});

	it('leaves the view as it is with nothing over its foot', () => {
		const view = stripView(table);
		const shot = overFoot(view, () => ({ width: 390 }))(390 / 253);
		expect(shot).toEqual(view(390 / 253));
	});

	it('leaves the view a part of the strip however much covers it', () => {
		const view = stripView(table);
		for (const pixels of [100, 253, 1000]) {
			const shot = overFoot(view, () => ({ foot: pixels, width: 390 }))(390 / 253);
			expect(Number.isFinite(shot.fov), `${pixels}`).toBe(true);
			expect(shot.fov, `${pixels}`).toBeLessThan(180);
		}
	});
});

describe('the views of a party at the table', () => {
	it.each(TABLES)(
		'frames every party at $id whole over the table’s panel on a phone’s strip, the names over them none covering another',
		(table) => {
			const across = acrossOf(table);
			const turn = (table.strip.az * Math.PI) / 180;
			for (let count = 1; count <= table.seats.length; count++) {
				const seats = party(table, count);
				for (const [width, height, from, whole] of PANEL_STRIPS) {
					const aspect = width / height;
					const shot = atTable(table, seats, width, height)(aspect);
					const at = `${count} seated, ${width}×${height}`;
					// The panel's top, from -1 at the strip's foot, and the foot of the buttons' row.
					const panel = -1 + (2 * PANEL_TOP) / height;
					const buttons = 1 - (2 * (BUTTONS + nameTall(NAME_SIZE))) / height;
					const portrait = aspect < STRIP_ASPECT;
					for (const seat of seats) {
						// From as low as the strip says, over the panel; and the foot of the name over them
						// in the strip, low enough for a row of names under the buttons in portrait.
						const low = onScreen(shot, aspect, { x: seat.x, y: seat.height + from, z: seat.z });
						const name = onScreen(shot, aspect, {
							x: seat.x,
							y: seat.height + NAME_HEIGHT,
							z: seat.z,
						});
						expect(low.y, at).toBeGreaterThan(panel);
						expect(name.y, at).toBeLessThan(portrait ? buttons + 1e-9 : 1);
						// In portrait, what a game puts on the table's top before them, over the panel too,
						// where its curved top is before them, as it is but at its ends.
						const ahead = {
							x: seat.x + Math.cos(turn) * ON_TOP,
							y: TABLE.top,
							z: seat.z + Math.sin(turn) * ON_TOP,
						};
						const round = Math.hypot(ahead.x - TABLE.centre.x, ahead.z - TABLE.centre.z);
						if (portrait && Math.abs(round - TABLE.radius) <= TABLE.half) {
							expect(onScreen(shot, aspect, ahead).y, at).toBeGreaterThan(panel);
						}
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
					// Each placed, none covering another, and whole up to as many as the strip says: past
					// that, cut short as little as lets them all show.
					for (const tag of tags) {
						const shown = placed.get(tag.key)?.width;
						expect(shown, at).toBeDefined();
						if (count <= whole) expect(shown, at).toBe(tag.width);
						else if (whole === WHOLE_UP_TO) expect(shows(shown, tag.width, count), at).toBe(true);
					}
				}
			}
		},
	);

	it.each(TABLES)(
		'looks at $id from as high as the column on a phone’s strip in portrait, and as the strip’s own shot turned sideways',
		(table) => {
			for (let count = 1; count <= table.seats.length; count++) {
				const seats = party(table, count);
				for (const [width, height] of PANEL_STRIPS) {
					const aspect = width / height;
					const shot = atTable(table, seats, width, height)(aspect);
					const at = `${count} seated, ${width}×${height}`;
					if (aspect < STRIP_ASPECT) {
						expect(shot.el, at).toBe(34);
						expect(pitchOf(aspect), at).toBe(1);
					} else {
						expect(shot, at).toEqual(underPanel(table, seats, width)(aspect));
						expect(pitchOf(aspect), at).toBe(0);
					}
				}
			}
			// From one to the other, it eases, never back.
			let last = pitchOf(1);
			for (let aspect = 1; aspect < 10; aspect *= 1.01) {
				expect(pitchOf(aspect)).toBeLessThanOrEqual(last);
				last = pitchOf(aspect);
			}
		},
	);

	it.each(TABLES)(
		'never jumps as the strip changes shape, with any party at $id, as it grows to the screen and back',
		(table) => {
			for (let count = 1; count <= table.seats.length; count++) {
				for (const [width, height] of [
					[390, 203],
					[844, 117],
				] as const) {
					const view = atTable(table, party(table, count), width, height);
					// From a phone's whole screen to a strip wider than a phone's turned sideways, a small
					// step at a time: as the host grows and shrinks for the round's moment.
					let last = view(0.4);
					for (let aspect = 0.4; aspect < 10; aspect *= 1.002) {
						const shot = view(aspect);
						const at = `${count} seated, ${width} wide, ${aspect.toFixed(3)}`;
						const p = cameraPosition(shot);
						const q = cameraPosition(last);
						expect(Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z), at).toBeLessThan(0.05 * shot.dist);
						expect(Math.abs(shot.el - last.el), at).toBeLessThan(0.2);
						expect(Math.abs(shot.shift[1] - last.shift[1]), at).toBeLessThan(0.01);
						last = shot;
					}
				}
			}
		},
	);

	it.each(TABLES)('frames every seat of $id as its own views do', (table) => {
		const all = party(table, table.seats.length);
		expect(all).toHaveLength(table.seats.length);
		for (const aspect of [390 / 253, 844 / 117, STRIP_ASPECT, 2.7, 7.24, 1.6, 0.5]) {
			expect(stripView(table, all)(aspect)).toEqual(stripView(table)(aspect));
			expect(bandView(table, all)(aspect)).toEqual(bandView(table)(aspect));
			expect(columnView(table, all)(aspect)).toEqual(columnView(table)(aspect));
		}
	});

	it.each(TABLES)('shows a party of four or six at $id as big as a table of six did', (table) => {
		for (const count of [4, 6]) {
			const seats = party(table, count);
			const px = (shot: Shot, width: number, height: number) =>
				pxPerMetre(table, shot, width, height);
			// The strip on a phone in portrait, and turned sideways; the band on a phone in portrait;
			// and in a computer's column at 1440×900: where a table of six showed them at 41, 44 and
			// 41 px a metre, and at 58 in the 300 px beside a game that the plaza had before its column.
			expect(px(stripView(table, seats)(390 / 253), 390, 253), `${count}`).toBeGreaterThan(41);
			expect(px(stripView(table, seats)(844 / 117), 844, 117), `${count}`).toBeGreaterThan(44);
			// On the band, six a metre apart, as the seats stand so that neighbours' arms clear each other,
			// show a little smaller, at 39.
			expect(px(bandView(table, seats)(2.7), 270, 100), `${count}`).toBeGreaterThan(
				count === 6 ? 39 : 41,
			);
			// Six in a row a metre apart, with room for an arm out at each end, are 6.2 m across: the
			// column's widest shows them as big as the 300 px beside a game did.
			expect(px(column(table, WIDE, 900, seats).shot, WIDE, 900), `${count}`).toBeGreaterThan(58);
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
		'frames every party at $id whole in the plaza’s box over a sheet, the names over them none covering another, nor going under the row over its top',
		(table) => {
			const across = acrossOf(table);
			for (let count = 1; count <= table.seats.length; count++) {
				const seats = party(table, count);
				for (const [width, height] of BOXES) {
					const aspect = width / height;
					const shot = boxed(table, seats, height)(aspect);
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
					// The names show under the row, as the plaza places them in the box.
					const tall = nameTall(NAME_SIZE);
					const placed = stackNames(tags, {
						left: 0,
						right: width,
						top: BOX_COVER,
						height: tall,
					});
					// Whole, every one, even in the box's least height under the tallest sheet, where the
					// view leaves them their three rows under the row over its top.
					for (const tag of tags) {
						const name = placed.get(tag.key);
						expect(name?.width, `${at}, ${tag.key}`).toBe(tag.width);
						expect((name?.y ?? 0) - tall, `${at}, ${tag.key}`).toBeGreaterThanOrEqual(
							BOX_COVER - 1e-6,
						);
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
		'frames every party at $id whole in the column, centered, the names over them none covering another',
		(table) => {
			const across = acrossOf(table);
			for (let count = 1; count <= table.seats.length; count++) {
				const seats = party(table, count);
				for (const [width, height] of COLUMNS) {
					const { shot, aspect } = column(table, width, height, seats);
					const at = `${count} seated, ${width}×${height}`;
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
							expect(Math.abs(edge.x), at).toBeLessThan(1);
						}
					}
					expect(Math.abs(Math.min(...xs) + Math.max(...xs)), at).toBeLessThan(0.16);
					// The names of those seated, the player's own left out, as the page sets them.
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
						expect(placed.get(tag.key)?.width, `${at}, ${tag.key}`).toBe(tag.width);
				}
			}
		},
	);

	it.each(TABLES)(
		'frames every party at $id whole in a big screen’s column, the names over them grown with the interface whole, none covering another',
		(table) => {
			for (const scale of SCALES)
				for (let count = 1; count <= table.seats.length; count++) {
					const seats = party(table, count);
					for (const [own, ownHeight] of BIG_COLUMNS) {
						// In the canvas's pixels.
						const width = own * scale;
						const height = ownHeight * scale;
						const aspect = width / height;
						const shot = columnView(table, seats, () => ({ height, scale }))(aspect);
						const at = `×${scale}, ${count} seated, ${width}×${height}`;
						for (const seat of seats) {
							const feet = onScreen(shot, aspect, { x: seat.x, y: seat.height, z: seat.z });
							const name = onScreen(shot, aspect, {
								x: seat.x,
								y: seat.height + NAME_HEIGHT,
								z: seat.z,
							});
							expect(feet.y, at).toBeGreaterThan(-0.9);
							expect(name.y, at).toBeLessThan(0.85);
						}
						// The names of those seated, the player's own left out, set that many times bigger, and
						// placed as the plaza places them: in the interface's own pixels.
						const tags = table.seats.slice(0, count).flatMap((seat, key) => {
							const named = (NAMES[key % NAMES.length] ?? 0) * scale;
							if (named === 0) return [];
							const { x, y } = onScreen(shot, aspect, {
								x: seat.x,
								y: seat.height + NAME_HEIGHT,
								z: seat.z,
							});
							return [{ key, x: ((x + 1) / 2) * width, y: ((1 - y) / 2) * height, width: named }];
						});
						const placed = stackNames(
							tags.map((tag) => ({
								...tag,
								x: tag.x / scale,
								y: tag.y / scale,
								width: tag.width / scale,
							})),
							{ left: 0, right: own, top: 0, height: nameTall(NAME_SIZE) },
						);
						for (const tag of tags) {
							const name = placed.get(tag.key);
							expect((name?.width ?? 0) * scale, `${at}, ${tag.key}`).toBeCloseTo(tag.width, 9);
							// Under the column's top, the highest row too.
							expect(
								((name?.y ?? 0) - nameTall(NAME_SIZE)) * scale,
								`${at}, ${tag.key}`,
							).toBeGreaterThanOrEqual(0);
						}
						// With room over the highest name's foot for three rows of them, grown.
						if (count === table.seats.length) {
							const highest = Math.min(...tags.map(({ y }) => y));
							const rows = BAND_ROWS * nameTall(NAME_SIZE) + (BAND_ROWS - 1) * 2;
							expect(highest, at).toBeGreaterThan(rows * scale);
						}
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
				const shot = boxed(table, table.seats, height)(width / height);
				for (const c of facesCovered(table, shot, width, height))
					covered.push(`box ${width}×${height}: ${c}`);
			}
			for (const [width, height] of BANDS) {
				const shot = bandView(table)(width / height);
				for (const c of facesCovered(table, shot, width, height))
					covered.push(`band ${width}×${height}: ${c}`);
			}
			for (const [width, height] of COLUMNS) {
				const { shot } = column(table, width, height);
				for (const c of facesCovered(table, shot, width, height))
					covered.push(`column ${width}×${height}: ${c}`);
			}
			expect(covered).toEqual([]);
		},
	);
});
