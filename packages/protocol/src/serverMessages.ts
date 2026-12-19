// What a room's socket receives: each message checked, and one of a type this app doesn't know left
// out, since the server may add types at any time.
import { raisedHand, type RaisedHand } from './audience';
import {
	arrayOf,
	nullable,
	number,
	object,
	oneOf,
	present,
	ProtocolError,
	recordOf,
	string,
	type Reader,
} from './parse';
import { plazaMessage, toys, type PlazaMessage, type Toys } from './plazaMoments';
import { readProgress, type Progress } from './progress';
import { roomEvent, type RoomEvent } from './roomEvents';
import { roomRef, type RoomRef } from './rooms';
import { roomView, type RoomView } from './roomView';
import { timedWalk, walk, type TimedWalk, type Walk } from './walk';

/** The first message on a socket, and the answer to a `hello`: everything, replacing what was kept. */
export interface Welcome {
	readonly t: 'welcome';
	/** The player's own id. */
	readonly you: string;
	/** The view's `seq`. */
	readonly seq: number;
	/** The server's clock now. */
	readonly serverTime: number;
	readonly view: RoomView;
	/**
	 * The player's private view of the running game, in the game's own shape, or null. Only ever
	 * drawn on this player's own screen.
	 */
	readonly private: unknown;
	/** The ids of the members here now. */
	readonly online: readonly string[];
	/** This socket is a stream screen. */
	readonly watch?: true;
	/** This socket is in the audience, with the player's points in this room. */
	readonly audience?: { readonly points: number };
	/**
	 * Where each other connected member last was in the plaza, by id, with when the room got it. A
	 * member missing from it hasn't walked since connecting.
	 */
	readonly walks?: Readonly<Record<string, TimedWalk>>;
	/** The plaza's piñata as the room has it, and the ball's last kick: only in a member's. */
	readonly toys?: Toys;
}

/** A change the room keeps, to everyone, with the next `seq`. */
export interface StateMessage {
	readonly t: 'state';
	readonly seq: number;
	/** The id of the action that caused it, or null. */
	readonly cid: string | null;
	/** Who caused it, or null when the room's clock or the server did. */
	readonly by: string | null;
	/** Things to animate or announce. The view is the truth. */
	readonly events: readonly RoomEvent[];
	readonly view: RoomView;
}

/** A change the room doesn't keep, with no new `seq`. */
export interface FxMessage {
	readonly t: 'fx';
	readonly cid: string | null;
	readonly by: string | null;
	readonly events: readonly RoomEvent[];
	/** When it's there, it replaces the view, with the same `seq`. */
	readonly view?: RoomView;
}

/** The player's private view, replacing the one kept. Only ever drawn on their own screen. */
export interface PrivateMessage {
	readonly t: 'private';
	readonly seq: number;
	/** In the running game's own shape, or null. */
	readonly data: unknown;
}

/** Who is here now, replacing the set kept. */
export interface PresenceMessage {
	readonly t: 'presence';
	readonly online: readonly string[];
}

/** An action done with nothing to broadcast. */
export interface AckMessage {
	readonly t: 'ack';
	readonly cid: string;
}

/**
 * With a `cid`, the action was refused. Without one, the server closes the socket next, and this
 * says why (`SOCKET_ERROR_CODES`).
 */
export interface ErrMessage {
	readonly t: 'err';
	readonly cid?: string;
	/** A string, since the server may send one this app doesn't know. */
	readonly code: string;
}

/** The answer to a `ping`, with the server's clock. */
export interface PongMessage {
	readonly t: 'pong';
	readonly cid: string;
	readonly now: number;
}

/** The answer to a heartbeat. */
export interface HeartbeatAck {
	readonly t: 'hb_ack';
}

/** What a finished game gave the player, to their own sockets only. */
export interface ProgressMessage extends Progress {
	readonly t: 'progress';
}

/**
 * In place of a `welcome`, at the door of a room where someone streams: the player isn't in yet.
 * Sending `join` comes in.
 */
export interface LiveMessage {
	readonly t: 'live';
	/** The names of those streaming. */
	readonly streamers: readonly string[];
}

/**
 * The audience changed: someone came, went, or raised or lowered a hand, or who gives the places
 * changed with who's here. It updates the view's `audience` with these parts, keeping the rest.
 * With a big audience, the room spaces them out.
 */
export interface CrowdMessage {
	readonly t: 'crowd';
	/** How many people are in the audience now. */
	readonly count: number;
	/** Those who asked to play, first come first. */
	readonly hands: readonly RaisedHand[];
	/** The places the host can give now, as the room counts them. */
	readonly seats: number;
	/** The host gives the places now (`RoomAudience.hostPicks`). */
	readonly hostPicks: boolean;
}

/** To someone in the audience: their points. */
export interface AudienceMeMessage {
	readonly t: 'audience_me';
	readonly points: number;
}

/** To a stream screen: what its streamer sees, to draw the same. */
export interface ViewMessage {
	readonly t: 'view';
	/** `lobby`, or `<gameId>:<phase>`. */
	readonly screen: string;
	/** How far down the main list is, in pixels. */
	readonly y: number;
	/** The size of the stage it's drawn in, in pixels. */
	readonly w: number;
	readonly h: number;
}

/**
 * Just before the socket closes with 4014: a public room moved the player, with its other people, to
 * a fuller one, `room`, where they're a member already. The client goes there as by its code, and
 * never back to the room it left.
 */
export interface MovedMessage {
	readonly t: 'moved';
	readonly room: RoomRef;
}

