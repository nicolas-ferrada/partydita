// Serves a build from memory on a local port, with a CSP header on every response, and its text
// files compressed where asked.
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { BuiltFile } from '../size/build.ts';
import { brotli as compress } from '../size/measure.ts';

export interface StaticServer {
	/** The server's origin, such as http://127.0.0.1:50123. */
	readonly url: string;
	close(): Promise<void>;
}

const CONTENT_TYPES: Readonly<Record<string, string>> = {
	html: 'text/html; charset=utf-8',
	js: 'text/javascript; charset=utf-8',
	css: 'text/css; charset=utf-8',
	json: 'application/json',
	svg: 'image/svg+xml',
	png: 'image/png',
	webp: 'image/webp',
	woff2: 'font/woff2',
	mp3: 'audio/mpeg',
};

/** The media type of a built file, by its extension. */
export function contentType(path: string): string {
	const extension = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
	return CONTENT_TYPES[extension] ?? 'application/octet-stream';
}

/**
 * The built file a request asks for, as the build names it: / is the page, index.html. Vite names
 * its files in plain ASCII, so the path is never percent-decoded.
 */
export function fileFor(requestUrl: string): string {
	const { pathname } = new URL(requestUrl, 'http://localhost');
	return pathname === '/' ? 'index.html' : pathname.slice(1);
}

export interface ServeOptions {
	/**
	 * Whether text files go compressed with brotli at maximum quality, to a browser that takes it, as
	 * a host serves them, rather than as they're built. Only the bytes on the wire change.
	 */
	readonly brotli?: boolean;
}

// The built files a host compresses: the rest, as fonts, images and sounds, are compressed already.
const COMPRESSIBLE = /\.(html|js|css|json|svg)$/i;

/** Starts serving `files` on 127.0.0.1, on a free port, sending `csp` with every response. */
export function serve(
	files: readonly BuiltFile[],
	csp: string,
	{ brotli = false }: ServeOptions = {},
): Promise<StaticServer> {
	const byPath = new Map(files.map(({ path, bytes }) => [path, bytes]));
	// Compressed once, up front, so that no response waits on it.
	const compressed = new Map<string, Uint8Array>();
	for (const { path, bytes } of brotli ? files : []) {
		if (COMPRESSIBLE.test(path)) compressed.set(path, compress(bytes));
	}
	const server = createServer((request, response) => {
		const path = fileFor(request.url ?? '/');
		const bytes = byPath.get(path);
		response.setHeader('Content-Security-Policy', csp);
		response.setHeader('Cache-Control', 'no-store');
		const encoded = compressed.get(path);
		if (encoded && /\bbr\b/.test(request.headers['accept-encoding'] ?? '')) {
			response
				.writeHead(200, { 'Content-Type': contentType(path), 'Content-Encoding': 'br' })
				.end(encoded);
		} else if (bytes) {
			response.writeHead(200, { 'Content-Type': contentType(path) }).end(bytes);
		} else {
			response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
		}
	});
	return new Promise((resolve, reject) => {
		server.once('error', reject);
		server.listen(0, '127.0.0.1', () => {
			const { port } = server.address() as AddressInfo;
			resolve({
				url: `http://127.0.0.1:${port}`,
				close: () =>
					new Promise((done, fail) => {
						// close() alone waits for every request in progress, such as one a browser that
						// died mid-load left half sent, and the check would hang until it timed out.
						server.closeAllConnections();
						server.close((error) => (error ? fail(error) : done()));
					}),
			});
		});
	});
}
