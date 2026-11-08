// The room's socket in the page: the browser's WebSocket, opened on the page's own origin, as every
// call to the server's API is.
import type { OpenSocket } from '@partydita/core';

/** As much of the browser's WebSocket as the room's socket uses, so that tests can stand in for it. */
export interface PageSocket {
	onopen: ((event: Event) => unknown) | null;
	onmessage: ((event: MessageEvent) => unknown) | null;
	onclose: ((event: CloseEvent) => unknown) | null;
	send(text: string): void;
	close(code?: number): void;
}

/** The part of the page's window that opens a room's socket. */
export interface SocketPage {
	readonly location: Pick<Location, 'protocol' | 'host'>;
	readonly WebSocket: new (url: string) => PageSocket;
}

/**
 * Opens the room's sockets on the page's own origin: `wss:` on an `https:` page, as Discord's proxy
 * and the deployed builds serve it, and `ws:` on a local dev server.
 */
export function pageSockets(page: SocketPage): OpenSocket {
	return (path, events) => {
		const scheme = page.location.protocol === 'https:' ? 'wss:' : 'ws:';
		const socket = new page.WebSocket(`${scheme}//${page.location.host}${path}`);
		socket.onopen = () => events.open();
		socket.onmessage = (event) => {
			// The room sends text frames only.
			if (typeof event.data === 'string') events.message(event.data);
		};
		socket.onclose = (event) => events.close(event.code, event.reason);
		return {
			send: (text) => socket.send(text),
			close: (code) => socket.close(code),
		};
	};
}
