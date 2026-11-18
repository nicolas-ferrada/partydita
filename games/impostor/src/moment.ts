// The end-of-round moment the Impostor asks for: as the round's result comes, the camera moves in on
// the impostor, the words say who it was and how the round went, as the production client's result
// says it, and the table plays its stunt: caught, the impostor is flung into the fountain, or onto
// its rim, on their feet, when they guessed the word; got away, everyone else at the table is blown
// back off their poufs. A round cut short has none. It plays once a round, as the result comes on
// this screen: never on a screen that comes in mid-phase, nor again as the room opens again on the
// same phase. What the result shows after it, the scoreboard, waits for it.
import type { GameTranslate, Moment, StripStunt } from '@partydita/game-kit';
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

/** A round's moment: which round, the impostor it moves in on, how it went, and its stunt. */
export interface RoundMoment extends Moment {
	readonly outcome: Exclude<ImpostorOutcome, 'aborted'>;
	/** The caught impostor's last wrong pick, when they picked one. */
	readonly guess?: string;
	readonly stunts: readonly StripStunt[];
}

/**
 * The stunt a round that went as `outcome` plays at the table, among the seated `players`: a caught
 * impostor flung into the fountain, wrong or out of time, or onto its rim when they guessed the word;
 * one who got away blows everyone else seated back off their poufs. `players` never holds the
 * audience's seat, nor anyone who left, so neither is flung; and an impostor no longer seated, as one
 * who left, plays none.
 */
export function roundStunts(
	outcome: RoundMoment['outcome'],
	impostorId: string,
	players: readonly string[],
): readonly StripStunt[] {
	if (!players.includes(impostorId)) return [];
	switch (outcome) {
		case 'caught':
			return [{ stunt: 'launched', ids: [impostorId], to: 'fountain' }];
		case 'caught_guessed':
			return [{ stunt: 'launched', ids: [impostorId], to: 'rim' }];
		case 'escaped': {
			const others = players.filter((id) => id !== impostorId);
			return others.length > 0 ? [{ stunt: 'blownBack', ids: others }] : [];
		}
	}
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
		focus: impostorId,
		outcome,
		...(guess === undefined ? {} : { guess }),
		stunts: roundStunts(outcome, impostorId, now.view.players),
	};
}
