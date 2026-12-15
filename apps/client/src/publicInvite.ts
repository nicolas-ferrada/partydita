// Invite in a public room, the bar's, the room's panel's and a game's lobby's (+) alike: it
// invites to the player's own room, never the public one, which would put the friends among
// strangers and the room's bots, and takes the player there, as the family card does. The lobby's
// note of how it went shows among the plaza's notices, in the room it invited to, as the bar's
// does, since the move takes the lobby away. The own room is asked for while the player
// stays, as the public room first has them, and again as Invite comes back within reach, so that the
// press shares its link at once, as a browser asks, and the room is still theirs: an unused room
// doesn't wait forever. With a game running, the press still shares at once, and the move waits for
// the game's end, so that nobody leaves a game halfway. Where the own room doesn't come, Invite
// invites to the room the player is in, as it always did, until the next ask. Never where home
// isn't the player's own room, as inside an Activity, whose invite is the call's, nor where the
// platform can't invite.
import type { InviteOutcome, RoomConnection, RoomSnapshot } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { GAME_OVER_PHASE, type RoomRef } from '@partydita/protocol';
import { followStay } from './followStay';
import { createStore } from './gameHost/store';
import type { InviteNotes } from './invites';
import { moveAway } from './moveAway';
import { isMember } from './roomMembers';
import type { Rooms } from './rooms';
import type { Views } from './views';

/** How Invite goes from the room the player is in: a snapshot, replaced whole by the next one. */
export type InviteWay =
	/**
	 * To the room the player is in: out of a public room, from its audience, inside an Activity,
	 * where the platform can't invite, and where the own room didn't come.
	 */
	| { readonly kind: 'here' }
	/** From a public room, while the player's own room comes for it: Invite waits. */
	| { readonly kind: 'coming' }
	/**
	 * From a public room, to `room`, the player's own, which it takes them to; `after`: pressed with
	 * a game running, the move waits for its end.
	 */
	| { readonly kind: 'mine'; readonly room: RoomRef; readonly after?: true };

export interface PublicInvite extends Readable<InviteWay> {
	/**
	 * Invite's press, where it goes to the own room: invites there straight from the press, the
	 * note of how it went among the notices, and takes the player there, at once, or once the game
	 * running ends. Elsewhere, nothing.
	 */
	go(): void;
	/**
	 * Asks for the own room again, as Invite comes back within reach, in a public room: the room
	 * found stays Invite's meanwhile. Not while a move waits, whose room is the one shared.
	 */
	refresh(): void;
}

export interface PublicInviteOptions {
	readonly rooms: Pick<Rooms, 'subscribe' | 'state' | 'home' | 'findMine' | 'move'>;
	/** Invites friends to a room by its code, the platform's own way, where it can. */
	readonly invite: ((code: string) => Promise<InviteOutcome>) | undefined;
	/** The note of how an invite went, among the notices. */
	readonly invited: Pick<InviteNotes, 'follow'>;
	/** Where the player looks, which the move takes back to the plaza. */
	readonly views: Pick<Views, 'back'>;
	/** A press went: what showed it, as Friends, makes way for the notices. */
	readonly onGo: () => void;
}

const HERE: InviteWay = { kind: 'here' };
const COMING: InviteWay = { kind: 'coming' };

/** Whether a game runs in `room`, short of its podium: a move from it waits for its end. */
export function gameRunning(room: RoomSnapshot): boolean {
	const { game } = room.view;
	return game !== null && game.phase !== GAME_OVER_PHASE;
}

/**
 * Whether Invite goes to the own room from the stay, as `room` has it, or before it first comes, as
 * the way in says: from a public room, for one of its members, never from its audience.
 */
function fromPublic(publicWay: boolean, room: RoomSnapshot | undefined): boolean {
	return room === undefined ? publicWay : room.view.public === true && isMember(room);
}

