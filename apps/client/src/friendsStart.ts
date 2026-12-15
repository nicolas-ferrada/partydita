// The entry's second way, "Create a room with friends": the player gets in as "Play" does, with the
// same nickname and consent, or with a provider's account, but the start takes them to their own
// room rather than a public one, and Friends opens there, its Invite taking the focus, one press
// away. The entry's own press can't share: a browser shares only right after a press, and the room
// comes after it. The choice is the last press's, kept in the tab until the start spends it, so that
// a provider's sign-in, which takes the whole page there and back, comes back with it: a later
// start, as after a sign-out, goes as "Play"'s.
import type { Platform } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { createStore } from './gameHost/store';
import type { Menu } from './menu';
import type { Rooms } from './rooms';

// Under the tab's storage: the way with friends, chosen and not yet spent, or empty.
const KEY = 'withFriends';
const CHOSEN = '1';

/** Whether Friends opened for the player to invite, until it closes: its Invite takes the focus. */
export interface FriendsStart extends Readable<boolean> {
	/** The entry's press, a provider's too: its way with friends, or "Play"'s. */
	choose(withFriends: boolean): void;
	/** Whether the last press chose the way with friends, and no start has spent it yet. */
	readonly chosen: boolean;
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

/** `tab` keeps the choice across a provider's round trip: where it can't, the start goes as "Play"'s. */
export function createFriendsStart(
	friends: Pick<Menu, 'subscribe' | 'setOpen'>,
	tab: Platform['storage'],
): FriendsStart {
	const inviting = createStore(false);
	let chosen = tab.available && tab.get(KEY) === CHOSEN;
	// The start went to the own room for the press with friends, and Friends opens as it comes.
	let starting = false;

	/** Empty forgets it, since a storage has nothing to remove a key with. */
	const keep = (withFriends: boolean): void => {
		chosen = withFriends;
		if (tab.available) tab.set(KEY, withFriends ? CHOSEN : '');
	};

	friends.subscribe((open) => {
		if (!open) inviting.set(false);
	});

	return {
		subscribe: (run) => inviting.subscribe(run),
		get state() {
			return inviting.state;
		},
		choose: keep,
		get chosen() {
			return chosen;
		},
		startsPublic() {
			if (!chosen) return true;
			keep(false);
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
