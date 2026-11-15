// Who's in the room, as the room's chip at the top of the plaza shows them: how many, bots
// included, as the room's panel lists them, and the first few of them in the room's order, whose
// faces a computer shows before that count, as the founder's boards draw it.
import type { RoomSnapshot } from '@partydita/core';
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

export function chipCrowd(room: RoomSnapshot): ChipCrowd {
	const members = membersOf(room);
	return { count: members.length, faces: members.slice(0, CHIP_FACES) };
}
