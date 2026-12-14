// Why the room didn't take one of a game's actions, as the player reads it, from its code: in the
// game's own words for its own codes, and in game-kit's for those every game says alike, unless the
// game says one its own way. Any other, as a code this app doesn't know, went wrong, and says its
// code, as the production client does.
import type { KitKey, KitTranslate } from './texts';

const SHARED = {
	not_in_game: 'kit.refused.notInGame',
	not_host: 'kit.refused.notHost',
	rate_limited: 'kit.refused.rateLimited',
	spectator: 'kit.refused.watching',
	no_game: 'kit.refused.noGame',
	// The room's "End game", and a game's action that cuts someone short, from a view that offered
	// it late: a public room has no host, and its game moves on by its own clock, which the text says.
	public_room: 'kit.refused.publicRoom',
} as const satisfies Readonly<Record<string, KitKey>>;

/** A refusal every game says alike, by its text in game-kit's words. */
type SharedText = (typeof SHARED)[keyof typeof SHARED];

/**
 * A refusal as a game's screen keeps it: the game's own text for its code, game-kit's for one every
 * game says alike, or that something went wrong, with the code.
 */
export type GameRefusal<Own> =
	| { readonly kind: 'own'; readonly text: Own }
	| { readonly kind: 'shared'; readonly text: SharedText }
	| { readonly kind: 'unexpected'; readonly code: string };

// Only its own keys: a `constructor` code mustn't find Object's.
const has = (texts: object, code: string): boolean =>
	Object.prototype.hasOwnProperty.call(texts, code);

/** The refusal of `code`, by the game's `own` texts for its codes, which come first. */
export function gameRefusalOf<Own>(
	own: Readonly<Record<string, Own>>,
	code: string,
): GameRefusal<Own> {
	if (has(own, code)) return { kind: 'own', text: own[code] as Own };
	if (has(SHARED, code)) return { kind: 'shared', text: SHARED[code as keyof typeof SHARED] };
	return { kind: 'unexpected', code };
}

/** A refusal as the player reads it, the game's own texts as `sayOwn` says them. */
export function sayGameRefusal<Own>(
	kit: KitTranslate,
	refusal: GameRefusal<Own>,
	sayOwn: (text: Own) => string,
): string {
	switch (refusal.kind) {
		case 'own':
			return sayOwn(refusal.text);
		case 'shared':
			return kit(refusal.text);
		case 'unexpected':
			return kit('kit.refused.unexpected', { code: refusal.code });
	}
}
