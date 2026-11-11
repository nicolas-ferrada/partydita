// Each avatar on the image, as the app draws it everywhere (`avatarLook`): a photo or a 3D
// character's portrait, loaded before the image draws, or the initial on the player's color where it
// doesn't come in time; a preset's icon on its color; or, for the audience's seat, a crowd on the
// sky, as the games draw it.
import type { Timers } from '@partydita/core';
import type { SharedPerson } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type Character, type CharacterKey } from '@partydita/protocol';
import { avatarLook, PRESET_ICONS, type Portraits } from '@partydita/ui';
import type { Picture } from './paint';

/** An avatar, ready to draw. */
export type Face =
	/** A photo or a portrait, on the color of the initial it stands for. */
	| { readonly kind: 'picture'; readonly picture: Picture; readonly color: string }
	| { readonly kind: 'initial'; readonly initial: string; readonly color: string }
	/** A preset's icon, its strokes in `ink`, on its color. */
	| {
			readonly kind: 'preset';
			readonly paths: readonly string[];
			readonly color: string;
			readonly ink: string;
	  }
	/** The audience's seat. */
	| { readonly kind: 'crowd' };

/** Where the faces' pictures come from. */
export interface FaceSources {
	/** Loads the picture at `src`, and settles with null where it fails or doesn't come in time. */
	readonly picture: (src: string) => Promise<Picture | null>;
	/** The 3D characters' portraits, as the app renders them for every avatar, where it does. */
	readonly portraits?: Portraits | undefined;
	readonly timers: Timers;
}

/**
 * How long a character's portrait may take to render, where the page hasn't rendered it yet, before
 * its initial draws instead.
 */
export const PORTRAIT_WAIT_MS = 2_000;

/** The face of each of `people`, by id, once every picture came or didn't. */
export async function facesOf(
	people: readonly SharedPerson[],
	sources: FaceSources,
): Promise<ReadonlyMap<string, Face>> {
	const faces = await Promise.all(
		people.map(async (person) => [person.id, await faceOf(person, sources)] as const),
	);
	return new Map(faces);
}

async function faceOf({ id, name, avatar }: SharedPerson, sources: FaceSources): Promise<Face> {
	if (id === AUDIENCE_SEAT) return { kind: 'crowd' };
	const look = avatarLook(id, name, avatar);
	if (look.kind === 'preset') {
		return { kind: 'preset', paths: PRESET_ICONS[look.preset], color: look.color, ink: look.ink };
	}
	const initial: Face = { kind: 'initial', initial: look.initial, color: look.color };
	if (look.kind === 'initial') return initial;
	const src =
		look.kind === 'photo' ? look.src : await portraitOf(look.key, look.character, sources);
	const picture = src === null ? null : await sources.picture(src);
	return picture ? { kind: 'picture', picture, color: look.color } : initial;
}

/** The address of `character`'s portrait, once the page has rendered it, or null past the wait. */
function portraitOf(
	key: CharacterKey,
	character: Character,
	{ portraits, timers }: FaceSources,
): Promise<string | null> {
	if (!portraits) return Promise.resolve(null);
	return new Promise((resolve) => {
		let done = false;
		let stop = (): void => {};
		const finish = (src: string | null): void => {
			if (done) return;
			done = true;
			timers.clearTimeout(timer);
			stop();
			resolve(src);
		};
		const timer = timers.setTimeout(() => finish(null), PORTRAIT_WAIT_MS);
		stop = portraits.watch(key, character, (src) => {
			if (src !== null) finish(src);
		});
		// Rendered already: it said so at once, before there was anything to stop.
		if (done) stop();
	});
}
