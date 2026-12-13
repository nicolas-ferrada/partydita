// What a seated player asks of the running 21: a hit or a stand, with the hand it's for, so that a
// late tap never lands on the next; the host's finish; the codes each may be refused with; and the
// keys the room keeps the audience's votes on its seat's decisions under.
import type { Action } from './roomActions';
import type { TwentyOnePhaseViews } from './twentyOneView';

/**
 * Codes any of 21's actions may be refused with, besides any action's (`ACTION_ERROR_CODES`):
 * `not_in_game`, the player has no seat in this game, or no hand in this deal.
 */
export const TWENTY_ONE_ERROR_CODES = ['not_in_game'] as const;

export type TwentyOneErrorCode = (typeof TWENTY_ONE_ERROR_CODES)[number];

/**
 * In the order the server checks them, after the seat:
 * - `stale`: for a hand that is over. Too late: ignore it.
 * - `too_late`: the hand settled, and isn't played anymore.
 * - `done`: the player's hand is done already: they stood, reached 21 or went over.
 */
export const TWENTY_ONE_DECISION_ERROR_CODES = [
	...TWENTY_ONE_ERROR_CODES,
	'stale',
	'too_late',
	'done',
] as const;

export type TwentyOneDecisionErrorCode = (typeof TWENTY_ONE_DECISION_ERROR_CODES)[number];

/**
 * - `not_host`: only the host may, and in a public room (`RoomView.public`), which has none, any
 *   player seated in the game, but a bot.
 * - `wrong_phase`: not on the podium.
 */
export const TWENTY_ONE_HOST_ERROR_CODES = [
	...TWENTY_ONE_ERROR_CODES,
	'not_host',
	'wrong_phase',
] as const;

export type TwentyOneHostErrorCode = (typeof TWENTY_ONE_HOST_ERROR_CODES)[number];

type Decision = Pick<TwentyOnePhaseViews['play'], 'hand'>;

/**
 * Takes one more card in the view's hand, in `play`: send one per press. Reaching 21 or going over
 * makes the hand done.
 */
export function twentyOneHit(view: Decision): Action<TwentyOneDecisionErrorCode> {
	return {
		type: 'game.hit',
		payload: { hand: view.hand },
		errors: TWENTY_ONE_DECISION_ERROR_CODES,
	};
}

/** Stands on the view's hand, in `play`: the hand is done. */
export function twentyOneStand(view: Decision): Action<TwentyOneDecisionErrorCode> {
	return {
		type: 'game.stand',
		payload: { hand: view.hand },
		errors: TWENTY_ONE_DECISION_ERROR_CODES,
	};
}

/**
 * The host, or in a public room anyone seated in the game, leaves the podium now, in `game_over`,
 * and the room goes back to the lobby.
 */
export function twentyOneFinish(): Action<TwentyOneHostErrorCode> {
	return { type: 'game.finish', payload: {}, errors: TWENTY_ONE_HOST_ERROR_CODES };
}

/**
 * What the audience votes on each decision of its seat's hand, by the index the room counts its
 * votes under (`AudienceVote`'s `counts` and `value`): a hit, then a stand. A member votes with the
 * same hit or stand a player sends.
 */
export const TWENTY_ONE_VOTES = ['hit', 'stand'] as const;

/**
 * The key the room keeps the audience's vote on a decision of its seat's hand under
 * (`AudienceVote`): `<hand>:<the seat's card count>`, as the decision opened. Each hit opens the
 * next decision, under the next count.
 */
export function twentyOneVoteKey(hand: number, cards: number): string {
	return `${hand}:${cards}`;
}

/** A key of 21's audience votes: the hand, then the seat's card count. */
const VOTE_KEY = /^([1-9]\d*):[1-9]\d*$/;

/** The hand a key of 21's audience votes is on (`twentyOneVoteKey`), or null for a key off that shape. */
export function twentyOneVoteHand(key: string): number | null {
	const hand = VOTE_KEY.exec(key)?.[1];
	return hand === undefined ? null : Number(hand);
}
