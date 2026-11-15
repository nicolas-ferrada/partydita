import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_START } from '../avatars/avatars';
import { groundDirection } from '../input/ground';
import { BOUNDS, createPlazaGrid } from '../nav/walkable';
import { OVERVIEW } from '../overview';
import { applyShot, cameraPosition, type Shot } from '../shot';
import {
	coversOf,
	followFraming,
	followShot,
	halfWidth,
	KEEP,
	MARGIN,
	MAX_COVER,
	MAX_FOV,
	reachToward,
	sideOf,
	SLACK,
	type Spot,
} from './frame';

const PHONE = 390 / 844;
const TABLET = 820 / 1180;
const PC = 1440 / 900;
const ASPECTS = [PHONE, TABLET, 1, 1280 / 720, PC, 844 / 390, 21 / 9];

/** How tall an avatar stands, in metres. */
const AVATAR = 0.93;

/** Where a point lands on a screen of `aspect` showing `shot`: -1 to 1 across and up. */
function onScreen(shot: Shot, aspect: number, x: number, y: number, z: number): Vector3 {
	const camera = new PerspectiveCamera();
	applyShot(camera, shot, aspect);
	return new Vector3(x, y, z).project(camera);
}

/** Spots all over the walkable plaza, on free ground. */
function walkableSpots(): Spot[] {
	const grid = createPlazaGrid();
	const spots: Spot[] = [];
	for (let x = BOUNDS.x0; x <= BOUNDS.x1; x += 0.7)
		for (let z = BOUNDS.z0; z <= BOUNDS.z1; z += 0.7) if (grid.isFree(x, z)) spots.push({ x, z });
	return spots;
}

/** The top edge's angle below the horizon, in degrees. */
const topEdge = (shot: Shot): number =>
	shot.el -
	MathUtils.radToDeg(Math.atan((1 - shot.shift[1]) * Math.tan(MathUtils.degToRad(shot.fov / 2))));

describe('followFraming', () => {
	it("is the overview's framing on a screen as wide as the overview's, or wider", () => {
		for (const aspect of [PC, 2.4]) {
			const framing = followFraming(aspect);
			expect(framing.fov).toBe(OVERVIEW.fov);
			expect(framing.dist).toBe(OVERVIEW.dist);
			expect(framing.shift).toEqual([0, 0]);
		}
	});

	it("keeps the overview's angle and distance on a narrower screen, opening up to its widest", () => {
		for (const aspect of [PHONE, TABLET, 1]) {
			const framing = followFraming(aspect);
			expect(framing.az).toBe(OVERVIEW.az);
			expect(framing.el).toBe(OVERVIEW.el);
			expect(framing.dist).toBe(OVERVIEW.dist);
			expect(framing.fov).toBeGreaterThan(OVERVIEW.fov);
			expect(framing.fov).toBeLessThanOrEqual(MAX_FOV);
		}
		expect(followFraming(PHONE).fov).toBe(MAX_FOV);
	});

	it("shows no more sky than the overview: its top edge stays where the overview's is", () => {
		for (const aspect of ASPECTS)
			expect(topEdge(followFraming(aspect))).toBeCloseTo(topEdge(OVERVIEW));
	});

	it('frames several metres of the plaza across a phone in portrait, and the player big enough', () => {
		const framing = followFraming(PHONE);
		const across = 2 * halfWidth(framing, PHONE);
		expect(across).toBeGreaterThan(6);
		expect(across).toBeLessThan(10);
		// An avatar stands at least 50 of a phone's 844 pixels tall: the overview, stepping back for a
		// screen this narrow, showed it under 20.
		const shot = followShot({ x: 0, z: 0 }, PHONE);
		const feet = onScreen(shot, PHONE, 0, 0, 0);
		const head = onScreen(shot, PHONE, 0, AVATAR, 0);
		expect(((head.y - feet.y) / 2) * 844).toBeGreaterThan(50);
	});
});

