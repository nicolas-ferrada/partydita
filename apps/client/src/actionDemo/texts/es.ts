// The test build's demo of an action game's Spanish texts, neutral Latin American: exactly the
// English keys.
import type { en } from './en';

export const es: Readonly<Record<keyof typeof en, string>> = {
	stage: 'Toca o mantén presionado en cualquier lugar. Desliza hacia un lado para sacudir.',
};
