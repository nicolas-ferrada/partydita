// Rate's Spanish texts, neutral Latin American, the production client's own: exactly the English
// keys.
import type { GameTranslation } from '@partydita/game-kit';
import type { en } from './en';

export const es: GameTranslation<typeof en> = {
	'phase.writing': 'Escribe tu pero',
	'phase.rating': '¿Cuánto le pones?',
	'phase.reveal': 'El número',
	'phase.round_result': 'Resultado de la ronda',
	'phase.game_over': 'Fin del juego',
	round: 'Ronda {round}/{total}',
	points: '{count} pts',
	startLine: 'Un número secreto, un pero: ¡que la mesa te adivine!',
	description:
		'Alguien es un 10, pero… Te toca un número secreto: escribe el pero que lo baja hasta tu número y adivina el de los demás.',
	rule1: 'Sale un personaje que «es un 10, pero…», y te toca un número secreto.',
	rule2: 'Escribe el «pero» que lo baja hasta tu número.',
	rule3: 'Adivina sus números: sumas si atinas y si atinan al tuyo; gana quien suma más.',
	unknown: 'Esta parte del juego no se ve en esta versión de la app. El juego sigue igual.',
	watching: 'Estás mirando: juegas desde la próxima ronda.',
	'audience.writing': 'Esperando: el público no escribe, solo vota.',

	'writing.number': 'Tu número',
	'writing.help':
		'Escribe el pero que baja el 10 hasta tu número. Si la mesa le atina, sumas tú también.',
	'writing.hint': 'el defecto que lo deja en tu número…',
	'writing.send': 'Enviar',
	'writing.change': 'Cambiar',
	'writing.yours': 'Tu pero: «{text}»',
	'writing.ideas': '¿Sin ideas? Toca una:',
	'writing.anotherIdea': 'Otra idea (quedan {count})',
	'writing.anotherIdeaOne': 'Otra idea (queda 1)',
	'writing.noMoreIdeas': 'Sin más ideas',
	'writing.progress': '{ready} de {total} ya escribieron',
	'tip.write': 'Escribe un «pero» que lo deje en {number}.',
	'tip.example': 'Para un 9: «…pero aplaude cuando aterriza el avión»',
	'tip.lowest': 'imperdonable',
	'tip.middle': 'me lo pienso',
	'tip.highest': 'ni lo noto',

	butOf: 'Pero {n} de {total}',
	'rating.help': '¿Qué número le tocó? Exacto: +{exact} · a 1: +{oneAway} · a 2: +{twoAway}',
	'rating.own': 'Es tu pero (tu número: {number}): a ver si te leen…',
	'rating.count': '{guessed} de {guessers} ya adivinaron',
	'reveal.wasA': 'Era un',
	'reveal.average': 'La mesa le puso {average} en promedio',
	'reveal.nobody': 'Nadie adivinó',
	'reveal.writtenBy': 'Lo escribió {name}',
	you: 'tú',

	'refused.badBut': 'Escribe entre {min} y {max} caracteres, sin enlaces.',
	'refused.noNumbers': 'Sin números: que lo adivinen por el pero.',
	'refused.blockedWord': 'Esa palabra no está permitida. Prueba con otra.',
	'refused.noIdeasLeft': 'No quedan ideas en esta ronda.',
	'refused.ownBut': 'Es tu pero: no puedes adivinarlo.',

	'result.clear': 'La pista más clara',
	'result.missed': 'El más incomprendido',
	'result.quote': '«{text}» · {name}',
	'result.clearDetail': 'era un {target} · +{points} para su autor',
	'result.missedDetail': 'era un {target} · la mesa le puso {average}',
	'result.ready': 'Listo · {ready}/{total}',
	'over.wins': '¡Ganó {names}!',
	'over.win': '¡Ganaron {names}!',
	'over.nobody': 'Nadie sumó puntos esta vez',
	and: 'y',

	'lobby.pickGame': 'Elige un juego',
	'option.rounds': 'Rondas',
	'option.writeSec': 'Tiempo para escribir',
	'option.rateSec': 'Tiempo para adivinar',
	'option.seconds': '{seconds} s',
};
