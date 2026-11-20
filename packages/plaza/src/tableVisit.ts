// The local player's visit to a table: sitting down at a free seat, or at the one they're given,
// while the camera moves to the strip's view of the table, for the strip's shape, moving to another
// when someone who keeps theirs sat there too, the camera moving in close for a moment and back to
// the strip, moving to the other shape's view as the strip changes shape, the views framing the
// seats taken as people sit down and get up, and standing up while the camera moves back to the
// plaza view. And from the plaza, the camera looking at a table, as the client's box over a sheet
// shows it, clear of what covers the box's top, or in close, as on the player, and back. Its parts
// are the crowd's, the framing's and the director's: this only says when.
import { LOCAL_PLAYER } from './avatars/avatars';
import type { Crowd, Seat } from './avatars/crowd';
import { blendAt, stepBlend } from './blend';
import { boxView, type BoxCover } from './camera/box';
import type { Director, View } from './camera/director';
import { FOLLOW_RATE } from './camera/follow';
import { createFraming, framedRun, framedSeats, framedView } from './camera/framing';
import {
	bandView,
	columnView,
	overFoot,
	wideView,
	type StripCanvas,
	type StripShape,
} from './camera/strip';
import { standPlace } from './seatPlaces';
import type { Table, TableId } from './tables';

/** This close to the cover it eases to, in CSS pixels, it's there. */
const COVER_ARRIVED = 0.01;

export interface TableVisit {
	/** The table the player sits at, or is on the way to, if any. */
	readonly table: TableId | null;
	/** The table the camera looks at from the plaza (frameTable), if any. */
	readonly framed: TableId | null;
	/** The strip's shape it frames the tables for (setShape). */
	readonly shape: StripShape;
	/**
	 * How many CSS pixels at the top of the box the camera keeps clear while it looks at a table
	 * from the plaza, as the names there should: what covers it, eased as that changes. None
	 * otherwise.
	 */
	readonly covered: number;
	/**
	 * Whether the views of the table the player is at, or that the camera looks at from the plaza,
	 * have eased all the way to framing those who sit there now, under what covers the box, or
	 * there's no such table.
	 */
	readonly settled: boolean;
	/**
	 * Walks the player to `seat` at `table`, by its place among the table's seats, and sits there,
	 * or past the table's seats, stands by the table. Left out, it's the best framed seat that no one
	 * else holds, or with none, the worst framed one held only by those who give it up. The camera
	 * moves to the strip's view of the table, framing the seats taken there, the player's included,
	 * and its middle, and those taken by its first step, and stays there when the player is at the
	 * table already: given a seat, they move to it.
	 */
	sitAt(table: TableId, seat?: number): void;
	/** Stands the player up where they are, while the camera moves back to the plaza view. */
	standUp(): void;
	/**
	 * Walks the player at a table to another seat there that no one else holds, or with none, held
	 * only by those who give it up, or with none of those either, to stand by the table: for when
	 * someone who keeps the player's seat sat there too.
	 */
	changeSeat(): void;
	/**
	 * At a table, moves the camera in to `view`, or with null back to the table's strip, on a
	 * canvas of `aspect` now, which grows or shrinks with the move: it sets off from where it frames
	 * now, held there as the canvas changes shape. Away from a table, nothing.
	 */
	closeUp(view: View | null, aspect: number): void;
	/**
	 * Frames the tables for a strip of `shape` from now on, wide along the top of the screen, a slim
	 * band there, or a column at its left, beside the game: at a table, the camera moves from one
	 * strip's view to the other's, unless it's in close, and comes back to the new one. Wide until
	 * it's told.
	 */
	setShape(shape: StripShape): void;
	/**
	 * From the plaza, moves the camera to `table`'s wide strip view, framing the seats taken there as
	 * the strip does, refit to the canvas's shape as it changes, in the box the visit was given, clear
	 * of what covers its top (camera/box.ts), while the player stays where they are; with null, back
	 * to the plaza view. At a table, the camera stays on its strip, and once the player stands up, it
	 * moves to the table this says, or to the plaza view.
	 */
	frameTable(table: TableId | null): void;
	/**
	 * From the plaza, moves the camera to `view`, as in close on the player, or with null back to
	 * the plaza view. A table it looks at from the plaza (frameTable) comes first, and the camera
	 * moves there once that ends. At a table, the camera stays on its strip, and once the player
	 * stands up, it moves there.
	 */
	closeUpAway(view: View | null): void;
	/**
	 * Moves on by `dt` seconds: at a table, or looking at one from the plaza, its views ease to frame
	 * the seats taken there now, by anyone, and its middle (camera/framing.ts), as people sit down
	 * and get up; and the box's view to keep clear of what covers its top now.
	 */
	step(dt: number): void;
}