/** For as long as the page lives. */
export function createPublicInvite({
	rooms,
	invite,
	invited,
	views,
	onGo,
}: PublicInviteOptions): PublicInvite {
	const way = createStore<InviteWay>(HERE);
	let stay: RoomConnection | undefined;
	// The stay's room as it last said, and whether Invite goes to the own room from it.
	let room: RoomSnapshot | undefined;
	let wanted = false;
	// Whether the own room was asked for in this stay: the first ask is the stay's, the rest come as
	// Invite comes back within reach.
	let asked = false;
	// Each ask gets the next number, and so does each stay: what an older one finds is dropped.
	let generation = 0;
	let asking = false;
	// The player is on their way to the own room: nothing asks again in the room they leave.
	let moving = false;

	/** Asks for the own room, keeping a room found meanwhile; Invite waits only while it has none. */
	const ask = (): void => {
		const mine = ++generation;
		asked = true;
		asking = true;
		if (way.state.kind !== 'mine') way.set(COMING);
		void rooms.findMine().then((answer) => {
			if (mine !== generation) return;
			asking = false;
			// Whatever keeps the room from coming, the server's maintenance too, says nothing: the
			// player hasn't pressed yet. Invite invites where they are, until the next ask.
			way.set('room' in answer ? { kind: 'mine', room: answer.room } : HERE);
		});
	};

	/** Invite invites where the player is again, and an ask on its way is dropped. */
	const drop = (): void => {
		generation += 1;
		asking = false;
		way.set(HERE);
	};

	/** Takes the player to their own room, `to`, standing them up first. */
	const leave = (to: RoomRef): void => {
		moving = true;
		drop();
		moveAway(rooms, views, to, 'mine');
	};

	if (invite !== undefined && rooms.home === 'mine') {
		followStay(rooms, (state, connection) => {
			if (connection !== stay) {
				stay = connection;
				room = undefined;
				asked = false;
				moving = false;
				drop();
			}
			if (state && 'room' in state) room = state.room;
			const now = rooms.state;
			wanted =
				connection !== undefined && fromPublic(now.kind === 'room' && now.way === 'public', room);
			if (!wanted) {
				if (way.state.kind !== 'here') drop();
				return;
			}
			const shown = way.state;
			if (shown.kind === 'mine' && shown.after && room !== undefined && !gameRunning(room)) {
				leave(shown.room);
			} else if (!asked) {
				ask();
			}
		});
	}

	return {
		subscribe: (run) => way.subscribe(run),
		get state() {
			return way.state;
		},
		go() {
			const shown = way.state;
			if (shown.kind !== 'mine' || invite === undefined) return;
			const to = shown.room;
			// First, with nothing before it, as a browser shares or copies only right after a press.
			invited.follow(to.code, invite(to.code));
			onGo();
			if (room === undefined || !gameRunning(room)) {
				leave(to);
				return;
			}
			// The move goes to the room just shared: an ask still on its way would put another in its
			// place, and with it, drop the move.
			generation += 1;
			asking = false;
			way.set({ kind: 'mine', room: to, after: true });
		},
		refresh() {
			const from = stay;
			// Later, so that a move on its way, which stands the player up before it leaves the room
			// (moveAway), has left it by then: nothing is asked for a room the player is leaving.
			queueMicrotask(() => {
				const shown = way.state;
				if (stay !== from || !wanted || moving || asking) return;
				if (shown.kind === 'mine' && shown.after) return;
				ask();
			});
		},
	};
}

/**
 * A game's lobby's (+), the invite game-kit's lobby calls straight from its press: where Invite
 * goes to the own room, its press (`go`), the lobby saying nothing of how it went, which the plaza
 * says; elsewhere, `here`, to the room the player is in, which settles with what the lobby says.
 * While the own room is on its way, which the (+) can't show as the bar's Invite does, the press
 * waits for it, rather than put the friends among strangers: a browser may then refuse to share,
 * past the press, and the note says the room's code.
 */
export function lobbyInvite(
	publicInvite: Pick<PublicInvite, 'subscribe' | 'state' | 'go'>,
	here: () => Promise<string>,
): () => Promise<string> {
	const press = (): Promise<string> => {
		const way = publicInvite.state.kind;
		if (way === 'coming') return comingOver(publicInvite).then(press);
		if (way === 'here') return here();
		publicInvite.go();
		return Promise.resolve('');
	};
	return press;
}

/** Settles once the own room is no longer on its way, which it is as this is called. */
function comingOver(way: Pick<PublicInvite, 'subscribe'>): Promise<void> {
	return new Promise((resolve) => {
		const stop = way.subscribe((now) => {
			if (now.kind === 'coming') return;
			stop();
			resolve();
		});
	});
}
