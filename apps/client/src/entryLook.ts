// The character the entry shows a player who isn't in yet, which their start then saves: picked by
// chance as a new player's id picks the one they wear until they choose (`characterFor`), so that
// it's one every player may wear, with the mood and the gaze of the stand-in id it was picked by;
// and the profile change that saves it on the guest the entry creates, so that the plaza and their
// room draw them in it from their first moment. Showing it saves nothing: nothing is sent before the
// press that accepts the terms.
import { characterFor } from '@partydita/plaza/characters';
import {
	changeProfile,
	type ApiRequest,
	type AuthResult,
	type Character,
	type ProfileErrorCode,
} from '@partydita/protocol';
import { characterChange } from './characterChoices';

export interface EntryLook {
	/** The stand-in id it was picked by, which gives the preview its mood and its gaze. */
	readonly id: string;
	readonly character: Character;
	/** The profile change that saves it on the new guest, unless it has no key to save. */
	readonly save: ApiRequest<AuthResult, ProfileErrorCode> | undefined;
}

/** A look picked with `random`, which gives numbers from 0 up to 1, as `Math.random` does. */
export function pickLook(random: () => number): EntryLook {
	const id = String(random());
	const character = characterFor(id);
	const change = characterChange(character, null);
	return { id, character, save: change ? changeProfile(change) : undefined };
}
