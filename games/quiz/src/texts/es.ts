// Trivia's Spanish texts, neutral Latin American, the production client's own and two of the new
// client's in its voice: exactly the English keys.
import type { GameTranslation } from '@partydita/game-kit';
import type { en } from './en';

export const es: GameTranslation<typeof en> = {
	questionOf: 'Pregunta {number}/{total}',
	'phase.game_over': 'Fin de la partida',
	points: '{count} pts',
	and: 'y',
	startLine: 'Contra el reloj: ¡responde rápido!',
	description: 'Preguntas de cultura general: todos responden a la vez y la rapidez suma.',
	rule1: 'Todos responden la misma pregunta a la vez.',
	rule2: 'Elige una opción: vale la primera que tocas.',
	rule3: 'Cuanto más rápido aciertas, más puntos: gana quien suma más.',
	unknown: 'Esta parte del juego no se ve en esta versión de la app. El juego sigue igual.',

	'question.ready': 'Prepárate…',
	'question.double': '¡Vale doble!',
	'question.sent': 'Respuesta enviada',
	'question.answered': 'Respondieron {ready}/{total}',
	'table.answered': 'respondió',
	'question.change': 'Puedes cambiar hasta que se acabe el tiempo',
	watching: 'Miras esta pregunta: juegas desde la próxima',

	'reveal.right': '¡Correcto! +{points}',
	'reveal.rightVote': '¡Correcto!',
	'reveal.wrong': 'Incorrecto',
	'reveal.none': 'Sin respuesta',
	'reveal.next': 'Siguiente pregunta',
	'reveal.last': 'Resultados',

	'report.title': 'Reportar pregunta',
	'report.wrong': 'La respuesta está mal',
	'report.unclear': 'Es confusa o tiene más de una respuesta',
	'report.other': 'Otro problema',
	'report.thanks': 'Gracias: la vamos a revisar',

	'over.wonOne': '¡Ganó {names}!',
	'over.wonMany': '¡Ganaron {names}!',
	'over.tiebreak': 'Desempate: más respuestas correctas',
	'over.shared': 'Victoria compartida',
	'over.right': '{right}/{total} correctas',
	'over.questions': 'Preguntas de la partida',

	'refused.tooEarly': 'Espera a que se abran las opciones.',
	'refused.watching': 'Estás mirando esta pregunta.',

	'lobby.pickGame': 'Elige un juego',
	'option.questions': 'Preguntas',
	'option.categories': 'Categorías',
	'option.answerSec': 'Tiempo para responder',
	'option.scoring': 'Puntaje',
	'option.speed': 'Aciertos y rapidez',
	'option.rightOnly': 'Solo aciertos',
	'option.doubleLast': 'La última pregunta vale doble',
	'category.geography': 'Geografía',
	'category.history': 'Historia',
	'category.science': 'Ciencia y naturaleza',
	'category.sports': 'Deportes',
	'category.screen': 'Cine y series',
	'category.culture': 'Música, arte y comida',
	'category.games': 'Videojuegos',
	'category.internet': 'Internet y tecnología',
	'category.anime_comics': 'Anime y cómics',
	'category.latam': 'Latinoamérica',
	'category.curiosities': 'Curiosidades',
};
