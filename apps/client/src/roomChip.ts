// Who's in the room, as the room's chip at the top of the plaza shows them: how many, bots
// included, as the room's panel lists them, and on a computer the first few of them in the room's
// order, whose faces it shows before that count, as the founder's boards draw it.
import type { RoomSnapshot } from '@partydita/core';
import type { Layout } from '@partydita/ui';
import { membersOf, type Member } from './roomMembers';

/** The most faces the room's chip shows. */
export const CHIP_FACES = 5;

/** Who's in the room, as its chip shows them. */
export interface ChipCrowd {
	/** How many are in the room. */
	readonly count: number;
	/** The first of them in the room's order, `CHIP_FACES` at most, whose faces it shows. */
	readonly faces: readonly Member[];
}

/**
 * Who's in `room`, as its chip shows them on a page laid out for `layout`. A phone shows no faces,
 * and gets none: the chip's markup is the same on both, but a face that mounts renders its 3D
 * portrait or loads its photo, which a cheap phone shouldn't pay for faces it never shows.
 */
export function chipCrowd(room: RoomSnapshot, layout: Layout): ChipCrowd {
	const members = membersOf(room);
	return {
		count: members.length,
		faces: layout === 'computer' ? members.slice(0, CHIP_FACES) : [],
	};
}
