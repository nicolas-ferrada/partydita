// The client's Worker, the test build's and production's (wrangler.jsonc): serves the client's
// built files, with ./headers.ts.
import { withHeaders } from './headers.ts';

/** What the Worker is given: the built files, through the assets binding. */
export interface Env {
	readonly ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		return withHeaders(await env.ASSETS.fetch(request), new URL(request.url).pathname);
	},
};
