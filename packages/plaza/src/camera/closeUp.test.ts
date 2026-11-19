import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_START } from '../avatars/avatars';
import { BODY_PROFILE, NAME_HEIGHT, SCALE } from '../avatars/body';
import { createCrowd, LIFT, type Seat } from '../avatars/crowd';
import { PLAYER } from '../avatars/design';
import { blendAt, facing } from '../blend';
import { createPlazaGrid, groundHeight } from '../nav/walkable';
import { NAME_SIZE, nameTall } from '../labels';
import { PROPS } from '../layout';
import { createRandom } from '../random';
import { applyShot, cameraPosition, type Point, type Shot } from '../shot';
import type { StuntMove } from '../stunts/list';
import { BLOWN, restStunt, stuntLength, stuntPose, type Place } from '../stunts/motion';
import { tableOf, TABLES, type Table } from '../tables';
import { createTableVisit } from '../tableVisit';
import { closeUpFacing, closeUpSees, closeUpView, inTheWay, RAISE, stepsAside } from './closeUp';
import { createDirector, type View } from './director';
import { framedRun, framedSeats } from './framing';
import { bandView, columnView, overFoot, wideView } from './strip';

const DT = 1 / 60;

/** The plaza's host, in CSS pixels. */
interface Size {
	readonly w: number;
	readonly h: number;
}
const TABLE = tableOf('games');
const GAIT = { speed: 2.6, cadence: 13 };

/** Where `point` shows on a canvas of `aspect` framed by `shot`, from -1 to 1 each way. */
function onScreen(shot: Shot, aspect: number, point: Point): { x: number; y: number } {
	const camera = new PerspectiveCamera();
	applyShot(camera, shot, aspect);
	const { x, y } = new Vector3(point.x, point.y, point.z).project(camera);
	return { x, y };
}

/** Whether `point` is before the camera framed by `shot`, rather than behind it. */
function ahead(shot: Shot, aspect: number, point: Point): boolean {
	const camera = new PerspectiveCamera();
	applyShot(camera, shot, aspect);
	return new Vector3(point.x, point.y, point.z).applyMatrix4(camera.matrixWorldInverse).z < 0;
}

/** A point on the screen, in CSS pixels from its top left corner. */
interface Pixel {
	readonly x: number;
	readonly y: number;
}

/** Where (x, y, z) shows on a screen `width` × `height` CSS pixels framed by `shot`. */
function pixelsOf(shot: Shot, width: number, height: number) {
	const camera = new PerspectiveCamera();
	applyShot(camera, shot, width / height);
	return (x: number, y: number, z: number): Pixel => {
		const p = new Vector3(x, y, z).project(camera);
		return { x: ((p.x + 1) / 2) * width, y: ((1 - p.y) / 2) * height };
	};
}

/**
 * Where the face of whoever stands at `at`, on the ground with how high they're lifted, is, as they
 * turn to the camera framed by `shot`: the middle of each eye, and the corners and the foot of their
 * mouth, where the avatar's parts draw them.
 */
function faceAt(shot: Shot, at: Point): Point[] {
	const camera = cameraPosition(shot);
	const length = Math.hypot(camera.x - at.x, camera.z - at.z);
	const ahead = { x: (camera.x - at.x) / length, z: (camera.z - at.z) / length };
	const side = { x: -ahead.z, z: ahead.x };
	return (
		[
			[-0.115, 0.43, 0.27],
			[0.115, 0.43, 0.27],
			[-0.065, 0.31, 0.3],
			[0.065, 0.31, 0.3],
			[0, 0.26, 0.3],
		] as const
	).map(([across, up, forward]) => ({
		x: at.x + (side.x * across + ahead.x * forward) * SCALE,
		y: at.y + up * SCALE,
		z: at.z + (side.z * across + ahead.z * forward) * SCALE,
	}));
}

/** Where their face shows on a screen `width` × `height` CSS pixels framed by `shot`. */
function facePoints(shot: Shot, width: number, height: number, at: Point): Pixel[] {
	const toPixels = pixelsOf(shot, width, height);
	return faceAt(shot, at).map(({ x, y, z }) => toPixels(x, y, z));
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
	return (
		shape.length > 2 &&
		shape.every((a, i) => {
			const b = shape[(i + 1) % shape.length]!;
			return (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x) > 0;
		})
	);
}

