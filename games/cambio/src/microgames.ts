// The game's id, and what every microgame's order says besides its picture: its one word, by its
// texts' key, and its control's icon, a tap or a hold.
import type { GameId } from '@partydita/protocol';
import type { MicrogameId } from './sim';

export const CAMBIO: GameId = 'cambio';

export type Control = 'tap' | 'hold';

/** Each microgame's control: Infla is held and let go, and the others are tapped. */
export const CONTROLS: { readonly [Id in MicrogameId]: Control } = {
	infla: 'hold',
	estaciona: 'tap',
	cuerda: 'tap',
	carril: 'tap',
	apila: 'tap',
};

/** Each microgame's verb, its order's one word, by its texts' key. */
export const VERBS = {
	infla: 'verb.infla',
	estaciona: 'verb.estaciona',
	cuerda: 'verb.cuerda',
	carril: 'verb.carril',
	apila: 'verb.apila',
} as const satisfies { readonly [Id in MicrogameId]: `verb.${Id}` };
