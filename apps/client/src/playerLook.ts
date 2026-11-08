// The player as their own plaza draws them: in the character their session says they chose, or
// until they choose, in the one their id gives them, as every other screen in their room draws them.
// Before anyone signs in, in the plaza's default look.
import type { Session } from '@partydita/core';
import type { Plaza } from '@partydita/plaza';
import { readCharacterKey } from '@partydita/protocol';

/**
 * Dresses the plaza's player as the session says, now and on every change, until the returned
 * function stops it. A key this app can't draw counts as none.
 */
export function dressPlayer(
	session: Pick<Session, 'subscribe'>,
	plaza: Pick<Plaza, 'setPlayer'>,
): () => void {
	return session.subscribe((state) => {
		const user = state?.user;
		plaza.setPlayer(user ? { id: user.id, character: readCharacterKey(user.character) } : null);
	});
}