/**
 * How someone seated at `at` shows on a screen `width` × `height` CSS pixels framed by `shot`, as
 * the convex outlines of what they take up: their round body, and over it the tallest hat anyone
 * wears, a top hat, its brim and its crown, as the avatar's parts draw it.
 */
function silhouette(shot: Shot, width: number, height: number, at: Point): Pixel[][] {
	const toPixels = pixelsOf(shot, width, height);
	// Of what's before the camera only: what's behind it shows nowhere.
	const ring = (radius: number, y: number): Pixel[] =>
		Array.from({ length: 32 }, (_, i) => (i / 32) * 2 * Math.PI).flatMap((a) => {
			const point = { x: at.x + Math.cos(a) * radius, y: at.y + y, z: at.z + Math.sin(a) * radius };
			return ahead(shot, width / height, point) ? [toPixels(point.x, point.y, point.z)] : [];
		});
	return [
		hull(BODY_PROFILE.flatMap(([radius, y]) => ring(radius * SCALE, y * SCALE))),
		hull([0.615, 0.645].flatMap((y) => ring(0.3 * SCALE, y * SCALE))),
		hull([0.64, 0.98].flatMap((y) => ring(0.205 * SCALE, y * SCALE))),
	];
}

/** Screens the moment takes whole, in CSS pixels. */
const SCREENS = [
	['a phone in portrait', 390, 844],
	['a phone turned sideways', 844, 390],
	['a Discord window on a laptop', 1000, 600],
	['a 16:10 PC', 1440, 900],
	['a 16:9 PC', 1920, 1080],
] as const;

/** How high the crown of the tallest hat anyone wears, a top hat, stands over their feet, in metres. */
const HAT_TOP = 0.98 * SCALE;

/**
 * Where `seat`'s body shows across a screen of `aspect` framed by `shot`, from its left to its
 * right, `lift` metres over its seat, of what's before the camera: what's behind it shows nowhere.
 */
function bodyAcross(shot: Shot, aspect: number, seat: Seat, lift = 0): [number, number] | null {
	const xs = BODY_PROFILE.flatMap(([radius, y]) =>
		Array.from({ length: 32 }, (_, i) => (i / 32) * 2 * Math.PI).flatMap((a) => {
			const point = {
				x: seat.x + Math.cos(a) * radius * SCALE,
				y: seat.height + lift + y * SCALE,
				z: seat.z + Math.sin(a) * radius * SCALE,
			};
			return ahead(shot, aspect, point) ? [onScreen(shot, aspect, point).x] : [];
		}),
	);
	return xs.length === 0 ? null : [Math.min(...xs), Math.max(...xs)];
}

/**
 * How much of `seat`'s body shows across a screen of `aspect` framed by `shot`, as a share of how
 * wide it shows: none when it's wholly off the screen's sides, 1 when wholly within them.
 */
function shareShown(shot: Shot, aspect: number, seat: Seat): number {
	const across = bodyAcross(shot, aspect, seat);
	if (!across) return 0;
	const [left, right] = across;
	return Math.max(0, Math.min(1, right) - Math.max(-1, left)) / (right - left);
}

/** The two seats nearest `seat` among `table`'s others: those beside it. */
const besideOf = (table: Table, seat: Seat): Seat[] =>
	table.seats
		.filter((other) => other !== seat)
		.sort((a, b) => Math.hypot(a.x - seat.x, a.z - seat.z) - Math.hypot(b.x - seat.x, b.z - seat.z))
		.slice(0, 2);

