// The test build's demo of the drawing pad's Spanish texts (neutral Latin American).
import type { en } from './en';

export const es: Readonly<Record<keyof typeof en, string>> = {
	readout: '{strokes} trazos · {points} puntos · {bytes} bytes',
	replay: 'Repetir el dibujo',
};