describe('reachToward and halfWidth', () => {
	it('meet the ground nearer the camera lower on the screen, and never above the horizon', () => {
		const framing = followFraming(PC);
		expect(reachToward(framing, -1)).toBeGreaterThan(reachToward(framing, 0));
		expect(reachToward(framing, 0)).toBeGreaterThan(reachToward(framing, 0.5));
		expect(reachToward({ ...framing, el: 5 }, 1)).toBe(-Infinity);
	});

	it('see less across nearer the camera', () => {
		const framing = followFraming(PC);
		expect(halfWidth(framing, PC, 3)).toBeLessThan(halfWidth(framing, PC, 0));
	});

	it('agree with where the ground lands on screen', () => {
		const shot = followShot({ x: 0, z: 0 }, PHONE);
		const el = MathUtils.degToRad(shot.el);
		const az = MathUtils.degToRad(shot.az);
		// The ground at the bottom row's reach lies on the screen's bottom edge, in its middle.
		const reach = reachToward(shot, -1);
		const ground = onScreen(
			shot,
			PHONE,
			shot.target.x + Math.cos(az) * reach,
			0,
			shot.target.z + Math.sin(az) * reach,
		);
		expect(ground.y).toBeCloseTo(-1, 3);
		expect(ground.x).toBeCloseTo(0, 3);
		// And the half width there reaches the screen's side.
		const half = halfWidth(shot, PHONE, reach);
		const side = onScreen(
			shot,
			PHONE,
			shot.target.x + Math.cos(az) * reach + Math.sin(az) * half,
			0,
			shot.target.z + Math.sin(az) * reach - Math.cos(az) * half,
		);
		expect(side.x).toBeCloseTo(1, 3);
		expect(el).toBeGreaterThan(0);
	});
});

describe('followShot', () => {
	it("keeps the overview's angle wherever the player is", () => {
		for (const aspect of ASPECTS) {
			const shot = followShot({ x: 9, z: 6 }, aspect);
			expect(shot.az).toBe(OVERVIEW.az);
			expect(shot.el).toBe(OVERVIEW.el);
			expect(shot.target.y).toBe(OVERVIEW.target.y);
		}
	});

	it('rests on the overview while the player stands near where it looks', () => {
		const shot = followShot({ x: OVERVIEW.target.x + 0.5, z: OVERVIEW.target.z + 0.5 }, PC);
		expect(shot.target.x).toBeCloseTo(OVERVIEW.target.x);
		expect(shot.target.z).toBeCloseTo(OVERVIEW.target.z);
	});

	it('keeps the player whole on screen anywhere on the plaza, on every screen shape', () => {
		for (const aspect of ASPECTS) {
			for (const spot of walkableSpots()) {
				const shot = followShot(spot, aspect);
				const feet = onScreen(shot, aspect, spot.x, 0, spot.z);
				const head = onScreen(shot, aspect, spot.x, AVATAR, spot.z);
				const where = `${aspect.toFixed(2)} at ${spot.x.toFixed(1)}, ${spot.z.toFixed(1)}`;
				expect(Math.abs(feet.x), where).toBeLessThanOrEqual(KEEP.across + 1e-6);
				expect(feet.y, where).toBeGreaterThanOrEqual(-KEEP.upDown - 1e-6);
				expect(head.y, where).toBeLessThan(0.95);
			}
		}
	});

	it('never looks further back than the overview', () => {
		for (const aspect of ASPECTS) {
			for (const spot of walkableSpots()) {
				const shot = followShot(spot, aspect);
				const az = MathUtils.degToRad(OVERVIEW.az);
				const toward =
					(shot.target.x - OVERVIEW.target.x) * Math.cos(az) +
					(shot.target.z - OVERVIEW.target.z) * Math.sin(az);
				expect(toward).toBeGreaterThan(-1e-9);
			}
		}
	});

	it("stops following on a phone before the screen shows past the plaza's sides and front", () => {
		const az = MathUtils.degToRad(OVERVIEW.az);
		const across = { x: Math.sin(az), z: -Math.cos(az) };
		const toward = { x: Math.cos(az), z: Math.sin(az) };
		let cases = 0;
		let kept = 0;
		let furthest = 0;
		for (let z = BOUNDS.z0 + 0.5; z < BOUNDS.z1; z += 0.5) {
			for (const side of [-1, 1]) {
				const spot = { x: side < 0 ? BOUNDS.x0 + 0.2 : BOUNDS.x1 - 0.2, z };
				const shot = followShot(spot, PHONE);
				// The screen's side on the ground, at the depth it looks at.
				const half = side * halfWidth(shot, PHONE);
				const edge = { x: shot.target.x + across.x * half, z: shot.target.z + across.z * half };
				expect(onScreen(shot, PHONE, edge.x, 0, edge.z).x).toBeCloseTo(side, 3);
				const past = side < 0 ? BOUNDS.x0 - MARGIN - edge.x : edge.x - BOUNDS.x1 - MARGIN;
				cases++;
				if (past <= 1e-6) continue;
				// Only to keep the player, standing nearer the camera than where it looks, on screen.
				const feet = onScreen(shot, PHONE, spot.x, 0, spot.z);
				expect(Math.abs(feet.x), `${spot.x}, ${z}`).toBeCloseTo(KEEP.across, 6);
				kept++;
				furthest = Math.max(furthest, past);
			}
		}
		// Along most of the sides the plaza holds, and where it doesn't, by less than another margin.
		expect(kept).toBeLessThan(cases / 2);
		expect(furthest).toBeLessThan(MARGIN);
		for (const x of [BOUNDS.x0 + 1, 0, BOUNDS.x1 - 1]) {
			const front = followShot({ x, z: BOUNDS.z1 - 0.2 }, PHONE);
			// The screen's bottom edge on the ground, in its middle.
			const reach = reachToward(front, -1);
			const bottom = { x: front.target.x + toward.x * reach, z: front.target.z + toward.z * reach };
			expect(onScreen(front, PHONE, bottom.x, 0, bottom.z).y).toBeCloseTo(-1, 3);
			expect(bottom.z).toBeLessThanOrEqual(BOUNDS.z1 + MARGIN + 0.2);
		}
	});

	it('moves smoothly with the player: a small step never moves where it looks by much more', () => {
		for (const aspect of [PHONE, PC]) {
			for (const [x0, z0, dx, dz] of [
				[BOUNDS.x0, 0, 0.02, 0],
				[0, BOUNDS.z0, 0, 0.02],
				[BOUNDS.x0, BOUNDS.z0, 0.02, 0.012],
			] as const) {
				let last = followShot({ x: x0, z: z0 }, aspect).target;
				for (let i = 1; i * Math.hypot(dx, dz) < 20; i++) {
					const target = followShot({ x: x0 + dx * i, z: z0 + dz * i }, aspect).target;
					const moved = Math.hypot(target.x - last.x, target.z - last.z);
					expect(moved).toBeLessThan(Math.hypot(dx, dz) * 2);
					last = target;
				}
			}
		}
	});
});

