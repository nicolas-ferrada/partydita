// Which season dresses the plaza at a moment, and the pieces of it that show then.
import { within, type LocalTime } from './calendar';
import type { Season, SeasonPiece } from './seasons';

export interface Dressing {
	readonly season: Season;
	/** Those of its pieces that show at the moment, in its order. */
	readonly pieces: readonly SeasonPiece[];
}

/** The dressing at `t`: the first of `seasons` it falls within, or null when none does. */
export function dressingAt(seasons: readonly Season[], t: LocalTime): Dressing | null {
	const season = seasons.find((s) => within(t, s));
	if (!season) return null;
	const pieces = season.pieces.filter(({ during }) => during === undefined || within(t, during));
	return { season, pieces };
}
