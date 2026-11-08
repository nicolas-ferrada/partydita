// Takes out of a report's addresses what could say something about the player: a query or a
// fragment can hold a room code, a sign-in or a ticket, and so can the page's own address and a
// socket's.

/** The page the error happened on, by its address without a query or a fragment. */
export interface Page {
	readonly origin: string;
	readonly pathname: string;
}

const QUERY_OR_FRAGMENT = /[?#].*$/s;
const SOCKET = /^(wss?:\/\/[^/]*).*$/is;
// In a message, an address's path ends at a space, a quote or a bracket, as a message wraps it,
// but its query and fragment end only at a space or a quote: brackets are valid inside them.
// An absolute address, with its query and fragment, if any.
const ADDRESS = /\b[a-z][\w+.-]*:\/\/[^\s'"`<>()[\]{}?#]*(?:[?#][^\s'"`]*)?/gi;
// A path that isn't absolute, such as /api/thing, then its query or fragment.
const RELATIVE_ADDRESS = /(^|[\s'"`(<[{=:,])(\/[^\s'"`<>()[\]{}?#]*)[?#][^\s'"`]*/g;
// Any other query: a ? after something, and a key=value.
const QUERY = /(\S)\?[^\s'"`]*=[^\s'"`]*/g;

/**
 * `address` without its query and fragment. A socket's address is only its origin, and so is the
 * page's own.
 */
export function scrubAddress(address: string, page: Page): string {
	const bare = address.replace(QUERY_OR_FRAGMENT, '');
	if (SOCKET.test(bare)) return bare.replace(SOCKET, '$1');
	return bare === page.origin + page.pathname ? page.origin : bare;
}

/** `text`, such as an error's message, with every address in it scrubbed. */
export function scrubText(text: string, page: Page): string {
	return text
		.replace(ADDRESS, (address) => scrubAddress(address, page))
		.replace(RELATIVE_ADDRESS, '$1$2')
		.replace(QUERY, '$1');
}
