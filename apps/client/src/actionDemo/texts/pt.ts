// The test build's demo of an action game's Brazilian Portuguese texts: exactly the English keys.
import type { en } from './en';

export const pt: Readonly<Record<keyof typeof en, string>> = {
	stage: 'Toque ou segure em qualquer lugar. Deslize para o lado para sacudir.',
};
