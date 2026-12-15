// The game's id, and what every microgame's order says besides its picture and its control's icon,
// which the rules give (`MICROGAME[id].control`): its one word, by its texts' key.
import type { GameId } from '@partydita/protocol';
import type { MicrogameId } from './sim';

export const CAMBIO: GameId = 'cambio';

/** Each microgame's verb, its order's one word, by its texts' key. */
export const VERBS = {
	infla: 'verb.infla',
	cuerda: 'verb.cuerda',
	carril: 'verb.carril',
	apila: 'verb.apila',
	puente: 'verb.puente',
	salto: 'verb.salto',
	tronco: 'verb.tronco',
} as const satisfies { readonly [Id in MicrogameId]: `verb.${Id}` };
