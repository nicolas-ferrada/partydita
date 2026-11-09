// Rate's private view: the player's secret number, their but and idea while they write, and their
// guess for the but on screen. Only ever drawn on the player's own screen.
import { nullable, number, object, oneOf, string, type Reader } from './parse';

/**
 * The player's private view in Rate, as `welcome.private` and `private` bring it:
 * - a spectator's, a member with no seat, in every phase;
 * - a seated player's in `writing`, with their secret number, the but they sent, cleaned, or null
 *   before they send one, their idea, and how many more ideas they may ask for this round;
 * - in `rating`, with their number, the but on screen (`index`), whether it's their own, which they
 *   can't guess, and their guess for it, or null;
 * - in `reveal`, with their number;
 * - in `round_result` and `game_over`, with no number;
 * - null for the audience.
 *
 * A seated player's number is null when they have none this round, as when they sat after the
 * deal: then the server refuses their but as from one with no seat (`not_in_game`).
 *
 * It comes right after the `state` that changed it, so for a moment it may still be the last
 * phase's, or the last but's: read it only for the round on screen, and the guess and `own` only
 * for the but on screen (`index`).
 */
export type RatePrivateView =
	| { readonly round: number; readonly role: 'spectator' }
	| {
			readonly round: number;
			readonly role: 'player';
			readonly target: number | null;
			readonly but: string | null;
			readonly idea: string | null;
			readonly ideasLeft: number;
	  }
	| {
			readonly round: number;
			readonly role: 'player';
			readonly target: number | null;
			readonly index: number;
			readonly own: boolean;
			readonly rating: number | null;
	  }
	| { readonly round: number; readonly role: 'player'; readonly target: number | null }
	| null;

const flag = oneOf([true, false]);

const privateView: Reader<NonNullable<RatePrivateView>> = object((view) => {
	const round = view.required('round', number);
	const role = view.required('role', oneOf(['player', 'spectator']));
	if (role === 'spectator') return { round, role };
	const target = view.required('target', nullable(number));
	const { ideasLeft } = view.optional('ideasLeft', number);
	if (ideasLeft !== undefined) {
		const but = view.required('but', nullable(string));
		const idea = view.required('idea', nullable(string));
		return { round, role, target, but, idea, ideasLeft };
	}
	const { index } = view.optional('index', number);
	if (index !== undefined) {
		const own = view.required('own', flag);
		const rating = view.required('rating', nullable(number));
		return { round, role, target, index, own, rating };
	}
	return { round, role, target };
});

/** Reads the player's private view of the running Rate. Throws a ProtocolError when it's off-shape. */
export function readRatePrivate(data: unknown): RatePrivateView {
	return nullable(privateView)(data, 'private');
}
