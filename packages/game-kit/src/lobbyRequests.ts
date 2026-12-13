// What a lobby asks the room for its next game: the game and its options, the language of its
// words, the bots and the start, as every game's lobby asks it, and the room's panel too, which
// takes bots out. The asks go one at a time, in order, each built only as its turn comes, so that
// one changing an option starts from the options the room holds by then, the one before included.
// The room decides: a refusal says why from its code, and an ask with no answer may be sent again,
// which the room never does twice. It stands alone, so that the app's own screens use it without
// loading any of game-kit's components with them.
import type { ActionOutcome } from '@partydita/core';
import type { Action } from '@partydita/protocol';
import type { KitKey } from './texts';

/** Why an ask didn't go through, as the lobby says it. */
export type LobbyRefusal = Extract<
	KitKey,
	| 'lobby.notHost'
	| 'lobby.inGame'
	| 'lobby.unknownGame'
	| 'lobby.badOptions'
	| 'lobby.badLocale'
	| 'lobby.noGame'
	| 'lobby.notEnough'
	| 'lobby.tooMany'
	| 'lobby.roomFull'
	| 'lobby.tooManyBots'
	| 'lobby.botGone'
	| 'lobby.noAwardsYet'
	| 'lobby.moving'
	| 'lobby.publicRoom'
	| 'kit.refused.watching'
	| 'room.serversFull'
	| 'failure.wait'
	| 'failure.unexpected'
>;

/**
 * What the room's codes say. Any other, as a code this app doesn't know, is unexpected.
 */
const REFUSALS: Readonly<Record<string, LobbyRefusal>> = {
	not_host: 'lobby.notHost',
	in_game: 'lobby.inGame',
	unknown_game: 'lobby.unknownGame',
	bad_options: 'lobby.badOptions',
	bad_locale: 'lobby.badLocale',
	no_game_selected: 'lobby.noGame',
	not_enough_players: 'lobby.notEnough',
	too_many_players: 'lobby.tooMany',
	room_full: 'lobby.roomFull',
	too_many_bots: 'lobby.tooManyBots',
	// Only removing a bot names one.
	bad_target: 'lobby.botGone',
	no_awards_yet: 'lobby.noAwardsYet',
	// A public room moving its people to a fuller one: a start waits until they're gone.
	moving: 'lobby.moving',
	// A public room, which always plays the Zapping at its defaults, keeps its language and seats its
	// own bots: nobody picks there, and the press that met it rarely shows, as from a view a moment
	// old. It says the rule, and the way to pick: the player's private room.
	public_room: 'lobby.publicRoom',
	// Playing a game again from its podium, which one who only watched it may not, and which the
	// servers may have no room for, as a room's way in says it.
	spectator: 'kit.refused.watching',
	servers_full: 'room.serversFull',
	rate_limited: 'failure.wait',
};

export function refusalOf(code: string): LobbyRefusal {
	// Only its own keys: a `constructor` code mustn't find Object's.
	return Object.prototype.hasOwnProperty.call(REFUSALS, code)
		? (REFUSALS[code] ?? 'failure.unexpected')
		: 'failure.unexpected';
}

/** What the lobby says of an ask that didn't go through, until the player asks again. */
export type LobbyNote =
	/** The room refused it, or it couldn't go at all, and why. */
	| { readonly kind: 'refused'; readonly text: LobbyRefusal }
	/** No answer: the room may have done it or not. Trying again sends it again. */
	| { readonly kind: 'unanswered' };

/** A snapshot, replaced whole by the next one. */
export interface LobbyState<Ask extends string> {
	/** The asks on their way or waiting their turn, by what each asks, oldest first. */
	readonly waiting: readonly Ask[];
	readonly note: LobbyNote | undefined;
}

export interface LobbyRequests<Ask extends string> {
	/** A store's subscribe: calls `run` with the state now and on every change. */
	subscribe(run: (state: LobbyState<Ask>) => void): () => void;
	readonly state: LobbyState<Ask>;
	/**
	 * Sends an action once those before it are answered, built then. A build that gives null, as
	 * options out of the range the server takes, goes no further and says they can't be used.
	 * What the lobby said of an earlier ask goes.
	 */
	send(ask: Ask, build: () => Action<string> | null): void;
	/**
	 * Sends a choice as `send` does, unless the room already holds it, as `holds` says, and nothing
	 * is on its way: one on its way may change what the room holds by the time this one's turn
	 * comes, and the last pick must win.
	 */
	pick(ask: Ask, holds: () => boolean, build: () => Action<string> | null): void;
	/** Sends again, with the same id, the last ask, which got no answer. */
	retry(): void;
}

interface Queued<Ask> {
	readonly ask: Ask;
	readonly go: () => Promise<ActionOutcome> | null;
}

export function createLobbyRequests<Ask extends string>(
	act: (action: Action<string>) => Promise<ActionOutcome>,
): LobbyRequests<Ask> {
	let state: LobbyState<Ask> = { waiting: [], note: undefined };
	const queue: Queued<Ask>[] = [];
	const runs = new Set<(state: LobbyState<Ask>) => void>();
	// The last ask, when it got no answer and nothing went after it: sent again in its place, it
	// can't undo a later one.
	let again: Queued<Ask> | undefined;
	let going = false;

	const set = (note: LobbyNote | undefined): void => {
		state = { waiting: queue.map(({ ask }) => ask), note };
		for (const run of [...runs]) run(state);
	};

	const noteAfter = (ask: Ask, outcome: ActionOutcome | null): LobbyNote | undefined => {
		if (outcome === null) return { kind: 'refused', text: 'lobby.badOptions' };
		if (outcome.ok) return state.note;
		if (outcome.why === 'refused') return { kind: 'refused', text: refusalOf(outcome.code) };
		again = { ask, go: outcome.retry };
		return { kind: 'unanswered' };
	};

	const goOn = async (): Promise<void> => {
		if (going) return;
		going = true;
		for (let next = queue[0]; next !== undefined; next = queue[0]) {
			// One that goes after an ask with no answer leaves nothing to send again.
			if (again !== undefined) {
				again = undefined;
				if (state.note?.kind === 'unanswered') set(undefined);
			}
			const sending = next.go();
			const outcome = sending && (await sending);
			queue.shift();
			set(noteAfter(next.ask, outcome));
		}
		going = false;
	};

	const enqueue = (queued: Queued<Ask>): void => {
		queue.push(queued);
		set(undefined);
		void goOn();
	};

	const send = (ask: Ask, build: () => Action<string> | null): void => {
		enqueue({
			ask,
			go: () => {
				const action = build();
				return action && act(action);
			},
		});
	};

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: LobbyState<Ask>): void => run(value);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		send,
		pick(ask, holds, build) {
			if (queue.length === 0 && holds()) return;
			send(ask, build);
		},
		retry() {
			if (again === undefined || state.note?.kind !== 'unanswered') return;
			const last = again;
			again = undefined;
			enqueue(last);
		},
	};
}
