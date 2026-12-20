// A drawing that shouldn't be on the table, in the reveal: which one a player may report, which one
// the host may hide for everyone, and what shows in a drawing's place once it's gone, hidden by the
// host for everyone or reported by the player, on their screen alone, as long as the report stands.
import type { ActionOutcome, GameSeat } from '@partydita/game-kit';
import type { DoodleDrawingStep, DoodleStep } from '@partydita/protocol';
import { likeable } from './likes';

/** A drawing with its blob, which the room reads to anyone it shows to. */
export type ShownDrawing = DoodleDrawingStep & { readonly drawing: string };

/**
 * Whether the player may report `step`: a member of the room, seated or watching, never the
 * audience, on a drawing that has a blob, by another person themselves. The steps a report takes are
 * the ones a "me encanta" takes: never the player's own, a bot's, one the game filled or one the
 * host hid.
 */
export function reportable(
	step: DoodleStep,
	{ you, inAudience }: { readonly you: string; readonly inAudience: boolean },
	seatOf: (id: string) => GameSeat | undefined,
): step is ShownDrawing {
	return (
		!inAudience && step.kind === 'drawing' && step.drawing !== null && likeable(step, you, seatOf)
	);
}

/** Whether the host may hide `step`: any drawing that has a blob, a bot's too. */
export function hideable(step: DoodleStep, hosting: boolean): step is ShownDrawing {
	return hosting && step.kind === 'drawing' && step.drawing !== null && !step.hidden;
}

/** Why a drawing is gone from the player's screen. */
export type Gone = 'hidden' | 'reported';

/**
 * What shows in place of `step`, where it's gone: hidden by the host, for everyone, or reported by
 * the player, whose `reported` blobs this screen keeps for the rest of the game. Null for one that
 * shows.
 */
export function goneOf(step: DoodleStep, reported: ReadonlySet<string>): Gone | null {
	if (step.kind !== 'drawing') return null;
	if (step.hidden) return 'hidden';
	return step.drawing !== null && reported.has(step.drawing) ? 'reported' : null;
}

/**
 * Whether the drawing a report was sent for stays gone from the player's screen, as it went at once:
 * whatever the room answered, but that it was too fast, whose refusal asks to try again, so the
 * drawing comes back with its report; and but where nothing went, while the room opened again.
 */
export function reportStands(outcome: ActionOutcome | null): boolean {
	if (outcome === null) return false;
	return outcome.ok || outcome.why !== 'refused' || outcome.code !== 'rate_limited';
}
