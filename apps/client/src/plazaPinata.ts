// The piñata that the room's members break together in the 3D plaza: drawn as the room counts it,
// each hit and the break as the room passes them on, to everyone in the same order, and a new one
// hung at the time the room says, on its clock. The player swings at it from within reach, and
// the swing goes to the room, which draws it once it counts it, as it does everyone's. Only for the
// room's members: the audience neither swings nor sees it, and out of a room there's none. A swing
// the room refuses, as one too many too fast, or one while none hangs, is dropped quietly: how many
// hits break it, and how fast they may come, are the room's to say, never a number copied here.
import type { RoomConnection, Timers } from '@partydita/core';
import type { PinataView, Plaza } from '@partydita/plaza';
import type { Pinata, ServerMessage } from '@partydita/protocol';
import { isMember } from './roomMembers';
import type { Rooms } from './rooms';

/**
 * The piñata to draw from the room's, at `serverNow` on the server's clock: hanging with its count;
 * or broken, down until its `next`, and from then on a new one, whole; or none, without one.
 */
export function pinataView(
	pinata: Pinata | undefined,
	serverNow: number | null,
): PinataView | null {
	if (pinata === undefined) return null;
	if (pinata.next === undefined) return { hanging: true, hits: pinata.hits, of: pinata.of };
	if (serverNow === null || serverNow < pinata.next) return { hanging: false };
	return { hanging: true, hits: 0, of: pinata.of };
}

/** The piñata as the screens offer it: replaced whole on each change. */
export interface PinataState {
	/**
	 * Whether the player may swing at it now: one of the room's members, standing within reach of it
	 * as it hangs in the 3D plaza.
	 */
	readonly near: boolean;
}

/** What drawing the piñata asks of a plaza. */
export type PinataPlaza = Pick<Plaza, 'setPinata' | 'watchNearPinata' | 'onPinataTap'>;

export interface PlazaPinata {
	/** A store's subscribe: calls `run` with the state now, and whenever that changes. */
	subscribe(run: (state: PinataState) => void): () => void;
	readonly state: PinataState;
	/** Swings at it, from within reach: one hit to the room, drawn once the room counts it. */
	swing(): void;
	/**
	 * Draws the piñata in `plaza`, as the room has it now and as it changes, and swings at it on a tap
	 * there, until the returned function lets it go. One plaza at a time: a new one replaces the one
	 * before.
	 */
	attach(plaza: PinataPlaza): () => void;
}

export interface PlazaPinataOptions {
	/** The player's stay in a room, followed from its start. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	readonly timers: Timers;
}

export function createPlazaPinata({ rooms, timers }: PlazaPinataOptions): PlazaPinata {
	let connection: RoomConnection | undefined;
	let unfollow: (() => void) | undefined;
	// Whether the player is one of the room's members, while it's open or opening again.
	let member = false;
	// The room's piñata as it was drawn last, to draw it again only once it changes.
	let drawnFrom: Pinata | undefined;
	let hangsNext: number | undefined;
	let plaza: PinataPlaza | null = null;
	// Whether the plaza has the player within reach of it.
	let reach = false;
	let state: PinataState = { near: false };
	const runs = new Set<(state: PinataState) => void>();

	const update = (): void => {
		const near = reach && member;
		if (near === state.near) return;
		state = { near };
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(state);
	};

	/**
	 * Draws it as the room has it now, as `by`'s hit changed it when given, and while it's down,
	 * draws it again once the next one hangs.
	 */
	const draw = (by?: string): void => {
		if (hangsNext !== undefined) timers.clearTimeout(hangsNext);
		hangsNext = undefined;
		drawnFrom = member ? connection?.toys?.pinata : undefined;
		const serverNow = connection?.clock.now() ?? null;
		const view = pinataView(drawnFrom, serverNow);
		plaza?.setPinata(view, by);
		const next = drawnFrom?.next;
		if (view?.hanging === false && next !== undefined && serverNow !== null) {
			hangsNext = timers.setTimeout(() => draw(), Math.max(0, next - serverNow));
		}
	};

	const hear = (message: ServerMessage): void => {
		if (!member || message.t !== 'plaza') return;
		if (message.kind === 'hit' || message.kind === 'break') draw(message.id);
	};

	const follow = (next: RoomConnection | undefined): void => {
		if (next === connection) return;
		unfollow?.();
		unfollow = undefined;
		connection = next;
		member = false;
		draw();
		update();
		if (!next) return;
		const stopState = next.subscribe((now) => {
			// Kept while the room opens again, as the room is.
			const room = now.phase === 'in' || now.phase === 'reconnecting' ? now.room : undefined;
			const isIn = room !== undefined && isMember(room);
			if (isIn !== member) {
				member = isIn;
				draw();
				update();
			} else if (member && next.toys?.pinata !== drawnFrom) {
				// A fresh `welcome`'s.
				draw();
			}
		});
		const stopMessages = next.onMessage(hear);
		unfollow = () => {
			stopState();
			stopMessages();
		};
	};

	rooms.subscribe((rooms) => follow(rooms.kind === 'room' ? rooms.connection : undefined));

	const swing = (): void => {
		if (state.near) connection?.moment({ kind: 'hit' });
	};

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: PinataState): void => run(value);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		swing,
		attach(drawing) {
			plaza = drawing;
			reach = false;
			draw();
			const stopNear = drawing.watchNearPinata((near) => {
				if (plaza !== drawing) return;
				reach = near;
				update();
			});
			const stopTaps = drawing.onPinataTap(swing);
			return () => {
				stopNear();
				stopTaps();
				if (plaza !== drawing) return;
				plaza = null;
				reach = false;
				update();
			};
		},
	};
}
