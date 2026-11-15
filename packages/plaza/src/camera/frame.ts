// Where the plaza view's camera looks: from the overview's angle, framed for the screen's shape,
// moved off the overview only as far as keeps the player in view, between whatever covers the top
// of the screen and whatever covers its foot, and clear of whatever covers its left, and kept over
// the plaza.
import { MathUtils } from 'three';
import { BOUNDS } from '../nav/walkable';
import { OVERVIEW, OVERVIEW_ASPECT } from '../overview';
import { fit, type Shot } from '../shot';

/** A spot on the ground. */
export interface Spot {
	readonly x: number;
	readonly z: number;
}

/**
 * The widest the vertical field of view opens on a narrow screen, in degrees, where the overview
 * would step back instead: on a phone in portrait it then shows more sky and ground than plaza.
 * This camera keeps the overview's distance, so it frames the plaza around the player.
 */
export const MAX_FOV = 55;

/**
 * How far from the middle of the screen the player may stand before the camera moves, as a share
 * of the way to its edge: across it, and up or down. Both are of the part of the screen that
 * nothing covers.
 */
export const SLACK = { across: 0.35, upDown: 0.5 } as const;

/**
 * How far from the middle of the screen the player stands at most, as a share of the way to its
 * edge, even where keeping the view over the plaza would take them further: they stay whole on
 * screen, with room for the camera to catch up as they walk. Up and down, as SLACK.
 */
export const KEEP = { across: 0.6, upDown: 0.8 } as const;

/**
 * The most of the screen's height that the plaza view leaves to what covers it, at its top and its
 * foot together: however much is covered, it frames the player in the 40% left, where they still
 * stand whole within the slack at the back of the plaza, on a screen of any shape. A screen covered
 * further, as for a moment while the plaza grows back from a table's strip, is too short to frame
 * for. The same share of its width, at its left (sideOf).
 */
export const MAX_COVER = 0.6;

/** The shares of the screen's height, from its top and from its foot, that something covers. */
export interface Covers {
	readonly top: number;
	readonly bottom: number;
}

/**
 * The shares of the screen's height, from its top and from its foot, that the plaza view keeps the
 * player between, for `top` and `bottom` covered: nothing for a share that isn't over 0, and
 * together no more than MAX_COVER, each giving up as much of what goes past it as it takes of both.
 */
export function coversOf(top: number, bottom = 0): Covers {
	const shares = [top, bottom].map((share) => (share > 0 ? Math.min(MAX_COVER, share) : 0));
	const [high = 0, low = 0] = shares;
	const scale = high + low > MAX_COVER ? MAX_COVER / (high + low) : 1;
	return { top: high * scale, bottom: low * scale };
}

/**
 * The share of the screen's width, from its left, that the plaza view keeps the player clear of,
 * for `side` covered, as a title screen's card at a computer's left: nothing for a share that isn't
 * over 0, and no more than MAX_COVER.
 */
export function sideOf(side: number): number {
	return side > 0 ? Math.min(MAX_COVER, side) : 0;
}

/** How far past the walkable ground the camera shows at most, beside it and before it, in metres. */
export const MARGIN = 1.5;

const tanHalf = (degrees: number): number => Math.tan(MathUtils.degToRad(degrees) / 2);

/** How far `value` may go between `low` and `high`, or their middle when there is no room. */
const within = (value: number, low: number, high: number): number =>
	low > high ? (low + high) / 2 : Math.min(high, Math.max(low, value));

// The camera's own axes on the ground: across the screen to the right, and toward the camera. The
// plaza view keeps the overview's angle, so they never change.
const AZ = MathUtils.degToRad(OVERVIEW.az);
const ACROSS = { x: Math.sin(AZ), z: -Math.cos(AZ) };
const TOWARD = { x: Math.cos(AZ), z: Math.sin(AZ) };
const ORIGIN = OVERVIEW.target;

/** Where a spot lies from the overview's target, along the camera's axes. */
function toAxes(p: Spot): { across: number; toward: number } {
	const dx = p.x - ORIGIN.x;
	const dz = p.z - ORIGIN.z;
	return { across: dx * ACROSS.x + dz * ACROSS.z, toward: dx * TOWARD.x + dz * TOWARD.z };
}

/** The spot that lies `across` and `toward` from the overview's target, along the camera's axes. */
function fromAxes(across: number, toward: number): Spot {
	return {
		x: ORIGIN.x + across * ACROSS.x + toward * TOWARD.x,
		z: ORIGIN.z + across * ACROSS.z + toward * TOWARD.z,
	};
}

// What the camera may show: the walkable ground and a margin. The camera looks at it a little from
// the side, so its edges run aslant of the camera's axes, and each is measured where it's crossed.
const LEFT = BOUNDS.x0 - MARGIN;
const RIGHT = BOUNDS.x1 + MARGIN;
const FRONT = BOUNDS.z1 + MARGIN;

