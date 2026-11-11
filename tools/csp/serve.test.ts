import { get } from 'node:http';
import { connect } from 'node:net';
import { brotliDecompressSync } from 'node:zlib';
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

	it('sends every file as built, unless asked to compress', async () => {
		const response = await fetch(`${server.url}/assets/index-a1.js`, {
			headers: { 'Accept-Encoding': 'br' },
		});
		expect(response.headers.get('content-encoding')).toBeNull();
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

describe('serve with brotli', () => {
	const script = encode(`export const words = '${'party '.repeat(200)}';`);
	const font = new Uint8Array([119, 79, 70, 50, 1, 2, 3]);
	let server: StaticServer;

	beforeAll(async () => {
		server = await serve(
			[
				{ path: 'assets/index-a1.js', bytes: script },
				{ path: 'assets/roboto-a1.woff2', bytes: font },
			],
			"default-src 'self'",
			{ brotli: true },
		);
	});

	afterAll(() => server.close());

	// node:http, unlike fetch, leaves the body as it came.
	const raw = (path: string, acceptEncoding: string) =>
		new Promise<{ encoding: string | undefined; body: Buffer }>((done, fail) => {
			get(
				`${server.url}${path}`,
				{ headers: { 'Accept-Encoding': acceptEncoding } },
				(response) => {
					const chunks: Buffer[] = [];
					response.on('data', (chunk: Buffer) => chunks.push(chunk));
					response.on('end', () =>
						done({ encoding: response.headers['content-encoding'], body: Buffer.concat(chunks) }),
					);
				},
			).on('error', fail);
		});

	it('sends a text file compressed to a browser that takes brotli', async () => {
		const { encoding, body } = await raw('/assets/index-a1.js', 'gzip, deflate, br, zstd');
		expect(encoding).toBe('br');
		expect(body.byteLength).toBeLessThan(script.byteLength);
		expect(new Uint8Array(brotliDecompressSync(body))).toEqual(script);
	});

	it('sends it as built to one that does not', async () => {
		const { encoding, body } = await raw('/assets/index-a1.js', 'gzip');
		expect(encoding).toBeUndefined();
		expect(new Uint8Array(body)).toEqual(script);
	});

	it('sends a file compressed already, such as a font, as built', async () => {
		const { encoding, body } = await raw('/assets/roboto-a1.woff2', 'br');
		expect(encoding).toBeUndefined();
		expect(new Uint8Array(body)).toEqual(font);
	});
});
