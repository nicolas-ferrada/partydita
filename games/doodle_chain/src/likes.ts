// The "me encanta" of the reveal: who may give one, and to which step. One per album, which the
// player may move: a step already shown, not their own, nor a bot's, nor one the game filled, nor a
// drawing the host hid.
import type { GameSeat } from '@partydita/game-kit';
import type { DoodleStep } from '@partydita/protocol';

/** Whether the player may give a "me encanta": a person seated in the game, never the audience. */
export function likes({
	watching,
	inAudience,
}: {
	readonly watching: boolean;
	readonly inAudience: boolean;
}): boolean {
	return !watching && !inAudience;
}

/**
 * Whether `step` takes the player's "me encanta": a person's, other than `you`, that they made
 * themselves, and not hidden. One who left, whose seat is gone, still counts as the person they were.
 */
export function likeable(
	step: DoodleStep,
	you: string,
	seatOf: (id: string) => GameSeat | undefined,
): boolean {
	if (step.by === null || step.by === you || step.filled) return false;
	if (step.kind === 'drawing' && step.hidden) return false;
	return seatOf(step.by)?.bot !== true;
}
