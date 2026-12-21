// Garabato en cadena's Spanish texts, neutral Latin American: exactly the English keys.
import type { GameTranslation } from '@partydita/game-kit';
import type { en } from './en';

export const es: GameTranslation<typeof en> = {
	'phase.write': 'Escribe una frase',
	'phase.draw': 'Dibújalo',
	'phase.describe': '¿Qué es?',
	'phase.reveal': 'Los álbumes',
	'phase.game_over': 'Fin del juego',
	'count.turn': 'Turno {n}/{total}',
	'count.album': 'Álbum {n}/{total}',
	'zapping.reveal': 'Los dibujos',
	'count.drawing': 'Dibujo {n}/{total}',
	points: '{count} pts',
	startLine: 'Escribe, dibuja, adivina: ¡mira en qué termina tu frase!',
	description:
		'Cada uno escribe una frase y esta da la vuelta: alguien la dibuja, el siguiente describe el dibujo, y cada uno ve solo el paso anterior. Rescata las palabras para sumar puntos y ríete de cómo termina.',
	rule1:
		'Escribe una frase. Pasa al siguiente, que la dibuja; el que sigue describe el dibujo, y así.',
	rule2:
		'Solo ves el paso anterior al tuyo. Si tu descripción rescata palabras de la frase, sumas tú, y también quien la dibujó si no es un bot.',
	rule3:
		'Al final se muestra cada álbum paso a paso. Dale un “me encanta” a tu favorito de cada uno.',
	credit: 'Garabatos de los bots: Quick, Draw! de Google, CC BY 4.0, adaptados.',
	'zapping.rule1':
		'Dibuja la frase que te toca. Después describe el dibujo de otra persona, sin ver su frase.',
	'zapping.rule3':
		'Al final se muestra cada dibujo con su frase y su descripción. Dale un “me encanta” a tu favorito de cada uno.',
	unknown: 'Esta parte del juego no se ve en esta versión de la app. El juego sigue igual.',
	watching: 'Estás mirando: juegas en la próxima partida.',
	'audience.turn': 'El público mira: los álbumes se muestran al final.',

	'turn.done': 'Listo',
	'turn.change': 'Cambiar',
	'turn.delivered': '¡Entregado! Puedes cambiarlo mientras quede tiempo.',
	'turn.over': '¡Se acabó el tiempo!',
	'turn.progress': '{ready}/{total} listos',
	'turn.hurry': 'Más de la mitad ya terminó: ¡el reloj se acelera!',

	'write.help': 'Escribe una frase para que alguien la dibuje.',
	'write.hint': 'un gato andando en bicicleta…',
	'write.ideas': '¿Sin ideas? Toca esta:',
	'write.another': 'Otra frase (quedan {count})',
	'write.anotherOne': 'Otra frase (queda 1)',
	'write.noMore': 'No quedan más frases',

	'draw.help': 'Dibuja esto:',
	'draw.inCard': 'La frase que dibujas está en tu carta secreta',
	'draw.card': 'Dibuja',
	'draw.full': 'El dibujo está lleno. Deshaz un trazo para seguir dibujando.',
	'draw.fullFills': 'No caben más rellenos. Deshaz uno para volver a rellenar.',

	'describe.help': 'Describe este dibujo. No ves la frase: ¡adivínala!',
	'describe.hint': '¿qué ves?…',
	'describe.drawing': 'El dibujo que describes',
	'describe.loading': 'Trayendo el dibujo…',
	'describe.missing': 'El dibujo no llegó. ¡Describe lo que imagines!',
	'describe.blank': 'No dibujaron nada. ¡Inventa algo!',

	'reveal.whose': 'El álbum de {name}',
	'reveal.phrase': 'La frase',
	'reveal.wrote': '{name} escribió',
	'reveal.drew': '{name} dibujó',
	'reveal.saw': '{name} vio',
	'reveal.game': 'El juego',
	'reveal.filled': 'sin tiempo',
	'reveal.blank': 'No dibujaron nada',
	'reveal.drawing': 'Dibujo de {name}',
	'reveal.rescued': '+{points} pts para {drew} y {saw}',
	'reveal.rescuedBy': '+{points} pts para {saw}',
	'reveal.like': 'Me encanta',
	'reveal.likeOf': 'Me encanta: {step}',
	'reveal.likes': '{count} con “me encanta”',
	'reveal.next': 'Siguiente',
	'reveal.loading': 'Trayendo el dibujo…',

	'reveal.reportOf': 'Reportar dibujo: {step}',
	'reveal.hideOf': 'Ocultar dibujo: {step}',
	'reveal.reported': 'Reportaste este dibujo',
	'reveal.hidden': 'El anfitrión ocultó este dibujo',
	'report.ask': '¿Reportar este dibujo?',
	'report.means': 'Dejarás de verlo, y una persona lo va a revisar.',
	'report.yes': 'Reportar',
	'hide.ask': '¿Ocultar este dibujo para todos?',
	'hide.means': 'Nadie más lo verá en esta partida. Los puntos no cambian.',
	'hide.yes': 'Ocultar',

	'over.wins': '¡Ganó {names}!',
	'over.win': '¡Ganaron {names}!',
	'over.nobody': 'Nadie sumó puntos esta vez',
	and: 'y',

	'refused.badText': 'Escribe entre {min} y {max} caracteres, con letras.',
	'refused.blockedWord': 'Tiene una palabra que el juego no acepta. Prueba con otras.',
	'refused.badDrawing': 'El dibujo no pasó. Vuelve a tocar “Listo”.',
	'refused.noIdeasLeft': 'No quedan más frases en este juego: escribe la tuya.',
	'refused.ownStep': 'El tuyo no: dáselo al paso de otra persona.',
	'refused.badStep': 'Ese paso no recibe “me encanta”: elige el de una persona.',
	'refused.badTarget':
		'Solo se puede reportar el dibujo de otra persona que siga a la vista. Para reportar a quien lo hizo, búscalo en la sala.',

	'lobby.pickGame': 'Elige un juego',
	'option.time': 'Tiempo',
	'option.time.1': 'Normal',
	'option.time.1.5': 'Con calma',
	'option.time.2': 'Sin apuro',
};
