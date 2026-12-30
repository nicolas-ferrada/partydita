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

/**
 * How the crowd on the big screen stands: how many across, in how many rows, how much of its place's
 * width each body takes, and how many letters of a name fit in it.
 */
export interface CrowdSize {
	readonly across: number;
	readonly rows: number;
	readonly body: number;
	readonly letters: number;
}

/** From the largest, for a few, to the one a full plaza stands in. */
const FULL: CrowdSize = { across: 9, rows: 4, body: 0.64, letters: 6.5 };
const CROWD_SIZES: readonly CrowdSize[] = [
	{ across: 5, rows: 1, body: 0.9, letters: 14 },
	{ across: 7, rows: 2, body: 0.84, letters: 9 },
	{ across: 8, rows: 3, body: 0.7, letters: 7.8 },
	FULL,
];

/** The largest size `count` people fit in, or a full plaza's. */
export const crowdSize = (count: number): CrowdSize =>
	CROWD_SIZES.find(({ across, rows }) => count <= across * rows) ?? FULL;

/** The same character with the crown on, as the winner's. */
export const crowned = (character: Character): Character => ({ ...character, accessory: 'crown' });
