// The test build's demo of the drawing pad's Brazilian Portuguese texts.
import type { en } from './en';

export const pt: Readonly<Record<keyof typeof en, string>> = {
	readout: '{strokes} traços · {points} pontos · {bytes} bytes',
	replay: 'Repetir o desenho',
};
