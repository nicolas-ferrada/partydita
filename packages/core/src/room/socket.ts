// The room's socket, as much of a WebSocket as the room connection uses, so that core needs no DOM
// and tests no network.

/** What happens to a socket, as it tells the room connection. */
export interface SocketEvents {
	open(): void;
	/** A text frame came. */
	message(text: string): void;
	/**
	 * The socket closed, or never opened, with the close's code and reason. A browser's `error`
	 * always comes before one, and says nothing more.
	 */
	close(code: number, reason: string): void;
}

export interface RoomSocket {
	/** Sends a text frame on an open socket. */
	send(text: string): void;
	/** Closes the socket: 1000 is a normal close, and with no code it just goes, as a dead one. */
	close(code?: number): void;
}

/**
 * Opens a socket at `path`, relative to the page's origin as every call is: the page's opener puts
 * its `wss:` (or `ws:`) origin before it. It tells `events` what happens to the socket from then
 * on, never before it returns. It may throw, as a browser does for an address it refuses.
 */
export type OpenSocket = (path: string, events: SocketEvents) => RoomSocket;
