// The table in the plaza's box over a phone's sheet: its wide strip view of the seats taken, framed
// in the part of the box that what covers its top leaves, the room's chip and the gear with the
// notices under them, and lower still where the names stacked over the seats need the room.
import { MathUtils } from 'three';
import { NAME_HEIGHT } from '../avatars/body';
import type { Seat } from '../avatars/crowd';
import { NAME_SIZE, nameTall } from '../labels';
import { NAME_GAP } from '../nameStack';
import type { Point, Shot } from '../shot';
import type { Table } from '../tables';
import type { View } from './director';
import { MAX_COVER } from './frame';
import { BAND_ROWS, stripView, type CanvasSize } from './strip';

/**
 * How tall the box is, and how much of its top something covers, in CSS pixels, and the names' scale
 * (CanvasSize).
 */
export interface BoxCover extends CanvasSize {
	readonly top: number;
}

/**
 * The room the box keeps between what covers its top and the foot of the highest name over `seats`
 * seats it frames, in CSS pixels at the interface's own size: a row of names for each, and three at
 * the most, as many as the band stacks, which keep the names of a room of twelve whole across a
 * phone's box. The strip's own room for them is a share of its height, too little in a short box.
 */
export function boxNameRoom(seats: number): number {
	const rows = Math.min(BAND_ROWS, seats);
	return rows * nameTall(NAME_SIZE) + (rows - 1) * NAME_GAP;
}

/** How many times it halves the range of shares it looks for the least one in: under a pixel. */
const STEPS = 20;

const tanHalf = (degrees: number): number => Math.tan(MathUtils.degToRad(degrees) / 2);

/**
 * `view` framed in the part of the canvas under the top `share` of its height: what it shows on a
 * canvas that part's shape, shown there, and above it more of the same picture, behind what covers
 * it.
 */
export function underCover(view: View, share: number): View {
	if (!(share > 0)) return view;
	const part = 1 - share;
	return (aspect) => {
		const shot = view(aspect / part);
		return {
			...shot,
			fov: MathUtils.radToDeg(2 * Math.atan(tanHalf(shot.fov) / part)),
			shift: [shot.shift[0], part * shot.shift[1] - share],
		};
	};
}

/** How far up the picture `shot` shows `point`, from -1 at its foot to 1 at its top. */
function upPicture(shot: Shot, point: Point): number {
	const az = MathUtils.degToRad(shot.az);
	const el = MathUtils.degToRad(shot.el);
	const x = point.x - shot.target.x;
	const y = point.y - shot.target.y;
	const z = point.z - shot.target.z;
	// Up the picture, and toward the camera from where it aims: it looks with no roll.
	const up = -x * Math.sin(el) * Math.cos(az) + y * Math.cos(el) - z * Math.sin(el) * Math.sin(az);
	const toward =
		x * Math.cos(el) * Math.cos(az) + y * Math.sin(el) + z * Math.cos(el) * Math.sin(az);
	return up / ((shot.dist - toward) * tanHalf(shot.fov)) + shot.shift[1];
}

/**
 * The box's view of `table`, framing `seats` of it: its wide strip view of them (stripView), in the
 * part of the box under what `cover` says covers its top, and where that leaves the names stacked
 * over them less than their room under it (boxNameRoom, grown with the names' scale), shrunk toward
 * the box's foot as little as gives it to them, so that every face stays in and no name goes under
 * the cover. What covers the top takes MAX_COVER of the box at the most, as for the plaza view.
 */
export function boxView(table: Table, seats: readonly Seat[], cover: () => BoxCover): View {
	const strip = stripView(table, seats);
	const feet = seats.map(({ x, height, z }) => ({ x, y: height + NAME_HEIGHT, z }));
	const names = boxNameRoom(seats.length);
	return (aspect) => {
		const { height, top, scale = 1 } = cover();
		const least = Math.min(MAX_COVER, Math.max(0, top / height));
		const room = (top + names * scale) / height;
		/** How far down the box, as a share of its height, the highest name's foot shows. */
		const highest = (share: number): number => {
			const shot = underCover(strip, share)(aspect);
			return Math.min(...feet.map((foot) => (1 - upPicture(shot, foot)) / 2));
		};
		// The more of its top it leaves, the lower the picture's top: the least share that leaves the
		// names their room, found by halving.
		if (least >= MAX_COVER || highest(least) >= room) return underCover(strip, least)(aspect);
		let low = least;
		let high = MAX_COVER;
		if (highest(high) >= room)
			for (let i = 0; i < STEPS; i++) {
				const middle = (low + high) / 2;
				if (highest(middle) >= room) high = middle;
				else low = middle;
			}
		return underCover(strip, high)(aspect);
	};
}
