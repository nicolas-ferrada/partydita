// The character the entry shows a player who isn't in yet, which their start then saves: picked by
// chance as a new player's id picks the one they wear until they choose (`characterFor`), so that
// it's one every player may wear, with the mood and the gaze of the stand-in id it was picked by;
// and its key, which the guest the entry creates is made wearing, so that the plaza and their room
// draw them in it from their first moment. Showing it saves nothing: nothing is sent before the
// press that accepts the terms.
import { characterFor } from '@partydita/plaza/characters';
import { characterKey, type Character } from '@partydita/protocol';

export interface EntryLook {
	/** The stand-in id it was picked by, which gives the preview its mood and its gaze. */
	readonly id: string;
	readonly character: Character;
	/** The key the new guest is made wearing it by, unless it has none. */
	readonly key: string | undefined;
}

/** A look picked with `random`, which gives numbers from 0 up to 1, as `Math.random` does. */
export function pickLook(random: () => number): EntryLook {
	const id = String(random());
	const character = characterFor(id);
	return { id, character, key: characterKey(character) ?? undefined };
}
