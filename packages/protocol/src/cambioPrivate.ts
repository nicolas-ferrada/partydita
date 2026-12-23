// ¡Cambio!'s private view: the server's verdict on each of the player's own results in the block,
// which comes before the public view says it. Only ever drawn on the player's own screen.
import { arrayOf, nullable, number, object, oneOf, type Reader } from './parse';

/**
 * The server's verdict on one of the player's results: passed or not, a miss before its goal
 * failing it; how well its goal was played, 0 to 1000, 0 for a failure; and their points past the
 * goal, which a failure keeps too.
 */
export interface CambioOwnVerdict {
	readonly ok: boolean;
	readonly precision: number;
	readonly extra: number;
}

/**
 * The player's private view in ¡Cambio!, as `welcome.private` and `private` bring it: only while a
 * block is played, to each player in it, updated after each of their results; null in the other
 * phases. After a reconnection, it says what the server already decided of them this block. Match
 * its `block` with the public view's: for a moment, it may still be another block's.
 */
export type CambioPrivateView = {
	readonly block: number;
	/** The verdict on each of the block's microgames, by its index; null not yet. */
	readonly results: readonly (CambioOwnVerdict | null)[];
} | null;

const ownVerdict: Reader<CambioOwnVerdict> = object((verdict) => ({
	ok: verdict.required('ok', oneOf([true, false])),
	precision: verdict.required('precision', number),
	extra: verdict.required('extra', number),
}));

const privateView: Reader<NonNullable<CambioPrivateView>> = object((view) => ({
	block: view.required('block', number),
	results: view.required('results', arrayOf(nullable(ownVerdict))),
}));

/**
 * Reads the player's private view of the running ¡Cambio!. Throws a ProtocolError when it's
 * off-shape.
 */
export function readCambioPrivate(data: unknown): CambioPrivateView {
	return nullable(privateView)(data, 'private');
}
