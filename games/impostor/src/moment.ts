// The end-of-round moment the Impostor asks for: as the round's result comes, the camera moves in on
// the impostor, and the words say who it was and how the round went, as the production client's
// result says it: got away, caught but guessed the word, caught and guessed wrong, or caught with no
// time to guess. A round cut short has none. It plays once a round, as the result comes on
// this screen: never on a screen that comes in mid-phase, nor again as the room opens again on the
// same phase. What the result shows after it, the scoreboard, waits for it.
import type { StripCues } from '@partydita/game-kit';
import type { GameTranslate } from '@partydita/game-kit';
import type { ImpostorGame, ImpostorOutcome, ImpostorRoundResult } from '@partydita/protocol';
import type { en } from './texts/en';

/** How a round went, in a sentence: a round cut short says why. */
export function outcomeText(
	t: GameTranslate<typeof en>,
	result: Pick<ImpostorRoundResult, 'outcome' | 'guess' | 'reason'>,
): string {
	switch (result.outcome) {
		case 'escaped':
			return t('round.escaped');
		case 'caught_guessed':
			return t('round.caughtGuessed');
		case 'caught':
			return result.guess === undefined
				? t('round.caught')
				: t('round.caughtMissed', { guess: result.guess });
		case 'aborted':
			return t(result.reason === 'not_enough_players' ? 'round.abortedFew' : 'round.aborted');
	}
}

/** A round's moment: which round, who the impostor was, and how it went. */
export interface RoundMoment {
	readonly round: number;
	readonly impostor: string;
	readonly outcome: Exclude<ImpostorOutcome, 'aborted'>;
	/** The caught impostor's last wrong pick, when they picked one. */
	readonly guess?: string;
}

/**
 * The moment that `now` brings, coming after `before`: the round's result, as it comes. None after
 * nothing, as a first screen may come mid-phase, nor for a round cut short.
 */
export function roundMomentBetween(
	before: ImpostorGame | null,
	now: ImpostorGame | null,
): RoundMoment | null {
	if (!before || now?.phase !== 'round_result') return null;
	if (before.phase === 'round_result' && before.view.round === now.view.round) return null;
	const { impostorId, outcome, guess } = now.view.result;
	if (outcome === 'aborted') return null;
	return {
		round: now.view.round,
		impostor: impostorId,
		outcome,
		...(guess === undefined ? {} : { guess }),
	};
}

/** What a moment says, in the game's words. */
export interface MomentWords {
	readonly title: string;
	readonly detail: string;
}

/**
 * Follows the game on screen for its moments: give it each `game` the screen draws, with its
 * phase's deadline, and it asks `strip` for each round's moment once, as it comes, in the words
 * `say` gives. `hold` is told to hold back what the screen shows after the moment as it's asked, and
 * to let it go as the moment gives the screen back.
 */
export function followMoments(
	strip: Pick<StripCues, 'moment'>,
	say: (moment: RoundMoment) => MomentWords,
	hold: (held: boolean) => void,
): (game: ImpostorGame | null, deadline: number | null) => void {
	let before: ImpostorGame | null = null;
	// The last round whose moment was asked for, so that none plays twice.
	let played = 0;
	// How many were asked for: only the latest lets go what's held.
	let asked = 0;
	return (game, deadline) => {
		const moment = roundMomentBetween(before, game);
		before = game;
		if (!moment || moment.round <= played) return;
		played = moment.round;
		const ask = ++asked;
		hold(true);
		const shown = strip.moment({ focus: moment.impostor, ...say(moment), until: deadline });
		void shown.then(() => {
			if (ask === asked) hold(false);
		});
	};
}
