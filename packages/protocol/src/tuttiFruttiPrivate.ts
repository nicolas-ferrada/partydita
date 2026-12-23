// Tutti Frutti's private view: the category the player wrote, and their saved answers until the
// writing closes. Only ever drawn on the player's own screen.
import { nullable, number, object, oneOf, recordOf, string, type Reader } from './parse';

/**
 * The player's private view in Tutti Frutti, as `welcome.private` and `private` bring it:
 * - a spectator's, a member with no seat yet, in every phase;
 * - a seated player's in `category_write`, with the category they wrote, cleaned, or null;
 * - a seated player's in `writing` and `closing`, with their saved answers by category id, only
 *   those not empty, and in `blocked`, where there are any, what they last sent for a category and
 *   the server didn't keep, as it has a word that isn't allowed: that category has no answer;
 * - null for a seated player in every other phase, and for the audience.
 *
 * It isn't sent again after each save, but after one that changed `blocked`, and one from an earlier phase may linger: read it only in
 * its own phase and for the round on screen, to fill the player's fields back after a reconnection, and
 * to mark those still holding a blocked text.
 */
export type TuttiFruttiPrivateView =
	| { readonly round: number; readonly role: 'spectator' }
	| { readonly round: number; readonly role: 'player'; readonly category: string | null }
	| {
			readonly round: number;
			readonly role: 'player';
			readonly answers: Readonly<Record<string, string>>;
			readonly blocked?: Readonly<Record<string, string>>;
	  }
	| null;

const privateView: Reader<NonNullable<TuttiFruttiPrivateView>> = object((view) => {
	const round = view.required('round', number);
	const role = view.required('role', oneOf(['player', 'spectator']));
	if (role === 'spectator') return { round, role };
	const { answers } = view.optional('answers', recordOf(string));
	if (answers !== undefined) {
		return { round, role, answers, ...view.optional('blocked', recordOf(string)) };
	}
	return { round, role, category: view.required('category', nullable(string)) };
});

/**
 * Reads the player's private view of the running Tutti Frutti. Throws a ProtocolError when it's
 * off-shape.
 */
export function readTuttiFruttiPrivate(data: unknown): TuttiFruttiPrivateView {
	return nullable(privateView)(data, 'private');
}