describe('followShot under a cover', () => {
	// The bar alone on a phone, the room's panel unfolded under it on a short one, and the most.
	const COVERS = [0.2, 0.37, MAX_COVER];
	// Where the cover's bottom edge lies on screen, from -1 at its bottom to 1 at its top.
	const edge = (cover: number): number => 1 - 2 * cover;

	it('keeps the player whole below what covers the top, anywhere on the plaza', () => {
		for (const aspect of ASPECTS) {
			for (const cover of COVERS) {
				const middle = -cover;
				const half = 1 - cover;
				for (const spot of walkableSpots()) {
					const shot = followShot(spot, aspect, cover);
					const feet = onScreen(shot, aspect, spot.x, 0, spot.z);
					const head = onScreen(shot, aspect, spot.x, AVATAR, spot.z);
					const where = `${aspect.toFixed(2)} under ${cover} at ${spot.x.toFixed(1)}, ${spot.z.toFixed(1)}`;
					expect(Math.abs(feet.x), where).toBeLessThanOrEqual(KEEP.across + 1e-6);
					expect(feet.y, where).toBeGreaterThanOrEqual(middle - KEEP.upDown * half - 1e-6);
					// Toward the cover, nothing holds the camera back: the player keeps to the slack.
					expect(feet.y, where).toBeLessThanOrEqual(middle + SLACK.upDown * half + 1e-6);
					expect(head.y, where).toBeLessThan(edge(cover));
				}
			}
		}
	});

	it('looks only further back for it, from the same angle, framed the same', () => {
		for (const aspect of ASPECTS) {
			const framing = followFraming(aspect);
			for (const cover of COVERS) {
				for (const spot of walkableSpots()) {
					const open = followShot(spot, aspect);
					const shot = followShot(spot, aspect, cover);
					expect({ ...shot, target: open.target }).toEqual(open);
					expect(shot.fov).toBe(framing.fov);
					const az = MathUtils.degToRad(OVERVIEW.az);
					const back =
						(open.target.x - shot.target.x) * Math.cos(az) +
						(open.target.z - shot.target.z) * Math.sin(az);
					expect(back).toBeGreaterThanOrEqual(-1e-9);
				}
			}
		}
	});

	it('moves only as far as the player at the back of the plaza needs, on a phone', () => {
		// At the back, under the bar alone, the player would stand under the room's panel unfolded.
		const back = { x: -1, z: BOUNDS.z0 + 0.2 };
		const open = onScreen(followShot(back, PHONE), PHONE, back.x, AVATAR, back.z);
		expect(open.y).toBeGreaterThan(edge(0.37));
		const shot = followShot(back, PHONE, 0.37);
		expect(onScreen(shot, PHONE, back.x, 0, back.z).y).toBeCloseTo(
			-0.37 + SLACK.upDown * (1 - 0.37),
			6,
		);
	});

	it('frames as uncovered with nothing covering, and no further down than the most', () => {
		for (const aspect of [PHONE, PC]) {
			for (const spot of [
				{ x: -1, z: BOUNDS.z0 + 0.2 },
				{ x: 9, z: 6 },
			]) {
				const open = followShot(spot, aspect);
				for (const nothing of [0, -0.3, Number.NaN]) {
					expect(followShot(spot, aspect, nothing)).toEqual(open);
				}
				for (const past of [0.8, 1.5, Number.POSITIVE_INFINITY]) {
					expect(followShot(spot, aspect, past)).toEqual(followShot(spot, aspect, MAX_COVER));
				}
			}
		}
		expect(coversOf(0.3)).toEqual({ top: 0.3, bottom: 0 });
	});
});

