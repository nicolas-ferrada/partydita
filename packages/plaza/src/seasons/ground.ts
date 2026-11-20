// The ground a season's pieces stand on, which nobody walks through.
import type { Obstacle } from '../nav/grid';
import { GIFTS_REACH, TREE_REACH, type SeasonPiece } from './seasons';

/** The ground that `pieces` take up: a tree's and a pile of gifts'. The rest stands off it. */
export function groundOf(pieces: readonly SeasonPiece[]): Obstacle[] {
	return pieces.flatMap(({ piece }): Obstacle[] => {
		if (piece.kind === 'tree') return [{ kind: 'circle', ...piece.at, r: TREE_REACH }];
		if (piece.kind === 'gifts') return [{ kind: 'circle', ...piece.at, r: GIFTS_REACH }];
		return [];
	});
}
