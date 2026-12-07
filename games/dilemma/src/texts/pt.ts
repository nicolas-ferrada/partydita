// Dilemma's Portuguese texts, Brazilian: exactly the English keys, each written here, none spread
// from English's, so that this language's chunk loads without English's.
import type { GameTranslation } from '@partydita/game-kit';
import type { en } from './en';

export const pt: GameTranslation<typeof en> = {
	dilemmaOf: 'Dilema {n}/{total}',
	'phase.game_over': 'Fim da partida',
	points: '{count} pts',
	and: 'e',
	startLine: 'Dilemas difíceis: pense como a mesa!',
	description:
		'Duas opções e todos escolhem juntos: você pontua por cada um que escolher como você.',
	rule1: 'Aparece um dilema com duas opções.',
	rule2: 'Escolha uma em segredo; todos escolhem juntos.',
	rule3: 'Você ganha um ponto por cada um que escolheu igual, e vence quem fizer mais.',
	unknown: 'Esta parte do jogo não aparece nesta versão do app. O jogo continua.',
	watching: 'Você assiste este dilema: joga a partir do próximo',

	question: 'Você prefere?',
	or: 'ou',

	'choose.score': 'Você ganha {points} por cada um que escolher como você',
	'choose.change': 'Dá pra mudar até o tempo acabar',
	'choose.picked': 'Escolheram {ready}/{total}',
	'table.picked': 'escolheu',
	'choose.yourPick': 'Sua escolha',

	'reveal.share': '{share}%',
	'reveal.nobody': 'Ninguém',
	'reveal.pickedOne': '1 escolheu',
	'reveal.picked': '{count} escolheram',
	'reveal.unanimous': 'Unânime! +{points}',
	'reveal.likeYouOne': '1 escolheu como você +{points}',
	'reveal.likeYou': '{count} escolheram como você +{points}',
	'reveal.unanimousVote': 'Unânime!',
	'reveal.likeYouVoteOne': '1 escolheu como você',
	'reveal.likeYouVote': '{count} escolheram como você',
	'reveal.alone': 'Só você',
	'reveal.none': 'Você não escolheu',
	'reveal.next': 'Próximo dilema',
	'reveal.results': 'Resultados',

	'over.wins': '{names} venceu!',
	'over.win': '{names} venceram!',
	'over.nobody': 'Ninguém fez pontos',
	'over.dilemmas': 'Os dilemas da partida',
	'over.a': 'A',
	'over.b': 'B',

	'refused.watching': 'Você está assistindo este dilema.',

	'lobby.pickGame': 'Escolha um jogo',
	'option.dilemmas': 'Dilemas',
	'option.pickSec': 'Tempo pra escolher',
	'option.seconds': '{seconds} s',
};
