import { describe, expect, it } from 'vitest';
import { scrubAddress, scrubText } from './scrub';

const PAGE = { origin: 'https://123.discordsays.com', pathname: '/' };

describe('scrubAddress', () => {
	it("keeps a script's address without its query and fragment", () => {
		expect(scrubAddress('https://123.discordsays.com/assets/index.js', PAGE)).toBe(
			'https://123.discordsays.com/assets/index.js',
		);
		expect(scrubAddress('http://localhost:5173/src/plaza.ts?t=123#x', PAGE)).toBe(
			'http://localhost:5173/src/plaza.ts',
		);
	});

	it("keeps only the origin of the page's own address", () => {
		expect(
			scrubAddress('https://123.discordsays.com/?frame_id=f&instance_id=i&room=ABCD', PAGE),
		).toBe('https://123.discordsays.com');
		expect(
			scrubAddress('https://partydita.com/join/ABCD?login=ok', {
				origin: 'https://partydita.com',
				pathname: '/join/ABCD',
			}),
		).toBe('https://partydita.com');
	});

	it("keeps only a socket's origin", () => {
		expect(scrubAddress('wss://partydita.com/api/rooms/abc/ws?ticket=secret', PAGE)).toBe(
			'wss://partydita.com',
		);
		expect(scrubAddress('WS://localhost:5173/x', PAGE)).toBe('WS://localhost:5173');
	});

	it('keeps what is not an address', () => {
		expect(scrubAddress('<anonymous>', PAGE)).toBe('<anonymous>');
	});
});

describe('scrubText', () => {
	it('scrubs every address in a message, quoted or not', () => {
		expect(
			scrubText(
				"Failed to construct 'WebSocket': The URL 'wss://partydita.com/api/rooms/abc/ws?ticket=secret' is invalid.",
				PAGE,
			),
		).toBe("Failed to construct 'WebSocket': The URL 'wss://partydita.com' is invalid.");
		expect(
			scrubText('Loading https://123.discordsays.com/?room=ABCD and (https://a.test/x.js#y)', PAGE),
		).toBe('Loading https://123.discordsays.com and (https://a.test/x.js)');
	});

	it('drops the query of an address that is not absolute', () => {
		expect(scrubText('Failed to load /api/rooms/by-code?code=ABCD&x=1 now', PAGE)).toBe(
			'Failed to load /api/rooms/by-code now',
		);
	});

	it('leaves a message without addresses alone', () => {
		const message = "Cannot read properties of undefined (reading 'x')? Try again.";
		expect(scrubText(message, PAGE)).toBe(message);
	});
});
