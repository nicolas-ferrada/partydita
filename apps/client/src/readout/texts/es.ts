// The test build's readout's Spanish texts, neutral Latin American: exactly the English keys.
import type { en } from './en';

export const es: Readonly<Record<keyof typeof en, string>> = {
	fps: '{fps} fps',
	frames: '{frames} cuadros dibujados',
	refresh: 'pantalla de {hz} Hz',
	quality: '{tier}, {ratio}×',
	firstScreen: 'primera pantalla: {time}',
	plaza: 'primer cuadro de la plaza: {time}',
	longTasks: 'tareas largas: {count}',
	longTasksLongest: 'tareas largas: {count}, la más larga de {ms} ms',
	heap: 'memoria de JS: {size}',
	seconds: '{seconds} s',
	megabytes: '{megabytes} MB',
	unknown: '—',
};