describe('followShot over a cover at the foot', () => {
	// A phone in portrait, 390×844 and 375×667: the chip and the gear at the top, 12 px in and 44
	// px tall; at the foot, the bar, 12 px in and 76 px tall, and Play rising 26 px over it; the
	// Daily Trivia's card over that, 8 px above Play, as its card lays out on a phone; and the first
	// time on the device, the tip between them.
	const PHONES = [
		{ name: '390×844', aspect: PHONE, height: 844 },
		{ name: '375×667', aspect: 375 / 667, height: 667 },
	] as const;
	const TOP = 12 + 44;
	const BAR = 12 + 76 + 26;
	const CARD = 8 + 128 + 8;
	const TIP = 61 + 8;
	const covers = (height: number) =>
		[
			{ name: 'the bar', top: TOP / height, foot: BAR / height },
			{ name: 'the bar and the card', top: TOP / height, foot: (BAR + CARD) / height },
			{
				name: 'the bar, the card and the tip',
				top: TOP / height,
				foot: (BAR + CARD + TIP) / height,
			},
		] as const;
	// Where the foot's cover's top edge lies on screen, from -1 at its bottom to 1 at its top.
	const edge = (foot: number): number => -1 + 2 * foot;

	it('keeps the player whole between what covers the top and the foot, anywhere on the plaza', () => {
		for (const phone of PHONES) {
			for (const cover of covers(phone.height)) {
				const middle = cover.foot - cover.top;
				const half = 1 - cover.top - cover.foot;
				for (const spot of walkableSpots()) {
					const shot = followShot(spot, phone.aspect, cover.top, cover.foot);
					const feet = onScreen(shot, phone.aspect, spot.x, 0, spot.z);
					const head = onScreen(shot, phone.aspect, spot.x, AVATAR, spot.z);
					const where = `${phone.name} over ${cover.name} at ${spot.x.toFixed(1)}, ${spot.z.toFixed(1)}`;
					expect(Math.abs(feet.x), where).toBeLessThanOrEqual(KEEP.across + 1e-6);
					expect(feet.y, where).toBeGreaterThanOrEqual(middle - KEEP.upDown * half - 1e-6);
					expect(feet.y, where).toBeLessThanOrEqual(middle + SLACK.upDown * half + 1e-6);
					// Never under the bar or the card, nor under the chip and the gear.
					expect(feet.y, where).toBeGreaterThan(edge(cover.foot));
					expect(head.y, where).toBeLessThan(1 - 2 * cover.top);
				}
			}
		}
	});

	it('keeps the player above it along the front of the plaza, where it would otherwise show them under it', () => {
		for (const phone of PHONES) {
			for (const cover of covers(phone.height)) {
				let under = 0;
				for (let x = BOUNDS.x0 + 0.2; x < BOUNDS.x1; x += 0.5) {
					const front = { x, z: BOUNDS.z1 - 0.2 };
					const open = onScreen(followShot(front, phone.aspect), phone.aspect, x, 0, front.z);
					const shot = followShot(front, phone.aspect, cover.top, cover.foot);
					const feet = onScreen(shot, phone.aspect, x, 0, front.z);
					const where = `${phone.name} over ${cover.name} at ${x.toFixed(1)}`;
					expect(feet.y, where).toBeGreaterThan(edge(cover.foot));
					// Uncovered, the camera holds over the plaza's front with the player low on the
					// screen; covered, it looks further forward, as far as keeps them at the edge of
					// what's left.
					if (open.y > edge(cover.foot)) continue;
					under++;
					const half = 1 - cover.top - cover.foot;
					expect(feet.y, where).toBeCloseTo(cover.foot - cover.top - KEEP.upDown * half, 6);
				}
				// Over the card, somewhere along the front, they would have stood under it.
				if (cover.name !== 'the bar') {
					expect(under, `${phone.name} over ${cover.name}`).toBeGreaterThan(0);
				}
			}
		}
	});

	it('frames the same, from the same angle, only looking elsewhere', () => {
		for (const phone of PHONES) {
			for (const cover of covers(phone.height)) {
				for (const spot of walkableSpots()) {
					const open = followShot(spot, phone.aspect);
					const shot = followShot(spot, phone.aspect, cover.top, cover.foot);
					expect({ ...shot, target: open.target }).toEqual(open);
				}
			}
		}
	});

	it('leaves the part between the covers no shorter than the most it leaves to them', () => {
		expect(coversOf(0.1, 0.2)).toEqual({ top: 0.1, bottom: 0.2 });
		expect(coversOf(0, 0.4)).toEqual({ top: 0, bottom: 0.4 });
		for (const [top, bottom] of [
			[0.3, 0.6],
			[0.5, 0.5],
			[0.1, 2],
			[Number.POSITIVE_INFINITY, 0.3],
		] as const) {
			const capped = coversOf(top, bottom);
			expect(capped.top + capped.bottom).toBeCloseTo(MAX_COVER, 9);
			expect(capped.top).toBeLessThanOrEqual(Math.min(top, MAX_COVER));
			expect(capped.bottom).toBeLessThanOrEqual(Math.min(bottom, MAX_COVER));
		}
		// Each gives up as much as it takes of both.
		const half = coversOf(0.4, 0.4);
		expect(half.top).toBeCloseTo(0.3, 9);
		expect(half.bottom).toBeCloseTo(0.3, 9);
		for (const nothing of [0, -0.2, Number.NaN]) {
			expect(coversOf(0.2, nothing)).toEqual({ top: 0.2, bottom: 0 });
			expect(coversOf(nothing, 0.2)).toEqual({ top: 0, bottom: 0.2 });
		}
		const spot = { x: 0, z: BOUNDS.z1 - 0.2 };
		expect(followShot(spot, PHONE, 0.5, 0.5)).toEqual(followShot(spot, PHONE, 0.3, 0.3));
	});
});

