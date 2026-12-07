// The test build's readout's Portuguese texts, Brazilian: exactly the English keys. A text not
// written here is the English one.
import { en } from './en';

export const pt: Readonly<Record<keyof typeof en, string>> = {
	...en,
	fps: '{fps} fps',
	frames: '{frames} quadros desenhados',
	refresh: 'tela de {hz} Hz',
	quality: '{tier}, {ratio}×',
	firstScreen: 'primeira tela: {time}',
	plaza: 'primeiro quadro da praça: {time}',
	longTasks: 'tarefas longas: {count}',
	longTasksLongest: 'tarefas longas: {count}, a mais longa de {ms} ms',
	heap: 'memória do JS: {size}',
	seconds: '{seconds} s',
	megabytes: '{megabytes} MB',
	unknown: '—',
};
