// Serves a build from memory on a local port, with a CSP header on every response.
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { BuiltFile } from '../size/build.ts';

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

/** An answer of the API's, as JSON with its status. */
export interface ApiAnswer {
	readonly status: number;
	readonly body: unknown;
}

/**
 * Starts serving `files` on 127.0.0.1, on a free port, sending `csp` with every response. A call to
 * a path in `api`, from the origin, gets that answer instead, as the API would give it.
 */
export function serve(
	files: readonly BuiltFile[],
	csp: string,
	api: Readonly<Record<string, ApiAnswer>> = {},
): Promise<StaticServer> {
	const byPath = new Map(files.map(({ path, bytes }) => [path, bytes]));
	const server = createServer((request, response) => {
		const path = fileFor(request.url ?? '/');
		const bytes = byPath.get(path);
		const answer = api[`/${path}`];
		response.setHeader('Content-Security-Policy', csp);
		response.setHeader('Cache-Control', 'no-store');
		if (answer) {
			response
				.writeHead(answer.status, { 'Content-Type': 'application/json' })
				.end(JSON.stringify(answer.body));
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