describe('followShot beside a cover at the left', () => {
	// A title screen's card on a computer, 72 px in and 400 px wide, as the entry's, under the gear's
	// row, 20 px in and 44 px tall, at the sizes a computer's layout takes, down to its least.
	const SCREENS = [
		{ name: '1920×1080', width: 1920, height: 1080 },
		{ name: '1280×720', width: 1280, height: 720 },
		{ name: '1000×600', width: 1000, height: 600 },
		{ name: '960×520', width: 960, height: 520 },
	] as const;
	const CARD = 72 + 400;
	const TOP = 20 + 44;
	const covers = (screen: (typeof SCREENS)[number]) => ({
		aspect: screen.width / screen.height,
		top: TOP / screen.height,
		side: CARD / screen.width,
	});
	// Where the card's right edge lies on screen, from -1 at the screen's left to 1 at its right.
	const edge = (side: number): number => -1 + 2 * side;

	it('keeps the player whole at its right, anywhere on the plaza', () => {
		for (const screen of SCREENS) {
			const { aspect, top, side } = covers(screen);
			const middle = side;
			const half = 1 - side;
			for (const spot of walkableSpots()) {
				const shot = followShot(spot, aspect, top, 0, side);
				const feet = onScreen(shot, aspect, spot.x, 0, spot.z);
				const head = onScreen(shot, aspect, spot.x, AVATAR, spot.z);
				const where = `${screen.name} at ${spot.x.toFixed(1)}, ${spot.z.toFixed(1)}`;
				expect(feet.x, where).toBeGreaterThanOrEqual(middle - KEEP.across * half - 1e-6);
				expect(feet.x, where).toBeLessThanOrEqual(middle + KEEP.across * half + 1e-6);
				// Clear of the card by more than a tenth of what it leaves, their body's side too.
				expect(feet.x - edge(side), where).toBeGreaterThan(0.2 * half);
				expect(head.y, where).toBeLessThan(1 - 2 * top);
			}
		}
	});

	it('moves the player standing where the plaza starts them only as far as the slack of what it leaves', () => {
		let moved = 0;
		for (const screen of SCREENS) {
			const { aspect, top, side } = covers(screen);
			const start = { x: PLAYER_START.x, z: PLAYER_START.z };
			const open = onScreen(followShot(start, aspect, top), aspect, start.x, 0, start.z);
			const feet = onScreen(followShot(start, aspect, top, 0, side), aspect, start.x, 0, start.z);
			// Uncovered, they stand near the screen's middle: on a wide screen within the slack of
			// what the card leaves already, and on a narrower one, by the card's edge or under it,
			// where it moves only as far as that slack.
			const slack = side - SLACK.across * (1 - side);
			expect(feet.x, screen.name).toBeGreaterThanOrEqual(slack - 1e-6);
			if (open.x >= slack) continue;
			expect(feet.x, screen.name).toBeCloseTo(slack, 6);
			moved++;
		}
		expect(moved).toBe(SCREENS.length - 1);
	});

	it('frames the same, from the same angle, only looking elsewhere', () => {
		for (const screen of SCREENS) {
			const { aspect, top, side } = covers(screen);
			for (const spot of walkableSpots()) {
				const open = followShot(spot, aspect, top);
				const shot = followShot(spot, aspect, top, 0, side);
				expect({ ...shot, target: open.target }).toEqual(open);
			}
		}
	});

	it('frames as uncovered with nothing at its left, and no further aside than the most', () => {
		for (const aspect of [PHONE, PC]) {
			for (const spot of [
				{ x: -1, z: BOUNDS.z0 + 0.2 },
				{ x: 9, z: 6 },
			]) {
				const open = followShot(spot, aspect, 0.1);
				for (const nothing of [0, -0.3, Number.NaN]) {
					expect(followShot(spot, aspect, 0.1, 0, nothing)).toEqual(open);
				}
				for (const past of [0.8, 1.5, Number.POSITIVE_INFINITY]) {
					expect(followShot(spot, aspect, 0.1, 0, past)).toEqual(
						followShot(spot, aspect, 0.1, 0, MAX_COVER),
					);
				}
			}
		}
		expect(sideOf(0.37)).toBe(0.37);
		expect(sideOf(2)).toBe(MAX_COVER);
		for (const nothing of [0, -0.2, Number.NaN]) expect(sideOf(nothing)).toBe(0);
	});
});

describe('steering by the plaza view', () => {
	it('walks the player the way they push on screen, whatever its shape', () => {
		for (const aspect of ASPECTS) {
			const player = { x: PLAYER_START.x, z: PLAYER_START.z };
			const shot = followShot(player, aspect);
			const eye = cameraPosition(shot);
			const forward = { x: shot.target.x - eye.x, z: shot.target.z - eye.z };
			const from = onScreen(shot, aspect, player.x, 0, player.z);
			for (const [x, y] of [
				[1, 0],
				[0, 1],
				[-1, 0],
				[0, -1],
				[0.6, -0.8],
			] as const) {
				const way = groundDirection({ x, y }, forward);
				const to = onScreen(shot, aspect, player.x + way.x * 0.5, 0, player.z + way.z * 0.5);
				// On screen, in its own proportions, the step points about the way pushed.
				const dx = (to.x - from.x) * aspect;
				const dy = to.y - from.y;
				expect((dx * x + dy * y) / (Math.hypot(dx, dy) * Math.hypot(x, y))).toBeGreaterThan(0.95);
			}
		}
	});
});
