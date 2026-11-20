// The room the open sheets take, as the screen around them lays out what shows over them on a
// phone: each sheet tells how tall it stands, and whether a keyboard covers part of the page, and
// the screen tells them whether its box shows over them, as the plaza's does on a phone held
// upright, and whether it shows through their veils, as the plaza in close on the player beside a
// computer's panel; and a sheet that opens while another is open learns that it stands over it. The
// screen provides it to the sheets it holds; a sheet with none stands under its veil.
import { getContext, setContext } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';

/**
 * What shows over the sheets: nothing; the screen's box, which keeps its least height clear over
 * every sheet and shows through their veil; or that box out of sight while a keyboard covers part
 * of the page, its room left to the sheets.
 */
export type SheetBox = 'none' | 'shown' | 'away';

/** How the open sheets stand. */
export interface SheetStand {
	/** The tallest's height, in CSS pixels. */
	readonly height: number;
	/** Whether a phone's keyboard covers part of the page. */
	readonly keyboard: boolean;
}

/** One open sheet, as it tells the room how it stands. */
export interface OpenSheet {
	/** Whether another sheet was open as it opened, which it stands over. */
	readonly over: boolean;
	/** Its height in CSS pixels now, and whether a keyboard covers part of the page. */
	stand(height: number, keyboard: boolean): void;
	/** It closed. */
	close(): void;
}

export interface SheetRoom {
	/** What shows over the sheets now. */
	readonly box: SheetBox;
	/**
	 * Whether the screen shows through the sheets' veils now, unshaded, as the plaza in close on the
	 * player while they change their character: a tap there still closes the sheet over it.
	 */
	readonly clear: boolean;
	/** How the open sheets stand, once one has told; none while none has. */
	readonly stand: SheetStand | undefined;
	/** A sheet opens: it tells the room how it stands by what this returns, and that it closed. */
	open(): OpenSheet;
}

/**
 * The room of a screen whose box over the sheets `box` says, from how they stand, and that shows
 * through their veils while `clear` says.
 */
export function createSheetRoom(
	box: () => SheetBox,
	clear: () => boolean = () => false,
): SheetRoom {
	// Each open sheet's stand, once it has told it.
	const stands = new SvelteMap<object, SheetStand>();
	const stand = $derived.by((): SheetStand | undefined => {
		let tallest: SheetStand | undefined;
		for (const one of stands.values()) {
			tallest = {
				height: Math.max(tallest?.height ?? 0, one.height),
				keyboard: (tallest?.keyboard ?? false) || one.keyboard,
			};
		}
		return tallest;
	});
	// How many sheets are open now, whether they've told their stand or not: read only as one opens.
	let opened = 0;
	return {
		get box() {
			return box();
		},
		get clear() {
			return clear();
		},
		get stand() {
			return stand;
		},
		open() {
			const sheet = {};
			const over = opened > 0;
			opened += 1;
			let closed = false;
			return {
				over,
				stand(height, keyboard) {
					const was = stands.get(sheet);
					if (was?.height === height && was.keyboard === keyboard) return;
					stands.set(sheet, { height, keyboard });
				},
				close() {
					if (!closed) opened -= 1;
					closed = true;
					stands.delete(sheet);
				},
			};
		},
	};
}

/** The context the room is given to sheets by: for a test drawing a sheet in one. */
export const SHEET_ROOM = Symbol('sheetRoom');

/** Gives the sheets this component holds, and theirs, `room` to stand in. */
export function provideSheetRoom(room: SheetRoom): void {
	setContext(SHEET_ROOM, room);
}

/** The room the screen gave the sheet being created, if any. */
export const sheetRoomHere = (): SheetRoom | undefined =>
	getContext<SheetRoom | undefined>(SHEET_ROOM);