describe('closeUpView', () => {
	it.each(SCREENS)(
		'frames someone seated at the table whole, their hat and their name included, their face over the lower third, on %s',
		(_, width, height) => {
			const aspect = width / height;
			for (const seat of TABLE.seats) {
				// Risen in their seat, as they stand out.
				const at = { x: seat.x, y: seat.height + LIFT, z: seat.z };
				const shot = closeUpView(TABLE, () => at)(aspect);
				// In the middle across, where it aims at 65% of the picture's height.
				expect(onScreen(shot, aspect, { ...at, y: at.y + 0.5 }).x).toBeCloseTo(0, 5);
				expect(onScreen(shot, aspect, shot.target).y).toBeCloseTo(RAISE, 5);
				// Their face over the lower third, where the words go.
				for (const point of faceAt(shot, at))
					expect(onScreen(shot, aspect, point).y).toBeGreaterThan(-1 / 3);
				// The crown of a top hat under the top, and over it the name over them whole, its foot as
				// high over them as it hangs (labels place it), and its text over that.
				const name = onScreen(shot, aspect, { ...at, y: at.y + NAME_HEIGHT }).y;
				expect(onScreen(shot, aspect, { ...at, y: at.y + HAT_TOP }).y).toBeLessThan(name);
				expect(name + (2 * nameTall(NAME_SIZE)) / height).toBeLessThan(1);
				// As wide as they are with an arm out, across the camera's view.
				const across = {
					x: Math.sin((shot.az * Math.PI) / 180),
					z: -Math.cos((shot.az * Math.PI) / 180),
				};
				for (const side of [-0.75, 0.75]) {
					const edge = { x: at.x + across.x * side, y: at.y + 0.5, z: at.z + across.z * side };
					expect(Math.abs(onScreen(shot, aspect, edge).x)).toBeLessThan(1);
				}
			}
		},
	);

	it.each(SCREENS)(
		'shows those seated beside them apart from them, at every seat of the full table, on %s',
		(_, width, height) => {
			const aspect = width / height;
			const merged: string[] = [];
			for (const table of TABLES)
				table.seats.forEach((seat, s) => {
					const at = { x: seat.x, y: seat.height + LIFT, z: seat.z };
					const shot = closeUpView(table, () => at)(aspect);
					const [left = 0, right = 0] = bodyAcross(shot, aspect, seat, LIFT) ?? [];
					// Neither of those beside them reaches into their body across the picture: at its sides,
					// a gap between, rather than before or behind them.
					for (const other of besideOf(table, seat)) {
						const across = bodyAcross(shot, aspect, other);
						if (across && across[1] > left && across[0] < right)
							merged.push(`${table.id}, seat ${s}, with seat ${table.seats.indexOf(other)}`);
					}
				});
			expect(merged).toEqual([]);
		},
	);

	it('shows those seated beside them no more than a sliver at its sides on a phone in portrait, at every seat of the full table', () => {
		// There the screen's width frames them, as wide as they are with their arms out.
		const aspect = 390 / 844;
		const shown: string[] = [];
		for (const table of TABLES)
			table.seats.forEach((seat, s) => {
				const at = { x: seat.x, y: seat.height + LIFT, z: seat.z };
				const shot = closeUpView(table, () => at)(aspect);
				table.seats.forEach((other, o) => {
					const share = o === s ? 0 : shareShown(shot, aspect, other);
					if (share > 0.3)
						shown.push(`${table.id}, seat ${s}: ${Math.round(share * 100)}% of seat ${o}`);
				});
			});
		expect(shown).toEqual([]);
	});

	// The moment takes the whole screen, grown from the strip on top on a phone, and from the column
	// at the left on a computer, so it's framed for the screens themselves.
	it.each([
		['a phone in portrait', 390, 844],
		['a phone turned sideways', 844, 390],
		['a 16:10 PC', 1440, 900],
		['a 16:9 PC', 1920, 1080],
	] as const)(
		'shows the face of whom it is about with nobody seated before them over it, nor anything standing at the table, at every seat of every table, full, on %s',
		(_, width, height) => {
			const covered: string[] = [];
			for (const table of TABLES) {
				table.seats.forEach((seat, s) => {
					// They stand out as it moves in on them, risen in their seat and turned to the camera.
					const at = { x: seat.x, y: seat.height + LIFT, z: seat.z };
					const shot = closeUpView(table, () => at)(width / height);
					const camera = cameraPosition(shot);
					const away = (p: Point): number => Math.hypot(p.x - camera.x, p.z - camera.z);
					const face = facePoints(shot, width, height, at);
					table.seats.forEach((other, o) => {
						if (o === s) return;
						const where = { x: other.x, y: other.height, z: other.z };
						// Further back, their body is behind them, and the close-up shows no name but theirs.
						if (away(where) >= away(at)) return;
						const hiding = face.filter((point) =>
							silhouette(shot, width, height, where).some((shape) => inside(shape, point)),
						);
						if (hiding.length) covered.push(`${table.id}, seat ${s}, by seat ${o}`);
					});
					// Nor what stands at the table: its top, what stands on it, a post. Every centimetre of
					// the line from the camera to each point of their face stays out of each.
					for (const point of faceAt(shot, at)) {
						const steps = Math.ceil(
							Math.hypot(point.x - camera.x, point.y - camera.y, point.z - camera.z) * 100,
						);
						for (let k = 0; k < steps; k++) {
							const t = k / steps;
							const x = camera.x + (point.x - camera.x) * t;
							const y = camera.y + (point.y - camera.y) * t;
							const z = camera.z + (point.z - camera.z) * t;
							// In each box's own frame, where it isn't turned.
							const b = table.blockers.findIndex(({ x: bx, z: bz, hx, hz, high, turn = 0 }) => {
								const across = (x - bx) * Math.cos(turn) - (z - bz) * Math.sin(turn);
								const along = (x - bx) * Math.sin(turn) + (z - bz) * Math.cos(turn);
								return y < high && Math.abs(across) < hx && Math.abs(along) < hz;
							});
							if (b >= 0) {
								covered.push(`${table.id}, seat ${s}, by what stands at it, ${b}`);
								break;
							}
						}
					}
				});
			}
			expect(covered).toEqual([]);
		},
	);

	it('follows them as they move, holds where they were last once they go, and with nobody, the table', () => {
		let at: Point | null = null;
		const view = closeUpView(TABLE, () => at);
		// On a phone in portrait, where it aims at their middle.
		const aimedAt = (): Point => view(390 / 844).target;
		expect(aimedAt()).toEqual({ x: TABLE.strip.target.x, y: 0.8, z: TABLE.strip.target.z });
		at = { x: -6, y: 0.5, z: -1 };
		expect(aimedAt()).toEqual({ x: -6, y: 1.3, z: -1 });
		at = null;
		expect(aimedAt()).toEqual({ x: -6, y: 1.3, z: -1 });
	});

	it('reads what stands at the table turned as it stands, along the curve of its top', () => {
		// Alone at a table, a long board beside the line to their face, turned to run along it.
		const seat = { x: 0, z: 0, facing: 0, height: 0 };
		const board = { x: 0.4, z: 1.2, hx: 1, hz: 0.05, high: 1.5 };
		const alone = { ...TABLE, seats: [seat], strip: { ...TABLE.strip, az: 90 } };
		const along = closeUpView({ ...alone, blockers: [{ ...board, turn: Math.PI / 2 }] }, () => ({
			...seat,
			y: 0,
		}))(1.6);
		expect(along).toMatchObject({ az: 90, el: 10 });
		// Across the line, the same board is in the way.
		const across = closeUpView({ ...alone, blockers: [board] }, () => ({ ...seat, y: 0 }))(1.6);
		expect(across.az !== 90 || across.el !== 10).toBe(true);
	});

	it('keeps the angles it looks from where they were first found, as they move to another seat', () => {
		const angles = (seat: { x: number; z: number }) =>
			closeUpView(TABLE, () => ({ x: seat.x, y: 0, z: seat.z }))(1.6);
		// The best framed seat, and one it looks at from elsewhere: square on to the row round the
		// table's side, and turned or risen there round those seated nearer the camera.
		const [middle] = TABLE.seats;
		const turned = TABLE.seats.at(-1);
		if (!middle || !turned) throw new Error('no seat');
		const { az, el } = angles(middle);
		expect(angles(turned).az !== az || angles(turned).el !== el).toBe(true);
		let at: Point = { x: turned.x, y: 0, z: turned.z };
		const view = closeUpView(TABLE, () => at);
		const first = view(1.6);
		at = { x: middle.x, y: 0, z: middle.z };
		expect(view(1.6)).toMatchObject({ az: first.az, el: first.el });
	});
});

