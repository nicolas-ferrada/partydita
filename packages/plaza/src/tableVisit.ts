// The local player's visit to a table: sitting down at a free seat, or at the one they're given,
// while the camera moves to the strip's view of the table, for the strip's shape, moving to another
// when someone who keeps theirs sat there too, the camera moving in close for a moment and back to
// the strip, moving to the other shape's view as the strip changes shape, the views framing the
// seats taken as people sit down and get up, and standing up while the camera moves back to the
// plaza view. And from the plaza, the camera looking at a table, as the client's box over a sheet
// shows it, and back. Its parts are the crowd's, the framing's and the director's: this only says
// when.
import { LOCAL_PLAYER } from './avatars/avatars';
import type { Crowd, Seat } from './avatars/crowd';
import type { Director, View } from './camera/director';
import { createFraming, framedRun, framedSeats, framedView } from './camera/framing';
import { bandView, besideView, spaceBeside, stripView, type StripShape } from './camera/strip';
import { standPlace } from './seatPlaces';
import type { Table, TableId } from './tables';

export interface TableVisit {
	/** The table the player sits at, or is on the way to, if any. */
	readonly table: TableId | null;
	/** The table the camera looks at from the plaza (frameTable), if any. */
	readonly framed: TableId | null;
	/** The strip's shape it frames the tables for (setShape). */
	readonly shape: StripShape;
	/**
	 * Whether the views of the table the player is at, or that the camera looks at from the plaza,
	 * have eased all the way to framing those who sit there now, or there's no such table.
	 */
	readonly settled: boolean;
	/**
	 * Walks the player to `seat` at `table`, by its place among the table's seats, and sits there,
	 * or past the table's seats, stands by the table. Left out, it's the best framed seat that no one
	 * else holds, or with none, the worst framed one held only by those who give it up. The camera
	 * moves to the strip's view of the table, framing the seats taken there, the player's included,
	 * and its middle, and stays there when the player is at the table already: given a seat, they
	 * move to it.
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
	 * band there, or beside a game's column centered over it: at a table, the camera moves from one
	 * strip's view to the other's, unless it's in close, and comes back to the new one. A new column
	 * for the same shape frames the table in the space it leaves, with no move. Wide until it's told.
	 */
	setShape(shape: StripShape): void;
	/**
	 * From the plaza, moves the camera to `table`'s wide strip view, framing the seats taken there as
	 * the strip does, refit to the canvas's shape as it changes, while the player stays where they
	 * are; with null, back to the plaza view. At a table, the camera stays on its strip, and once the
	 * player stands up, it moves to the table this says, or to the plaza view.
	 */
	frameTable(table: TableId | null): void;
	/**
	 * Moves on by `dt` seconds: at a table, or looking at one from the plaza, its views ease to frame
	 * the seats taken there now, by anyone, and its middle (camera/framing.ts), as people sit down
	 * and get up.
	 */
	step(dt: number): void;
}

/**
 * The visits of the crowd's local player to `tables`, with `director` moving the camera between
 * `plazaView` and each table's strip, on a canvas `width()` CSS pixels wide now. Those of the
 * crowd's avatars `givesUp` names give their seat up to the player who finds none free.
 */
export function createTableVisit(
	crowd: Crowd,
	director: Director,
	tables: readonly Table[],
	plazaView: View,
	width: () => number,
	givesUp: (avatar: number) => boolean = () => false,
): TableVisit {
	let shape: StripShape = { kind: 'wide' };
	// The game's column the strip is beside, which the views beside it read on every frame, as the
	// canvas resizes.
	let column = 0;
	const space = (): number => spaceBeside(width(), column);
	/** Whether anyone holds `seat`, the player included, or is on their way to it. */
	const held = (seat: Seat): boolean => crowd.avatars.some((avatar) => avatar.seat === seat);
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
				wide: view((seats) => stripView(table, seats)),
				band: view((seats) => bandView(table, seats)),
				beside: view((seats) => besideView(table, space, seats)),
			};
			return [table.id, { framing, views }];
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
	/** What the camera frames away from a table: the table it looks at, or the plaza view. */
	const away = (): View =>
		(framed === null ? undefined : atTables.get(framed)?.views.wide) ?? plazaView;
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
		get settled() {
			const looked = at ?? framed;
			return looked === null || (atTables.get(looked)?.framing.settled ?? true);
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
			// table from the plaza already: it reads the framing too.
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
			if (next.kind === 'beside') column = next.column;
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
		step(dt) {
			const looked = at ?? framed;
			const table = tables.find((t) => t.id === looked);
			const framing = looked === null ? undefined : atTables.get(looked)?.framing;
			if (!table || !framing) return;
			framing.frame(framedRun(table, held));
			framing.step(dt);
		},
	};
}
