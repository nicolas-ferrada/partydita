// The points 21's screen shows, as the production client's: the server's totals, but through a
// hand's result, until every hand turned, where everyone stood before the hand, so that the points
// never tell how it went before the cards do; and everyone's, ranked as the game's end ranks them.
// It only takes back out what the server said the hand gave: it counts nothing.
import { standingsIn, totalsBefore, type Standing } from '@partydita/game-kit';
import type { TwentyOneGame, TwentyOnePhaseViews, TwentyOneView } from '@partydita/protocol';
import { rankingOf } from './ranked';

/** The points a screen shows, of everyone at the table. */
export type ShownPoints = Pick<TwentyOneView, 'players' | 'scores' | 'wins' | 'winners'>;

type ResultView = Pick<TwentyOnePhaseViews['result'], keyof ShownPoints | 'result'>;

/** What the hand on screen gave each seat, as the server counted it. */
export function handPointsOf(view: Pick<ResultView, 'result'>): Readonly<Record<string, number>> {
	return Object.fromEntries(
		Object.entries(view.result.outcomes).map(([id, { points }]) => [id, points]),
	);
}

/**
 * The hand on screen, once, for each seat it counted as won or tied, as the view's hands won count
 * it: a doubled hand only once.
 */
function handsWonIn(view: Pick<ResultView, 'result'>): Readonly<Record<string, number>> {
	return Object.fromEntries(
		Object.entries(view.result.outcomes).map(([id, { outcome }]) => [
			id,
			outcome === 'win' || outcome === 'push' ? 1 : 0,
		]),
	);
}

/**
 * Where everyone at the table stood before the hand on screen settled: the server's totals and hands
 * won, less what the server said the hand gave them. Nobody has won the game yet.
 */
export function beforeTheHand(view: ResultView): ShownPoints {
	return {
		players: view.players,
		scores: totalsBefore(view.players, view, { points: handPointsOf(view) }),
		wins: totalsBefore(view.players, { scores: view.wins }, { points: handsWonIn(view) }),
		winners: [],
	};
}

/**
 * The points `game` shows: where everyone stood before the hand through its result until it
 * `turned`, and the server's otherwise.
 */
export function pointsShown(game: TwentyOneGame, turned: boolean): ShownPoints {
	return game.phase === 'result' && !turned ? beforeTheHand(game.view) : game.view;
}

/** Everyone's `points`, ranked as the game's end ranks them: equal totals by more hands won. */
export function standingsShown(points: ShownPoints): readonly Standing[] {
	return standingsIn(points, rankingOf(points));
}
