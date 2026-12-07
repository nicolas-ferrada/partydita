// Hidden Word's Portuguese texts, Brazilian: exactly the English keys, each written here, none spread
// from English's, so that this language's chunk loads without English's.
import type { GameTranslation } from '@partydita/game-kit';
import type { en } from './en';

export const pt: GameTranslation<typeof en> = {
	'phase.yourTurn': 'Sua vez!',
	'phase.turnOf': 'Vez de {name}',
	'phase.word_result': 'A palavra',
	'phase.game_over': 'Fim do jogo',
	wordOf: 'Palavra {round}/{total}',
	points: '{count} pts',
	you: 'você',
	and: 'e',
	startLine: 'Letra por letra, em turnos: não estoure o balão!',
	description:
		'Adivinhem a palavra letra por letra, em turnos. Cada erro enche o balão: não deixem estourar!',
	rule1: 'Adivinhe a palavra secreta: a categoria é a dica.',
	rule2: 'Na sua vez, peça uma letra ou chute a palavra; cada erro enche o balão.',
	rule3: 'Revelar letras e acertar a palavra vale pontos, e vence quem fizer mais.',
	unknown: 'Esta parte do jogo não aparece nesta versão do app. O jogo continua.',
	watching: 'Você está assistindo: joga a partir da próxima palavra.',

	'turn.help':
		'Peça uma letra (+{letter} por casa) ou chute a palavra (+{guess} por casa que falta)',
	'turn.helpShort': 'Peça uma letra ou chute a palavra',
	'call.start': 'Você começa!',
	'call.turn': 'É sua vez!',
	'call.vote': 'Vote numa letra!',
	balloon: '{misses} de {max} erros',
	'last.letterOne': '{name} pediu o {letter}: tem um!',
	'last.letterMany': '{name} pediu o {letter}: tem {count}!',
	'last.letterNone': '{name} pediu o {letter}: não tem',
	'last.guess': '{name} chutou “{text}”: não era',
	'last.timeout': 'O tempo de {name} acabou',
	tried: 'Já falaram: {words}',
	triedWord: '“{text}”',
	'guess.open': 'Chutar a palavra',
	'guess.ready': 'Pronto: envie',
	'guess.leftOne': 'Falta 1 letra',
	'guess.left': 'Faltam {count} letras',
	'guess.erase': 'Apagar',
	'guess.send': 'Enviar',
	'guess.cancel': 'Cancelar',
	'audience.turn': 'Vez do público: vote numa letra. A mais votada é pedida.',
	'audience.voted': 'Você votou no {letter}. A mais votada é pedida.',

	'result.guessed': '{name} acertou!',
	'result.completed': '{name} completou!',
	'result.popped': 'O balão estourou!',
	'result.ready': 'Pronto · {ready}/{total}',

	'over.wins': '{names} venceu!',
	'over.win': '{names} venceram!',
	'over.nobody': 'Ninguém fez pontos desta vez',
	'over.words': 'As palavras',
	'over.wordBy': '{word} · {name}',

	'refused.length': 'Tem {count} letras',
	'refused.lengthOne': 'Tem 1 letra',
	'refused.badGuess': 'Escreva a palavra, só com letras.',
	'refused.blockedWord': 'Essa palavra não é permitida. Tente outra.',

	'lobby.pickGame': 'Escolha um jogo',
	'option.words': 'Palavras',
	'option.turnSec': 'Tempo por turno',
	'option.auto': 'Auto',
	'option.seconds': '{seconds} s',
};
