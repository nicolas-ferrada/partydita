// The reveal as the server paces it: which step of the album on screen shows at a moment, from the
// step it started at and since when, each step lasting its own time, a text's, or a drawing's replay
// and then its hold, but for a Zapping's round's phrase, which takes none of its own and shows with
// the drawing after it, as one card; the words each description lights up, its own and the phrase's
// it rescued, once it shows; and whether its points went to whoever drew too.
import type { GameSeat } from '@partydita/game-kit';
import type { DoodlePace, DoodleReveal, DoodleStep } from '@partydita/protocol';

/** How long `step` shows: a text's time, or a drawing's replay and its hold. */
export function stepLength(step: DoodleStep, pace: DoodlePace): number {
	return step.kind === 'text' ? pace.text : pace.drawing + pace.hold;
}

/** The step on screen, and when it started, on the server's clock. */
export interface OnScreen {
	readonly step: number;
	readonly since: number;
}

/**
 * The step of `album` on screen at the server's time `now`, by the reveal: the step it started at
 * until it's over, then each one after in turn, the last one staying. While the clock isn't known,
 * the one it started at. In a round of the Zapping (`zapping`), the first step, the deck's phrase,
 * lasts nothing: it shows with the drawing after it, which is the one on screen from the start.
 */
export function onScreenAt(
	album: readonly DoodleStep[],
	reveal: DoodleReveal,
	pace: DoodlePace,
	now: number | null,
	zapping = false,
): OnScreen {
	const last = album.length - 1;
	let since = reveal.at;
	for (let step = reveal.from; step < last; step++) {
		const shown = album[step];
		if (shown === undefined) break;
		const length = zapping && step === 0 ? 0 : stepLength(shown, pace);
		if (length > 0 && (now === null || now < since + length)) return { step, since };
		since += length;
	}
	return { step: Math.max(reveal.from, last), since };
}

/**
 * The words each step lights up, by step, from the steps shown up to `shown`: a description that
 * rescued words lights its own, and those of the phrase drawn, two steps before it.
 */
export function litIn(
	album: readonly DoodleStep[],
	shown: number,
): ReadonlyMap<number, ReadonlySet<number>> {
	const lit = new Map<number, Set<number>>();
	const light = (step: number, words: readonly number[]): void => {
		const set = lit.get(step) ?? new Set<number>();
		for (const word of words) set.add(word);
		lit.set(step, set);
	};
	album.slice(0, shown + 1).forEach((step, index) => {
		if (step.kind !== 'text' || step.link === null) return;
		light(index, step.link.to);
		light(index - 2, step.link.from);
	});
	return lit;
}

/**
 * Whether a person drew `drawing`, the step before a description, whose points then went to them
 * too: never the game's bot nor one of the room's. One who left, whose seat is gone, still counts
 * as the person they were.
 */
export function drewByPerson(
	drawing: DoodleStep | undefined,
	seatOf: (id: string) => GameSeat | undefined,
): boolean {
	if (drawing?.by == null) return false;
	return seatOf(drawing.by)?.bot !== true;
}
