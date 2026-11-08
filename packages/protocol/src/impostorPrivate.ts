// The Impostor's private view: whether the player is the impostor, and the word for a civilian. Only
// ever drawn on the player's own screen.
import { impostorCategory, type ImpostorCategory } from './impostorView';
import { nullable, number, object, oneOf, ProtocolError, string, type Reader } from './parse';

/** A seated player's role: a civilian, who knows the word, or the impostor, who doesn't. */
export const IMPOSTOR_ROLES = ['civilian', 'impostor'] as const;

export type ImpostorRole = (typeof IMPOSTOR_ROLES)[number];

/** What a seated player knows, of either role. */
interface Seat {
	readonly round: number;
	readonly category: ImpostorCategory;
	/** Whom the player votes for now, cleared when a new ballot opens. */
	readonly myVote: string | null;
}

/**
 * The player's private view in the Impostor, as `welcome.private` and `private` bring it:
 * - a seated player's from `role_reveal` to `impostor_guess`: a civilian's, with the word, or the
 *   impostor's, without it;
 * - a spectator's, a member with no seat yet, in every phase;
 * - null for a seated player in `round_result` and `game_over`, once the word is public, and for
 *   the audience and stream screens.
 *
 * It comes right after the `state` that changed it, so for a moment it may still be the last
 * round's: its `round` tells.
 */
export type ImpostorPrivateView =
	| (Seat & { readonly role: 'civilian'; readonly word: string })
	| (Seat & { readonly role: 'impostor'; readonly word: null })
	| { readonly round: number; readonly role: 'spectator' }
	| null;

const PRIVATE_ROLES = [...IMPOSTOR_ROLES, 'spectator'] as const;

const nothing: Reader<null> = (value, at) => {
	if (value !== null) throw new ProtocolError(at, 'null');
	return null;
};

const privateView: Reader<NonNullable<ImpostorPrivateView>> = object((view) => {
	const round = view.required('round', number);
	const role = view.required('role', oneOf(PRIVATE_ROLES));
	if (role === 'spectator') return { round, role };
	const category = view.required('category', impostorCategory);
	const myVote = view.required('myVote', nullable(string));
	// The impostor's word is null: one sent to them anyway is off-shape, never shown.
	return role === 'civilian'
		? { round, role, category, word: view.required('word', string), myVote }
		: { round, role, category, word: view.required('word', nothing), myVote };
});

/**
 * Reads the player's private view of the running Impostor. Throws a ProtocolError when it's
 * off-shape.
 */
export function readImpostorPrivate(data: unknown): ImpostorPrivateView {
	return nullable(privateView)(data, 'private');
}
