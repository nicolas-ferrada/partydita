// The Zapping's Spanish texts, neutral Latin American, the production client's own: exactly the
// English keys.
import type { GameTranslation } from '@partydita/game-kit';
import type { en } from './en';

export const es: GameTranslation<typeof en> = {
	round: 'Ronda {n}/{total}',
	gameRound: '{game} · {round}',
	double: '×2',
	points: '{count} pts',
	unknownGame: 'un juego',
	description:
		'Una mano corta de cada juego, al azar: una pregunta, una mano de 21, un Tutti Frutti exprés, una palabra secreta… y todo suma.',
	rule1: 'Rondas cortas de juegos distintos, al azar.',
	rule2: 'Antes de cada una, la ruleta dice qué hacer.',
	rule3: 'Cada ronda da puntos según tu puesto, y gana quien suma más.',
	unknown: 'Esta parte del juego no se ve en esta versión de la app. El juego sigue igual.',

	skip: 'Saltar juego',
	skipAsk: '¿Saltar {game}? La ronda no cuenta y sale otro juego.',

	upNext: 'Se viene…',
	letsPlay: '¡A jugar!',
	lastRound: '¡Última ronda: vale doble!',
	skipped: 'Se saltó {game}',
	roundResult: 'Ronda {n}: {game}',
	'phase.game_over': '¡Fin del Zapping!',

	byPlace: 'Por puesto: {points}',
	place: '{n}.º',
	noPoints: 'sin puntos',

	'follow.watching': 'Estás mirando a {name}',
	'follow.switch': 'Mirar a {name}',
	'follow.won': '¡{name} ganó la ronda!',
	'follow.placeSt': '{name} quedó {n}.º',
	'follow.placeNd': '{name} quedó {n}.º',
	'follow.placeRd': '{name} quedó {n}.º',
	'follow.placeTh': '{name} quedó {n}.º',
	'follow.none': '{name} no sumó puntos en esta ronda',

	and: 'y',
	'over.wonOne': '¡Ganó {names}!',
	'over.wonMany': '¡Ganaron {names}!',
	'over.tiebreak': 'Desempate: más rondas ganadas',
	'over.shared': 'Victoria compartida',
	'over.roundsWonNone': 'ninguna ronda ganada',
	'over.roundsWonOne': '1 ronda ganada',
	'over.roundsWon': '{count} rondas ganadas',

	'lobby.pickGame': 'Elige un juego',
	'lobby.fewShort': 'Faltan jugadores',
	'lobby.fewest':
		'Con estos juegos, el Zapping pide {count} jugadores. Agrega un bot, invita a alguien o elige otros juegos.',
	'lobby.wheelGames': 'Una ruleta con {games}',
	'lobby.wheel': 'Cada ronda, la ruleta elige un juego · {count} rondas',
	'lobby.wheelDouble':
		'Cada ronda, la ruleta elige un juego · {count} rondas, la última vale doble',
	'option.stages': 'Rondas',
	'option.games': 'Juegos que pueden salir (al menos {min})',
	'option.gamesShort': 'Juegos',
	'option.allGames': 'Todos',
	'option.someGames': '{count} de {total}',
	'option.doubleLast': 'La última ronda vale doble',
};
