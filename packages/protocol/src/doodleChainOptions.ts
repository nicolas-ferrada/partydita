// Garabato en cadena's options: what the host may pick for it in the lobby, and the options as the
// room holds them.
import { among, number, object, type Reader } from './parse';
import { selectGame, type Action, type SelectGameErrorCode } from './roomActions';

/** What every turn's clock, and its clock once most delivered, is multiplied by. */
export const DOODLE_CHAIN_TIME_SCALES = [1, 1.5, 2] as const;

/** Garabato en cadena's options, as the room holds them, defaults filled in. */
export interface DoodleChainOptions {
	/** One of `DOODLE_CHAIN_TIME_SCALES`. */
	readonly timeScale: number;
}

// Read as a plain number, so that a value a newer server takes still reads: only what the app sends
// is held to the contract's values.
const doodleChainOptions: Reader<DoodleChainOptions> = object((options) => ({
	timeScale: options.required('timeScale', number),
}));

/**
 * Reads Garabato en cadena's options as the room holds them: a `SelectedGame`'s, or a
 * `game_selected`'s. Throws a ProtocolError when they're off-shape.
 */
export function readDoodleChainOptions(options: unknown): DoodleChainOptions {
	return doodleChainOptions(options, 'options');
}

/**
 * Picks Garabato en cadena with these options: one left out takes its default. Null when one isn't
 * among the contract's values, which the server would refuse.
 */
export function selectDoodleChain(
	options: Partial<DoodleChainOptions> = {},
): Action<SelectGameErrorCode> | null {
	const { timeScale } = options;
	if (timeScale !== undefined && !among(DOODLE_CHAIN_TIME_SCALES)(timeScale)) return null;
	return {
		...selectGame('doodle_chain'),
		payload: { gameId: 'doodle_chain', options: timeScale === undefined ? {} : { timeScale } },
	};
}