/** Where another member is in the plaza now. It never comes back to the sender's own sockets. */
export type WalkMessage = { readonly t: 'walk'; readonly id: string } & Walk;

/**
 * One of the running game's blobs, to this socket alone: the answer to the `act` that asked for it
 * (`readBlob`), by its `cid`, in the game's own format, as each game says it.
 */
export interface BlobMessage {
	readonly t: 'blob';
	readonly cid?: string;
	/** The id the game's view names it by. */
	readonly id: string;
	readonly value: string;
}

export type ServerMessage =
	| Welcome
	| StateMessage
	| FxMessage
	| PrivateMessage
	| PresenceMessage
	| AckMessage
	| ErrMessage
	| PongMessage
	| HeartbeatAck
	| ProgressMessage
	| LiveMessage
	| CrowdMessage
	| AudienceMeMessage
	| ViewMessage
	| WalkMessage
	| MovedMessage
	| BlobMessage
	| PlazaMessage;

const ids = arrayOf(string);
const events = arrayOf(roomEvent);

const welcome: Reader<Welcome> = object((message) => ({
	t: 'welcome',
	you: message.required('you', string),
	seq: message.required('seq', number),
	serverTime: message.required('serverTime', number),
	view: message.required('view', roomView),
	private: message.required('private', present),
	online: message.required('online', ids),
	...message.optional('watch', oneOf([true])),
	...message.optional(
		'audience',
		object((audience) => ({ points: audience.required('points', number) })),
	),
	...message.optional('walks', recordOf(timedWalk)),
	...message.optional('toys', toys),
}));

const state: Reader<StateMessage> = object((message) => ({
	t: 'state',
	seq: message.required('seq', number),
	cid: message.required('cid', nullable(string)),
	by: message.required('by', nullable(string)),
	events: message.required('events', events),
	view: message.required('view', roomView),
}));

const fx: Reader<FxMessage> = object((message) => ({
	t: 'fx',
	cid: message.required('cid', nullable(string)),
	by: message.required('by', nullable(string)),
	events: message.required('events', events),
	...message.optional('view', roomView),
}));

const privateView: Reader<PrivateMessage> = object((message) => ({
	t: 'private',
	seq: message.required('seq', number),
	data: message.required('data', present),
}));

const presence: Reader<PresenceMessage> = object((message) => ({
	t: 'presence',
	online: message.required('online', ids),
}));

const ack: Reader<AckMessage> = object((message) => ({
	t: 'ack',
	cid: message.required('cid', string),
}));

const err: Reader<ErrMessage> = object((message) => ({
	t: 'err',
	...message.optional('cid', string),
	code: message.required('code', string),
}));

const pong: Reader<PongMessage> = object((message) => ({
	t: 'pong',
	cid: message.required('cid', string),
	now: message.required('now', number),
}));

const progress: Reader<ProgressMessage> = (message, at) => ({
	t: 'progress',
	...readProgress(message, at),
});

const live: Reader<LiveMessage> = object((message) => ({
	t: 'live',
	streamers: message.required('streamers', arrayOf(string)),
}));

const crowd: Reader<CrowdMessage> = object((message) => ({
	t: 'crowd',
	count: message.required('count', number),
	hands: message.required('hands', arrayOf(raisedHand)),
	seats: message.required('seats', number),
	hostPicks: message.required('hostPicks', oneOf([true, false])),
}));

const audienceMe: Reader<AudienceMeMessage> = object((message) => ({
	t: 'audience_me',
	points: message.required('points', number),
}));

const view: Reader<ViewMessage> = object((message) => ({
	t: 'view',
	screen: message.required('screen', string),
	y: message.required('y', number),
	w: message.required('w', number),
	h: message.required('h', number),
}));

const moved: Reader<MovedMessage> = object((message) => ({
	t: 'moved',
	room: message.required('room', roomRef),
}));

const blob: Reader<BlobMessage> = object((message) => ({
	t: 'blob',
	...message.optional('cid', string),
	id: message.required('id', string),
	value: message.required('value', string),
}));

const walkMessage: Reader<WalkMessage> = (value, at) => ({
	t: 'walk',
	...object((message) => ({ id: message.required('id', string) }))(value, at),
	...walk(value, at),
});

// Null for a message of a kind this app doesn't know, as a plaza moment's may be.
const READERS: {
	readonly [T in ServerMessage['t']]: Reader<Extract<ServerMessage, { t: T }> | null>;
} = {
	welcome,
	state,
	fx,
	private: privateView,
	presence,
	ack,
	err,
	pong,
	hb_ack: () => ({ t: 'hb_ack' }),
	progress,
	live,
	crowd,
	audience_me: audienceMe,
	view,
	walk: walkMessage,
	moved,
	blob,
	plaza: plazaMessage,
};

const envelope = object((message) => ({ t: message.required('t', string) }));

/**
 * Reads a text frame from the room's socket. Null for a message of a type this app doesn't know, or
 * of a kind it doesn't know, as a plaza moment's, which it ignores. Throws a ProtocolError when the
 * frame isn't JSON, or a message is off-shape: its message names where, never the value.
 */
export function readServerMessage(frame: string): ServerMessage | null {
	let value: unknown;
	try {
		value = JSON.parse(frame);
	} catch {
		throw new ProtocolError('message', 'JSON');
	}
	const { t } = envelope(value, 'message');
	// Only its own keys: a `constructor` message mustn't find Object's.
	if (!Object.prototype.hasOwnProperty.call(READERS, t)) return null;
	return (READERS[t as ServerMessage['t']] as Reader<ServerMessage | null>)(value, 'message');
}
