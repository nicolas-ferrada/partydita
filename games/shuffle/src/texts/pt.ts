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

	'follow.watching': 'Você está assistindo {name}',
	'follow.switch': 'Assistir {name}',
	'follow.won': '{name} ganhou a rodada!',
	'follow.placeSt': '{name} ficou em {n}º',
	'follow.placeNd': '{name} ficou em {n}º',
	'follow.placeRd': '{name} ficou em {n}º',
	'follow.placeTh': '{name} ficou em {n}º',
	'follow.none': '{name} não fez pontos nesta rodada',

	and: 'e',
	'over.wonOne': '{names} venceu!',
	'over.wonMany': '{names} venceram!',
	'over.tiebreak': 'Desempate: mais rodadas ganhas',
	'over.shared': 'Vitória compartilhada',
	'over.roundsWonNone': 'nenhuma rodada ganha',
	'over.roundsWonOne': '1 rodada ganha',
	'over.roundsWon': '{count} rodadas ganhas',

	'lobby.pickGame': 'Escolha um jogo',
	'lobby.fewShort': 'Faltam jogadores',
	'lobby.fewest':
		'Com esses jogos, o Zapping precisa de {count} jogadores. Adicione um bot, convide alguém ou escolha outros jogos.',
	'lobby.wheelGames': 'Uma roleta com {games}',
	'lobby.wheel': 'Cada rodada, a roleta escolhe um jogo · {count} rodadas',
	'lobby.wheelDouble':
		'Cada rodada, a roleta escolhe um jogo · {count} rodadas, a última vale em dobro',
	'option.stages': 'Rodadas',
	'option.games': 'Jogos que podem sair (pelo menos {min})',
	'option.gamesShort': 'Jogos',
	'option.allGames': 'Todos',
	'option.someGames': '{count} de {total}',
	'option.doubleLast': 'A última rodada vale o dobro',
};
