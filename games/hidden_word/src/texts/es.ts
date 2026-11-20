// Hidden Word's Spanish texts, neutral Latin American, the production client's own: exactly the
// English keys.
import type { GameTranslation } from '@partydita/game-kit';
import type { en } from './en';

export const es: GameTranslation<typeof en> = {
	'phase.yourTurn': '¡Tu turno!',
	'phase.turnOf': 'Turno de {name}',
	'phase.word_result': 'La palabra',
	'phase.game_over': 'Fin del juego',
	wordOf: 'Palabra {round}/{total}',
	points: '{count} pts',
	you: 'tú',
	and: 'y',
	startLine: 'Letra por letra, por turnos: ¡que no reviente el globo!',
	description:
		'Adivinen la palabra letra por letra, por turnos. Cada error infla el globo: ¡que no reviente!',
	rule1: 'Adivina la palabra oculta: la categoría es la pista.',
	rule2: 'En tu turno, pide una letra o arriesga la palabra; cada error infla el globo.',
	rule3: 'Destapar letras y adivinarla suma puntos, y gana quien suma más.',
	unknown: 'Esta parte del juego no se ve en esta versión de la app. El juego sigue igual.',
	watching: 'Estás mirando: juegas desde la próxima palabra.',

	'turn.help':
		'Pide una letra (+{letter} por cada casilla) o arriesga la palabra (+{guess} por cada casilla que falta)',
	'turn.helpShort': 'Pide una letra o arriesga la palabra',
	'call.start': '¡Empiezas tú!',
	'call.turn': '¡Te toca!',
	'call.vote': '¡Vota una letra!',
	balloon: '{misses} de {max} errores',
	'last.letterOne': '{name} pidió la {letter}: ¡hay una!',
	'last.letterMany': '{name} pidió la {letter}: ¡hay {count}!',
	'last.letterNone': '{name} pidió la {letter}: no está',
	'last.guess': '{name} arriesgó «{text}»: no era',
	'last.timeout': 'A {name} se le acabó el tiempo',
	tried: 'Ya dijeron: {words}',
	triedWord: '«{text}»',
	'guess.open': 'Arriesgar la palabra',
	'guess.ready': 'Lista: envíala',
	'guess.leftOne': 'Falta 1 letra',
	'guess.left': 'Faltan {count} letras',
	'guess.erase': 'Borrar',
	'guess.send': 'Enviar',
	'guess.cancel': 'Cancelar',
	'audience.turn': 'Le toca al público: vota una letra. Se pide la más votada.',
	'audience.voted': 'Votaste por la {letter}. Se pide la más votada.',

	'result.guessed': '¡{name} la adivinó!',
	'result.completed': '¡{name} la completó!',
	'result.popped': '¡Reventó el globo!',
	'result.ready': 'Listo · {ready}/{total}',

	'over.wins': '¡Ganó {names}!',
	'over.win': '¡Ganaron {names}!',
	'over.nobody': 'Nadie sumó puntos esta vez',
	'over.words': 'Las palabras',
	'over.wordBy': '{word} · {name}',

	'refused.length': 'Tiene {count} letras',
	'refused.lengthOne': 'Tiene 1 letra',
	'refused.badGuess': 'Escribe la palabra, solo con letras.',
	'refused.blockedWord': 'Esa palabra no está permitida. Prueba con otra.',

	'lobby.pickGame': 'Elige un juego',
	'option.words': 'Palabras',
	'option.turnSec': 'Tiempo por turno',
	'option.auto': 'Auto',
	'option.seconds': '{seconds} s',
};
