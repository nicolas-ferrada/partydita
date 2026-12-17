// Garabato en cadena's private view: in a turn, the chain the player works on and the step before
// theirs in it, a phrase to draw or a drawing to describe, with their idea from the deck while they
// write; in the reveal and on the podium, which step of each album got their "me encanta". Only ever
// drawn on the player's own screen. It never carries what they wrote or drew: the screen keeps that.
import { nullable, number, object, oneOf, recordOf, string, type Reader } from './parse';

/** The step before the player's in their chain: a phrase to draw, or a drawing to describe. */
export type DoodlePrev =
	| { readonly kind: 'text'; readonly text: string }
	/** The drawing's blob id, which `readBlob` asks for, or null for a blank one. */
	| { readonly kind: 'drawing'; readonly drawing: string | null };

/** A seated player's view in a turn. */
export interface DoodleTurnPrivate {
	readonly role: 'player';
	readonly turn: number;
	/** The chain they work on this turn. */
	readonly chain: number;
	/** Null in the writing, the chain's first step. */
	readonly prev: DoodlePrev | null;
	/** In the writing: their idea from the deck. Null otherwise. */
	readonly idea: string | null;
	/** In the writing: how many more ideas they may ask for this game. Null otherwise. */
	readonly ideasLeft: number | null;
}

/** A seated player's view in the reveal and on the podium. */
export interface DoodleLikesPrivate {
	readonly role: 'player';
	/** By album, as its index in a string: the step they gave their "me encanta" to. */
	readonly likes: Readonly<Record<string, number>>;
}

/**
 * The player's private view in Garabato en cadena, as `welcome.private` and `private` bring it: a
 * seated player's in a turn, or in the reveal and on the podium; a spectator's, for anyone else; or
 * null for the audience. It comes right after the `state` that changed it, so for a moment it may
 * still be the last turn's: read it only for the turn on screen.
 */
export type DoodleChainPrivateView =
	DoodleTurnPrivate | DoodleLikesPrivate | { readonly role: 'spectator' } | null;

const prev: Reader<DoodlePrev> = object((found) => {
	const kind = found.required('kind', oneOf(['text', 'drawing']));
	return kind === 'text'
		? { kind, text: found.required('text', string) }
		: { kind, drawing: found.required('drawing', nullable(string)) };
});

const privateView: Reader<NonNullable<DoodleChainPrivateView>> = object((view) => {
	const role = view.required('role', oneOf(['player', 'spectator']));
	if (role === 'spectator') return { role };
	const { likes } = view.optional('likes', recordOf(number));
	if (likes !== undefined) return { role, likes };
	return {
		role,
		turn: view.required('turn', number),
		chain: view.required('chain', number),
		prev: view.required('prev', nullable(prev)),
		idea: view.optional('idea', string).idea ?? null,
		ideasLeft: view.optional('ideasLeft', number).ideasLeft ?? null,
	};
});

/**
 * Reads the player's private view of the running Garabato en cadena. Throws a ProtocolError when
 * it's off-shape.
 */
export function readDoodleChainPrivate(data: unknown): DoodleChainPrivateView {
	return nullable(privateView)(data, 'private');
}
