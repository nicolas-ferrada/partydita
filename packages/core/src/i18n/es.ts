// The Spanish texts (neutral Latin American), with the same keys and parameters as the English ones.
import type { Messages } from './messages';

export const es: Messages = {
	'app.name': 'Partydita',

	'home.runningIn': 'Funcionando en {platform}',
	'home.runningInOn': 'Funcionando en {platform} ({device})',

	'platform.web': 'el navegador',
	'platform.discord': 'Discord',
	'device.desktop': 'escritorio',
	'device.mobile': 'celular',

	'status.loading': 'Conectando con {platform}…',
	'status.ready': 'Conectado a {platform}',
	'status.error': 'No se pudo conectar con {platform}',

	'failure.unexpected': 'Algo salió mal.',
	'failure.offline': 'No se pudo conectar. Revisa tu conexión.',
	'failure.wait': 'Demasiados intentos por ahora. Espera un momento y vuelve a intentarlo.',
	'failure.retry': 'Reintentar',
	'maintenance.title': 'Estamos en mantenimiento',
	'maintenance.body': 'Partydita vuelve pronto. Inténtalo de nuevo en un rato.',
	'maintenance.trying': 'Intentando…',

	'entry.title': '¿Quién juega?',
	'entry.nickname': 'Tu apodo',
	'entry.nicknameLimit': 'Hasta {max} caracteres.',
	'entry.accept': 'Aceptar y jugar',
	'entry.entering': 'Entrando…',
	'entry.badNickname': 'Escribe un apodo para jugar.',
	'entry.blockedWord': 'Ese apodo no está permitido. Prueba con otro.',
	'entry.outdated':
		'Esta versión de Partydita está desactualizada. Ábrela de nuevo para tener la nueva.',
	'entry.or': 'o',
	'entry.continueWith': 'Continuar con {provider}',
	'entry.opening': 'Abriendo {provider}…',

	'provider.discord': 'Discord',
	'provider.google': 'Google',

	'signIn.signingIn': 'Iniciando sesión…',
	'signIn.declined': 'Partydita necesita tu permiso para iniciar sesión.',
	'signIn.failed': 'No se pudo iniciar sesión.',
	'signIn.rateLimited': 'Demasiados inicios de sesión ahora. Vuelve a intentarlo en un minuto.',
	'signIn.expired': 'El inicio de sesión tardó demasiado. Vuelve a intentarlo.',
	'signIn.accountInUse': 'Esa cuenta ya está vinculada a otra cuenta de Partydita.',
	'signIn.discordUnavailable': 'Iniciar sesión con Discord no está disponible por ahora.',
	'signIn.googleUnavailable': 'Iniciar sesión con Google no está disponible por ahora.',
	'signIn.termsNeeded': 'Para jugar, acepta los términos.',
	'signIn.reviewTerms': 'Revisar los términos',
	'signIn.signedOut': 'Tu sesión terminó.',
	'signIn.again': 'Iniciar sesión',

	'consent.stores':
		'Partydita guarda tu apodo, tu avatar, las cuentas que vincules y los resultados de tus partidas.',
	'consent.terms': 'Términos de uso',
	'consent.privacy': 'Política de privacidad',
	'consent.newTab': '(se abre en una pestaña nueva)',
	'consent.accepting':
		'Al aceptar, confirmas que tienes 14 años o más y que aceptas los Términos de uso y la Política de privacidad.',

	'beforeYouPlay.title': 'Antes de jugar',
	'beforeYouPlay.accept': 'Aceptar',
	'beforeYouPlay.accepting': 'Aceptando…',
	'beforeYouPlay.notNow': 'Ahora no',
	'beforeYouPlay.outdated':
		'Esta versión de Partydita está desactualizada. Ábrela de nuevo para tener la nueva.',

	'nickname.taco': 'Taco Bailarín',
	'nickname.avocado': 'Aguacate Sigiloso',
	'nickname.churro': 'Churro Turbo',
	'nickname.llama': 'Llama Dormilona',
	'nickname.mango': 'Mango Cósmico',
	'nickname.cactus': 'Cactus Rockero',
	'nickname.empanada': 'Empanada Ninja',
	'nickname.pickle': 'Pepinillo Suertudo',
	'nickname.burrito': 'Burrito Volador',
	'nickname.penguin': 'Pingüino Salsero',
	'nickname.pinata': 'Piñata Fiestera',
	'nickname.volcano': 'Volcán Tímido',
	'nickname.nacho': 'Nacho Misterioso',
	'nickname.armadillo': 'Armadillo Zen',
	'nickname.quesadilla': 'Quesadilla Cohete',
	'nickname.jalapeno': 'Jalapeño Alegre',
	'nickname.coconut': 'Coco Saltarín',
	'nickname.tamale': 'Tamal Poderoso',
	'nickname.papaya': 'Papaya Risueña',
	'nickname.alpaca': 'Alpaca Valiente',

	'plaza.loading': 'Cargando la plaza…',
	'plaza.unavailable': 'La plaza en 3D no está disponible en este dispositivo.',
	'plaza.pickTable': 'Elige una mesa para jugar',
	'plaza.off': 'La plaza en 3D está apagada.',
	'plaza.tooSlow': 'La plaza en 3D iba muy lenta en este dispositivo, así que se ocultó.',
	'plaza.show': 'Mostrar la plaza en 3D',

	'graphics.title': 'Gráficos',
	'graphics.auto': 'Automático',
	'graphics.high': 'Alto',
	'graphics.medium': 'Medio',
	'graphics.low': 'Bajo',
	'graphics.off': 'Apagado: plaza en 2D',
	'graphics.close': 'Cerrar',

	'table.impostor': 'Impostor',
	'table.tutti': 'Tutti Frutti',
	'table.trivia': 'Trivia',
	'table.twentyOne': 'Veintiuno',
	'table.sit': 'Sentarse a la mesa de {table}',
	'table.placeholder': 'Aquí aparecerá el juego.',
	'table.back': 'Volver a la plaza',
	'table.hidePlaza': 'Ocultar plaza',
	'table.showPlaza': 'Mostrar plaza',

	'readout.fps': '{fps} fps',
	'readout.frames': '{frames} cuadros dibujados',
	'readout.refresh': 'pantalla de {hz} Hz',
	'readout.quality': '{tier}, {ratio}×',

	'avatar.label': 'Avatar de {name}',

	'language.label': 'Idioma',
	'language.name': 'Español',

	'help.hardwareAcceleration.web':
		'Activa la aceleración por hardware en la configuración de tu navegador (puede llamarse “Usar aceleración de gráficos cuando esté disponible”) y reinícialo.',
	'help.hardwareAcceleration.discord':
		'En Discord, abre los Ajustes de usuario, entra en Avanzado y activa la Aceleración por hardware. Discord se reinicia para aplicarla.',

	'softwareNotice.title': 'La plaza puede ir lenta sin aceleración por hardware',
	'softwareNotice.dismiss': 'Entendido',

	'newVersion.title': 'Hay una nueva versión lista',
	'newVersion.reload': 'Recargar',
	'newVersion.closeActivity': 'Cerrar la actividad',
	'newVersion.openAgain':
		'Hay una nueva versión de Partydita. Vuelve a abrir la actividad para jugar.',

	'build.label': 'Compilación {commit}',
};
