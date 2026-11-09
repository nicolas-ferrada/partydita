// Dilemma's private view: the player's own pick on the open dilemma, before it's revealed. Only ever
// drawn on the player's own screen.
import { dilemmaSide, type DilemmaSide } from './dilemmaView';
import { nullable, number, object, oneOf, type Reader } from './parse';

/**
 * The player's private view in Dilemma, as `welcome.private` and `private` bring it:
 * - a seated player's in `choose`, with the side they picked, or null before they pick;
 * - a spectator's, a member with no seat in this game, in every phase;
 * - null for a seated player in `reveal` and `game_over`, once the picks are public, and for the
 *   audience.
 *
 * It comes right after the `state` that changed it, so for a moment it may still be the last
 * dilemma's: read the pick only for the dilemma on screen (`index`), to show it back after a
 * reconnection.
 */
export type DilemmaPrivateView =
	| { readonly index: number; readonly role: 'player'; readonly choice: DilemmaSide | null }
	| { readonly index: number; readonly role: 'spectator' }
	| null;

const privateView: Reader<NonNullable<DilemmaPrivateView>> = object((view) => {
	const index = view.required('index', number);
	const role = view.required('role', oneOf(['player', 'spectator']));
	if (role === 'spectator') return { index, role };
	return { index, role, choice: view.required('choice', nullable(dilemmaSide)) };
});

/**
 * Reads the player's private view of the running Dilemma. Throws a ProtocolError when it's
 * off-shape.
 */
export function readDilemmaPrivate(data: unknown): DilemmaPrivateView {
	return nullable(privateView)(data, 'private');
}
