// The way back to the Activity's room, for a player who went from it to a public room: once someone
// opens the Activity after they left it, the public room tells them they're going back, never while
// a game runs there, nor while it's taking its people to a fuller room: a notice counts the seconds
// down, with "Stay", and once they run out the player leaves the public room for home, as Leave
// takes them. "Stay" keeps them where they are until someone else opens the Activity. The app
// decides it from who has the Activity open, which only the platform tells: the server doesn't
// know the player came from the Activity.
import type { ActivityPeople, Capability, RoomConnectionState, Timers } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import { followStay } from './followStay';
import { createStore } from './gameHost/store';
import { moveFor } from './publicMove';
import { isMember } from './roomMembers';
import type { Rooms } from './rooms';

/** How long the notice counts down before the player goes back: as long as a public room's move. */
export const RETURN_MS = 10_000;

/** Where the way back stands: a snapshot, replaced whole by the next one. */
export type ReturnState =
	| { readonly kind: 'none' }
	/** The notice, until `until`, on the clock the options' `now` reads. */
	| { readonly kind: 'counting'; readonly until: number };

export interface CallReturn extends Readable<ReturnState> {
	/** "Stay": the player stays in the public room until someone else opens the Activity. */
	stay(): void;
	/** The clock `until` is on, which the notice counts down on. */
	now(): number;
}

export interface CallReturnOptions {
	readonly rooms: Pick<Rooms, 'subscribe' | 'state' | 'leave'>;
	/** How many have the Activity open, where the platform tells it. */
	readonly people: Capability<ActivityPeople>;
	readonly timers: Timers;
	/** The page's clock in milliseconds, which the notice counts down on. */
	readonly now: () => number;
}

const NONE: ReturnState = { kind: 'none' };

/**
 * Whether the public room the stay is in lets the player go back now: they're in it, one of its
 * members, with no game running and no move of its own on its way to them.
 */
export function betweenGames(state: RoomConnectionState | undefined): boolean {
	if (state?.phase !== 'in') return false;
	const { room } = state;
	return (
		room.view.public === true &&
		isMember(room) &&
		room.view.game === null &&
		moveFor(room) === undefined
	);
}

/** For as long as the page lives. Where the platform can't tell who has the Activity open, never. */
export function followCallReturn({ rooms, people, timers, now }: CallReturnOptions): CallReturn {
	const back = createStore<ReturnState>(NONE);
	let count: number | undefined;
	// The fewest who had the Activity open since the player last was in its room, or chose to stay:
	// anyone more opened it since.
	let fewest: number | undefined;
	// The stay in a public room the player came to from the Activity's room, where it stands.
	let away: RoomConnectionState | undefined;
	let clock: number | undefined;

	const stop = (): void => {
		if (clock !== undefined) timers.clearTimeout(clock);
		clock = undefined;
		back.set(NONE);
	};

	const see = (): void => {
		const arrived = count !== undefined && fewest !== undefined && count > fewest;
		if (!arrived || !betweenGames(away)) {
			stop();
			return;
		}
		if (clock !== undefined) return;
		back.set({ kind: 'counting', until: now() + RETURN_MS });
		clock = timers.setTimeout(() => {
			clock = undefined;
			back.set(NONE);
			rooms.leave();
		}, RETURN_MS);
	};

	if (people.available) {
		const atHome = (): boolean => rooms.state.kind === 'room' && rooms.state.way === 'activity';
		people.follow((value) => {
			count = value;
			fewest = atHome() || fewest === undefined ? value : Math.min(fewest, value);
			see();
		});
		followStay(rooms, (state) => {
			const { state: stay } = rooms;
			if (atHome()) fewest = count;
			// Between rooms, as a public room's move takes the player on, the way back waits.
			away = stay.kind === 'room' && stay.homeElsewhere === true ? state : undefined;
			see();
		});
	}

	return {
		subscribe: (run) => back.subscribe(run),
		get state() {
			return back.state;
		},
		stay() {
			if (back.state.kind !== 'counting') return;
			fewest = count;
			stop();
		},
		now,
	};
}
