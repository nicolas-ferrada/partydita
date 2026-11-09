// How the Impostor's view ranks its players, for game-kit's ranking: it keeps the audience's seat in
// its scores and winners, never in its players, so the seat is ranked after them once it scored.
import type { Ranking } from '@partydita/game-kit';

export const RANKING: Ranking = { audience: 'scores' };
