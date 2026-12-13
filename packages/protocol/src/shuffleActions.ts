// What the host asks of the running Zapping: the skip, with the round it's for, so that a late tap
// never skips the next; the podium's finish; and the codes each may be refused with. A round's
// actions are its game's own, sent as that game sends them.
import type { Action } from './roomActions';
import type { ShuffleView } from './shuffleView';

/**
 * How long after the wheel last spun (the view's `spinAt`, on the server's clock) a skip is
 * refused as `too_soon`, so that a double tap can't skip two games: from then on, it may go again.
 */
export const SHUFFLE_SKIP_AFTER_MS = 2_000;

/**
 * The match points a round gives each place, from the first, a game rule the screen says: every
 * lower place gets the last, and no place gets nothing. The last round doubles them when it counts
 * double. The view says what each player won.
 */
export const SHUFFLE_PLACE_POINTS = [10, 7, 5, 3, 2, 1] as const;

/**
 * In the order the server checks them:
 * - `not_host`: only the host may, also while only watching.
 * - `public_room`: a public room (`RoomView.public`) has no host, so nobody may: the round goes on
 *   to its deadline.
 * - `wrong_phase`: in `standings` or `game_over`, or with no game to skip.
 * - `bad_payload`: its round isn't a number.
 * - `stale`: for a round that is no longer the current one: a skip never carries over. Too late:
 *   ignore it.
 * - `too_soon`: within `SHUFFLE_SKIP_AFTER_MS` of the wheel's last spin.
 */
export const SHUFFLE_SKIP_ERROR_CODES = [
	'not_host',
	'public_room',
	'wrong_phase',
	'bad_payload',
	'stale',
	'too_soon',
] as const;

export type ShuffleSkipErrorCode = (typeof SHUFFLE_SKIP_ERROR_CODES)[number];

/**
 * - `not_in_game`: the player isn't in the match.
 * - `not_host`: only the host may, and in a public room (`RoomView.public`), which has none, any
 *   player in the match, but a bot.
 * - `wrong_phase`: not on the podium.
 */
export const SHUFFLE_FINISH_ERROR_CODES = ['not_in_game', 'not_host', 'wrong_phase'] as const;

export type ShuffleFinishErrorCode = (typeof SHUFFLE_FINISH_ERROR_CODES)[number];

/**
 * The host skips the view's round, never in a public room: in `spin` the game the wheel just
 * picked, or the round being played. Nobody scores it, its game won't come up again while another
 * fits, and the wheel spins again for the same round. Send it without `at_step`: its round guards it, so a skip asked as the
 * round's game moves to its next phase still lands.
 */
export function shuffleSkip(view: Pick<ShuffleView, 'stage'>): Action<ShuffleSkipErrorCode> {
	return {
		type: 'game.skip_game',
		payload: { stage: view.stage },
		errors: SHUFFLE_SKIP_ERROR_CODES,
	};
}

/**
 * The host, or in a public room anyone in the match, leaves the podium now, in `game_over`, and the
 * room goes back to the lobby.
 */
export function shuffleFinish(): Action<ShuffleFinishErrorCode> {
	return { type: 'game.finish', payload: {}, errors: SHUFFLE_FINISH_ERROR_CODES };
}