describe('closeUpFacing', () => {
	it('faces whoever sits at each seat, or stands by the table, toward the close-up on them', () => {
		for (const table of TABLES) {
			const spots = [
				...table.seats.map((s) => ({ x: s.x, y: s.height, z: s.z })),
				{ x: table.strip.target.x, y: 0, z: table.strip.target.z },
			];
			for (const at of spots) {
				const { az } = closeUpView(table, () => at)(16 / 9);
				const a = (az * Math.PI) / 180;
				const facing = closeUpFacing(table, at);
				// The way they face is the way to the camera, which stands at that side of them.
				expect(Math.sin(facing)).toBeCloseTo(Math.cos(a), 9);
				expect(Math.cos(facing)).toBeCloseTo(Math.sin(a), 9);
			}
		}
	});
});

describe('closeUpSees', () => {
	it('tells whether a tree, a palm or a post stands between them and the close-up, on any screen', () => {
		// The palm south of the fountain, at (7.4, 8.6).
		const palm = PROPS.find((prop) => prop.kind === 'palm' && prop.at.z > 8 && prop.at.z < 9);
		expect(palm?.at).toEqual({ x: 7.4, z: 8.6 });
		const at = { x: 7.4, z: 5 };
		// Looked at from its side, past it, as far back as a phone in portrait stands: not seen.
		expect(closeUpSees(at, 0)).toBe(false);
		expect(closeUpSees({ x: 7.9, z: 5 }, 0)).toBe(false);
		// From elsewhere, or from its side a step or so off its line: seen.
		expect(closeUpSees(at, Math.PI / 2)).toBe(true);
		expect(closeUpSees(at, Math.PI)).toBe(true);
		expect(closeUpSees({ x: 6.2, z: 5 }, 0)).toBe(true);
		// Further from it than the close-up ever stands back: seen.
		expect(closeUpSees({ x: 7.4, z: 1.5 }, 0)).toBe(true);
		// What stands lower than the line to a face, as a pot or a bench, hides nothing.
		const bench = PROPS.find((prop) => prop.kind === 'bench' && prop.at.x > 9);
		expect(bench).toBeDefined();
		if (bench) expect(closeUpSees({ x: bench.at.x + 2, z: bench.at.z }, -Math.PI / 2)).toBe(true);
	});
});