/**
 * The visits of the crowd's local player to `tables`, with `director` moving the camera between
 * `plazaView` and each table's strip. Those of the crowd's avatars `givesUp` names give their seat
 * up to the player who finds none free. A table it looks at from the plaza is framed in the box
 * `box` says, as tall as the canvas and with what covers its top now, or with none, as its wide
 * strip frames it; and the column leaves the names room over the table by the canvas's height there.
 * Both leave it at the names' scale `box` says. The wide strip frames those seated on the strip
 * `strip` says, over what covers its foot and with the names over them under what covers its top, or
 * on a phone's strip with nothing over it when left out.
 */
export function createTableVisit(
	crowd: Crowd,
	director: Director,
	tables: readonly Table[],
	plazaView: View,
	givesUp: (avatar: number) => boolean = () => false,
	box?: () => BoxCover,
	strip?: () => StripCanvas,
): TableVisit {
	let shape: StripShape = { kind: 'wide' };
	/** Whether anyone holds `seat`, the player included, or is on their way to it. */
	const held = (seat: Seat): boolean => crowd.avatars.some((avatar) => avatar.seat === seat);
	// What covers the box's top, which its views keep clear, eased as it changes, as the plaza view's
	// covers are, so that a notice that comes never moves the camera at once; and whether the camera
	// looked at a table from the plaza on the last step. `box` is first asked on a step: what it reads
	// may not be set up yet as the visit is made.
	let covered = blendAt(0);
	let looking = false;
	const boxNow = box && ((): BoxCover => ({ ...box(), top: covered.value }));
	// Each table's framing, the run of its seats its views frame as people sit down and get up
	// there, and its view of each shape, one each, so that the director knows a view it's already at.
	const atTables = new Map(
		tables.map((table) => {
			const framing = createFraming(framedRun(table, held));
			const view = (of: (seats: readonly Seat[]) => View): View =>
				framedView(
					() => framing.run,
					(run) => of(framedSeats(table, run)),
				);
			const views: Record<StripShape['kind'], View> = {
				wide: view((seats) =>
					strip ? overFoot(wideView(table, seats, strip), strip) : wideView(table, seats),
				),
				band: view((seats) => bandView(table, seats)),
				column: view((seats) => columnView(table, seats, box)),
			};
			const boxed = boxNow ? view((seats) => boxView(table, seats, boxNow)) : views.wide;
			return [table.id, { framing, views, boxed }];
		}),
	);
	/** The view of the strip's shape now at the table of `id`, if it's one. */
	const stripAt = (id: TableId | null): View | undefined =>
		id === null ? undefined : atTables.get(id)?.views[shape.kind];
	/** Whether someone else holds `seat`, or one who keeps it, when `keeping` only counts those. */
	const taken = (seat: Seat, keeping = false): boolean =>
		crowd.avatars.some(
			(avatar) =>
				avatar.id !== LOCAL_PLAYER && avatar.seat === seat && !(keeping && givesUp(avatar.id)),
		);
	/** Sits the player in `seat`, or with none, stands them by `table`. */
	const take = (table: Table, seat: Seat | undefined): void => {
		if (!seat) {
			const { x, z } = standPlace(table.id);
			crowd.walkTo(LOCAL_PLAYER, x, z);
		} else if (crowd.find(LOCAL_PLAYER)?.seat !== seat) crowd.sit(LOCAL_PLAYER, seat);
	};
	/**
	 * Walks the player to the best framed seat at `table` that's free besides `leaving`, or with none,
	 * to the worst framed one held only by those who give it up.
	 */
	const sitFree = (table: Table, leaving: Seat | null): void => {
		// The seats come best framed first, and with every one taken, the player stands by the table.
		let free = table.seats.find((s) => s !== leaving && !taken(s));
		// The worst framed: those who give theirs up take the free seats from the best framed one
		// outward, so the last of them moves, and no other.
		for (let i = table.seats.length - 1; !free && i >= 0; i--) {
			const seat = table.seats[i];
			if (seat && seat !== leaving && !taken(seat, true)) free = seat;
		}
		take(table, free);
	};
	let at: TableId | null = null;
	let framed: TableId | null = null;
	let close: View | null = null;
	// The table the player sat down at, framed at once as the camera set off, until its first step.
	let setting: TableId | null = null;
	/**
	 * What the camera frames away from a table: the table it looks at, or the close-up there, or the
	 * plaza view.
	 */
	const away = (): View =>
		(framed === null ? undefined : atTables.get(framed)?.boxed) ?? close ?? plazaView;
	/**
	 * Frames those who sit at `table` now, the player included, easing there from where the framing
	 * is, unless the camera is settled on a view that doesn't read it, or isn't `looking` at it: then
	 * at once, so that the camera moves there once.
	 */
	const frameNow = (table: Table, looking: boolean): void => {
		atTables.get(table.id)?.framing.frame(framedRun(table, held), director.settled && !looking);
	};
	return {
		get table() {
			return at;
		},
		get framed() {
			return framed;
		},
		get shape() {
			return shape;
		},
		get covered() {
			return at === null && framed !== null ? covered.value : 0;
		},
		get settled() {
			const looked = at ?? framed;
			const eased = at !== null || covered.value === covered.goal;
			return looked === null || ((atTables.get(looked)?.framing.settled ?? true) && eased);
		},
		sitAt(id, seat) {
			const table = tables.find((t) => t.id === id);
			const strip = stripAt(id);
			if (!table || !strip) return;
			if (at === id) {
				if (seat !== undefined) take(table, table.seats[seat]);
				return;
			}
			if (seat === undefined) sitFree(table, null);
			else take(table, table.seats[seat]);
			at = id;
			// Framed for who sits there as the camera sets off, the player's seat included: it moves
			// there once. Unless the camera is still on its way back from the table: that move sets
			// off from the strip's view, which reads the framing, so the framing eases from where it
			// is, and the camera turns back from where it is. And unless the camera looks at the
			// table from the plaza already: it reads the framing too. Framed at once, so is whoever
			// sits there by the camera's first step, as the room's bots do once told the player sat:
			// eased in, the camera set off for the player's seat and the middle ones, and stepped back
			// for theirs on its way, turning as it passed each seat.
			setting = director.settled && framed !== id ? id : null;
			frameNow(table, framed === id);
			director.go(strip);
		},
		changeSeat() {
			const table = tables.find((t) => t.id === at);
			const seat = crowd.find(LOCAL_PLAYER)?.seat ?? null;
			if (table && seat) sitFree(table, seat);
		},
		closeUp(view, aspect) {
			const strip = stripAt(at);
			if (strip) director.go(view ?? strip, aspect);
		},
		setShape(next) {
			const was = stripAt(at);
			shape = next;
			const strip = stripAt(at);
			// Not held: both strips' views follow the canvas as it changes shape along with the move,
			// so it sets off from what the camera frames as it starts, and arrives at what the new
			// strip frames once the canvas has its new shape.
			if (strip && was && director.view === was) director.go(strip);
		},
		standUp() {
			if (at === null) return;
			// Still on the way, it stops where it is.
			crowd.stop(LOCAL_PLAYER);
			crowd.stand(LOCAL_PLAYER);
			at = null;
			director.go(away());
		},
		frameTable(id) {
			const table = id === null ? undefined : tables.find((t) => t.id === id);
			if (id === framed || (id !== null && !table)) return;
			framed = id;
			if (at !== null) return;
			if (table) frameNow(table, false);
			director.go(away());
		},
		closeUpAway(view) {
			if (view === close) return;
			close = view;
			if (at === null) director.go(away());
		},
		step(dt) {
			// Taken as it is as the camera sets off to look at a table from the plaza, which it moves
			// to anyway, and as the client's box takes its place; eased after, the move back included.
			const from = at === null && framed !== null;
			const cover = box?.().top ?? 0;
			if (from && !looking) covered = blendAt(cover);
			else {
				covered.goal = cover;
				stepBlend(covered, FOLLOW_RATE, dt);
				if (Math.abs(covered.value - cover) < COVER_ARRIVED) covered = blendAt(cover);
			}
			looking = from;
			const looked = at ?? framed;
			const table = tables.find((t) => t.id === looked);
			const framing = looked === null ? undefined : atTables.get(looked)?.framing;
			const setOff = setting !== null && setting === at;
			setting = null;
			if (!table || !framing) return;
			framing.frame(framedRun(table, held), setOff);
			framing.step(dt);
		},
	};
}
