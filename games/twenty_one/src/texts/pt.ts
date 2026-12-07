// 21's Portuguese texts, Brazilian: exactly the English keys, each written here, none spread from
// English's, so that this language's chunk loads without English's.
import type { GameTranslation } from '@partydita/game-kit';
import type { en } from './en';

export const pt: GameTranslation<typeof en> = {
	handOf: 'Mão {n}/{total}',
	'phase.game_over': 'Fim da partida',
	and: 'e',
	startLine: 'Mano a mano: o mais perto de 21 vence!',
	description:
		'A cada mão você enfrenta um rival: vence quem chegar mais perto de 21 sem passar. Dos outros, você só vê a primeira carta.',
	rule1: 'Vence a mão quem chegar mais perto de 21 sem passar.',
	rule2: 'Peça outra carta ou pare. O Ás vale 1 ou 11, e as figuras, 10.',
	rule3: 'Ganhar ou empatar uma mão vale um ponto, e vence quem fizer mais.',
	unknown: 'Esta parte do jogo não aparece nesta versão do app. O jogo continua.',
	watching: 'Você assiste esta mão: joga a partir da próxima',

	'table.title': 'Sua mesa',
	'table.goal': 'Vence a mão quem chegar mais perto de 21',
	'table.against': 'Contra {names}',
	'table.flipping': 'Vamos ver as cartas!',
	'table.wins': '{names} vence a mão com {total}',
	'table.tie': '{names} empatam com {total}',
	'table.allBust': 'Todos estouraram',
	'table.vs': 'vs',
	'table.others': 'Outras mesas',
	double: 'Última mão: vale o dobro',

	'hand.title': 'Sua mão',
	'hand.soft': '{low} / {high}',
	'hand.hint': 'Os outros só veem sua primeira carta',
	'hand.hit': 'Pedir',
	'hand.stand': 'Parar',
	'hand.waiting': '{state} · Esperando os outros…',

	'audience.hand': 'Mão do público',
	'audience.decide': 'Peça ou pare: vale o mais votado.',
	'audience.voted': 'Você votou {choice}. Vale o mais votado.',

	'state.thinking': 'Pensando…',
	'state.stood': 'Parou',
	'state.bust': 'Estourou',
	'state.twentyOne': '21!',
	'state.natural': '21 de cara!',

	'you.win': 'Você ganhou a mão!',
	'you.push': 'Empate',
	'you.lose': 'Você perdeu a mão',
	'you.bust': 'Você estourou',
	'outcome.win': 'Vence a mão',
	'outcome.push': 'Empate',
	'outcome.lose': 'Perde',
	'outcome.bust': 'Estourou',

	'over.wonOne': '{names} venceu!',
	'over.wonMany': '{names} venceram!',
	'over.tiebreak': 'Desempate: mais mãos ganhas',
	'over.shared': 'Vitória compartilhada',
	'over.handsWonOne': '1 mão ganha',
	'over.handsWon': '{count} mãos ganhas',

	'rank.A': 'Ás',
	'rank.J': 'Valete',
	'rank.Q': 'Dama',
	'rank.K': 'Rei',
	'suit.S': 'espadas',
	'suit.H': 'copas',
	'suit.D': 'ouros',
	'suit.C': 'paus',
	card: '{rank} de {suit}',
	'card.hidden': 'carta fechada',
	'card.row': '{cards}: {total}',

	'refused.watching': 'Você está assistindo esta mão.',

	'lobby.pickGame': 'Escolha um jogo',
	'option.hands': 'Mãos',
	'option.decideSec': 'Tempo pra decidir',
	'option.doubleLast': 'A última mão vale o dobro',
};
