// What the app sends on a room's socket, and the text each message goes as.
import type { Action } from './roomActions';
import type { Walk } from './walk';

/** An action, as it goes on the socket. */
export interface ActMessage {
	readonly t: 'act';
	/** The action's id, which its answer carries (`ACTION_ID_MIN_LENGTH`). */
	readonly cid?: string;
	/** The `step` of the view the player acted on, for an action on a phase. */
	readonly at_step?: number;
	readonly type: string;
	readonly payload?: unknown;
}

export type ClientMessage =
	/** The heartbeat (`HEARTBEAT_INTERVAL_MS`), answered with an `hb_ack`. */
	| { readonly t: 'hb' }
	/** Asks for the server's clock: answered with a `pong` with the same `cid`. */
	| { readonly t: 'ping'; readonly cid: string }
	/**
	 * Asks for a fresh `welcome`: after a `state` that skipped a `seq`, and when coming back from
	 * the background.
	 */
	| { readonly t: 'hello' }
	| ActMessage
	/** Comes into a room where someone streams, once the player said yes to its notice. */
	| { readonly t: 'join' }
	/** Where the player is in the plaza (`buildWalk`), for the room's other members. */
	| ({ readonly t: 'walk' } & Walk)
	/**
	 * From a stream screen only: whether OBS streams or records now. It goes after every `welcome`,
	 * since the room forgets it with the socket, and whenever that changes. Nothing answers it: its
	 * owner's `live` says what the room counts.
	 */
	| { readonly t: 'on_air'; readonly on: boolean };

/** An action as an `act`, with its id, and the view's `step` when it acts on a phase. */
export function actMessage(action: Action<string>, cid: string, atStep?: number): ActMessage {
	return {
		t: 'act',
		cid,
		...(atStep === undefined ? {} : { at_step: atStep }),
		type: action.type,
		...(action.payload === undefined ? {} : { payload: action.payload }),
	};
}

/**
 * The text a message goes as. The heartbeat must be exactly `{"t":"hb"}`, since the server answers
 * it without reading it, and this writes it so.
 */
export function writeClientMessage(message: ClientMessage): string {
	return JSON.stringify(message);
}
