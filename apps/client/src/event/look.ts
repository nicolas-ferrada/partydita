// The character each guest gets, from their id alone, so that every screen draws the same one: any
// body, and only what every player may wear from the start.
import {
	CHARACTER_ACCENTS,
	CHARACTER_BODIES,
	CHARACTER_FREE_ACCESSORIES,
	CHARACTER_PATTERNS,
	type Character,
} from '@partydita/protocol';

/** A number from a text, the same every time (FNV-1a). */
function numberOf(text: string): number {
	let hash = 0x811c9dc5;
	for (let i = 0; i < text.length; i += 1) {
		hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
	}
	return hash >>> 0;
}

export function characterOf(id: string): Character {
	const pick = <T>(names: readonly T[], what: string): T =>
		names[numberOf(`${what}:${id}`) % names.length] as T;
	return {
		body: pick(CHARACTER_BODIES, 'body'),
		accessory: pick(CHARACTER_FREE_ACCESSORIES, 'accessory'),
		accent: pick(CHARACTER_ACCENTS, 'accent'),
		pattern: pick(CHARACTER_PATTERNS, 'pattern'),
	};
}