describe('inTheWay', () => {
	it('tells who stands before them, between them and the camera, from who stands beside or behind', () => {
		const at = { x: 1, z: 1 };
		const eye = { x: 1, z: 3 };
		// Before them, toward the camera, a step or half a body, as between their seat and the table:
		// in the way, a little to the side or not.
		expect(inTheWay(at, { x: 1, z: 2 }, eye)).toBe(true);
		expect(inTheWay(at, { x: 1.6, z: 1.8 }, eye)).toBe(true);
		expect(inTheWay(at, { x: 1.4, z: 1.2 }, eye)).toBe(true);
		// Beside them, or behind them: not.
		expect(inTheWay(at, { x: 2, z: 1 }, eye)).toBe(false);
		expect(inTheWay(at, { x: 1, z: 0 }, eye)).toBe(false);
		// The same, whichever way the camera looks from.
		expect(inTheWay(at, { x: 2, z: 1 }, { x: 3, z: 1 })).toBe(true);
		expect(inTheWay(at, { x: 1, z: 2 }, { x: 3, z: 1 })).toBe(false);
	});
});

describe('stepsAside', () => {
	// Whom the close-up is on, standing by a table, and the camera in close on them.
	const ON = 7;
	const spot = { x: 1, z: 1 };
	const eye = { x: 1, z: 3 };
	const standing = (id: number, x: number, z: number) => ({ id, x, z, sit: blendAt(0) });
	const seated = (id: number, x: number, z: number) => ({ id, x, z, sit: blendAt(1) });
	/** Every stunt, a launch to each of its spots. */
	const EVERY: readonly StuntMove[] = [
		{ stunt: 'launched', to: 'fountain' },
		{ stunt: 'launched', to: 'rim' },
		{ stunt: 'blownBack' },
		{ stunt: 'scorched' },
		{ stunt: 'floated' },
		{ stunt: 'dizzy' },
		{ stunt: 'pie' },
		{ stunt: 'crickets' },
		{ stunt: 'tomatoes' },
		{ stunt: 'watermelon' },
	];
	/** Where whom it's on is drawn, `t` seconds into `move`, from their spot, facing `toward`. */
	const drawnAt = (move: StuntMove, t: number, toward: number): Point => {
		const place: Place = { x: spot.x, y: 0, z: spot.z, facing: toward };
		const pose = stuntPose(move, t, { from: place, now: place, ground: 0 }, restStunt());
		return { x: spot.x + pose.x, y: pose.y, z: spot.z + pose.z };
	};
	// Turned to the camera, as they are while it's in close, and a little off it either way.
	const toCamera = facing(spot.x, spot.z, eye.x, eye.z);
	const FACINGS = [toCamera - 0.35, toCamera, toCamera + 0.35];
	// Lying where the blast threw them, away from the camera.
	const blown = drawnAt({ stunt: 'blownBack' }, BLOWN.fall + BLOWN.lie / 2, toCamera);

	it('never sets aside whom it is on, wherever a stunt draws them off their own spot', () => {
		// Where they're drawn, their own spot can stand before them, between them and the camera.
		expect(inTheWay(blown, spot, eye)).toBe(true);
		// The stunts that set them aside at any moment, facing any way.
		const aside = EVERY.filter((move) =>
			FACINGS.some((toward) => {
				for (let t = 0; t < stuntLength(move); t += 0.05)
					if (stepsAside(ON, drawnAt(move, t, toward), standing(ON, spot.x, spot.z), eye))
						return true;
				return false;
			}),
		);
		expect(aside).toEqual([]);
	});

	it('sets aside whoever else stands before where they are drawn, and nobody seated', () => {
		// Where they stand, as without a stunt: before them, toward the camera, and not beside or behind.
		expect(stepsAside(ON, spot, standing(3, 1, 2), eye)).toBe(true);
		expect(stepsAside(ON, spot, standing(3, 2, 1), eye)).toBe(false);
		expect(stepsAside(ON, spot, standing(3, 1, 0), eye)).toBe(false);
		// Blown back: before where they lie, toward the camera, and between there and their own spot.
		expect(stepsAside(ON, blown, standing(3, 1.2, 1.4), eye)).toBe(true);
		expect(stepsAside(ON, blown, standing(3, 1, 0.7), eye)).toBe(true);
		expect(stepsAside(ON, blown, standing(3, 2, blown.z), eye)).toBe(false);
		expect(stepsAside(ON, blown, standing(3, 1, 0), eye)).toBe(false);
		// Seated, before them or not: never.
		expect(stepsAside(ON, spot, seated(3, 1, 2), eye)).toBe(false);
		expect(stepsAside(ON, blown, seated(3, 1, 0.7), eye)).toBe(false);
	});
});

