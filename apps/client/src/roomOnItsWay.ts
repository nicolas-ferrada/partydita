// Whether the player is on their way into a room, as the plaza's walkers wait for it: so that they
// come once the room says who's in it and what its clock says, rather than change as it does.
import type { SignInState } from './activitySignIn';
import type { RoomsState } from './rooms';
import type { WebSignInState } from './webSignIn';

/** Where the page stands on its way into a room. */
export interface Approach {
	readonly rooms: RoomsState;
	/** Whether the player may get into a room now. */
	readonly ready: boolean;
	/** Where the platform signs the player in by itself, that sign-in's state. */
	readonly signIn?: SignInState | undefined;
	/** Where a provider's sign-in takes the whole page there and back, that sign-in's state. */
	readonly webSignIn?: WebSignInState | undefined;
}

/**
 * Whether a room is on its way with no press of the player's: a sign-in that gets them in by itself
 * (the platform's, or one that came back from a provider), a way in, or a room whose socket hasn't
 * let them in yet. Not with nobody signed in, the terms waiting, a room's door asking first, or no
 * room able to come: those wait on the player.
 */
export function roomOnItsWay({ rooms, ready, signIn, webSignIn }: Approach): boolean {
	switch (rooms.kind) {
		case 'waiting':
			return ready || signIn?.kind === 'signingIn' || webSignIn?.kind === 'signingIn';
		case 'finding':
			return true;
		case 'room':
			return rooms.connection.state.phase === 'connecting';
		case 'failed':
		case 'suspended':
			return false;
	}
}
