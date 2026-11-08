// Sends a call that the protocol describes to the server, and checks what it answers.
import { parseErrorBody, ProtocolError, type ApiRequest } from '@partydita/protocol';
import { ApiError, NetworkError } from './errors';

/** What the client asks `fetch` for: the part of the Fetch API it uses, so that core needs no DOM. */
export interface HttpRequest {
	readonly method: 'GET' | 'POST';
	readonly headers: Readonly<Record<string, string>>;
	readonly body?: string;
}

/** The part of a fetch Response the client reads. */
export interface HttpResponse {
	readonly status: number;
	text(): Promise<string>;
}

/** The page's fetch, or a test's stand-in. */
export type Fetch = (path: string, request: HttpRequest) => Promise<HttpResponse>;

export interface ApiClient {
	/**
	 * Sends `request` and resolves with what its success answers, checked. A call that takes the
	 * session sends `session` in `Authorization: Bearer`, never in its URL. Rejects with:
	 * - an ApiError when the server answers an error;
	 * - a NetworkError when it can't be reached, or the connection drops;
	 * - a ProtocolError when an answer, success or error, isn't the API's shape.
	 */
	send<Response, Code extends string>(
		request: ApiRequest<Response, Code>,
		session?: string,
	): Promise<Response>;
}

/**
 * The API client. Its paths are relative to the page: the app is served from the server's own
 * origin, or through Discord's proxy, which maps the Activity's `/` to it.
 */
export function createApiClient(fetch: Fetch): ApiClient {
	return {
		async send(request, session) {
			const headers: Record<string, string> = {};
			if (session !== undefined && request.session !== 'none') {
				headers.Authorization = `Bearer ${session}`;
			}
			if (request.body !== undefined) headers['Content-Type'] = 'application/json';
			const sent: HttpRequest = {
				method: request.method,
				headers,
				...(request.body === undefined ? {} : { body: JSON.stringify(request.body) }),
			};
			let status: number;
			let text: string;
			try {
				const response = await fetch(request.path, sent);
				status = response.status;
				text = await response.text();
			} catch {
				// The reason a fetch fails holds nothing to act on, and isn't kept: no error carries
				// what was sent.
				throw new NetworkError();
			}
			const body = readJson(text);
			if (status >= 200 && status < 300) return request.parse(body);
			throw new ApiError(status, parseErrorBody(body));
		},
	};
}

/** The JSON in a body, or undefined for an empty one, such as a 204's. */
function readJson(text: string): unknown {
	if (text === '') return undefined;
	try {
		return JSON.parse(text);
	} catch {
		throw new ProtocolError('body', 'JSON');
	}
}
