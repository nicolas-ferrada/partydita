// A public room's move to a fuller one, as the player's notice reads it from the room: the server
// decides who goes and where, and the notice only says how many are there, counts the seconds down
// and offers "Stay".
import type { RoomSnapshot, Translate } from '@partydita/core';
import type { RoomMove } from '@partydita/protocol';
import { isMember } from './roomMembers';

/**
 * The move the player is told of in `room`: one on its way that would take them, as one of its
 * members who didn't choose to stay. None to its audience, which a move leaves where it is.
 */
export function moveFor(room: RoomSnapshot | undefined): RoomMove | undefined {
	const move = room?.view.move;
	if (move === undefined || room === undefined || !isMember(room)) return undefined;
	return move.stay.includes(room.you) ? undefined : move;
}

/** What the notice says: how many people are in the room they'd go to. */
export function moveText(t: Translate, people: number): string {
	return people === 1 ? t('room.publicMoveOne') : t('room.publicMove', { count: people });
}
