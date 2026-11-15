// The player as their own plaza draws them: in the character their session says they chose, or
// until they choose, in the one their id gives them, as every other screen in their room draws them;
// and while "Your character" shows, in what it shows them in, picked and not yet saved included, so
// that they see each pick on their avatar, and nothing goes to the server before they save. Before
// anyone signs in, in the plaza's default look.
import type { Session } from '@partydita/core';
import type { Plaza } from '@partydita/plaza';
import { readCharacterKey, type Character, type PublicUser } from '@partydita/protocol';
import type { Readable } from 'svelte/store';

/**
 * Dresses the plaza's player as the session says, or while `trying` holds a character, in that one,
 * now and on every change of either, until the returned function stops it. A key this app can't
 * draw counts as none.
 */
export function dressPlayer(
	session: Pick<Session, 'subscribe'>,
	trying: Readable<Character | null>,
	plaza: Pick<Plaza, 'setPlayer'>,
): () => void {
	let user: PublicUser | undefined;
	let tried: Character | null = null;
	// The plaza is told once both have said what they hold, as each is subscribed to.
	let started = false;
	const dress = (): void => {
		if (!started) return;
		plaza.setPlayer(
			user ? { id: user.id, character: tried ?? readCharacterKey(user.character) } : null,
		);
	};
	const stopTrying = trying.subscribe((character) => {
		tried = character;
		dress();
	});
	started = true;
	const stopSession = session.subscribe((state) => {
		user = state?.user;
		dress();
	});
	return () => {
		stopSession();
		stopTrying();
	};
}
