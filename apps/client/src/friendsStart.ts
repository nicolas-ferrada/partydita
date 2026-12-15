// The entry's second way, "Create a room with friends": the player gets in as "Play" does, with the
// same nickname and consent, but the start takes them to their own room rather than a public one,
// and Friends opens there, its Invite taking the focus, one press away. The entry's own press can't
// share: a browser shares only right after a press, and the room comes after it. The choice is the
// last press's, and the start spends it: a later start, as after a sign-out, goes as "Play"'s.
import type { Readable } from '@partydita/game-kit';
import { createStore } from './gameHost/store';
import type { Menu } from './menu';
import type { Rooms } from './rooms';

/** Whether Friends opened for the player to invite, until it closes: its Invite takes the focus. */
export interface FriendsStart extends Readable<boolean> {
	/** The entry's press: its way with friends, or "Play"'s. */
	choose(withFriends: boolean): void;
	/**
	 * Asked as the start runs: whether it may go to a public room, as "Play"'s does. Not after the
	 * press with friends, whose choice it spends.
	 */
	startsPublic(): boolean;
	/**
	 * Follows the rooms for as long as the page lives: once the start the press with friends asked
	 * for has the player in a room, Friends opens. Returns the function that stops it.
	 */
	follow(rooms: Pick<Rooms, 'subscribe'>): () => void;
}

export function createFriendsStart(friends: Pick<Menu, 'subscribe' | 'setOpen'>): FriendsStart {
	const inviting = createStore(false);
	let chosen = false;
	// The start went to the own room for the press with friends, and Friends opens as it comes.
	let starting = false;

	friends.subscribe((open) => {
		if (!open) inviting.set(false);
	});

	return {
		subscribe: (run) => inviting.subscribe(run),
		get state() {
			return inviting.state;
		},
		choose(withFriends) {
			chosen = withFriends;
		},
		startsPublic() {
			if (!chosen) return true;
			chosen = false;
			starting = true;
			return false;
		},
		follow(rooms) {
			return rooms.subscribe((state) => {
				if (!starting || state.kind === 'finding') return;
				starting = false;
				// Where home couldn't come, Friends opens by itself to say why (friendsOpens.ts), and a
				// session that ended took the start with it.
				if (state.kind !== 'room') return;
				inviting.set(true);
				friends.setOpen(true);
			});
		},
	};
}
