// The entrance of one of Partydita's team as they first come into the room the player is in, on
// every screen there, theirs included: a notice for a few seconds, which screen readers hear once,
// and the 3D plaza's beam of light on them, with its confetti and its fanfare, or where the 3D
// plaza doesn't draw it, confetti over the screen. Who is on the team is the room's to say, in the
// `player_joined` that carries `team`, never worked out here. A seat taken from the audience, which
// comes after an `audience_seated` for the same member, is no entrance, nor is a reconnection,
// which brings no `player_joined`, nor anyone a `welcome` gives, who was there already. It follows
// one stay at a time.
import type { RoomConnection, Timers } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import type { Plaza } from '@partydita/plaza';
import { readRoomEvent, type KnownRoomEvent, type RoomEvent } from '@partydita/protocol';
import { followStay } from './followStay';
import { createStore } from './gameHost/store';
import { HOST_NOTE_MS } from './hostNote';
import type { Rooms } from './rooms';

/** How long the notice stays: as long as the host's. */
export const TEAM_NOTE_MS = HOST_NOTE_MS;

/**
 * The ids of the team's members whose first connection `events` tell, in their order: each
 * `player_joined` that carries `team`, but one after an `audience_seated` for the same member in
 * the same events, a seat taken from the audience. An event off its shape is skipped.
 */
export function teamEntrances(events: readonly RoomEvent[]): readonly string[] {
	const seated = new Set<string>();
	const entrances: string[] = [];
	for (const event of events) {
		let known: KnownRoomEvent | null;
		try {
			known = readRoomEvent(event);
		} catch {
			continue;
		}
		if (known?.type === 'audience_seated') seated.add(known.data.id);
		else if (known?.type === 'player_joined' && known.data.team && !seated.has(known.data.id))
			entrances.push(known.data.id);
	}
	return entrances;
}

/** An entrance, while its notice shows. */
export interface TeamEntrance {
	/** Counts the entrances, so that one coming while another's notice shows is a new one. */
	readonly count: number;
	/** Whether the 3D plaza draws it: where it doesn't, confetti falls over the screen. */
	readonly drawn: boolean;
}

/** What playing an entrance asks of a plaza. */
export type EntrancePlaza = Pick<Plaza, 'entrance'>;

export interface TeamEntrances extends Readable<TeamEntrance | null> {
	/**
	 * Plays each entrance in `plaza` from now on, until the returned function lets it go. One plaza
	 * at a time: a new one replaces the one before.
	 */
	attach(plaza: EntrancePlaza): () => void;
}

export interface TeamEntrancesOptions {
	/** The stay the player is in, if any. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	readonly timers: Timers;
}

/** The entrance while its notice shows, or null. For as long as the page lives. */
export function followTeamEntrances({ rooms, timers }: TeamEntrancesOptions): TeamEntrances {
	const note = createStore<TeamEntrance | null>(null);
	let clock: number | undefined;
	let count = 0;
	let plaza: EntrancePlaza | null = null;
	let heard: { readonly connection: RoomConnection; readonly stop: () => void } | undefined;

	const close = (): void => {
		if (clock !== undefined) timers.clearTimeout(clock);
		clock = undefined;
		note.set(null);
	};

	const enter = (ids: readonly string[]): void => {
		// Each on the plaza, every one asked even once one draws.
		let drawn = false;
		for (const id of ids) drawn = (plaza?.entrance(id) ?? false) || drawn;
		if (clock !== undefined) timers.clearTimeout(clock);
		count += 1;
		note.set({ count, drawn });
		clock = timers.setTimeout(close, TEAM_NOTE_MS);
	};

	followStay(rooms, (_state, connection) => {
		if (heard?.connection === connection) return;
		heard?.stop();
		heard = undefined;
		close();
		if (!connection) return;
		// Whatever the connection's phase: the newcomer's own screen may hear its arrival before the
		// room's `welcome`.
		const stop = connection.onMessage((message) => {
			if (message.t !== 'state' && message.t !== 'fx') return;
			const ids = teamEntrances(message.events);
			if (ids.length > 0) enter(ids);
		});
		heard = { connection, stop };
	});

	return {
		subscribe: (run) => note.subscribe(run),
		get state() {
			return note.state;
		},
		attach(next) {
			plaza = next;
			return () => {
				if (plaza === next) plaza = null;
			};
		},
	};
}
