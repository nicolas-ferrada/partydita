// What the plaza tells of one avatar's walk, the local player's: where they are and what they're
// doing, each time that changes, and while steered, every so often besides. Whoever passes it on
// decides how often it goes out: this only tells what changed.
import { centimetres } from '@partydita/protocol';
import type { AvatarView, Crowd } from './avatars/crowd';
import type { Point } from './nav/grid';
import type { Table } from './tables';
import { headingOf, type Walk } from './walk';

/**
 * While steered, the walk is told again this often at least, in seconds, with where they are now:
 * those it's passed on to play the heading themselves, and drift from where they really are.
 */
export const STEERED_EVERY = 1;

/** A heading that turns by less than this, in degrees, isn't told again: a stick's tremble. */
const HEADING_STEP = 1;

export interface WalkReport {
	/** The avatar's walk now, with where they are now. */
	now(): Walk;
	/** Looks at the avatar after a step of `dt` seconds, and tells their walk if it changed. */
	update(dt: number): void;
	/**
	 * Tells their walk now if it says anything that wasn't told, whether or not they've come to
	 * rest: for a page that hides, which draws no frame for them to rest on, or for a walk that
	 * others answer before the next frame, as sitting down.
	 */
	tellNow(): void;
}

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Whether two places are one as the room takes them: to the centimetre. */
const samePlace = (a: Point, b: Point): boolean =>
	centimetres(a.x) === centimetres(b.x) && centimetres(a.z) === centimetres(b.z);

/** How far apart two headings are, in degrees, the short way around. */
function turnBetween(a: number, b: number): number {
	const d = Math.abs(a - b) % 360;
	return d > 180 ? 360 - d : d;
}

/**
 * Whether `next` says anything that `told` didn't. Standing, where they stand is told again once
 * they're `resting`, if it isn't where it was told: where a slide they were let go into ended, if not
 * where it was foreseen, or where they stepped aside to.
 */
function differs(told: Walk, next: Walk, resting: boolean): boolean {
	if (told.kind === 'standing' && next.kind === 'standing')
		return resting && !samePlace(told.at, next.at);
	if (told.kind === 'walking' && next.kind === 'walking') return distance(told.to, next.to) > 0.01;
	if (told.kind === 'steered' && next.kind === 'steered')
		return turnBetween(told.heading, next.heading) >= HEADING_STEP;
	if (told.kind === 'sitting' && next.kind === 'sitting')
		return told.seat.table !== next.seat.table || told.seat.seat !== next.seat.seat;
	return true;
}

/** The walk of avatar `id` in `crowd`, at `tables`' seats, told to `tell` as it changes. */
export function createWalkReport(
	crowd: Crowd,
	id: number,
	tables: readonly Table[],
	tell: (walk: Walk) => void,
): WalkReport {
	const walkOf = (a: AvatarView): Walk => {
		const at = { x: a.x, z: a.z };
		if (a.seat) {
			for (const table of tables) {
				const seat = table.seats.indexOf(a.seat);
				if (seat >= 0) return { kind: 'sitting', at, seat: { table: table.id, seat } };
			}
		}
		if (a.steer && (a.steer.x !== 0 || a.steer.z !== 0))
			return { kind: 'steered', at, heading: headingOf(a.steer.x, a.steer.z) };
		const to = a.pending ?? a.path[a.path.length - 1];
		if (to) return { kind: 'walking', at, to: { x: to.x, z: to.z } };
		// Let go, they're told where they'll come to rest, so that a walk there isn't overshot, and
		// standing still, where they stand, stepped aside from whoever stands too close.
		const rest = crowd.restsAt(id);
		return { kind: 'standing', at: { x: rest.x, z: rest.z } };
	};
	const find = (): AvatarView => {
		const a = crowd.find(id);
		if (!a) throw new Error(`No avatar ${id} in the plaza`);
		return a;
	};
	const current = (): Walk => walkOf(find());
	let told = current();
	let since = 0;
	const say = (next: Walk): void => {
		told = next;
		since = 0;
		tell(next);
	};
	return {
		now: current,
		update(dt) {
			since += dt;
			const a = find();
			const next = walkOf(a);
			// Where they'll rest was told as they were let go, and they rest once they stand still where
			// they ease to: a spot they step aside to only for a moment, as whoever is too close comes
			// to stand elsewhere, isn't told.
			const { target } = a;
			const resting = a.anchor !== null && target !== null && a.x === target.x && a.z === target.z;
			if (differs(told, next, resting) || (next.kind === 'steered' && since >= STEERED_EVERY))
				say(next);
		},
		tellNow() {
			const next = current();
			if (differs(told, next, true)) say(next);
		},
	};
}
