// 21's Spanish texts, neutral Latin American, the production client's own: exactly the English keys.
import type { GameTranslation } from '@partydita/game-kit';
import type { en } from './en';

export const es: GameTranslation<typeof en> = {
	handOf: 'Mano {n}/{total}',
	'phase.game_over': 'Fin de la partida',
	and: 'y',
	startLine: 'Mano a mano: ¡gana el más cerca de 21!',
	description:
		'Cada mano te toca un rival: gana quien quede más cerca de 21 sin pasarse. De los demás solo ves la primera carta.',
	rule1: 'Gana la mano quien queda más cerca de 21 sin pasarse.',
	rule2: 'Pides otra carta o te plantas. El As vale 1 u 11, y las figuras, 10.',
	rule3: 'Ganar o empatar una mano da un punto, y gana quien suma más.',
	unknown: 'Esta parte del juego no se ve en esta versión de la app. El juego sigue igual.',
	watching: 'Miras esta mano: juegas desde la próxima',

	'table.title': 'Tu mesa',
	'table.goal': 'Gana la mano quien quede más cerca de 21',
	'table.against': 'Contra {names}',
	'table.flipping': '¡A ver las cartas!',
	'table.wins': 'Gana la mano {names} con {total}',
	'table.tie': 'Empatan {names} con {total}',
	'table.allBust': 'Todos se pasaron',
	'table.vs': 'vs',
	'table.others': 'Otras mesas',
	double: 'Última mano: vale doble',

	'hand.title': 'Tu mano',
	'hand.soft': '{low} / {high}',
	'hand.hint': 'Los demás solo ven tu primera carta',
	'hand.hit': 'Pedir',
	'hand.stand': 'Plantarse',
	'hand.waiting': '{state} · Esperando a los demás…',

	'audience.hand': 'Mano del público',
	'audience.decide': 'Pide o plántate: se juega lo más votado.',
	'audience.voted': 'Votaste {choice}. Se juega lo más votado.',

	'state.thinking': 'Pensando…',
	'state.stood': 'Plantado',
	'state.bust': 'Se pasó',
	'state.twentyOne': '¡21!',
	'state.natural': '¡21 de entrada!',

	'you.win': '¡Ganaste la mano!',
	'you.push': 'Empate',
	'you.lose': 'Perdiste la mano',
	'you.bust': 'Te pasaste',
	'outcome.win': 'Gana la mano',
	'outcome.push': 'Empate',
	'outcome.lose': 'Pierde',
	'outcome.bust': 'Se pasó',

	'over.wonOne': '¡Ganó {names}!',
	'over.wonMany': '¡Ganaron {names}!',
	'over.tiebreak': 'Desempate: más manos ganadas',
	'over.shared': 'Victoria compartida',
	'over.handsWonOne': '1 mano ganada',
	'over.handsWon': '{count} manos ganadas',

	'rank.A': 'As',
	'rank.J': 'Jota',
	'rank.Q': 'Reina',
	'rank.K': 'Rey',
	'suit.S': 'picas',
	'suit.H': 'corazones',
	'suit.D': 'diamantes',
	'suit.C': 'tréboles',
	card: '{rank} de {suit}',
	'card.hidden': 'carta tapada',
	'card.row': '{cards}: {total}',

	'refused.watching': 'Estás mirando esta mano.',

	'lobby.pickGame': 'Elige un juego',
	'option.hands': 'Manos',
	'option.decideSec': 'Tiempo para decidir',
	'option.doubleLast': 'La última mano vale doble',
};
