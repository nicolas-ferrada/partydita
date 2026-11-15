import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { NAME_HEIGHT } from '../avatars/body';
import { applyShot, type Point, type Shot } from '../shot';
import { TABLES } from '../tables';
import { boxNameRoom, boxView, underCover } from './box';
import { framedRun, framedSeats } from './framing';
import { stripView } from './strip';

/** Where `point` shows on a canvas of `aspect` framed by `shot`, from -1 to 1 each way. */
function onScreen(shot: Shot, aspect: number, point: Point): { x: number; y: number } {
	const camera = new PerspectiveCamera();
	applyShot(camera, shot, aspect);
	const { x, y } = new Vector3(point.x, point.y, point.z).project(camera);
	return { x, y };
}

const table = TABLES[0];
if (!table) throw new Error('no table');

/** The seats the table's views frame with its first `count` seats taken. */
const party = (count: number) => {
	const held = new Set(table.seats.slice(0, count));
	return framedSeats(
		table,
		framedRun(table, (seat) => held.has(seat)),
	);
};

/** The foot of the name over each of `seats`, where it hangs. */
const feet = (seats: ReturnType<typeof party>): Point[] =>
	seats.map(({ x, height, z }) => ({ x, y: height + NAME_HEIGHT, z }));

describe('underCover', () => {
	it('shows what the view shows on a canvas the shape of the part under the cover, in that part', () => {
		const view = stripView(table, party(6));
		const points = [...feet(party(12)), ...table.seats.map(({ x, z }) => ({ x, y: 0.3, z }))];
		for (const [width, height, cover] of [
			[366, 164, 44],
			[351, 400, 96],
			[390, 844, 56],
		] as const) {
			const share = cover / height;
			const shot = underCover(view, share)(width / height);
			const part = view(width / (height - cover));
			for (const point of points) {
				const there = onScreen(part, width / (height - cover), point);
				const here = onScreen(shot, width / height, point);
				// Across, as it was; up and down, squeezed into the part, from the canvas's foot.
				expect(here.x).toBeCloseTo(there.x, 9);
				expect(here.y).toBeCloseTo((1 - share) * there.y - share, 9);
			}
		}
	});

	it('leaves the view as it is with nothing over it', () => {
		const view = stripView(table);
		expect(underCover(view, 0)).toBe(view);
	});
});

describe('boxView', () => {
	it('frames as the strip does where nothing covers a box with room for the names', () => {
		for (const count of [1, 4, 12]) {
			const seats = party(count);
			const view = boxView(table, seats, () => ({ height: 640, top: 0 }));
			expect(view(366 / 640)).toEqual(stripView(table, seats)(366 / 640));
		}
	});

	it('frames as the strip does under the cover, where that leaves the names their room', () => {
		const seats = party(12);
		const view = boxView(table, seats, () => ({ height: 400, top: 44 }));
		expect(view(366 / 400)).toEqual(underCover(stripView(table, seats), 44 / 400)(366 / 400));
	});

	it('leaves the names, grown with the interface, as much of a box that many times bigger', () => {
		for (const scale of [1.5, 2, 3])
			for (const count of [1, 6, 12])
				for (const height of [164, 220, 400]) {
					const seats = party(count);
					const aspect = 366 / height;
					const own = boxView(table, seats, () => ({ height, top: 44 }))(aspect);
					const big = boxView(table, seats, () => ({
						height: height * scale,
						top: 44 * scale,
						scale,
					}))(aspect);
					const at = `×${scale}, ${count} seated, ${height} px`;
					expect(big.fov, at).toBeCloseTo(own.fov, 6);
					expect(big.shift[1], at).toBeCloseTo(own.shift[1], 6);
					expect(big.dist, at).toBeCloseTo(own.dist, 6);
				}
	});

	it('shrinks the picture toward the foot of a short box just enough to leave the names their room', () => {
		let shrunk = 0;
		for (let count = 1; count <= table.seats.length; count++)
			for (const [width, height] of [
				[366, 164],
				[351, 164],
				[366, 190],
				[351, 220],
			] as const) {
				const seats = party(count);
				const aspect = width / height;
				/** How far down the box the highest name's foot shows, in CSS pixels. */
				const highest = (shot: Shot): number =>
					Math.min(
						...feet(seats).map((foot) => ((1 - onScreen(shot, aspect, foot).y) / 2) * height),
					);
				const shot = boxView(table, seats, () => ({ height, top: 44 }))(aspect);
				const plain = underCover(stripView(table, seats), 44 / height)(aspect);
				const at = `${count} seated, ${width}×${height}`;
				if (highest(plain) >= 44 + boxNameRoom(seats.length)) expect(shot, at).toEqual(plain);
				else {
					// Within a pixel of the room under the cover, and never less.
					shrunk += 1;
					expect(highest(shot), at).toBeGreaterThanOrEqual(44 + boxNameRoom(seats.length) - 1e-6);
					expect(highest(shot), at).toBeLessThan(44 + boxNameRoom(seats.length) + 1);
					// Toward its foot: the faces stay in.
					for (const { x, height: y, z } of seats)
						expect(onScreen(shot, aspect, { x, y: y + 0.3, z }).y, at).toBeGreaterThan(-1);
				}
			}
		// The least height's box shrinks them all, but one or two, whom the strip shows small enough.
		expect(shrunk).toBeGreaterThanOrEqual(2 * (table.seats.length - 2));
	});
});
