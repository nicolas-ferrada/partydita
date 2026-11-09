// Trivia's private view: the player's own answer to the open question, before it's revealed. Only
// ever drawn on the player's own screen.
import { nullable, number, object, oneOf, type Reader } from './parse';

/**
 * The player's private view in Trivia, as `welcome.private` and `private` bring it:
 * - a seated player's in `question`, with the option they answered, as an index in the server's
 *   order, or null before they answer;
 * - a spectator's, a member with no seat yet, in every phase;
 * - null for a seated player in `reveal` and `game_over`, once the answers are public, and for the
 *   audience.
 *
 * It comes right after the `state` that changed it, so for a moment it may still be the last
 * question's: read the answer only for the question on screen (`index`), to show it back after a
 * reconnection.
 */
export type QuizPrivateView =
	| { readonly index: number; readonly role: 'player'; readonly choice: number | null }
	| { readonly index: number; readonly role: 'spectator' }
	| null;

const privateView: Reader<NonNullable<QuizPrivateView>> = object((view) => {
	const index = view.required('index', number);
	const role = view.required('role', oneOf(['player', 'spectator']));
	if (role === 'spectator') return { index, role };
	return { index, role, choice: view.required('choice', nullable(number)) };
});

/**
 * Reads the player's private view of the running Trivia. Throws a ProtocolError when it's
 * off-shape.
 */
export function readQuizPrivate(data: unknown): QuizPrivateView {
	return nullable(privateView)(data, 'private');
}
