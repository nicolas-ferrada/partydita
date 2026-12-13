// The Zapping's Portuguese texts, Brazilian: exactly the English keys, each written here, none
// spread from English's, so that this language's chunk loads without English's.
import type { GameTranslation } from '@partydita/game-kit';
import type { en } from './en';

export const pt: GameTranslation<typeof en> = {
	round: 'Rodada {n}/{total}',
	gameRound: '{game} · {round}',
	double: '×2',
	points: '{count} pts',
	unknownGame: 'um jogo',
	description:
		'Um pouco de cada jogo, ao acaso: uma pergunta, uma mão de 21, um Stop relâmpago, uma palavra secreta… e tudo soma.',
	rule1: 'Rodadas curtas de jogos diferentes, ao acaso.',
	rule2: 'Antes de cada uma, a roleta diz o que fazer.',
	rule3: 'Cada rodada vale pontos pela sua posição, e vence quem fizer mais.',
	unknown: 'Esta parte do jogo não aparece nesta versão do app. O jogo continua.',

	skip: 'Pular jogo',
	skipAsk: 'Pular {game}? A rodada não conta e sai outro jogo.',

	upNext: 'Vem aí…',
	letsPlay: 'Bora jogar!',
	lastRound: 'Última rodada: vale o dobro!',
	skipped: 'Pulamos {game}',
	roundResult: 'Rodada {n}: {game}',
	'phase.game_over': 'Fim do Zapping!',

	byPlace: 'Por posição: {points}',
	place: '{n}º',
	noPoints: 'sem pontos',

	and: 'e',
	'over.wonOne': '{names} venceu!',
	'over.wonMany': '{names} venceram!',
	'over.tiebreak': 'Desempate: mais rodadas ganhas',
	'over.shared': 'Vitória compartilhada',
	'over.roundsWonNone': 'nenhuma rodada ganha',
	'over.roundsWonOne': '1 rodada ganha',
	'over.roundsWon': '{count} rodadas ganhas',

	'lobby.pickGame': 'Escolha um jogo',
	'option.stages': 'Rodadas',
	'option.games': 'Jogos que podem sair (pelo menos {min})',
	'option.gamesShort': 'Jogos',
	'option.allGames': 'Todos',
	'option.someGames': '{count} de {total}',
	'option.doubleLast': 'A última rodada vale o dobro',
	'option.fixed': 'Salas públicas sempre jogam o Zapping normal.',
};
