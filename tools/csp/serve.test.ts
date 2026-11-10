import { connect } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { contentType, fileFor, serve, type StaticServer } from './serve.ts';

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('contentType', () => {
	it('gives the media type of a built file by its extension', () => {
		expect(contentType('index.html')).toBe('text/html; charset=utf-8');
		expect(contentType('assets/index-a1.js')).toBe('text/javascript; charset=utf-8');
		expect(contentType('assets/index-a1.CSS')).toBe('text/css; charset=utf-8');
		expect(contentType('assets/tick-a1.mp3')).toBe('audio/mpeg');
	});

	it('falls back to bytes for an extension it does not know', () => {
		expect(contentType('assets/model.xyz')).toBe('application/octet-stream');
	});
});

describe('fileFor', () => {
	it('serves the page at /, whatever the query', () => {
		expect(fileFor('/')).toBe('index.html');
		expect(fileFor('/?frame_id=a&instance_id=b&platform=mobile')).toBe('index.html');
	});

	it('names a file by its path, without the query', () => {
		expect(fileFor('/assets/index-a1.js?v=1')).toBe('assets/index-a1.js');
	});
});

describe('serve', () => {
	let server: StaticServer;

	beforeAll(async () => {
		server = await serve(
			[
				{ path: 'index.html', bytes: encode('<!doctype html><h1>Hi</h1>') },
				{ path: 'assets/index-a1.js', bytes: encode('export {};') },
			],
			"default-src 'self'",
		);
	});

	afterAll(() => server.close());

	it('serves the page with its type and the CSP header', async () => {
		const response = await fetch(`${server.url}/?platform=mobile`);
		expect(response.status).toBe(200);
		expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
		expect(response.headers.get('content-security-policy')).toBe("default-src 'self'");
		expect(await response.text()).toBe('<!doctype html><h1>Hi</h1>');
	});

	it('serves a built file by its path', async () => {
		const response = await fetch(`${server.url}/assets/index-a1.js`);
		expect(response.headers.get('content-type')).toBe('text/javascript; charset=utf-8');
		expect(await response.text()).toBe('export {};');
	});

	it('answers 404 for a file the build does not have, still with the CSP header', async () => {
		const response = await fetch(`${server.url}/missing.js`);
		expect(response.status).toBe(404);
		expect(response.headers.get('content-security-policy')).toBe("default-src 'self'");
	});

	it("answers a call to the API as it's told to, with the CSP header", async () => {
		const other = await serve([], "default-src 'self'", {
			'/api/obs/ticket': { status: 404, body: { error: 'bad_link' } },
		});
		try {
			const response = await fetch(`${other.url}/api/obs/ticket`, { method: 'POST', body: '{}' });
			expect(response.status).toBe(404);
			expect(response.headers.get('content-type')).toBe('application/json');
			expect(response.headers.get('content-security-policy')).toBe("default-src 'self'");
			expect(await response.json()).toEqual({ error: 'bad_link' });
			expect((await fetch(`${other.url}/api/obs/link`)).status).toBe(404);
		} finally {
			await other.close();
		}
	});

	it('closes at once, even with a request left half sent', async () => {
		const other = await serve([], "default-src 'self'");
		const { port } = new URL(other.url);
		// The request line without the end of its headers, as a client that died mid-request leaves it.
		const socket = connect(Number(port), '127.0.0.1');
		await new Promise<void>((done) => socket.write('GET / HTTP/1.1\r\n', () => done()));
		try {
			await expect(other.close()).resolves.toBeUndefined();
		} finally {
			socket.destroy();
		}
	});
});
