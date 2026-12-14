// The game's id, and what every microgame's order says besides its picture: its one word, by its
// texts' key, and its control's icon, a tap or a hold.
import type { GameId } from '@partydita/protocol';
import type { MicrogameId } from './sim';

export const CAMBIO: GameId = 'cambio';

export type Control = 'tap' | 'hold';

/**
 * Each microgame's control: Infla, El puente, El salto and Bajar rompiendo are held and let go, the
 * others tapped.
 */
export const CONTROLS: { readonly [Id in MicrogameId]: Control } = {
	infla: 'hold',
	cuerda: 'tap',
	carril: 'tap',
	apila: 'tap',
	puente: 'hold',
	salto: 'hold',
	tronco: 'tap',
	bajar: 'hold',
};

/** Each microgame's verb, its order's one word, by its texts' key. */
export const VERBS = {
	infla: 'verb.infla',
	cuerda: 'verb.cuerda',
	carril: 'verb.carril',
	apila: 'verb.apila',
	puente: 'verb.puente',
	salto: 'verb.salto',
	tronco: 'verb.tronco',
	bajar: 'verb.bajar',
} as const satisfies { readonly [Id in MicrogameId]: `verb.${Id}` };
