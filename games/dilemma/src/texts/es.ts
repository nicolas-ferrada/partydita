// Dilemma's Spanish texts, neutral Latin American, the production client's own: exactly the English
// keys.
import type { GameTranslation } from '@partydita/game-kit';
import type { en } from './en';

export const es: GameTranslation<typeof en> = {
	dilemmaOf: 'Dilema {n}/{total}',
	'phase.game_over': 'Fin de la partida',
	points: '{count} pts',
	and: 'y',
	startLine: 'Dilemas difíciles: ¡piensa como la mesa!',
	description:
		'Dos opciones y todos eligen a la vez: sumas por cada uno que elige lo mismo que tú.',
	rule1: 'Sale un dilema con dos opciones.',
	rule2: 'Elige una en secreto; todos eligen a la vez.',
	rule3: 'Sumas un punto por cada uno que eligió lo mismo, y gana quien suma más.',
	unknown: 'Esta parte del juego no se ve en esta versión de la app. El juego sigue igual.',
	watching: 'Miras este dilema: juegas desde el próximo',

	question: '¿Qué prefieres?',
	or: 'o',

	'choose.score': 'Sumas {points} por cada uno que elija lo mismo que tú',
	'choose.change': 'Puedes cambiar hasta que se acabe el tiempo',
	'choose.picked': 'Eligieron {ready}/{total}',
	'choose.yourPick': 'Tu elección',
	'choose.done': 'Elegiste',

	'reveal.share': '{share}%',
	'reveal.nobody': 'Nadie',
	'reveal.pickedOne': '1 la eligió',
	'reveal.picked': '{count} la eligieron',
	'reveal.unanimous': '¡Unánime! +{points}',
	'reveal.likeYouOne': '1 eligió como tú +{points}',
	'reveal.likeYou': '{count} eligieron como tú +{points}',
	'reveal.unanimousVote': '¡Unánime!',
	'reveal.likeYouVoteOne': '1 eligió como tú',
	'reveal.likeYouVote': '{count} eligieron como tú',
	'reveal.alone': 'Solo tú',
	'reveal.none': 'No elegiste',
	'reveal.next': 'Siguiente dilema',
	'reveal.results': 'Resultados',

	'over.wins': '¡Ganó {names}!',
	'over.win': '¡Ganaron {names}!',
	'over.nobody': 'Nadie sumó puntos',
	'over.dilemmas': 'Los dilemas de la partida',
	'over.a': 'A',
	'over.b': 'B',

	'refused.watching': 'Estás mirando este dilema.',

	'lobby.pickGame': 'Elige un juego',
	'option.dilemmas': 'Dilemas',
	'option.pickSec': 'Tiempo para elegir',
	'option.seconds': '{seconds} s',
};
