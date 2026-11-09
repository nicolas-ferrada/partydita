// What the match's banner shows over each phase but the podium, as the production client's: the
// round of the match's, after the round's game while one plays, and ×2 in a round that counts double;
// between rounds, the phase's timer, which nobody waits on, the rules, and the host's "End game"; and
// the host's skip of the wheel's pick, or of the round's game. In a round, its game's own header
// says how it's played, keeps its own timer, and has the host's "End game", which ends the match.
// And what each phase comes in again on.
import type { GameTranslate, OtherGames } from '@partydita/game-kit';
import type { ShuffleGame } from '@partydita/protocol';
import type { en } from './texts/en';

/** What the banner shows. */
export interface Banner {
	/** The round counts double. */
	readonly double: boolean;
	/** It counts the phase down, between rounds. */
	readonly timer: boolean;
	/** The game the host may skip, by its id, or null: none for anyone else. */
	readonly skip: string | null;
	/** It has the rules' "?". */
	readonly rules: boolean;
	/** It has the host's "End game". */
	readonly endGame: boolean;
}

/** The banner over `game`, for the host where `hosting`, or null on the podium, which has none. */
export function bannerOf(game: ShuffleGame, hosting: boolean): Banner | null {
	if (game.phase === 'game_over') return null;
	const between = game.phase !== 'round';
	const skippable =
		game.phase === 'spin' ? game.view.next : game.phase === 'round' ? game.view.current.game : null;
	const skip = hosting ? skippable : null;
	return {
		double: game.view.double,
		timer: between,
		skip,
		// A row as narrow as a phone's has no room for both, as the production client's.
		rules: between && skip === null,
		endGame: between && hosting,
	};
}

/** A game's name, as a sentence says it: "a game" for one this version doesn't have. */
export function gameNameOf(t: GameTranslate<typeof en>, games: OtherGames, id: string): string {
	return games.name(id) ?? t('unknownGame');
}

/** The banner's words: "Round 2/5", after the round's game while one plays. */
export function labelOf(t: GameTranslate<typeof en>, games: OtherGames, game: ShuffleGame): string {
	const round = t('round', { n: game.view.stage, total: game.view.stages });
	return game.phase === 'round'
		? t('gameRound', { game: gameNameOf(t, games, game.view.current.game), round })
		: round;
}

/**
 * What the phase comes in again on: the phase, its round and the wheel's spin, so that a skipped
 * round's new spin, and its round, come in anew. A round's own phases come in as its game says, under
 * the banner.
 */
export function enterOf({ phase, view }: ShuffleGame): string {
	return `${phase}:${view.stage}:${view.spinAt}`;
}
