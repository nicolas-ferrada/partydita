// The night's awards' Spanish texts, neutral Latin American, the production client's own: exactly the
// English keys.
import type { GameTranslation } from '@partydita/game-kit';
import type { en } from './en';

export const es: GameTranslation<typeof en> = {
	title: 'Premios de la noche',
	unknown: 'Esta parte del juego no se ve en esta versión de la app. El juego sigue igual.',
	introTitle: '¡Premios de la noche!',
	awardOf: 'Premio {n} de {total}',
	tableTitle: 'La tabla de la noche',
	introSummaryOne: '1 partida en {time}',
	introSummary: '{games} partidas en {time}',
	durationMinutes: '{m} min',
	durationHours: '{h} h {m} min',
	introNone: 'Esta vez no hubo premios: jueguen un poco más.',
	next: 'Siguiente',
} as const;