/** How far toward the camera the plaza's front edge, plus the margin, lies `across` the screen. */
function frontAt(across: number): number {
	const dz = FRONT - ORIGIN.z;
	const dx = (across - dz * ACROSS.z) / ACROSS.x;
	return dx * TOWARD.x + dz * TOWARD.z;
}

/** How far across the screen the side at `x` lies, `toward` the camera. */
function sideAt(x: number, toward: number): number {
	const dx = x - ORIGIN.x;
	const dz = (toward - dx * TOWARD.x) / TOWARD.z;
	return dx * ACROSS.x + dz * ACROSS.z;
}

/**
 * The plaza view's framing on a screen of `aspect`, width over height: the overview's on a screen
 * as wide as its own or wider, and opened up to MAX_FOV, from as far away, on a narrower one. Its
 * top edge stays where the overview's is, so it shows no more sky: the extra height opens downward,
 * onto the plaza's floor, and what it looks at sits higher on the screen.
 */
export function followFraming(aspect: number): Shot {
	const { fov } = fit(OVERVIEW, OVERVIEW_ASPECT, aspect, MAX_FOV);
	const up = 1 - tanHalf(OVERVIEW.fov) / tanHalf(fov);
	return { ...OVERVIEW, fov, shift: [0, up] };
}

/**
 * How far from the spot below the shot's target, toward the camera, the middle of the screen's row
 * at `row` (-1 its bottom, 1 its top) meets the ground: negative past the target, and -Infinity at
 * or above the horizon.
 */
export function reachToward(shot: Shot, row: number): number {
	const el = MathUtils.degToRad(shot.el);
	const down = el - Math.atan((row - shot.shift[1]) * tanHalf(shot.fov));
	if (!(down > 0)) return -Infinity;
	const height = shot.target.y + Math.sin(el) * shot.dist;
	return Math.cos(el) * shot.dist - height / Math.tan(down);
}

/**
 * How far the shot sees across, to each side, on the ground `toward` metres nearer the camera than
 * the spot below its target: less the nearer, as the view narrows toward the camera.
 */
export function halfWidth(shot: Shot, aspect: number, toward = 0): number {
	const el = MathUtils.degToRad(shot.el);
	const depth = shot.dist + shot.target.y * Math.sin(el) - toward * Math.cos(el);
	return tanHalf(shot.fov) * aspect * depth;
}

/**
 * Where the plaza view looks for the player at `player`, on a screen of `aspect` whose top `cover`
 * of its height, as a share, something covers, whose foot `foot` of it, and whose left `side` of
 * its width. It rests on the overview, and moves only as far as keeps the player within the slack
 * around the middle of the part nothing covers. It's kept over the plaza: the screen's bottom edge
 * and its sides, at the depth it looks at, go no further than MARGIN past the walkable ground, the
 * left one where the part nothing covers starts, and a screen wider than that shows it whole. But
 * the player comes first: they always stand within KEEP of that middle, so that walking to the
 * plaza's front they never go under what covers the foot, nor under what covers the left walking
 * to its side.
 *
 * A cover moves only where it looks, never how it frames: the covered part shows the plaza further
 * back, further forward or further aside, behind what covers it.
 */
export function followShot(player: Spot, aspect: number, cover = 0, foot = 0, side = 0): Shot {
	const framing = followFraming(aspect);
	const p = toAxes(player);
	// The part of the screen nothing covers, in screen units: its middle row, and its half height.
	const covered = coversOf(cover, foot);
	const middle = covered.bottom - covered.top;
	const halfHeight = 1 - covered.top - covered.bottom;
	/** Where it may look, toward the camera, to keep the player within `share` of that middle. */
	const upDown = (share: number) =>
		[
			p.toward - reachToward(framing, middle - share * halfHeight),
			p.toward - reachToward(framing, middle + share * halfHeight),
		] as const;
	const rest = within(0, ...upDown(SLACK.upDown));
	// The front edge is taken where the player stands across: the camera looks near there.
	const overPlaza = Math.min(rest, frontAt(p.across) - reachToward(framing, -1));
	const toward = within(overPlaza, ...upDown(KEEP.upDown));

	// The part of the screen nothing covers across, in screen units: its middle, and its half width.
	const left = sideOf(side);
	const halfAcross = 1 - left;
	// The screen sees less across nearer the camera, and the player may stand nearer than it looks.
	const there = halfWidth(framing, aspect, p.toward - toward);
	/** Where it may look, across, to keep the player within `share` of that middle. */
	const across = (share: number) =>
		[
			p.across - there * (left + share * halfAcross),
			p.across - there * (left - share * halfAcross),
		] as const;
	const half = halfWidth(framing, aspect);
	const restAcross = within(0, ...across(SLACK.across));
	const overPlazaAcross = within(
		restAcross,
		sideAt(LEFT, toward) + half * (1 - 2 * left),
		sideAt(RIGHT, toward) - half,
	);
	const sideways = within(overPlazaAcross, ...across(KEEP.across));
	return { ...framing, target: { ...fromAxes(sideways, toward), y: framing.target.y } };
}