/** The layout's easing, CSS's cubic-bezier(0.3, 0, 0.15, 1): how far along it is at `t`, 0 to 1. */
function layoutEase(t: number): number {
	const curve = (u: number, a: number, b: number): number =>
		3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
	let low = 0;
	let high = 1;
	for (let i = 0; i < 40; i++) {
		const mid = (low + high) / 2;
		if (curve(mid, 0.3, 0.15) < t) low = mid;
		else high = mid;
	}
	return curve((low + high) / 2, 0, 1);
}

/** How long the client's layout takes to grow the strip to the whole screen and back, in seconds. */
const LAYOUT_TIME = 0.7;

const gap = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// The moment as the plaza plays it: at the table, the camera moves in on someone seated there while
// the client grows the strip to the whole screen, holds, and moves back out as it shrinks back.
// At every seat, since the camera turns around whom it moves in on, further at some than at others;
// and from the strip of the two of them, near, and of a full table, far.
describe.each(
	TABLE.seats.flatMap((_, place) => [
		[place, 'the two of them'],
		[place, 'every seat taken'],
	]),
)(
	'the close-up on seat %i handed to the director, with %s, the host growing and shrinking',
	(place, party) => {
		it.each([
			['a phone in portrait', 390, 844, 'wide', 0],
			['a phone in portrait, with the band', 390, 844, 'band', 0],
			['a small phone, with the band', 360, 640, 'band', 0],
			['a wide window with the strip on top', 1440, 900, 'wide', 0],
			['a 16:10 computer, with the column', 1280, 800, 'column', 0],
			['a 16:9 computer, with the column', 1366, 768, 'column', 0],
			['a big 16:9 computer, with the column', 1920, 1080, 'column', 0],
			['a Discord window on a laptop, with the column', 1000, 600, 'column', 0],
			// The table's panel over the strip's foot, its rounded top, 26 px as the client lays it.
			['a phone in portrait, under the panel', 390, 844, 'wide', 26],
			['Discord on a phone, under the panel', 390, 677, 'wide', 26],
			['a phone turned sideways, under the panel', 844, 390, 'wide', 26],
		] as const)(
			'moves in and back out without a jump or a lurch on %s',
			(_, width, height, shape, panel) => {
				const seat = TABLE.seats[place];
				if (!seat) throw new Error('no seat');
				// With every seat taken, members in all but the best framed one left, the player's.
				const free = TABLE.seats.find((s) => s !== seat);
				const others =
					party === 'every seat taken' ? TABLE.seats.filter((s) => s !== seat && s !== free) : [];
				const crowd = createCrowd({
					members: [
						{ design: PLAYER, ...PLAYER_START, wanders: false, gait: GAIT },
						...[seat, ...others].map(() => ({
							design: PLAYER,
							x: TABLE.at.x,
							z: TABLE.at.z + 3,
							facing: 0,
							wanders: false,
							gait: GAIT,
						})),
					],
					grid: createPlazaGrid(),
					ground: groundHeight,
					random: createRandom(1),
					wander: false,
				});
				// Whom the camera moves in on, and the others: already in their seats.
				for (const [i, s] of [seat, ...others].entries()) crowd.place(i + 1, s.x, s.z, s);
				const them = crowd.find(1);
				if (!them) throw new Error('no member');
				const plazaView: View = () => ({
					az: 90,
					el: 30,
					dist: 15,
					fov: 44,
					target: { x: 0, y: 0, z: 0 },
					shift: [0, 0],
				});
				const director = createDirector(plazaView);
				// The strip's width, which the host keeps as it grows to the whole screen and back, and the
				// strip along the top as it's laid out.
				const foot = () => ({ foot: panel, width, home: { width, height: height * 0.3 } });
				const visit = createTableVisit(
					crowd,
					director,
					[TABLE],
					plazaView,
					undefined,
					undefined,
					foot,
				);
				visit.setShape({ kind: shape });
				// The strip along the top, 30% of the height; the band there, 100 px tall, with a side
				// for the screen's buttons on each; or the column at the left, 30% of the screen's width
				// from 300 to 360 px, and the screen's height: each grows to the whole screen and back.
				const strip: Size =
					shape === 'wide'
						? { w: width, h: height * 0.3 }
						: shape === 'band'
							? { w: width - 120, h: 100 }
							: { w: Math.min(360, Math.max(300, width * 0.3)), h: height };
				const full: Size = { w: width, h: height };
				let aspect = strip.w / strip.h;
				let time = 0;
				const shots: Shot[] = [];
				// The host's shape on each frame, width over height.
				const aspects: number[] = [];
				const run = (seconds: number, host: (t: number) => number = () => aspect): void => {
					for (let t = 0; t < seconds; t += DT) {
						aspect = host(t);
						time += DT;
						crowd.step(DT, time);
						visit.step(DT);
						director.step(DT);
						shots.push(director.shot(aspect));
						aspects.push(aspect);
					}
				};
				/** The host's shape as the layout takes it from `from` to `to`. */
				const resizing =
					(from: Size, to: Size) =>
					(t: number): number => {
						const k = layoutEase(Math.min(1, t / LAYOUT_TIME));
						return (from.w + (to.w - from.w) * k) / (from.h + (to.h - from.h) * k);
					};

				visit.sitAt('games');
				run(3);
				expect(director.settled).toBe(true);
				const start = shots.length;
				const close = closeUpView(TABLE, () => ({ x: them.x, y: them.height.value, z: them.z }));
				visit.closeUp(close, aspect);
				run(3, resizing(strip, full));
				expect(director.settled).toBe(true);
				expect(shots.at(-1)).toEqual(close(aspect));
				const arrived = shots.length;
				visit.closeUp(null, aspect);
				run(3, resizing(full, strip));
				expect(director.settled).toBe(true);
				// The seats framed: theirs, the player's, and the table's middle.
				const seats = framedSeats(
					TABLE,
					framedRun(TABLE, (s) => crowd.avatars.some((a) => a.seat === s)),
				);
				const back =
					shape === 'wide'
						? overFoot(wideView(TABLE, seats, foot), foot)
						: shape === 'band'
							? bandView(TABLE, seats)
							: columnView(TABLE, seats);
				expect(shots.at(-1)).toEqual(back(aspect));

				const where = (i: number): Point => {
					const shot = shots[i];
					if (!shot) throw new Error(`no frame ${i}`);
					return cameraPosition(shot);
				};
				const apart = (i: number, j: number): number => gap(where(i), where(j));
				const way = apart(start - 1, arrived - 1);
				// Each leg's longest step in a frame, the most its pace changes from one frame to the
				// next, and how far the camera goes along it.
				const legs = [
					{ step: 0, lurch: 0, path: 0, from: start, to: arrived },
					{ step: 0, lurch: 0, path: 0, from: arrived, to: shots.length },
				];
				for (const leg of legs)
					for (let i = leg.from; i < leg.to; i++) {
						leg.step = Math.max(leg.step, apart(i - 1, i));
						leg.path += apart(i - 1, i);
						if (i > start)
							leg.lurch = Math.max(leg.lurch, Math.abs(apart(i - 1, i) - apart(i - 2, i - 1)));
					}
				// A cut would take the whole way in one frame. Back out, the strip's view refit to the
				// host as it shrinks steps back while the host is still tall, and comes in again: a
				// frame takes no more of the way the camera goes than of the way between the two.
				for (const leg of legs) expect(leg.step).toBeLessThan(Math.max(way, leg.path) / 8);
				// Nor does its pace change much from one frame to the next: by a share of that way, which
				// is longer from as far back as the table's row of seats is framed in a column, or by
				// 25 cm on a short way.
				for (const leg of legs)
					expect(leg.lurch).toBeLessThan(Math.max(0.25, Math.max(way, leg.path) / 28));
				// On the way in, it never swings out: it only ever comes closer to them. The band, and on a
				// phone in portrait the strip of the pair seated here, look at their face from about as
				// near as the close-up does, or nearer, with a wider angle, the nearer the further round
				// the table's curve toward the camera they sit: from there, the camera stays about as far,
				// no more than 4% further than the further of where it starts and where it ends, as it
				// turns round them.
				const seen = { x: them.x, y: them.height.value + 0.7, z: them.z };
				const from = gap(where(start - 1), seen);
				const to = gap(where(arrived - 1), seen);
				const near = shape === 'band' || from < 1.3 * to;
				for (let i = start + 1; i < arrived; i++)
					expect(gap(where(i), seen), `frame ${i - start}`).toBeLessThanOrEqual(
						near ? 1.04 * Math.max(from, to) : gap(where(i - 1), seen) + 1e-6,
					);
				// In the column, where whom it's about shows on it moves by a few hundredths of it a frame
				// at most, the most at the move's start, as the column widens by up to a fifth of itself a
				// frame: the held shot shows more to the sides as it widens, rather than refitting to it.
				if (shape === 'column') {
					const camera = new PerspectiveCamera();
					const face = (i: number): { x: number; y: number } => {
						const shot = shots[i];
						const a = aspects[i];
						if (!shot || a === undefined) throw new Error(`no frame ${i}`);
						applyShot(camera, shot, a);
						const { x, y } = new Vector3(seen.x, seen.y, seen.z).project(camera);
						return { x: (x + 1) / 2, y: (1 - y) / 2 };
					};
					let moves = 0;
					for (let i = start; i < shots.length; i++) {
						const p = face(i - 1);
						const q = face(i);
						moves = Math.max(moves, Math.hypot(q.x - p.x, q.y - p.y));
					}
					expect(moves).toBeLessThan(0.04);
				}
			},
		);
	},
);
