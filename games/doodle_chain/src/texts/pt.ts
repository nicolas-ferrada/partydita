// Garabato en cadena's Portuguese texts, Brazilian: exactly the English keys, each written here, none
// spread from English's, so that this language's chunk loads without English's.
import type { GameTranslation } from '@partydita/game-kit';
import type { en } from './en';

export const pt: GameTranslation<typeof en> = {
	'phase.write': 'Escreva uma frase',
	'phase.draw': 'Desenhe',
	'phase.describe': 'O que é?',
	'phase.reveal': 'Os álbuns',
	'phase.game_over': 'Fim de jogo',
	'count.turn': 'Rodada {n}/{total}',
	'count.album': 'Álbum {n}/{total}',
	'zapping.reveal': 'Os desenhos',
	'count.drawing': 'Desenho {n}/{total}',
	points: '{count} pts',
	startLine: 'Escreva, desenhe, adivinhe: veja no que sua frase vai dar!',
	description:
		'Cada um escreve uma frase, e ela dá a volta: alguém desenha, o próximo descreve o desenho, e cada um vê só o passo anterior. Resgate as palavras para pontuar e ria de como termina.',
	rule1:
		'Escreva uma frase. Ela passa adiante: o próximo desenha, o seguinte descreve o desenho, e assim por diante.',
	rule2:
		'Você só vê o passo anterior ao seu. Se sua descrição resgata palavras da frase, você pontua, e quem desenhou também, se não for um bot.',
	rule3: 'No final, cada álbum aparece passo a passo. Dê um “amei” ao seu favorito de cada um.',
	credit: 'Rabiscos dos bots: Quick, Draw! do Google, CC BY 4.0, adaptados.',
	'zapping.rule1':
		'Desenhe a frase que você recebe. Depois descreva o desenho de outra pessoa, sem ver a frase dele.',
	'zapping.rule3':
		'No final, cada desenho aparece com a sua frase e a sua descrição. Dê um “amei” ao seu favorito de cada um.',
	unknown: 'Esta parte do jogo não aparece nesta versão do app. O jogo continua mesmo assim.',
	watching: 'Você está assistindo: joga na próxima partida.',
	'audience.turn': 'A plateia assiste: os álbuns aparecem no final.',

	'turn.done': 'Pronto',
	'turn.change': 'Mudar',
	'turn.delivered': 'Entregue! Você ainda pode mudar enquanto houver tempo.',
	'turn.over': 'Acabou o tempo!',
	'turn.progress': '{ready}/{total} prontos',
	'turn.hurry': 'Mais da metade já terminou: o relógio acelera!',

	'write.help': 'Escreva uma frase para alguém desenhar.',
	'write.hint': 'um gato andando de bicicleta…',
	'write.ideas': 'Sem ideias? Toque nesta:',
	'write.another': 'Outra frase (restam {count})',
	'write.anotherOne': 'Outra frase (resta 1)',
	'write.noMore': 'Não restam mais frases',

	'draw.help': 'Desenhe isto:',
	'draw.inCard': 'A frase para desenhar está na sua carta secreta',
	'draw.card': 'Desenhe',
	'draw.full': 'O desenho está cheio. Desfaça um traço para continuar.',
	'draw.fullFills': 'Não cabem mais preenchimentos. Desfaça um para preencher de novo.',

	'describe.help': 'Descreva este desenho. Você não vê a frase: adivinhe!',
	'describe.hint': 'o que você vê?…',
	'describe.drawing': 'O desenho para descrever',
	'describe.loading': 'Trazendo o desenho…',
	'describe.missing': 'O desenho não chegou. Descreva o que imaginar!',
	'describe.blank': 'Ninguém desenhou nada. Invente algo!',

	'reveal.whose': 'O álbum de {name}',
	'reveal.phrase': 'A frase',
	'reveal.wrote': '{name} escreveu',
	'reveal.drew': '{name} desenhou',
	'reveal.saw': '{name} viu',
	'reveal.game': 'O jogo',
	'reveal.filled': 'sem tempo',
	'reveal.blank': 'Ninguém desenhou nada',
	'reveal.drawing': 'Desenho de {name}',
	'reveal.rescued': '+{points} pts para {drew} e {saw}',
	'reveal.rescuedBy': '+{points} pts para {saw}',
	'reveal.like': 'Amei',
	'reveal.likeOf': 'Amei: {step}',
	'reveal.likes': '{count} com “amei”',
	'reveal.next': 'Próximo',
	'reveal.loading': 'Trazendo o desenho…',

	'reveal.reportOf': 'Denunciar desenho: {step}',
	'reveal.hideOf': 'Ocultar desenho: {step}',
	'reveal.reported': 'Você denunciou este desenho',
	'reveal.hidden': 'O dono da sala ocultou este desenho',
	'report.ask': 'Denunciar este desenho?',
	'report.means': 'Você deixa de vê-lo, e uma pessoa vai analisar.',
	'report.yes': 'Denunciar',
	'hide.ask': 'Ocultar este desenho para todos?',
	'hide.means': 'Ninguém mais vai vê-lo nesta partida. Os pontos não mudam.',
	'hide.yes': 'Ocultar',

	'over.wins': '{names} venceu!',
	'over.win': '{names} venceram!',
	'over.nobody': 'Ninguém pontuou desta vez',
	and: 'e',

	'refused.badText': 'Escreva entre {min} e {max} caracteres, com letras.',
	'refused.blockedWord': 'Tem uma palavra que o jogo não aceita. Tente outras.',
	'refused.badDrawing': 'O desenho não foi. Toque em “Pronto” de novo.',
	'refused.noIdeasLeft': 'Não restam mais frases neste jogo: escreva a sua.',
	'refused.ownStep': 'O seu não: dê para o passo de outra pessoa.',
	'refused.badStep': 'Esse passo não recebe “amei”: escolha o de uma pessoa.',
	'refused.badTarget':
		'Só dá para denunciar o desenho de outra pessoa que ainda esteja à vista. Para denunciar quem fez, procure a pessoa na sala.',

	'lobby.pickGame': 'Escolha um jogo',
	'option.time': 'Tempo',
	'option.time.1': 'Normal',
	'option.time.1.5': 'Com calma',
	'option.time.2': 'Sem pressa',
};
