import { describe, expect, it } from 'vitest';
import { pageSockets, type PageSocket, type SocketPage } from './roomSocket';

/** A page on `origin`, recording each socket it opens. */
function fakePage(origin: string) {
	const opened: FakeSocket[] = [];
	class FakeSocket implements PageSocket {
		onopen: PageSocket['onopen'] = null;
		onmessage: PageSocket['onmessage'] = null;
		onclose: PageSocket['onclose'] = null;
		readonly sent: string[] = [];
		readonly closes: (number | undefined)[] = [];
		constructor(readonly url: string) {
			opened.push(this);
		}
		send(text: string) {
			this.sent.push(text);
		}
		close(code?: number) {
			this.closes.push(code);
		}
	}
	const { protocol, host } = new URL(origin);
	const page: SocketPage = { location: { protocol, host }, WebSocket: FakeSocket };
	return { page, opened };
}

/** Records what a socket tells the room connection. */
function listener() {
	const heard: unknown[][] = [];
	return {
		heard,
		events: {
			open: () => heard.push(['open']),
			message: (text: string) => heard.push(['message', text]),
			close: (code: number, reason: string) => heard.push(['close', code, reason]),
		},
	};
}

const PATH = '/api/rooms/abc/ws?ticket=t&platform=web';

describe('pageSockets', () => {
	it('opens a secure socket on an https page’s own origin', () => {
		const { page, opened } = fakePage('https://dev.partydita.com');
		pageSockets(page)(PATH, listener().events);
		expect(opened.map((socket) => socket.url)).toEqual([`wss://dev.partydita.com${PATH}`]);
	});

	it('opens a plain socket on a local dev server, its port included', () => {
		const { page, opened } = fakePage('http://192.168.1.20:5173');
		pageSockets(page)(PATH, listener().events);
		expect(opened[0]?.url).toBe(`ws://192.168.1.20:5173${PATH}`);
	});

	it('tells the connection when the socket opens, each text frame, and its close', () => {
		const { page, opened } = fakePage('https://dev.partydita.com');
		const { heard, events } = listener();
		pageSockets(page)(PATH, events);
		const socket = opened[0];
		socket?.onopen?.(new Event('open'));
		socket?.onmessage?.({ data: '{"t":"hb_ack"}' } as MessageEvent);
		socket?.onclose?.({ code: 4009, reason: 'replaced' } as CloseEvent);
		expect(heard).toEqual([['open'], ['message', '{"t":"hb_ack"}'], ['close', 4009, 'replaced']]);
	});

	it('leaves out a binary frame, which the room never sends', () => {
		const { page, opened } = fakePage('https://dev.partydita.com');
		const { heard, events } = listener();
		pageSockets(page)(PATH, events);
		opened[0]?.onmessage?.({ data: new ArrayBuffer(4) } as MessageEvent);
		expect(heard).toEqual([]);
	});

	it('sends and closes on the socket, with a close’s code or none', () => {
		const { page, opened } = fakePage('https://dev.partydita.com');
		const socket = pageSockets(page)(PATH, listener().events);
		socket.send('{"t":"hb"}');
		socket.close(1000);
		socket.close();
		expect(opened[0]?.sent).toEqual(['{"t":"hb"}']);
		expect(opened[0]?.closes).toEqual([1000, undefined]);
	});
});
