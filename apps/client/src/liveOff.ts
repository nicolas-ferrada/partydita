// Whether turning streamer mode off asks first, and what the question says: where the player is the
// room's last streamer, the door that's on closes with the stream, as the room's view says, and
// someone watches from its audience, whom the stream's end brings in as players, as many as the room
// has places for, and once the game running ends. The counts are the view's as it shows them now:
// who fits, and who comes in, are the room's to decide.
import type { RoomSnapshot, Translate } from '@partydita/core';
import { isMember } from './roomMembers';
import type { StreamerMode } from './streamerMode';

/** What the question says, from the room's view. */
export interface LiveOffWarning {
	/** How many watch from the audience. */
	readonly count: number;
	/** The places the room has for them now. */
	readonly seats: number;
	/** A game runs: they come in as it ends. */
	readonly midGame: boolean;
}

/**
 * What turning streamer mode off would end, as the room's view says, or undefined where it ends
 * nothing anyone watches: out of a room, in its audience, with someone else streaming there, with no
 * door that closes with the stream, as one the host turned on, or with nobody in the audience.
 */
export function liveOffWarning(room: RoomSnapshot | undefined): LiveOffWarning | undefined {
	if (room === undefined || !isMember(room)) return undefined;
	const streamers = room.view.players.filter((player) => player.live === true);
	if (streamers.length !== 1 || streamers[0]?.id !== room.you) return undefined;
	const { audience } = room.view;
	if (audience.closesWithStream !== true || audience.count === 0) return undefined;
	return { count: audience.count, seats: audience.seats, midGame: room.view.game !== null };
}

/**
 * What the question says of who's watching: that they all come in, the first ones while the rest keep
 * watching, or none of them in a full room; and during a game, that whoever comes in does as it ends.
 */
export function liveOffWords(t: Translate, { count, seats, midGame }: LiveOffWarning): string {
	const fit =
		seats >= count
			? count === 1
				? t('liveOff.allFitOne')
				: t('liveOff.allFit', { count })
			: seats === 0
				? count === 1
					? t('liveOff.noneFitsOne')
					: t('liveOff.noneFits', { count })
				: seats === 1
					? t('liveOff.someFitOne', { count })
					: t('liveOff.someFit', { count, seats });
	// In a full room nobody comes in, as the game ends or before.
	return midGame && seats > 0 ? `${fit} ${t('liveOff.midGame')}` : fit;
}

/**
 * Turns the device's streamer mode as the player asks: at once, but off where the room's view says
 * it ends a stream someone watches (`liveOffWarning`), where `ask` opens the question instead, whose
 * "Turn off" turns it.
 */
export function turnStreamerMode(
	on: boolean,
	room: RoomSnapshot | undefined,
	mode: Pick<StreamerMode, 'set'>,
	ask: () => void,
): void {
	if (!on && liveOffWarning(room) !== undefined) ask();
	else mode.set(on);
}
