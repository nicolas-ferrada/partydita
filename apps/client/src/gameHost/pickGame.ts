// What the host's press on a game's tile asks the room, each game at its quick pace: the table picks
// every game at it, so that a table that just sat down plays a short game first, and the host
// lengthens it in its lobby. In a module of its own, apart from the registry and the choice, which
// the entry carries: the table's chunk alone brings this one, and with it every game's options'
// builders and presets.
import {
	DILEMMA_PRESETS,
	HIDDEN_WORD_PRESETS,
	IMPOSTOR_PRESETS,
	QUIZ_PRESETS,
	RATE_PRESETS,
	selectDilemma,
	selectGame,
	selectHiddenWord,
	selectImpostor,
	selectQuiz,
	selectRate,
	selectShuffle,
	selectTuttiFrutti,
	selectTwentyOne,
	SHUFFLE_PRESETS,
	TUTTI_FRUTTI_PRESETS,
	TWENTY_ONE_PRESETS,
	type Action,
	type SelectableGameId,
} from '@partydita/protocol';
import type { ListedGame } from './registry';

/** The room's pick of a game, or null where the API's contract would refuse it. */
type Pick = () => Action<string> | null;

/** The room's pick of a game at its quick pace, from its presets in the API's contract. */
function atQuickPace<Options>(
	select: (options: Partial<Options>) => Action<string> | null,
	presets: { readonly quick: Partial<Options> },
): Pick {
	return () => select(presets.quick);
}

/**
 * Every game's pick, by its id: a game with no pace of its own to set goes at the room's defaults,
 * and says so with none, so that a game that joins the contract can't be left out by mistake.
 */
const PICKS: Readonly<Record<SelectableGameId, Pick | undefined>> = {
	shuffle: atQuickPace(selectShuffle, SHUFFLE_PRESETS),
	impostor: atQuickPace(selectImpostor, IMPOSTOR_PRESETS),
	tutti_frutti: atQuickPace(selectTuttiFrutti, TUTTI_FRUTTI_PRESETS),
	rate: atQuickPace(selectRate, RATE_PRESETS),
	dilemma: atQuickPace(selectDilemma, DILEMMA_PRESETS),
	hidden_word: atQuickPace(selectHiddenWord, HIDDEN_WORD_PRESETS),
	quiz: atQuickPace(selectQuiz, QUIZ_PRESETS),
	twenty_one: atQuickPace(selectTwentyOne, TWENTY_ONE_PRESETS),
	doodle_chain: undefined,
	// It has no options.
	cambio: undefined,
};

/**
 * What the host's press on `game`'s tile asks the room: the room's own action, which starts it at
 * once, for a game it never picks, or the pick of it at its quick pace, which its own lobby then
 * sets; with none, at the room's defaults.
 */
export function pickGame({ id, entry }: ListedGame): Action<string> {
	// A game the host can't pick is one the room starts on its own, whose registry line says how.
	if (entry.opens) return entry.opens.action();
	const game = id as SelectableGameId;
	return PICKS[game]?.() ?? selectGame(game);
}
