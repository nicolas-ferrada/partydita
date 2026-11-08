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
// An absolute address, up to a space, a quote or a bracket, as a message quotes it.
const ADDRESS = /\b[a-z][\w+.-]*:\/\/[^\s'"`<>()[\]{}]+/gi;
// A query in an address that isn't absolute, such as /api/thing?ticket=…: a ? and a key=value.
const RELATIVE_QUERY = /(\S)\?[^\s'"`<>()[\]{}=]*=[^\s'"`<>()[\]{}]*/g;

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
		.replace(RELATIVE_QUERY, '$1');
}
